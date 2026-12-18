import { DatePicker, Form, Input, Select } from 'antd';
import type { FormInstance } from 'antd';
import { useMemo } from 'react';
import {
  EMPLOYMENT_TYPE_OPTIONS,
  TRAINER_TYPE_OPTIONS,
} from '@/constants';
import type { Branch, TrainerType, User } from '@/types';
import type { EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface EmploymentStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
  currentUser: User | null;
  branches: Branch[];
}

const shortBranch = (name: string) =>
  name
    .replace(/^Game On Fitness\s*/i, '')
    .replace(/^(Premium Club|Luxury Club)\s*-?\s*/i, '')
    .trim() || name;

export const EmploymentStep = ({
  form,
  currentUser,
  branches,
}: EmploymentStepProps) => {
  const isSuperAdmin =
    currentUser?.role === 'Super Admin' || currentUser?.roleId === 1;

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

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Employment & Access</h3>
        <p>Role, branch assignment, and joining dates.</p>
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
              if (nextType === 'pt_trainer') {
                form.setFieldValue(['trainerCommission', 'trainerCategory'], 'personal');
              } else if (nextType === 'general_trainer') {
                form.setFieldValue(['trainerCommission', 'trainerCategory'], 'general');
              }
            }}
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
          name="designation"
          label={<FieldLabel label="Designation" tier="optional" />}
        >
          <Input placeholder="e.g. Senior Trainer" />
        </Form.Item>

        <Form.Item
          name="probationEndDate"
          label={<FieldLabel label="Probation end date" tier="optional" />}
        >
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
      </div>
    </div>
  );
};
