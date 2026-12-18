import { Alert, Form, InputNumber, Select } from 'antd';
import type { FormInstance } from 'antd';
import { LEAVE_POLICY_OPTIONS } from '@/constants';
import type { EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface LeaveStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
}

export const LeaveStep = ({ form }: LeaveStepProps) => {
  const selectedPolicy = Form.useWatch(['leave', 'leavePolicy'], form);
  const policyMeta = LEAVE_POLICY_OPTIONS.find((p) => p.value === selectedPolicy);

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Leave Policy & Opening Balances</h3>
        <p>Assign leave entitlements and optional mid-year opening balances.</p>
      </div>

      <Form.Item
        name={['leave', 'leavePolicy']}
        label={<FieldLabel label="Leave policy" tier="before_payroll" />}
      >
        <Select
          allowClear
          placeholder="Select leave policy"
          options={LEAVE_POLICY_OPTIONS.map((opt) => ({
            value: opt.value,
            label: opt.label,
          }))}
        />
      </Form.Item>

      {policyMeta && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: '1rem' }}
          message={`${policyMeta.label}: ${policyMeta.summary}`}
        />
      )}

      <div className="emp-section-card">
        <div className="emp-section-card__head">
          <FieldLabel label="Opening balance per leave type" tier="optional" />
          <small className="emp-field-help">
            Only needed when starting mid-year
          </small>
        </div>

        <div className="emp-form-grid emp-form-grid--3">
          <Form.Item
            name={['leave', 'openingBalance', 'casual']}
            label="Casual Leave (CL)"
          >
            <InputNumber
              min={0}
              step={0.5}
              style={{ width: '100%' }}
              placeholder="0"
            />
          </Form.Item>
          <Form.Item
            name={['leave', 'openingBalance', 'sick']}
            label="Sick Leave (SL)"
          >
            <InputNumber
              min={0}
              step={0.5}
              style={{ width: '100%' }}
              placeholder="0"
            />
          </Form.Item>
          <Form.Item
            name={['leave', 'openingBalance', 'earned']}
            label="Earned Leave (EL)"
          >
            <InputNumber
              min={0}
              step={0.5}
              style={{ width: '100%' }}
              placeholder="0"
            />
          </Form.Item>
        </div>
      </div>
    </div>
  );
};
