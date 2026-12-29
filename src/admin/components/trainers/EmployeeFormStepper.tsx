import { ArrowLeftIcon, ArrowRightIcon, MailIcon, SaveIcon } from 'lucide-react';
import {
  Button,
  Drawer,
  Form,
  Skeleton,
  Steps,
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
} from './formMapper';
import type { EmployeeStepId, EmployeeStepperFormValues } from './formTypes';
import { AttendanceStep } from './steps/AttendanceStep';
import { BankStep } from './steps/BankStep';
import { DocumentsStep } from './steps/DocumentsStep';
import { EmploymentStep } from './steps/EmploymentStep';
import { ExitStep } from './steps/ExitStep';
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
  loading?: boolean;
  onCancel: () => void;
  onSubmitEmployee: (
    payload: Omit<Trainer, 'id'>,
    options: { openOfferLetter: boolean },
  ) => Promise<void>;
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
  loading = false,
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
      { id: 'documents', title: 'Documents', subtitle: 'KYC & certs' },
    );
    if (showExitTab) {
      list.push({ id: 'exit', title: 'Exit', subtitle: 'Notice & handover' });
    }
    return list;
  }, [canViewSalary, showExitTab]);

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
    if (loading) {
      return;
    }

    const sessionKey = `${mode}:${editing?.id ?? 'new'}:${editing?.onboarding ? 'full' : 'basic'}`;
    if (wasOpenRef.current && lastSessionKeyRef.current === sessionKey) {
      return;
    }
    wasOpenRef.current = true;
    lastSessionKeyRef.current = sessionKey;

    const { values, initialSalarySnapshot: snapshot } = buildInitialFormValues({
      mode,
      editing,
      defaultBranchId,
      currentUser,
    });
    form.resetFields();
    form.setFieldsValue(values);
    setInitialSalarySnapshot(snapshot);
    setErrorStepIds(new Set());
    setActiveStepId(mode === 'exit' ? 'exit' : 'personal');
  }, [open, loading, mode, editing, defaultBranchId, currentUser, existingTrainers, form]);

  const activeIndex = Math.max(
    0,
    visibleSteps.findIndex((s) => s.id === activeStepId),
  );
  const isFirstStep = activeIndex === 0;
  const isLastStep = activeIndex === visibleSteps.length - 1;

  const handleNext = async () => {
    const stepFields = getStepFieldPaths(activeStepId);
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

  const handleSubmit = async (openOfferLetter = false) => {
    if (mode === 'exit' && editing && onSubmitExit) {
      try {
        const exitFields = getStepFieldPaths('exit');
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

      if (openOfferLetter && !values.email?.trim()) {
        const error = 'Add an email address to send the offer letter';
        form.setFields([{ name: 'email', errors: [error] }]);
        setErrorStepIds(new Set(['personal']));
        setActiveStepId('personal');
        message.error(error);
        return;
      }

      const selectedBranchIds = (values.assignedBranchIds ?? []).map(String);
      const selectedBranches = branches.filter((b) =>
        selectedBranchIds.includes(String(b.id)),
      );
      const branchNames = selectedBranches.map((b) => shortBranch(b.name));
      const primaryBranchId = selectedBranchIds[0] ?? '';
      const primaryBranch =
        branches.find((b) => String(b.id) === primaryBranchId) ??
        selectedBranches[0];
      const ptState = inferStateFromBranch(primaryBranch);

      const salaryCalcs = calculateSalarySummary({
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

      const derivedRole =
        values.employeeType === 'admin'
          ? { roleId: 2, roleName: 'admin' }
          : values.employeeType === 'manager' || values.employeeType === 'branch_manager'
            ? { roleId: 3, roleName: 'manager' }
            : { roleId: 4, roleName: 'employee' };

      const docPhoto = values.documents?.photo?.fileUrl;
      const resolvedAvatar =
        values.profilePhoto ||
        (docPhoto &&
        !/\.pdf(\?|$)/i.test(docPhoto) &&
        !/^data:application\/pdf/i.test(docPhoto)
          ? docPhoto
          : undefined);

      const payload: Omit<Trainer, 'id'> = {
        name: fullName,
        firstName,
        lastName,
        employeeCode: editing?.employeeCode ?? editing?.onboarding?.employeeCode,
        phone: normalizeMobile(values.mobile),
        email: values.email?.trim() || '',
        specialization:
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
        employmentStatus:
          editing?.employmentStatus ??
          (editing?.status === 'inactive' ? 'inactive' : 'active'),
        experienceYears: editing?.experienceYears ?? 0,
        avatar: resolvedAvatar,
        gender: values.gender,
        trainerType: values.employeeType,
        description:
          values.designation?.trim() ||
          editing?.description,
        roleId: derivedRole.roleId,
        roleName: derivedRole.roleName,
        payrollReady: readiness.isReady,
        missingPayrollFields: readiness.missingFields.map((m) => m.label),
        onboarding,
      };

      await onSubmitEmployee(payload, { openOfferLetter });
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

  return (
    <Drawer
      title={
        <div className="emp-stepper-header">
          <div>
            <span>{drawerTitle}</span>
            <small className="emp-stepper-header__sub">
              {mode === 'exit'
                ? 'Offboarding & exit clearance'
                : `Step ${activeIndex + 1} of ${visibleSteps.length} · ${visibleSteps[activeIndex]?.title}`}
            </small>
          </div>
        </div>
      }
      open={open}
      onClose={onCancel}
      width={mode === 'exit' ? 'min(760px, 96vw)' : 'min(1080px, 96vw)'}
      destroyOnHidden
      className="emp-stepper-drawer"
      footer={
        <div className="emp-stepper-footer">
          <div className="emp-stepper-footer__left">
            <Button onClick={onCancel} disabled={saving}>
              Cancel
            </Button>
          </div>
          <div className="emp-stepper-footer__right">
            {mode !== 'exit' && !isFirstStep && (
              <Button icon={<ArrowLeftIcon className="admin-icon" />} onClick={handlePrevious} disabled={saving}>
                Previous
              </Button>
            )}
            {mode !== 'exit' && !isLastStep && (
              <Button type="default" onClick={() => void handleNext()} disabled={saving}>
                Next <ArrowRightIcon className="admin-icon" />
              </Button>
            )}
            {mode === 'create' && isLastStep && canViewSalary && (
              <Button
                icon={<MailIcon className="admin-icon" />}
                disabled={saving || loading}
                onClick={() => void handleSubmit(true)}
              >
                Save &amp; Send Offer Letter
              </Button>
            )}
            <Button
              type="primary"
              icon={<SaveIcon className="admin-icon" />}
              loading={saving}
              disabled={loading}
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
      <div
        className={
          mode === 'exit' || loading
            ? 'emp-stepper-shell emp-stepper-shell--single'
            : 'emp-stepper-shell'
        }
      >
        {loading ? (
          <div style={{ padding: '1.5rem', width: '100%' }}>
            <Skeleton active paragraph={{ rows: 10 }} />
          </div>
        ) : (
        <>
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

                return {
                  title: step.title,
                  content: step.subtitle,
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
              />
            </div>

            <div style={{ display: activeStepId === 'attendance' ? 'block' : 'none' }}>
              <AttendanceStep
                form={form}
                branches={branches}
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
        </>
        )}
      </div>
    </Drawer>
  );
};
