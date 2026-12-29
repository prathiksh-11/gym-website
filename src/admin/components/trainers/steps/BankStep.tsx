import { CheckCircle2Icon, Loader2Icon } from 'lucide-react';
import { Form, Input, Tag } from 'antd';
import type { FormInstance } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { IFSC_REGEX, lookupBankByIfsc } from '@/utils/payroll';
import type { EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface BankStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
}

export const BankStep = ({ form }: BankStepProps) => {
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
          if (!form.getFieldValue(['bank', 'bankName'])) {
            form.setFieldValue(['bank', 'bankName'], res.bankName);
          }
          if (!form.getFieldValue(['bank', 'bankBranch'])) {
            form.setFieldValue(['bank', 'bankBranch'], res.bankBranch);
          }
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

  const hasAnyBankDetail = (getFieldValue: FormInstance['getFieldValue']) => {
    const bank = getFieldValue('bank') as EmployeeStepperFormValues['bank'] | undefined;
    return Boolean(
      bank?.accountHolderName?.trim() ||
        bank?.ifsc?.trim() ||
        bank?.accountNumber?.trim() ||
        bank?.confirmAccountNumber?.trim(),
    );
  };

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Bank & Payment</h3>
        <p>Bank transfer details for salary disbursement.</p>
      </div>

      <div className="emp-section-card">
        <div className="emp-section-card__head">
          <FieldLabel label="Bank account details" tier="before_payroll" />
          {ifscLoading && (
            <Tag icon={<Loader2Icon className="admin-icon admin-icon--spin" />} color="processing">
              Looking up IFSC...
            </Tag>
          )}
          {!ifscLoading && ifscSource && (
            <Tag icon={<CheckCircle2Icon className="admin-icon" />} color="success">
              {ifscSource === 'razorpay' ? 'Verified via IFSC' : 'Bank detected'}
            </Tag>
          )}
        </div>

        <div className="emp-form-grid emp-form-grid--2">
          <Form.Item
            name={['bank', 'accountHolderName']}
            label={<FieldLabel label="Account holder name" tier="before_payroll" />}
            dependencies={[
              ['bank', 'ifsc'],
              ['bank', 'accountNumber'],
            ]}
            rules={[
              ({ getFieldValue }) => ({
                validator: async (_, val: string) => {
                  if (hasAnyBankDetail(getFieldValue) && !val?.trim()) {
                    throw new Error('Account holder name is required');
                  }
                },
              }),
            ]}
          >
            <Input placeholder="As per bank passbook" />
          </Form.Item>

          <Form.Item
            name={['bank', 'ifsc']}
            label={<FieldLabel label="IFSC" tier="before_payroll" />}
            extra="11 characters, format AAAA0XXXXXX"
            dependencies={[
              ['bank', 'accountHolderName'],
              ['bank', 'accountNumber'],
            ]}
            rules={[
              ({ getFieldValue }) => ({
                validator: async (_, val: string) => {
                  const trimmed = val?.trim().toUpperCase() ?? '';
                  if (!trimmed) {
                    if (hasAnyBankDetail(getFieldValue)) {
                      throw new Error('IFSC is required');
                    }
                    return;
                  }
                  if (!IFSC_REGEX.test(trimmed)) {
                    throw new Error('IFSC must match format AAAA0XXXXXX (11 chars)');
                  }
                },
              }),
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
            label={<FieldLabel label="Account number" tier="before_payroll" />}
            dependencies={[
              ['bank', 'accountHolderName'],
              ['bank', 'ifsc'],
            ]}
            rules={[
              ({ getFieldValue }) => ({
                validator: async (_, val: string) => {
                  const trimmed = val?.trim() ?? '';
                  if (!trimmed) {
                    if (hasAnyBankDetail(getFieldValue)) {
                      throw new Error('Account number is required');
                    }
                    return;
                  }
                  if (!/^\d{6,20}$/.test(trimmed)) {
                    throw new Error('Account number must be digits only (6–20 digits)');
                  }
                },
              }),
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
            label={<FieldLabel label="Confirm account number" tier="before_payroll" />}
            dependencies={[['bank', 'accountNumber']]}
            rules={[
              ({ getFieldValue }) => ({
                validator: async (_, val: string) => {
                  const original = (getFieldValue(['bank', 'accountNumber']) as string | undefined)?.trim() ?? '';
                  const confirmed = val?.trim() ?? '';
                  if (!original && !confirmed) return;
                  if (!confirmed) {
                    throw new Error('Re-enter account number to confirm');
                  }
                  if (original !== confirmed) {
                    throw new Error('Account numbers do not match');
                  }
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
            label={<FieldLabel label="Bank name" tier="optional" />}
          >
            <Input placeholder="Enter bank name" />
          </Form.Item>

          <Form.Item
            name={['bank', 'bankBranch']}
            label={<FieldLabel label="Bank branch" tier="optional" />}
          >
            <Input placeholder="Enter bank branch" />
          </Form.Item>
        </div>
      </div>
    </div>
  );
};
