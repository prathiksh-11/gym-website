import { CheckCircleOutlined, LoadingOutlined } from '@ant-design/icons';
import { Form, Input, Radio, Tag } from 'antd';
import type { FormInstance } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { PAYMENT_MODE_OPTIONS } from '@/constants';
import { IFSC_REGEX, lookupBankByIfsc, UPI_REGEX } from '@/utils/payroll';
import type { EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface BankStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
}

export const BankStep = ({ form }: BankStepProps) => {
  const paymentMode = Form.useWatch(['bank', 'paymentMode'], form);
  const ifsc = Form.useWatch(['bank', 'ifsc'], form) ?? '';
  const bankName = Form.useWatch(['bank', 'bankName'], form);

  const [ifscLoading, setIfscLoading] = useState(false);
  const [ifscSource, setIfscSource] = useState<'razorpay' | 'fallback' | null>(null);
  const lastLookedUpRef = useRef('');

  useEffect(() => {
    const normalized = ifsc.trim().toUpperCase();
    if (!IFSC_REGEX.test(normalized)) {
      if (lastLookedUpRef.current) {
        lastLookedUpRef.current = '';
        setIfscSource(null);
      }
      return;
    }
    if (normalized === lastLookedUpRef.current && bankName) {
      return;
    }

    const controller = new AbortController();
    setIfscLoading(true);
    lookupBankByIfsc(normalized, controller.signal)
      .then((res) => {
        lastLookedUpRef.current = normalized;
        if (res) {
          form.setFieldValue(['bank', 'bankName'], res.bankName);
          form.setFieldValue(['bank', 'bankBranch'], res.bankBranch);
          setIfscSource(res.source);
        } else {
          setIfscSource(null);
        }
      })
      .catch((err) => {
        if (!(err instanceof DOMException && err.name === 'AbortError')) {
          setIfscSource(null);
        }
      })
      .finally(() => {
        setIfscLoading(false);
      });

    return () => controller.abort();
  }, [ifsc, bankName, form]);

  const isBankTransfer = paymentMode === 'bank_transfer';
  const isUpi = paymentMode === 'upi';

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Bank & Payment</h3>
        <p>Payout method and bank / UPI verification for salary disbursement.</p>
      </div>

      <Form.Item
        name={['bank', 'paymentMode']}
        label={<FieldLabel label="Payment mode" tier="before_payroll" />}
      >
        <Radio.Group optionType="button" buttonStyle="solid">
          {PAYMENT_MODE_OPTIONS.map((opt) => (
            <Radio.Button key={opt.value} value={opt.value}>
              {opt.label}
            </Radio.Button>
          ))}
        </Radio.Group>
      </Form.Item>

      {isBankTransfer && (
        <div className="emp-section-card">
          <div className="emp-section-card__head">
            <FieldLabel label="Bank account details" tier="required" />
            {ifscLoading && (
              <Tag icon={<LoadingOutlined />} color="processing">
                Looking up IFSC...
              </Tag>
            )}
            {!ifscLoading && ifscSource && (
              <Tag icon={<CheckCircleOutlined />} color="success">
                {ifscSource === 'razorpay' ? 'Verified via IFSC' : 'Bank detected'}
              </Tag>
            )}
          </div>

          <div className="emp-form-grid emp-form-grid--2">
            <Form.Item
              name={['bank', 'accountHolderName']}
              label={<FieldLabel label="Account holder name" tier="required" />}
              rules={[
                {
                  required: true,
                  whitespace: true,
                  message: 'Account holder name is required',
                },
              ]}
            >
              <Input placeholder="As per bank passbook" />
            </Form.Item>

            <Form.Item
              name={['bank', 'ifsc']}
              label={<FieldLabel label="IFSC" tier="required" />}
              extra="11 characters, format AAAA0XXXXXX"
              rules={[
                { required: true, message: 'IFSC is required' },
                {
                  validator: async (_, val: string) => {
                    if (!val) return;
                    if (!IFSC_REGEX.test(val.trim().toUpperCase())) {
                      throw new Error('IFSC must match format AAAA0XXXXXX (11 chars)');
                    }
                  },
                },
              ]}
            >
              <Input
                maxLength={11}
                placeholder="e.g. HDFC0001234"
                onChange={(e) => {
                  const upper = e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 11);
                  form.setFieldValue(['bank', 'ifsc'], upper);
                }}
              />
            </Form.Item>

            <Form.Item
              name={['bank', 'accountNumber']}
              label={<FieldLabel label="Account number" tier="required" />}
              rules={[
                { required: true, message: 'Account number is required' },
                {
                  pattern: /^\d{6,20}$/,
                  message: 'Account number must be digits only (6–20 digits)',
                },
              ]}
            >
              <Input
                maxLength={20}
                placeholder="Numbers only"
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 20);
                  form.setFieldValue(['bank', 'accountNumber'], digits);
                }}
              />
            </Form.Item>

            <Form.Item
              name={['bank', 'confirmAccountNumber']}
              label={<FieldLabel label="Confirm account number" tier="required" />}
              dependencies={[['bank', 'accountNumber']]}
              rules={[
                { required: true, message: 'Re-enter account number to confirm' },
                ({ getFieldValue }) => ({
                  validator: async (_, val: string) => {
                    const original = getFieldValue(['bank', 'accountNumber']) as string | undefined;
                    if (!val || original === val) return;
                    throw new Error('Account numbers do not match');
                  },
                }),
              ]}
            >
              <Input
                maxLength={20}
                placeholder="Re-enter account number"
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 20);
                  form.setFieldValue(['bank', 'confirmAccountNumber'], digits);
                }}
              />
            </Form.Item>

            <Form.Item
              name={['bank', 'bankName']}
              label={<FieldLabel label="Bank name" tier="auto" />}
            >
              <Input disabled placeholder="Auto-filled from IFSC" />
            </Form.Item>

            <Form.Item
              name={['bank', 'bankBranch']}
              label={<FieldLabel label="Bank branch" tier="auto" />}
            >
              <Input disabled placeholder="Auto-filled from IFSC" />
            </Form.Item>
          </div>
        </div>
      )}

      {isUpi && (
        <div className="emp-section-card">
          <Form.Item
            name={['bank', 'upiId']}
            label={<FieldLabel label="UPI ID" tier="required" />}
            extra="Format: name@bank (e.g. rahul@okicici)"
            rules={[
              { required: true, message: 'UPI ID is required' },
              {
                validator: async (_, val: string) => {
                  if (!val) return;
                  if (!UPI_REGEX.test(val.trim())) {
                    throw new Error('Enter a valid UPI ID (e.g. name@bank)');
                  }
                },
              },
            ]}
          >
            <Input placeholder="name@bank" />
          </Form.Item>
        </div>
      )}
    </div>
  );
};
