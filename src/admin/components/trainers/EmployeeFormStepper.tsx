import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  Drawer,
  Form,
  Popover,
  Steps,
  Tag,
  message,
} from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  Branch,
  EmployeeExitDetails,
  Trainer,
  User,
} from '@/types';
import { normalizeMobile } from '@/utils/auth-map';
import {
  calculateSalarySummary,
  computePayrollReadiness,
  inferStateFromBranch,
} from '@/utils/payroll';
import {
  buildInitialFormValues,
  buildOnboardingProfileFromForm,
  getStepFieldPaths,
  mapErrorNameToStepId,
  mapSystemRoleToRoleId,
} from './formMapper';
import type { EmployeeStepId, EmployeeStepperFormValues } from './formTypes';
import { AttendanceStep } from './steps/AttendanceStep';
import { BankStep } from './steps/BankStep';
import { CommissionStep } from './steps/CommissionStep';
import { DocumentsStep } from './steps/DocumentsStep';
import { EmploymentStep } from './steps/EmploymentStep';
import { ExitStep } from './steps/ExitStep';
import { LeaveStep } from './steps/LeaveStep';
import { PersonalStep } from './steps/PersonalStep';
import { SalaryStep } from './steps/SalaryStep';
import { StatutoryStep } from './steps/StatutoryStep';

interface StepConfig {
  id: EmployeeStepId;
  title: string;
  subtitle: string;
}

const shortBranch = (name: string) =>
  name
    .replace(/^Game On Fitness\s*/i, '')
    .replace(/^(Premium Club|Luxury Club)\s*-?\s*/i, '')
    .trim() || name;

interface EmployeeFormStepperProps {
  open: boolean;
  mode: 'create' | 'edit' | 'exit';
  editing: Trainer | null;
  defaultBranchId?: string;
  existingTrainers: Trainer[];
  branches: Branch[];
  currentUser: User | null;
  saving: boolean;
  onCancel: () => void;
  onSubmitEmployee: (payload: Omit<Trainer, 'id'>) => Promise<void>;
  onSubmitExit?: (id: string, exit: EmployeeExitDetails) => Promise<void>;
}

export const EmployeeFormStepper = ({
  open,
  mode,
  editing,
  defaultBranchId,
  existingTrainers,
  branches,
  currentUser,
  saving,
  onCancel,
  onSubmitEmployee,
  onSubmitExit,
}: EmployeeFormStepperProps) => {
  const [form] = Form.useForm<EmployeeStepperFormValues>();
  const [activeStepId, setActiveStepId] = useState<EmployeeStepId>('personal');
  const [initialSalarySnapshot, setInitialSalarySnapshot] = useState<string | undefined>();
  const [errorStepIds, setErrorStepIds] = useState<Set<EmployeeStepId>>(new Set());
  const wasOpenRef = useRef(false);
  const lastSessionKeyRef = useRef('');

  const canViewSalary =
    currentUser?.role === 'Super Admin' ||
    currentUser?.role === 'Admin' ||
    currentUser?.roleId === 1 ||
    currentUser?.roleId === 2;

  const watchedEmployeeType = Form.useWatch('employeeType', form);
  const showCommissionTab =
    watchedEmployeeType === 'pt_trainer' ||
    watchedEmployeeType === 'general_trainer';
  const showExitTab = mode === 'exit';

  const visibleSteps = useMemo<StepConfig[]>(() => {
    const list: StepConfig[] = [
      { id: 'personal', title: 'Personal', subtitle: 'Identity & contact' },
      { id: 'employment', title: 'Employment', subtitle: 'Role & branches' },
      { id: 'attendance', title: 'Shift & Attendance', subtitle: 'Shift & mode' },
    ];
    if (canViewSalary) {
      list.push({ id: 'salary', title: 'Salary', subtitle: 'Pay & CTC' });
    }
    list.push(
      { id: 'bank', title: 'Bank & Payment', subtitle: 'Payout account' },
      { id: 'statutory', title: 'Statutory', subtitle: 'PAN, PF & ESI' },
      { id: 'leave', title: 'Leave', subtitle: 'Policy & balance' },
    );
    if (showCommissionTab) {
      list.push({
        id: 'commission',
        title: 'Trainer Commission',
        subtitle: 'Rates & targets',
      });
    }
    list.push({ id: 'documents', title: 'Documents', subtitle: 'KYC & certs' });
    if (showExitTab) {
      list.push({ id: 'exit', title: 'Exit', subtitle: 'Notice & handover' });
    }
    return list;
  }, [canViewSalary, showCommissionTab, showExitTab]);

  // Keep activeStepId valid if a conditional tab (e.g. Commission) disappears
  useEffect(() => {
    if (!visibleSteps.some((s) => s.id === activeStepId)) {
      setActiveStepId(visibleSteps[0]?.id ?? 'personal');
    }
  }, [visibleSteps, activeStepId]);

  // Hydrate initial values once per open / target employee / mode transition
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      lastSessionKeyRef.current = '';
      return;
    }

    const sessionKey = `${mode}:${editing?.id ?? 'new'}`;
    if (wasOpenRef.current && lastSessionKeyRef.current === sessionKey) {
      return;
    }
    wasOpenRef.current = true;
    lastSessionKeyRef.current = sessionKey;

    const { values, initialSalarySnapshot: snapshot } = buildInitialFormValues({
      mode,
      editing,
      existingTrainers,
      defaultBranchId,
      currentUser,
    });
    form.resetFields();
    form.setFieldsValue(values);
    setInitialSalarySnapshot(snapshot);
    setErrorStepIds(new Set());
    setActiveStepId(mode === 'exit' ? 'exit' : 'personal');
  }, [open, mode, editing, defaultBranchId, currentUser, existingTrainers, form]);

  const allValues = Form.useWatch([], form);

  const payrollReadiness = useMemo(() => {
    if (!open || !allValues) {
      return { isReady: false, missingFields: [] };
    }
    const onboarding = buildOnboardingProfileFromForm(allValues, {});
    return computePayrollReadiness(onboarding, {
      includeSalary: canViewSalary,
      tdsInScope: true,
    });
  }, [open, allValues, canViewSalary]);

  const activeIndex = Math.max(
    0,
    visibleSteps.findIndex((s) => s.id === activeStepId),
  );
  const isFirstStep = activeIndex === 0;
  const isLastStep = activeIndex === visibleSteps.length - 1;

  const handleNext = async () => {
    const nomineeCount = (form.getFieldValue('nominees') as unknown[] | undefined)?.length ?? 0;
    const stepFields = getStepFieldPaths(activeStepId, nomineeCount);
    try {
      await form.validateFields(stepFields);
      setErrorStepIds((prev) => {
        const next = new Set(prev);
        next.delete(activeStepId);
        return next;
      });
      const nextStep = visibleSteps[activeIndex + 1];
      if (nextStep) setActiveStepId(nextStep.id);
    } catch {
      setErrorStepIds((prev) => new Set(prev).add(activeStepId));
      message.warning('Please fix the highlighted required/invalid fields on this step.');
    }
  };

  const handlePrevious = () => {
    const prevStep = visibleSteps[activeIndex - 1];
    if (prevStep) setActiveStepId(prevStep.id);
  };

  const handleSubmit = async () => {
    if (mode === 'exit' && editing && onSubmitExit) {
      try {
        const exitFields = getStepFieldPaths('exit', 0);
        await form.validateFields(exitFields);
        const exitVal = form.getFieldValue('exit') as EmployeeStepperFormValues['exit'];
        await onSubmitExit(editing.id, {
          noticeDate: exitVal?.noticeDate?.format('YYYY-MM-DD'),
          lastWorkingDate: exitVal?.lastWorkingDate?.format('YYYY-MM-DD'),
          exitReason: exitVal?.exitReason,
          targetStatus: exitVal?.targetStatus ?? 'on_notice',
          remarks: exitVal?.remarks?.trim() || undefined,
          clearanceAssetsReturned: Boolean(exitVal?.clearanceAssetsReturned),
          clearanceBiometricRevoked: Boolean(exitVal?.clearanceBiometricRevoked),
          clearanceFnfSettled: Boolean(exitVal?.clearanceFnfSettled),
        });
      } catch {
        setErrorStepIds(new Set(['exit']));
        message.error('Please fill all required exit details');
      }
      return;
    }

    try {
      const values = await form.validateFields();
      setErrorStepIds(new Set());

      const selectedBranchIds = (values.assignedBranchIds ?? []).map(String);
      const selectedBranches = branches.filter((b) =>
        selectedBranchIds.includes(String(b.id)),
      );
      const branchNames = selectedBranches.map((b) => shortBranch(b.name));
      const primaryBranchId = values.primaryBranchId
        ? String(values.primaryBranchId)
        : selectedBranchIds[0] ?? '';
      const primaryBranch =
        branches.find((b) => String(b.id) === primaryBranchId) ??
        selectedBranches[0];
      const ptState = inferStateFromBranch(primaryBranch);

      const salaryCalcs = calculateSalarySummary({
        salaryType: values.salary?.salaryType,
        grossAmount: values.salary?.grossAmount,
        basic: values.salary?.basic,
        hra: values.salary?.hra,
        conveyance: values.salary?.conveyance,
        pfApplicable: values.statutory?.pfApplicable,
        pfWageBasis: values.statutory?.pfWageBasis,
        esiApplicable: values.statutory?.esiApplicable,
      });

      const onboarding = buildOnboardingProfileFromForm(values, {
        ptState,
        salaryCalculations: canViewSalary ? salaryCalcs : undefined,
        storedMaskedAadhaar: editing?.onboarding?.statutory?.aadhaarMasked,
      });

      const readiness = computePayrollReadiness(onboarding, {
        includeSalary: canViewSalary,
        tdsInScope: true,
      });

      const firstName = values.firstName?.trim() ?? '';
      const lastName = values.lastName?.trim() || undefined;
      const fullName = [firstName, lastName].filter(Boolean).join(' ');

      const payload: Omit<Trainer, 'id'> = {
        name: fullName,
        firstName,
        lastName,
        employeeCode: values.employeeCode,
        phone: normalizeMobile(values.mobile),
        email: values.email?.trim() || '',
        specialization:
          values.specialization?.trim() ||
          values.designation?.trim() ||
          editing?.specialization ||
          'Trainer',
        branchId: primaryBranchId,
        primaryBranchId,
        branchIds: selectedBranchIds,
        branchName: primaryBranch
          ? shortBranch(primaryBranch.name)
          : branchNames[0] ?? editing?.branchName ?? 'Unassigned',
        branchNames: branchNames.length ? branchNames : editing?.branchNames ?? [],
        status: editing?.status ?? 'active',
        employmentStatus: values.employmentStatus ?? 'active',
        experienceYears: editing?.experienceYears ?? 0,
        avatar: values.profilePhoto,
        gender: values.gender,
        trainerType: values.employeeType,
        description:
          values.specialization?.trim() ||
          values.designation?.trim() ||
          editing?.description,
        roleId: mapSystemRoleToRoleId(values.systemRole),
        roleName: values.systemRole,
        payrollReady: readiness.isReady,
        missingPayrollFields: readiness.missingFields.map((m) => m.label),
        onboarding,
      };

      await onSubmitEmployee(payload);
    } catch (err) {
      const errorObj = err as {
        errorFields?: Array<{ name: (string | number)[]; errors: string[] }>;
      };
      const errorFields = errorObj?.errorFields ?? [];
      if (errorFields.length > 0) {
        const failedSteps = new Set<EmployeeStepId>();
        for (const ef of errorFields) {
          failedSteps.add(mapErrorNameToStepId(ef.name));
        }
        setErrorStepIds(failedSteps);
        const firstStep = mapErrorNameToStepId(errorFields[0].name);
        setActiveStepId(firstStep);
        const firstMsg = errorFields[0]?.errors?.[0] ?? 'Please check required fields';
        message.error(firstMsg);
      }
    }
  };

  const drawerTitle =
    mode === 'exit'
      ? `Initiate Exit — ${editing?.name ?? 'Employee'}`
      : mode === 'edit'
        ? `Edit Employee — ${editing?.name ?? ''}`
        : 'Add Employee';

  const missingStepsPopover = (
    <div style={{ maxWidth: 320 }}>
      <strong style={{ display: 'block', marginBottom: 6 }}>
        Missing before payroll ({payrollReadiness.missingFields.length})
      </strong>
      <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {payrollReadiness.missingFields.map((m) => (
          <li key={`${m.stepKey}-${m.field}`}>
            <button
              type="button"
              className="emp-missing-link"
              onClick={() => setActiveStepId(m.stepKey as EmployeeStepId)}
            >
              <strong>{m.stepTitle}:</strong> {m.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <Drawer
      title={
        <div className="emp-stepper-header">
          <div>
            <span>{drawerTitle}</span>
            <small className="emp-stepper-header__sub">
              Step {activeIndex + 1} of {visibleSteps.length} · {visibleSteps[activeIndex]?.title}
            </small>
          </div>
          {mode !== 'exit' && (
            payrollReadiness.isReady ? (
              <Tag icon={<CheckCircleOutlined />} color="success" style={{ margin: 0 }}>
                Payroll ready
              </Tag>
            ) : (
              <Popover content={missingStepsPopover} trigger="click" placement="bottomRight">
                <Tag
                  icon={<ExclamationCircleOutlined />}
                  color="warning"
                  style={{ margin: 0, cursor: 'pointer' }}
                >
                  Profile incomplete ({payrollReadiness.missingFields.length} for payroll)
                </Tag>
              </Popover>
            )
          )}
        </div>
      }
      open={open}
      onClose={onCancel}
      width="min(1080px, 96vw)"
      destroyOnHidden
      className="emp-stepper-drawer"
      footer={
        <div className="emp-stepper-footer">
          <div className="emp-stepper-footer__left">
            <Button onClick={onCancel} disabled={saving}>
              Cancel
            </Button>
            {mode !== 'exit' && !payrollReadiness.isReady && (
              <span className="emp-field-help">
                Empty &ldquo;Before payroll&rdquo; fields will save as Profile incomplete
              </span>
            )}
          </div>
          <div className="emp-stepper-footer__right">
            {mode !== 'exit' && !isFirstStep && (
              <Button icon={<ArrowLeftOutlined />} onClick={handlePrevious} disabled={saving}>
                Previous
              </Button>
            )}
            {mode !== 'exit' && !isLastStep && (
              <Button type="default" onClick={() => void handleNext()} disabled={saving}>
                Next <ArrowRightOutlined />
              </Button>
            )}
            <Button
              type="primary"
              icon={<SaveOutlined />}
              loading={saving}
              onClick={() => void handleSubmit()}
            >
              {mode === 'exit'
                ? 'Save Exit Details'
                : mode === 'edit'
                  ? 'Save Changes'
                  : 'Save Employee'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="emp-stepper-shell">
        {mode !== 'exit' && (
          <aside className="emp-stepper-rail">
            <Steps
              orientation="vertical"
              size="small"
              current={activeIndex}
              onChange={(idx) => {
                const target = visibleSteps[idx];
                if (target) setActiveStepId(target.id);
              }}
              items={visibleSteps.map((step, idx) => {
                const hasError = errorStepIds.has(step.id);
                const missingCount = payrollReadiness.missingFields.filter(
                  (m) => m.stepKey === step.id,
                ).length;

                return {
                  title: step.title,
                  content:
                    missingCount > 0 ? (
                      <span className="emp-step-missing-hint">
                        {missingCount} payroll pending
                      </span>
                    ) : (
                      step.subtitle
                    ),
                  status: hasError
                    ? 'error'
                    : idx === activeIndex
                      ? 'process'
                      : idx < activeIndex
                        ? 'finish'
                        : 'wait',
                };
              })}
            />
          </aside>
        )}

        <div className="emp-stepper-content">
          {mode !== 'exit' && !payrollReadiness.isReady && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: '1rem' }}
              message={
                <span>
                  <strong>Profile incomplete for payroll:</strong>{' '}
                  {payrollReadiness.missingFields.length} &ldquo;Before payroll&rdquo; field
                  {payrollReadiness.missingFields.length === 1 ? ' is' : 's are'} empty. You can
                  still save now, and the employee will be skipped in payroll until completed.
                </span>
              }
            />
          )}

          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            scrollToFirstError
          >
            <div style={{ display: activeStepId === 'personal' ? 'block' : 'none' }}>
              <PersonalStep
                form={form}
                existingTrainers={existingTrainers}
                editingId={editing?.id}
              />
            </div>

            <div style={{ display: activeStepId === 'employment' ? 'block' : 'none' }}>
              <EmploymentStep
                form={form}
                currentUser={currentUser}
                branches={branches}
                existingTrainers={existingTrainers}
                editingId={editing?.id}
                isCreating={mode === 'create'}
              />
            </div>

            <div style={{ display: activeStepId === 'attendance' ? 'block' : 'none' }}>
              <AttendanceStep
                form={form}
                branches={branches}
                existingTrainers={existingTrainers}
                editingId={editing?.id}
              />
            </div>

            {canViewSalary && (
              <div style={{ display: activeStepId === 'salary' ? 'block' : 'none' }}>
                <SalaryStep
                  form={form}
                  isEditing={mode === 'edit'}
                  initialSalarySnapshot={initialSalarySnapshot}
                />
              </div>
            )}

            <div style={{ display: activeStepId === 'bank' ? 'block' : 'none' }}>
              <BankStep form={form} />
            </div>

            <div style={{ display: activeStepId === 'statutory' ? 'block' : 'none' }}>
              <StatutoryStep
                form={form}
                branches={branches}
                storedMaskedAadhaar={editing?.onboarding?.statutory?.aadhaarMasked}
              />
            </div>

            <div style={{ display: activeStepId === 'leave' ? 'block' : 'none' }}>
              <LeaveStep form={form} />
            </div>

            {showCommissionTab && (
              <div style={{ display: activeStepId === 'commission' ? 'block' : 'none' }}>
                <CommissionStep form={form} />
              </div>
            )}

            <div style={{ display: activeStepId === 'documents' ? 'block' : 'none' }}>
              <DocumentsStep form={form} />
            </div>

            {showExitTab && (
              <div style={{ display: activeStepId === 'exit' ? 'block' : 'none' }}>
                <ExitStep form={form} employeeName={editing?.name} />
              </div>
            )}
          </Form>
        </div>
      </div>
    </Drawer>
  );
};
