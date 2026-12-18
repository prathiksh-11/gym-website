import { Alert, DatePicker, Form, Input, InputNumber, Select } from 'antd';
import type { FormInstance } from 'antd';
import { useMemo } from 'react';
import { SALARY_TEMPLATES, SALARY_TYPE_OPTIONS } from '@/constants';
import type { SalaryTemplateId } from '@/types';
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
  const salaryType = Form.useWatch(['salary', 'salaryType'], form);
  const salaryTemplate = Form.useWatch(['salary', 'salaryTemplate'], form);
  const grossAmount = Form.useWatch(['salary', 'grossAmount'], form);
  const basic = Form.useWatch(['salary', 'basic'], form);
  const hra = Form.useWatch(['salary', 'hra'], form);
  const conveyance = Form.useWatch(['salary', 'conveyance'], form);
  const pfApplicable = Form.useWatch(['statutory', 'pfApplicable'], form);
  const pfWageBasis = Form.useWatch(['statutory', 'pfWageBasis'], form);
  const esiApplicable = Form.useWatch(['statutory', 'esiApplicable'], form);

  const summary = useMemo(
    () =>
      calculateSalarySummary({
        salaryType,
        grossAmount,
        basic,
        hra,
        conveyance,
        pfApplicable,
        pfWageBasis,
        esiApplicable,
      }),
    [
      salaryType,
      grossAmount,
      basic,
      hra,
      conveyance,
      pfApplicable,
      pfWageBasis,
      esiApplicable,
    ],
  );

  const salaryRevised = useMemo(() => {
    if (!isEditing || !initialSalarySnapshot) return false;
    const currentSnapshot = buildSalarySnapshot({
      salaryType,
      salaryTemplate,
      grossAmount,
      basic,
      hra,
      conveyance,
    });
    return currentSnapshot !== initialSalarySnapshot;
  }, [
    isEditing,
    initialSalarySnapshot,
    salaryType,
    salaryTemplate,
    grossAmount,
    basic,
    hra,
    conveyance,
  ]);

  const recalcFromTemplate = (
    nextGross: number | undefined,
    nextTemplate: SalaryTemplateId | undefined,
  ) => {
    const gross = Number(nextGross) || 0;
    const templateId = nextTemplate ?? 'standard';
    const split = applySalaryTemplate(gross, templateId);
    form.setFieldValue(['salary', 'basic'], split.basic);
    form.setFieldValue(['salary', 'hra'], split.hra);
    form.setFieldValue(['salary', 'conveyance'], split.conveyance);
  };

  const grossLabel =
    salaryType === 'daily'
      ? 'Daily rate (₹)'
      : salaryType === 'hourly'
        ? 'Hourly rate (₹)'
        : 'Monthly gross (₹)';

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Salary & CTC</h3>
        <p>Visible only to Super Admin and Admin. Special allowance balances automatically to gross.</p>
      </div>

      <div className="emp-form-grid emp-form-grid--3">
        <Form.Item
          name={['salary', 'salaryType']}
          label={<FieldLabel label="Salary type" tier="before_payroll" />}
        >
          <Select
            allowClear
            options={SALARY_TYPE_OPTIONS}
            placeholder="Select salary type"
          />
        </Form.Item>

        <Form.Item
          name={['salary', 'salaryTemplate']}
          label={<FieldLabel label="Salary template" tier="before_payroll" />}
        >
          <Select
            allowClear
            options={SALARY_TEMPLATES.map((t) => ({
              value: t.value,
              label: t.label,
            }))}
            placeholder="Select template"
            onChange={(tpl: SalaryTemplateId | undefined) => {
              if (tpl) {
                recalcFromTemplate(grossAmount, tpl);
              }
            }}
          />
        </Form.Item>

        <Form.Item
          name={['salary', 'grossAmount']}
          label={<FieldLabel label={grossLabel} tier="before_payroll" />}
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
              const numeric = val == null ? 0 : Number(val);
              const activeTpl =
                (form.getFieldValue(['salary', 'salaryTemplate']) as
                  | SalaryTemplateId
                  | undefined) ?? 'standard';
              if (activeTpl !== 'custom') {
                recalcFromTemplate(numeric, activeTpl);
              }
            }}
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
                Editable components; Special allowance balances to {formatCurrency(summary.enteredGross)}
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
              onChange={() => form.setFieldValue(['salary', 'salaryTemplate'], 'custom')}
            />
          </Form.Item>

          <Form.Item name={['salary', 'hra']} label="HRA">
            <InputNumber
              min={0}
              style={{ width: '100%' }}
              prefix="₹"
              placeholder="0"
              onChange={() => form.setFieldValue(['salary', 'salaryTemplate'], 'custom')}
            />
          </Form.Item>

          <Form.Item name={['salary', 'conveyance']} label="Conveyance / Other">
            <InputNumber
              min={0}
              style={{ width: '100%' }}
              prefix="₹"
              placeholder="0"
              onChange={() => form.setFieldValue(['salary', 'salaryTemplate'], 'custom')}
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

      {/* Read-only CTC & Rates Summary */}
      <div className="emp-ctc-card">
        <div className="emp-ctc-card__head">
          <strong>Auto-calculated Compensation Summary</strong>
          <span>Read-only · 26 working days / 8 hrs per day</span>
        </div>
        <div className="emp-ctc-grid">
          <div className="emp-ctc-item">
            <span>Monthly gross</span>
            <strong>{formatCurrency(summary.monthlyGross)}</strong>
          </div>
          <div className="emp-ctc-item">
            <span>Per-day rate</span>
            <strong>{formatCurrency(summary.perDayRate)}</strong>
          </div>
          <div className="emp-ctc-item">
            <span>Per-hour rate</span>
            <strong>{formatCurrency(summary.perHourRate)}</strong>
          </div>
          <div className="emp-ctc-item">
            <span>Employer PF (12%)</span>
            <strong>{formatCurrency(summary.employerPf)}</strong>
          </div>
          <div className="emp-ctc-item">
            <span>Employer ESI (3.25%)</span>
            <strong>{formatCurrency(summary.employerEsi)}</strong>
          </div>
          <div className="emp-ctc-item emp-ctc-item--highlight">
            <span>Monthly CTC</span>
            <strong>{formatCurrency(summary.monthlyCtc)}</strong>
            <small>{formatCurrency(summary.annualCtc)} / yr</small>
          </div>
        </div>
      </div>
    </div>
  );
};
