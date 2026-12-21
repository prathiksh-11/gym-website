import { Alert, Form, InputNumber, Segmented, Select } from 'antd';
import type { FormInstance } from 'antd';
import {
  COMMISSION_METHOD_OPTIONS,
  COMMISSION_TRAINER_TYPE_OPTIONS,
} from '@/constants';
import type { EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface CommissionStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
}

export const CommissionStep = ({ form }: CommissionStepProps) => {
  const employeeType = Form.useWatch('employeeType', form);
  const employmentType = Form.useWatch('employmentType', form);
  const commissionMethod = Form.useWatch(
    ['trainerCommission', 'commissionMethod'],
    form,
  );
  const monthlyTargetType =
    Form.useWatch(['trainerCommission', 'monthlyTargetType'], form) ?? 'amount';
  const targetIncentiveType =
    Form.useWatch(['trainerCommission', 'targetIncentiveType'], form) ?? 'amount';

  const isPtTrainer = employeeType === 'pt_trainer';
  const isFreelance = employmentType === 'freelance';
  const hasMethod = Boolean(commissionMethod);

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Trainer Commission & Targets</h3>
        <p>Shown for PT Trainer and General Trainer roles.</p>
      </div>

      {isPtTrainer && !commissionMethod && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: '1rem' }}
          message="If Commission method is left empty for a PT Trainer, the default rule (40% of package price) is applied automatically."
        />
      )}

      <div className="emp-form-grid emp-form-grid--2">
        <Form.Item
          name={['trainerCommission', 'trainerCategory']}
          label={<FieldLabel label="Trainer type" tier="required" />}
          rules={[{ required: true, message: 'Trainer type is required' }]}
        >
          <Select
            options={COMMISSION_TRAINER_TYPE_OPTIONS}
            placeholder="Select trainer type"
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

        <Form.Item
          name={['trainerCommission', 'commissionMethod']}
          label={
            <FieldLabel
              label="Commission method"
              tier={isPtTrainer ? 'optional' : 'optional'}
            />
          }
          extra={
            isPtTrainer
              ? 'Required if overriding; leave empty to use default 40% rule'
              : 'Optional for General Trainer'
          }
        >
          <Select
            allowClear
            options={COMMISSION_METHOD_OPTIONS}
            placeholder="Use default (40%) or choose method"
            onChange={(val) => {
              if (!val) {
                form.setFieldValue(['trainerCommission', 'commissionValue'], undefined);
              }
            }}
          />
        </Form.Item>

        {hasMethod && (
          <Form.Item
            name={['trainerCommission', 'commissionValue']}
            label={
              <FieldLabel
                label={
                  commissionMethod === 'percentage_of_package'
                    ? 'Commission percentage (%)'
                    : 'Fixed pay per session (₹)'
                }
                tier="required"
              />
            }
            rules={[
              { required: true, message: 'Commission value is required' },
              {
                validator: async (_, val: number | undefined) => {
                  if (val == null) return;
                  if (commissionMethod === 'percentage_of_package') {
                    if (val < 0 || val > 100) {
                      throw new Error('Percentage must be between 0 and 100');
                    }
                  } else if (val < 0) {
                    throw new Error('Amount must be 0 or greater');
                  }
                },
              },
            ]}
          >
            <InputNumber
              min={0}
              max={commissionMethod === 'percentage_of_package' ? 100 : undefined}
              style={{ width: '100%' }}
              prefix={commissionMethod === 'fixed_per_session' ? '₹' : undefined}
              suffix={commissionMethod === 'percentage_of_package' ? '%' : undefined}
              placeholder={
                commissionMethod === 'percentage_of_package' ? 'e.g. 40' : 'e.g. 400'
              }
            />
          </Form.Item>
        )}

        <Form.Item
          name={['trainerCommission', 'perSessionPay']}
          label={
            <FieldLabel
              label="Per-session pay (₹)"
              tier={isFreelance ? 'required' : 'optional'}
            />
          }
          extra={
            isFreelance
              ? 'Required for Freelance employment type'
              : 'Optional fixed per-session rate'
          }
          rules={
            isFreelance
              ? [
                  {
                    required: true,
                    message: 'Per-session pay is required for Freelance trainers',
                  },
                  {
                    validator: async (_, val: number | undefined) => {
                      if (val != null && Number(val) <= 0) {
                        throw new Error('Per-session pay must be greater than 0');
                      }
                    },
                  },
                ]
              : []
          }
        >
          <InputNumber
            min={0}
            style={{ width: '100%' }}
            prefix="₹"
            placeholder="e.g. 500"
          />
        </Form.Item>
      </div>

      {/* Monthly Target & Target Incentive */}
      <div className="emp-section-card">
        <div className="emp-section-card__head">
          <FieldLabel label="Monthly target & target incentive" tier="optional" />
        </div>

        <div className="emp-form-grid emp-form-grid--2">
          <Form.Item
            name={['trainerCommission', 'monthlyTargetType']}
            label="Target metric"
          >
            <Segmented
              shape="round"
              className="emp-segmented"
              options={[
                { label: 'Revenue amount (₹)', value: 'amount' },
                { label: 'Session count', value: 'sessions' },
              ]}
            />
          </Form.Item>

          <Form.Item
            name={['trainerCommission', 'monthlyTargetValue']}
            label={
              monthlyTargetType === 'sessions'
                ? 'Monthly target (sessions)'
                : 'Monthly target (₹)'
            }
          >
            <InputNumber
              min={0}
              style={{ width: '100%' }}
              prefix={monthlyTargetType === 'amount' ? '₹' : undefined}
              placeholder={monthlyTargetType === 'sessions' ? 'e.g. 60' : 'e.g. 80000'}
            />
          </Form.Item>

          <Form.Item
            name={['trainerCommission', 'targetIncentiveType']}
            label="Incentive type"
          >
            <Segmented
              shape="round"
              className="emp-segmented"
              options={[
                { label: 'Flat amount (₹)', value: 'amount' },
                { label: 'Percentage (%)', value: 'percentage' },
              ]}
            />
          </Form.Item>

          <Form.Item
            name={['trainerCommission', 'targetIncentiveValue']}
            label={
              targetIncentiveType === 'percentage'
                ? 'Target incentive (%)'
                : 'Target incentive (₹)'
            }
            rules={[
              {
                validator: async (_, val: number | undefined) => {
                  if (val == null) return;
                  if (targetIncentiveType === 'percentage' && (val < 0 || val > 100)) {
                    throw new Error('Incentive percentage must be 0–100');
                  }
                },
              },
            ]}
          >
            <InputNumber
              min={0}
              max={targetIncentiveType === 'percentage' ? 100 : undefined}
              style={{ width: '100%' }}
              prefix={targetIncentiveType === 'amount' ? '₹' : undefined}
              suffix={targetIncentiveType === 'percentage' ? '%' : undefined}
              placeholder={targetIncentiveType === 'percentage' ? 'e.g. 5' : 'e.g. 5000'}
            />
          </Form.Item>
        </div>
      </div>
    </div>
  );
};
