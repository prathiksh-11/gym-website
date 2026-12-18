import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Alert, Button, Form, TimePicker } from 'antd';
import type { FormInstance } from 'antd';
import { useMemo } from 'react';
import type { Branch } from '@/types';
import type { EmployeeCustomShiftFormItem, EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';
import { YesNoSegmented } from '../YesNoSegmented';

interface AttendanceStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
  branches: Branch[];
}

export const AttendanceStep = ({ form, branches }: AttendanceStepProps) => {
  const assignedBranchIds = Form.useWatch('assignedBranchIds', form) ?? [];
  const activeBranchId = assignedBranchIds[0];

  const activeBranch = useMemo(
    () => branches.find((b) => String(b.id) === String(activeBranchId)) ?? null,
    [branches, activeBranchId],
  );

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Shift & Attendance</h3>
        <p>Shift schedule and attendance tracking rules.</p>
      </div>

      {!activeBranchId && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: '1rem' }}
          message="Select Assigned branches in the Employment step to view branch hours."
        />
      )}

      <div className="emp-section-card">
        <div className="emp-section-card__head">
          <FieldLabel label="Shift timings" tier="before_payroll" />
          <small className="emp-field-help">
            {activeBranch?.openingTime && activeBranch?.closingTime
              ? `Branch hours: ${activeBranch.openingTime} – ${activeBranch.closingTime} · Add up to 3 shifts`
              : 'Add up to 3 shift timings (From time – To time)'}
          </small>
        </div>

        <Form.List name="customShifts">
          {(fields, { add, remove }) => (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {fields.map((field, idx) => (
                <div
                  key={field.key}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr auto 1fr auto',
                    alignItems: 'start',
                    gap: '0.65rem',
                  }}
                >
                  <Form.Item
                    name={[field.name, 'startTime']}
                    label={`Shift ${idx + 1} — From time`}
                    dependencies={[['customShifts', field.name, 'endTime']]}
                    rules={[
                      ({ getFieldValue }) => ({
                        validator: async (_, val) => {
                          const row = getFieldValue(['customShifts', field.name]) as
                            | EmployeeCustomShiftFormItem
                            | undefined;
                          const hasEnd = Boolean(row?.endTime);
                          if ((idx > 0 || hasEnd) && !val) {
                            throw new Error('Select From time');
                          }
                        },
                      }),
                    ]}
                    style={{ marginBottom: 0 }}
                  >
                    <TimePicker
                      use12Hours
                      format="hh:mm A"
                      minuteStep={5}
                      style={{ width: '100%' }}
                      placeholder="From time"
                    />
                  </Form.Item>

                  <span
                    style={{
                      marginTop: 36,
                      color: '#6f7685',
                      fontWeight: 600,
                      userSelect: 'none',
                    }}
                  >
                    –
                  </span>

                  <Form.Item
                    name={[field.name, 'endTime']}
                    label="To time"
                    dependencies={[['customShifts', field.name, 'startTime']]}
                    rules={[
                      ({ getFieldValue }) => ({
                        validator: async (_, val) => {
                          const row = getFieldValue(['customShifts', field.name]) as
                            | EmployeeCustomShiftFormItem
                            | undefined;
                          const start = row?.startTime;
                          if ((idx > 0 || start) && !val) {
                            throw new Error('Select To time');
                          }
                          if (start && val && start.isSame(val, 'minute')) {
                            throw new Error('From and To time cannot be the same');
                          }
                        },
                      }),
                    ]}
                    style={{ marginBottom: 0 }}
                  >
                    <TimePicker
                      use12Hours
                      format="hh:mm A"
                      minuteStep={5}
                      style={{ width: '100%' }}
                      placeholder="To time"
                    />
                  </Form.Item>

                  {fields.length > 1 ? (
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => remove(field.name)}
                      aria-label={`Remove shift ${idx + 1}`}
                      style={{ marginTop: 30 }}
                    />
                  ) : (
                    <div style={{ width: 32 }} />
                  )}
                </div>
              ))}

              {fields.length < 3 && (
                <div>
                  <Button
                    type="dashed"
                    icon={<PlusOutlined />}
                    onClick={() => add({ startTime: null, endTime: null })}
                  >
                    Add Shift Time ({fields.length}/3)
                  </Button>
                </div>
              )}
            </div>
          )}
        </Form.List>
      </div>

      <div className="emp-form-grid emp-form-grid--2">
        <Form.Item
          name="overtimeEligible"
          label={<FieldLabel label="Overtime eligible" tier="required" />}
          rules={[{ required: true, message: 'Select overtime eligibility' }]}
        >
          <YesNoSegmented />
        </Form.Item>

        <Form.Item
          name="lateDeductionApplies"
          label={<FieldLabel label="Late deduction applies" tier="optional" />}
        >
          <YesNoSegmented />
        </Form.Item>
      </div>
    </div>
  );
};
