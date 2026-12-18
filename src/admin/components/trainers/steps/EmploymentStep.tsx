import { DatePicker, Form, Input, Select, Tag } from 'antd';
import type { FormInstance } from 'antd';
import { useEffect, useMemo } from 'react';
import {
  EMPLOYMENT_STATUS_OPTIONS,
  EMPLOYMENT_TYPE_OPTIONS,
  SYSTEM_ROLE_OPTIONS,
  TRAINER_TYPE_OPTIONS,
  resolveTrainerType,
} from '@/constants';
import type { Branch, SystemRoleValue, Trainer, TrainerType, User } from '@/types';
import type { EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface EmploymentStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
  currentUser: User | null;
  branches: Branch[];
  existingTrainers: Trainer[];
  editingId?: string | null;
  isCreating: boolean;
}

const shortBranch = (name: string) =>
  name
    .replace(/^Game On Fitness\s*/i, '')
    .replace(/^(Premium Club|Luxury Club)\s*-?\s*/i, '')
    .trim() || name;

const defaultSystemRoleForEmployeeType = (
  employeeType: TrainerType | undefined,
  allowedRoles: SystemRoleValue[],
): SystemRoleValue => {
  if (employeeType === 'admin' && allowedRoles.includes('admin')) return 'admin';
  if (
    (employeeType === 'manager' || employeeType === 'branch_manager') &&
    allowedRoles.includes('manager')
  ) {
    return 'manager';
  }
  return 'employee';
};

export const EmploymentStep = ({
  form,
  currentUser,
  branches,
  existingTrainers,
  editingId,
  isCreating,
}: EmploymentStepProps) => {
  const watchedAssignedBranchIds = Form.useWatch('assignedBranchIds', form);
  const assignedBranchIds = useMemo(
    () => watchedAssignedBranchIds ?? [],
    [watchedAssignedBranchIds],
  );
  const primaryBranchId = Form.useWatch('primaryBranchId', form);
  const employeeType = Form.useWatch('employeeType', form);
  const employmentStatus = Form.useWatch('employmentStatus', form) ?? 'active';

  const isSuperAdmin =
    currentUser?.role === 'Super Admin' || currentUser?.roleId === 1;
  const isAdmin = currentUser?.role === 'Admin' || currentUser?.roleId === 2;

  // System role options limited by who is adding
  const allowedSystemRoleOptions = useMemo(() => {
    if (isSuperAdmin) return SYSTEM_ROLE_OPTIONS;
    if (isAdmin) {
      return SYSTEM_ROLE_OPTIONS.filter((opt) => opt.value !== 'super_admin');
    }
    return SYSTEM_ROLE_OPTIONS.filter(
      (opt) => opt.value === 'manager' || opt.value === 'employee',
    );
  }, [isSuperAdmin, isAdmin]);

  // Assigned branches limited to the adder's own branches
  const allowedBranches = useMemo(() => {
    if (isSuperAdmin) return branches;
    const adderBranchIds = new Set(
      [
        ...(currentUser?.branchIds ?? []),
        ...(currentUser?.branchId ? [currentUser.branchId] : []),
      ].map(String),
    );
    if (adderBranchIds.size === 0) return branches;
    const filtered = branches.filter((b) => adderBranchIds.has(String(b.id)));
    return filtered.length > 0 ? filtered : branches;
  }, [branches, currentUser?.branchId, currentUser?.branchIds, isSuperAdmin]);

  // Primary branch options: only from assigned branches
  const primaryBranchOptions = useMemo(() => {
    const selectedSet = new Set(assignedBranchIds.map(String));
    return allowedBranches
      .filter((b) => selectedSet.has(String(b.id)))
      .map((b) => ({
        value: String(b.id),
        label: shortBranch(b.name),
      }));
  }, [allowedBranches, assignedBranchIds]);

  // Keep primaryBranchId valid inside assignedBranchIds
  useEffect(() => {
    const ids = assignedBranchIds.map(String);
    if (ids.length === 0) {
      if (primaryBranchId) {
        form.setFieldValue('primaryBranchId', undefined);
      }
      return;
    }
    if (!primaryBranchId || !ids.includes(String(primaryBranchId))) {
      form.setFieldValue('primaryBranchId', ids[0]);
    }
  }, [assignedBranchIds, primaryBranchId, form]);

  // Reporting managers: Managers / Admins of the same branch
  const reportingManagerOptions = useMemo(() => {
    const targetBranches = new Set(
      primaryBranchId
        ? [String(primaryBranchId)]
        : assignedBranchIds.map(String),
    );
    return existingTrainers
      .filter((t) => {
        if (t.id === editingId) return false;
        const tType = resolveTrainerType(t);
        const isManagerOrAdmin =
          t.roleId === 2 ||
          t.roleId === 3 ||
          tType === 'admin' ||
          tType === 'manager' ||
          tType === 'branch_manager' ||
          /admin|manager/i.test(t.roleName ?? '');
        if (!isManagerOrAdmin) return false;

        if (targetBranches.size === 0) return true;
        const memberBranches = new Set(
          [
            ...(t.branchIds ?? []),
            ...(t.branchId ? [t.branchId] : []),
          ].map(String),
        );
        for (const bid of targetBranches) {
          if (memberBranches.has(bid)) return true;
        }
        return false;
      })
      .map((t) => ({
        value: String(t.id),
        label: `${t.name}${t.roleName ? ` (${t.roleName})` : ''}`,
      }));
  }, [existingTrainers, editingId, primaryBranchId, assignedBranchIds]);

  const statusLabel =
    EMPLOYMENT_STATUS_OPTIONS.find((s) => s.value === employmentStatus)?.label ??
    'Active';
  const statusColor =
    employmentStatus === 'active'
      ? 'success'
      : employmentStatus === 'on_notice'
        ? 'warning'
        : 'error';

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Employment & Access</h3>
        <p>Role, branch assignment, joining dates, and reporting structure.</p>
      </div>

      <div className="emp-form-grid emp-form-grid--2">
        <Form.Item
          name="dateOfJoining"
          label={<FieldLabel label="Date of joining" tier="required" />}
          rules={[{ required: true, message: 'Date of joining is required' }]}
        >
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>

        <Form.Item
          name="employmentType"
          label={<FieldLabel label="Employment type" tier="required" />}
          rules={[{ required: true, message: 'Employment type is required' }]}
        >
          <Select
            options={EMPLOYMENT_TYPE_OPTIONS}
            placeholder="Select employment type"
          />
        </Form.Item>

        <Form.Item
          name="employeeType"
          label={<FieldLabel label="Employee type" tier="required" />}
          rules={[{ required: true, message: 'Employee type is required' }]}
        >
          <Select
            options={TRAINER_TYPE_OPTIONS}
            placeholder="Select employee type"
            onChange={(nextType: TrainerType) => {
              const allowedValues = allowedSystemRoleOptions.map((o) => o.value);
              const suggested = defaultSystemRoleForEmployeeType(
                nextType,
                allowedValues,
              );
              form.setFieldValue('systemRole', suggested);

              if (nextType === 'pt_trainer') {
                form.setFieldValue(['trainerCommission', 'trainerCategory'], 'personal');
              } else if (nextType === 'general_trainer') {
                form.setFieldValue(['trainerCommission', 'trainerCategory'], 'general');
              }
            }}
          />
        </Form.Item>

        <Form.Item
          name="systemRole"
          label={<FieldLabel label="System role" tier="required" />}
          rules={[{ required: true, message: 'System role is required' }]}
          extra={
            !isSuperAdmin
              ? 'Limited by your role (Super Admin cannot be assigned)'
              : 'Controls admin panel permissions'
          }
        >
          <Select
            options={allowedSystemRoleOptions.map((o) => ({
              value: o.value,
              label: o.label,
            }))}
            placeholder="Select system role"
          />
        </Form.Item>

        <Form.Item
          name="assignedBranchIds"
          label={<FieldLabel label="Assigned branches" tier="required" />}
          rules={[
            {
              required: true,
              type: 'array',
              min: 1,
              message: 'Select at least one assigned branch',
            },
          ]}
        >
          <Select
            mode="multiple"
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Select branch(es)"
            options={allowedBranches.map((b) => ({
              value: String(b.id),
              label: shortBranch(b.name),
            }))}
          />
        </Form.Item>

        <Form.Item
          name="primaryBranchId"
          label={<FieldLabel label="Primary branch" tier="required" />}
          rules={[{ required: true, message: 'Primary branch is required' }]}
          extra="Selected from assigned branches; used for shift & Professional Tax state"
        >
          <Select
            showSearch
            optionFilterProp="label"
            disabled={primaryBranchOptions.length === 0}
            placeholder={
              primaryBranchOptions.length === 0
                ? 'Select assigned branches first'
                : 'Select primary branch'
            }
            options={primaryBranchOptions}
          />
        </Form.Item>

        <Form.Item
          name="designation"
          label={<FieldLabel label="Designation" tier="optional" />}
        >
          <Input placeholder="e.g. Senior Trainer" />
        </Form.Item>

        <Form.Item
          name="reportingManagerId"
          label={<FieldLabel label="Reporting manager" tier="optional" />}
          extra="If empty, the branch manager approves leave"
        >
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            options={reportingManagerOptions}
            placeholder="Select Manager / Admin of the branch"
          />
        </Form.Item>

        <Form.Item
          name="probationEndDate"
          label={<FieldLabel label="Probation end date" tier="optional" />}
        >
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>

        <Form.Item
          name="confirmationDate"
          label={<FieldLabel label="Confirmation date" tier="optional" />}
        >
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>

        <Form.Item
          name="specialization"
          label={<FieldLabel label="Specialization / Notes" tier="optional" />}
        >
          <Input placeholder="e.g. Strength & Conditioning, HIIT" />
        </Form.Item>

        <Form.Item
          name="employmentStatus"
          label={<FieldLabel label="Employment status" tier="auto" />}
          extra={
            isCreating
              ? 'Set to Active on create; changed later to On notice / Inactive'
              : 'Managed via status toggle or Initiate exit'
          }
        >
          <div className="emp-readonly-pill">
            <Tag color={statusColor} style={{ margin: 0, fontWeight: 600 }}>
              {statusLabel}
            </Tag>
            {employeeType === 'pt_trainer' || employeeType === 'general_trainer' ? (
              <span className="emp-field-help">
                Commission step unlocked for trainer role
              </span>
            ) : null}
          </div>
        </Form.Item>
      </div>
    </div>
  );
};
