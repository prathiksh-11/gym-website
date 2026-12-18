import { Alert, DatePicker, Form, Input, Radio, Select } from 'antd';
import type { FormInstance } from 'antd';
import { useMemo } from 'react';
import {
  ATTENDANCE_MODE_OPTIONS,
  BRANCH_SHIFT_PRESETS,
  WEEKDAY_OPTIONS,
} from '@/constants';
import type { Branch, Trainer } from '@/types';
import type { EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface AttendanceStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
  branches: Branch[];
  existingTrainers: Trainer[];
  editingId?: string | null;
}

export const AttendanceStep = ({
  form,
  branches,
  existingTrainers,
  editingId,
}: AttendanceStepProps) => {
  const primaryBranchId = Form.useWatch('primaryBranchId', form);
  const assignedBranchIds = Form.useWatch('assignedBranchIds', form) ?? [];
  const dateOfJoining = Form.useWatch('dateOfJoining', form);
  const attendanceMode = Form.useWatch('attendanceMode', form) ?? 'mobile_app';

  const primaryBranch = useMemo(
    () => branches.find((b) => String(b.id) === String(primaryBranchId)) ?? null,
    [branches, primaryBranchId],
  );

  const shiftOptions = useMemo(() => {
    const branchLabel = primaryBranch?.name
      ? primaryBranch.name.replace(/^Game On Fitness\s*/i, '').trim()
      : 'Primary branch';
    return BRANCH_SHIFT_PRESETS.map((preset) => ({
      value: preset.value,
      label: `${preset.label} — ${branchLabel}`,
    }));
  }, [primaryBranch]);

  const needsBiometricId =
    attendanceMode === 'biometric' || attendanceMode === 'both';

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Shift & Attendance</h3>
        <p>Shift schedule, weekly offs, and attendance tracking rules.</p>
      </div>

      {!primaryBranchId && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: '1rem' }}
          message="Select a Primary branch in the Employment step to tailor branch shift timings."
        />
      )}

      <div className="emp-form-grid emp-form-grid--2">
        <Form.Item
          name="shiftId"
          label={<FieldLabel label="Shift" tier="before_payroll" />}
          extra={
            primaryBranch?.openingTime && primaryBranch?.closingTime
              ? `Branch hours: ${primaryBranch.openingTime} – ${primaryBranch.closingTime}`
              : 'Shifts scoped to the primary branch'
          }
        >
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            options={shiftOptions}
            placeholder="Select shift for primary branch"
          />
        </Form.Item>

        <Form.Item
          name="weeklyOff"
          label={<FieldLabel label="Weekly off" tier="before_payroll" />}
        >
          <Select
            mode="multiple"
            allowClear
            options={WEEKDAY_OPTIONS.map((d) => ({
              value: d.value,
              label: d.label,
            }))}
            placeholder="Select weekly off day(s)"
          />
        </Form.Item>

        <Form.Item
          label={<FieldLabel label="Effective from" tier="auto" />}
          extra="Defaults automatically to Date of joining"
        >
          <DatePicker
            disabled
            value={dateOfJoining}
            format="YYYY-MM-DD"
            style={{ width: '100%' }}
            placeholder="Same as date of joining"
          />
        </Form.Item>

        <Form.Item
          name="attendanceMode"
          label={<FieldLabel label="Attendance mode" tier="required" />}
          rules={[{ required: true, message: 'Attendance mode is required' }]}
        >
          <Radio.Group optionType="button" buttonStyle="solid">
            {ATTENDANCE_MODE_OPTIONS.map((opt) => (
              <Radio.Button key={opt.value} value={opt.value}>
                {opt.label}
              </Radio.Button>
            ))}
          </Radio.Group>
        </Form.Item>

        {needsBiometricId && (
          <Form.Item
            name="biometricUserId"
            label={<FieldLabel label="Biometric user ID" tier="required" />}
            extra="Must be unique within the employee's branch(es)"
            rules={[
              {
                required: true,
                whitespace: true,
                message: 'Biometric user ID is required for Biometric / Both mode',
              },
              {
                validator: async (_, val: string) => {
                  const candidate = (val ?? '').trim().toLowerCase();
                  if (!candidate) return;
                  const targetBranchSet = new Set(
                    (primaryBranchId ? [primaryBranchId] : assignedBranchIds).map(String),
                  );
                  const conflict = existingTrainers.find((t) => {
                    if (t.id === editingId) return false;
                    const existingBio = t.onboarding?.biometricUserId
                      ?.trim()
                      .toLowerCase();
                    if (!existingBio || existingBio !== candidate) return false;
                    if (targetBranchSet.size === 0) return true;
                    const memberBranches = [
                      ...(t.branchIds ?? []),
                      ...(t.branchId ? [t.branchId] : []),
                    ].map(String);
                    return memberBranches.some((bid) => targetBranchSet.has(bid));
                  });
                  if (conflict) {
                    throw new Error(
                      `Biometric ID already assigned to ${conflict.name} in this branch`,
                    );
                  }
                },
              },
            ]}
          >
            <Input placeholder="e.g. BIO-1042" />
          </Form.Item>
        )}

        <Form.Item
          name="overtimeEligible"
          label={<FieldLabel label="Overtime eligible" tier="required" />}
          rules={[{ required: true, message: 'Select overtime eligibility' }]}
        >
          <Radio.Group optionType="button" buttonStyle="solid">
            <Radio.Button value={true}>Yes</Radio.Button>
            <Radio.Button value={false}>No</Radio.Button>
          </Radio.Group>
        </Form.Item>

        <Form.Item
          name="lateDeductionApplies"
          label={<FieldLabel label="Late deduction applies" tier="optional" />}
        >
          <Radio.Group optionType="button" buttonStyle="solid">
            <Radio.Button value={true}>Yes</Radio.Button>
            <Radio.Button value={false}>No</Radio.Button>
          </Radio.Group>
        </Form.Item>
      </div>

      <Alert
        type="info"
        showIcon
        message="Registered device is bound automatically on the employee's first mobile app login."
      />
    </div>
  );
};
