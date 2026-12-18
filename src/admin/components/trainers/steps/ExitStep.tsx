import { Alert, Checkbox, DatePicker, Form, Input, Segmented, Select } from 'antd';
import type { FormInstance } from 'antd';
import { EXIT_REASON_OPTIONS } from '@/constants';
import type { EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface ExitStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
  employeeName?: string;
}

export const ExitStep = ({ form, employeeName }: ExitStepProps) => {
  const noticeDate = Form.useWatch(['exit', 'noticeDate'], form);

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Initiate Exit{employeeName ? ` — ${employeeName}` : ''}</h3>
        <p>
          Record notice period, last working day, clearance checklist, and transition status
          to On notice or Inactive.
        </p>
      </div>

      <Alert
        type="warning"
        showIcon
        style={{ marginBottom: '1rem' }}
        message="Setting status to Inactive immediately disables portal/mobile access for this employee."
      />

      <div className="emp-form-grid emp-form-grid--2">
        <Form.Item
          name={['exit', 'noticeDate']}
          label={<FieldLabel label="Notice / resignation date" tier="required" />}
          rules={[{ required: true, message: 'Notice date is required' }]}
        >
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>

        <Form.Item
          name={['exit', 'lastWorkingDate']}
          label={<FieldLabel label="Last working date (LWD)" tier="required" />}
          rules={[
            { required: true, message: 'Last working date is required' },
            {
              validator: async (_, val) => {
                if (!val || !noticeDate) return;
                if (val.isBefore(noticeDate, 'day')) {
                  throw new Error('Last working date cannot be before notice date');
                }
              },
            },
          ]}
        >
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>

        <Form.Item
          name={['exit', 'exitReason']}
          label={<FieldLabel label="Exit reason" tier="required" />}
          rules={[{ required: true, message: 'Exit reason is required' }]}
        >
          <Select options={EXIT_REASON_OPTIONS} placeholder="Select exit reason" />
        </Form.Item>

        <Form.Item
          name={['exit', 'targetStatus']}
          label={<FieldLabel label="Employment status" tier="required" />}
          rules={[{ required: true, message: 'Select target employment status' }]}
        >
          <Segmented
            shape="round"
            className="emp-segmented"
            options={[
              { label: 'On notice', value: 'on_notice' },
              { label: 'Inactive (Exited)', value: 'inactive' },
            ]}
          />
        </Form.Item>
      </div>

      <div className="emp-section-card">
        <div className="emp-section-card__head">
          <FieldLabel label="Exit clearance checklist" tier="optional" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <Form.Item
            name={['exit', 'clearanceAssetsReturned']}
            valuePropName="checked"
            style={{ marginBottom: 0 }}
          >
            <Checkbox>Gym keys, uniform & equipment returned</Checkbox>
          </Form.Item>
          <Form.Item
            name={['exit', 'clearanceBiometricRevoked']}
            valuePropName="checked"
            style={{ marginBottom: 0 }}
          >
            <Checkbox>Biometric & registered mobile device deactivated</Checkbox>
          </Form.Item>
          <Form.Item
            name={['exit', 'clearanceFnfSettled']}
            valuePropName="checked"
            style={{ marginBottom: 0 }}
          >
            <Checkbox>Full & final settlement reviewed</Checkbox>
          </Form.Item>
        </div>
      </div>

      <Form.Item
        name={['exit', 'remarks']}
        label={<FieldLabel label="Exit remarks / handover notes" tier="optional" />}
      >
        <Input.TextArea rows={3} placeholder="Handover notes, pending dues, or exit comments" />
      </Form.Item>
    </div>
  );
};
