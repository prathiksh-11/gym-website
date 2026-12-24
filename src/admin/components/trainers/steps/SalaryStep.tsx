import { Alert, DatePicker, Form, Input, InputNumber } from 'antd';
import type { FormInstance } from 'antd';
import { useMemo, useState } from 'react';
import { formatCurrency } from '@/utils/format';
import {
  applySalaryTemplate,
  buildSalarySnapshot,
  calculateSalarySummary,
} from '@/utils/payroll';
import type { EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface SalaryStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
  isEditing: boolean;
  initialSalarySnapshot?: string;
}

export const SalaryStep = ({
  form,
  isEditing,
  initialSalarySnapshot,
}: SalaryStepProps) => {
  const dateOfJoining = Form.useWatch('dateOfJoining', form);
  const grossAmount = Form.useWatch(['salary', 'grossAmount'], form);
  const basic = Form.useWatch(['salary', 'basic'], form);
  const hra = Form.useWatch(['salary', 'hra'], form);
  const conveyance = Form.useWatch(['salary', 'conveyance'], form);
  const [manualSplit, setManualSplit] = useState(false);

  const summary = useMemo(
    () =>
      calculateSalarySummary({
        grossAmount,
        basic,
        hra,
        conveyance,
      }),
    [grossAmount, basic, hra, conveyance],
  );

  const salaryRevised = useMemo(() => {
    if (!isEditing || !initialSalarySnapshot) return false;
    const currentSnapshot = buildSalarySnapshot({
      grossAmount,
      basic,
      hra,
      conveyance,
    });
    return currentSnapshot !== initialSalarySnapshot;
  }, [
    isEditing,
    initialSalarySnapshot,
    grossAmount,
    basic,
    hra,
    conveyance,
  ]);

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Salary & CTC</h3>
        <p>Visible only to Super Admin and Admin. Special allowance balances automatically to gross.</p>
      </div>

      <div className="emp-form-grid emp-form-grid--2">
        <Form.Item
          name={['salary', 'grossAmount']}
          label={<FieldLabel label="Monthly gross (₹)" tier="before_payroll" />}
          rules={[
            {
              validator: async (_, val: number | undefined) => {
                if (val == null) return;
                if (Number(val) <= 0) {
                  throw new Error('Amount must be greater than 0');
                }
              },
            },
          ]}
        >
          <InputNumber
            min={0}
            style={{ width: '100%' }}
            prefix="₹"
            placeholder="Enter amount > 0"
            onChange={(val) => {
              if (!manualSplit) {
                const numeric = val == null ? 0 : Number(val);
                const split = applySalaryTemplate(numeric, 'consolidated');
                form.setFieldValue(['salary', 'basic'], split.basic);
                form.setFieldValue(['salary', 'hra'], split.hra);
                form.setFieldValue(['salary', 'conveyance'], split.conveyance);
              }
            }}
          />
        </Form.Item>

        <Form.Item
          name={['trainerCommission', 'ptCommissionPercentage']}
          label={<FieldLabel label="PT commission percentage (%)" tier="optional" />}
          extra="Percentage earned on PT packages (0–100%)"
          rules={[
            {
              validator: async (_, val: number | undefined) => {
                if (val == null) return;
                if (val < 0 || val > 100) {
                  throw new Error('PT commission percentage must be between 0 and 100');
                }
              },
            },
          ]}
        >
          <InputNumber
            min={0}
            max={100}
            precision={2}
            style={{ width: '100%' }}
            suffix="%"
            placeholder="e.g. 40"
          />
        </Form.Item>
      </div>

      {/* Component Split */}
      <div className="emp-section-card">
        <div className="emp-section-card__head">
          <FieldLabel
            label="Component split"
            tier="auto"
            hint={
              <span className="emp-field-help">
                Defaults full gross to Basic (no HRA/other split); Special allowance balances to {formatCurrency(summary.enteredGross)} if you add allowances manually
              </span>
            }
          />
        </div>

        {summary.isSplitOverflow && (
          <Alert
            type="error"
            showIcon
            style={{ marginBottom: '0.75rem' }}
            message="Basic + HRA + Conveyance exceeds the gross amount. Reduce component amounts so Special allowance is not negative."
          />
        )}

        <div className="emp-form-grid emp-form-grid--4">
          <Form.Item
            name={['salary', 'basic']}
            label="Basic"
            rules={[
              {
                validator: async (_, val: number | undefined) => {
                  if (val == null || grossAmount == null) return;
                  const fixed =
                    (Number(val) || 0) +
                    (Number(hra) || 0) +
                    (Number(conveyance) || 0);
                  if (fixed > Number(grossAmount)) {
                    throw new Error('Components exceed gross');
                  }
                },
              },
            ]}
          >
            <InputNumber
              min={0}
              style={{ width: '100%' }}
              prefix="₹"
              placeholder="0"
              onChange={() => setManualSplit(true)}
            />
          </Form.Item>

          <Form.Item name={['salary', 'hra']} label="HRA">
            <InputNumber
              min={0}
              style={{ width: '100%' }}
              prefix="₹"
              placeholder="0"
              onChange={() => setManualSplit(true)}
            />
          </Form.Item>

          <Form.Item name={['salary', 'conveyance']} label="Conveyance / Other">
            <InputNumber
              min={0}
              style={{ width: '100%' }}
              prefix="₹"
              placeholder="0"
              onChange={() => setManualSplit(true)}
            />
          </Form.Item>

          <Form.Item label={<FieldLabel label="Special allowance" tier="auto" />}>
            <InputNumber
              disabled
              value={summary.specialAllowance}
              style={{ width: '100%' }}
              prefix="₹"
            />
          </Form.Item>
        </div>
      </div>

      <div className="emp-form-grid emp-form-grid--2">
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

        {salaryRevised && (
          <Form.Item
            name={['salary', 'revisionReason']}
            label={<FieldLabel label="Revision reason" tier="required" />}
            rules={[
              {
                required: true,
                whitespace: true,
                message: 'Revision reason is required when modifying salary',
              },
            ]}
          >
            <Input placeholder="e.g. Annual appraisal, role promotion" />
          </Form.Item>
        )}
      </div>
    </div>
  );
};
