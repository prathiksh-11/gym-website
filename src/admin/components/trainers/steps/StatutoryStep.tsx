import { EditOutlined, LockOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  Radio,
  Select,
  Tag,
} from 'antd';
import type { FormInstance } from 'antd';
import { useMemo, useState } from 'react';
import { PF_WAGE_BASIS_OPTIONS, TAX_REGIME_OPTIONS } from '@/constants';
import type { Branch } from '@/types';
import { formatCurrency } from '@/utils/format';
import {
  AADHAAR_12_REGEX,
  ESI_GROSS_THRESHOLD,
  PAN_REGEX,
  UAN_12_REGEX,
  calculateSalarySummary,
  inferStateFromBranch,
  maskAadhaar,
} from '@/utils/payroll';
import type { EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface StatutoryStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
  branches: Branch[];
  storedMaskedAadhaar?: string;
}

export const StatutoryStep = ({
  form,
  branches,
  storedMaskedAadhaar,
}: StatutoryStepProps) => {
  const dateOfJoining = Form.useWatch('dateOfJoining', form);
  const primaryBranchId = Form.useWatch('primaryBranchId', form);
  const salaryType = Form.useWatch(['salary', 'salaryType'], form);
  const grossAmount = Form.useWatch(['salary', 'grossAmount'], form);
  const pfApplicable = Form.useWatch(['statutory', 'pfApplicable'], form) ?? false;
  const newToPf = Form.useWatch(['statutory', 'newToPf'], form) ?? false;
  const esiApplicable = Form.useWatch(['statutory', 'esiApplicable'], form) ?? false;
  const aadhaarValue = Form.useWatch(['statutory', 'aadhaar'], form) ?? '';

  const [editingAadhaar, setEditingAadhaar] = useState(!storedMaskedAadhaar);

  const primaryBranch = useMemo(
    () => branches.find((b) => String(b.id) === String(primaryBranchId)) ?? null,
    [branches, primaryBranchId],
  );
  const ptState = useMemo(
    () => inferStateFromBranch(primaryBranch),
    [primaryBranch],
  );

  const monthlyGross = useMemo(
    () =>
      calculateSalarySummary({
        salaryType,
        grossAmount,
      }).monthlyGross,
    [salaryType, grossAmount],
  );

  const suggestEsi = monthlyGross > 0 && monthlyGross <= ESI_GROSS_THRESHOLD;
  const aadhaarDisplayMasked = useMemo(() => {
    if (aadhaarValue && AADHAAR_12_REGEX.test(aadhaarValue)) {
      return maskAadhaar(aadhaarValue);
    }
    return storedMaskedAadhaar || '';
  }, [aadhaarValue, storedMaskedAadhaar]);

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Statutory & Tax Compliance</h3>
        <p>PAN, masked Aadhaar, EPF, ESI, Professional Tax, and Income Tax regime.</p>
      </div>

      <div className="emp-form-grid emp-form-grid--2">
        <Form.Item
          name={['statutory', 'pan']}
          label={<FieldLabel label="PAN" tier="before_payroll" />}
          extra="Required before payroll if TDS is in scope (Format: ABCDE1234F)"
          rules={[
            {
              validator: async (_, val: string) => {
                if (!val) return;
                if (!PAN_REGEX.test(val.trim().toUpperCase())) {
                  throw new Error('PAN must match format ABCDE1234F');
                }
              },
            },
          ]}
        >
          <Input
            maxLength={10}
            placeholder="ABCDE1234F"
            onChange={(e) => {
              const upper = e.target.value
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, '')
                .slice(0, 10);
              form.setFieldValue(['statutory', 'pan'], upper);
            }}
          />
        </Form.Item>

        <div>
          {!editingAadhaar && storedMaskedAadhaar ? (
            <Form.Item
              label={
                <FieldLabel
                  label="Aadhaar"
                  tier="optional"
                  hint={
                    <Tag icon={<LockOutlined />} color="default">
                      {storedMaskedAadhaar}
                    </Tag>
                  }
                />
              }
              extra="12 digits · Stored encrypted and shown masked (XXXX-XXXX-1234)"
            >
              <div className="emp-readonly-pill">
                <Tag icon={<LockOutlined />}>{storedMaskedAadhaar}</Tag>
                <Button
                  size="small"
                  type="link"
                  icon={<EditOutlined />}
                  onClick={() => setEditingAadhaar(true)}
                >
                  Update Aadhaar
                </Button>
              </div>
            </Form.Item>
          ) : null}

          <Form.Item
            name={['statutory', 'aadhaar']}
            hidden={!editingAadhaar && Boolean(storedMaskedAadhaar)}
            label={
              <FieldLabel
                label="Aadhaar"
                tier="optional"
                hint={
                  aadhaarDisplayMasked ? (
                    <Tag icon={<LockOutlined />} color="default">
                      {aadhaarDisplayMasked}
                    </Tag>
                  ) : null
                }
              />
            }
            extra="12 digits · Stored encrypted and shown masked (XXXX-XXXX-1234)"
            rules={[
              {
                validator: async (_, val: string) => {
                  if (!val) return;
                  if (!AADHAAR_12_REGEX.test(val.trim())) {
                    throw new Error('Aadhaar must be exactly 12 digits');
                  }
                },
              },
            ]}
          >
            <Input.Password
              maxLength={12}
              placeholder="12-digit Aadhaar number"
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                form.setFieldValue(['statutory', 'aadhaar'], digits);
              }}
            />
          </Form.Item>
        </div>
      </div>

      {/* PF Section */}
      <div className="emp-section-card">
        <div className="emp-section-card__head">
          <Form.Item
            name={['statutory', 'pfApplicable']}
            label={<FieldLabel label="PF applicable" tier="required" />}
            rules={[{ required: true, message: 'Select PF applicability' }]}
            style={{ marginBottom: 0 }}
          >
            <Radio.Group
              optionType="button"
              buttonStyle="solid"
              onChange={(e) => {
                if (e.target.value === true) {
                  if (!form.getFieldValue(['statutory', 'pfJoiningDate']) && dateOfJoining) {
                    form.setFieldValue(['statutory', 'pfJoiningDate'], dateOfJoining);
                  }
                  if (!form.getFieldValue(['statutory', 'pfWageBasis'])) {
                    form.setFieldValue(['statutory', 'pfWageBasis'], 'capped_15000');
                  }
                }
              }}
            >
              <Radio.Button value={true}>Yes</Radio.Button>
              <Radio.Button value={false}>No</Radio.Button>
            </Radio.Group>
          </Form.Item>
        </div>

        {pfApplicable && (
          <>
            <div style={{ marginBottom: '0.75rem' }}>
              <Form.Item
                name={['statutory', 'newToPf']}
                valuePropName="checked"
                style={{ marginBottom: 0 }}
              >
                <Checkbox>
                  New to PF (UAN not yet allotted — can be filled in later)
                </Checkbox>
              </Form.Item>
            </div>

            <div className="emp-form-grid emp-form-grid--3">
              <Form.Item
                name={['statutory', 'uan']}
                label={
                  <FieldLabel
                    label="UAN"
                    tier={newToPf ? 'optional' : 'required'}
                  />
                }
                extra={newToPf ? 'Blank allowed until allotted' : '12-digit Universal Account Number'}
                rules={[
                  {
                    validator: async (_, val: string) => {
                      const clean = (val ?? '').trim();
                      if (!clean) {
                        if (!newToPf) {
                          throw new Error('UAN is required (or mark "New to PF")');
                        }
                        return;
                      }
                      if (!UAN_12_REGEX.test(clean)) {
                        throw new Error('UAN must be 12 digits');
                      }
                    },
                  },
                ]}
              >
                <Input
                  maxLength={12}
                  disabled={Boolean(newToPf)}
                  placeholder="12-digit UAN"
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                    form.setFieldValue(['statutory', 'uan'], digits);
                  }}
                />
              </Form.Item>

              <Form.Item
                name={['statutory', 'pfJoiningDate']}
                label={<FieldLabel label="PF joining date" tier="required" />}
                rules={[{ required: true, message: 'PF joining date is required' }]}
              >
                <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
              </Form.Item>

              <Form.Item
                name={['statutory', 'pfWageBasis']}
                label={<FieldLabel label="PF wage basis" tier="required" />}
                rules={[{ required: true, message: 'PF wage basis is required' }]}
              >
                <Select options={PF_WAGE_BASIS_OPTIONS} />
              </Form.Item>

              <Form.Item
                name={['statutory', 'pfAccountNumber']}
                label={<FieldLabel label="PF account number" tier="optional" />}
              >
                <Input placeholder="Optional PF account no." />
              </Form.Item>

              <Form.Item
                name={['statutory', 'previousUan']}
                label={<FieldLabel label="Previous UAN" tier="optional" />}
                rules={[
                  {
                    validator: async (_, val: string) => {
                      if (!val) return;
                      if (!UAN_12_REGEX.test(val.trim())) {
                        throw new Error('Previous UAN must be 12 digits');
                      }
                    },
                  },
                ]}
              >
                <Input
                  maxLength={12}
                  placeholder="Optional previous UAN"
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                    form.setFieldValue(['statutory', 'previousUan'], digits);
                  }}
                />
              </Form.Item>
            </div>
          </>
        )}
      </div>

      {/* ESI Section */}
      <div className="emp-section-card">
        <div className="emp-section-card__head">
          <Form.Item
            name={['statutory', 'esiApplicable']}
            label={<FieldLabel label="ESI applicable" tier="required" />}
            rules={[{ required: true, message: 'Select ESI applicability' }]}
            style={{ marginBottom: 0 }}
          >
            <Radio.Group
              optionType="button"
              buttonStyle="solid"
              onChange={(e) => {
                if (
                  e.target.value === true &&
                  !form.getFieldValue(['statutory', 'esiJoiningDate']) &&
                  dateOfJoining
                ) {
                  form.setFieldValue(['statutory', 'esiJoiningDate'], dateOfJoining);
                }
              }}
            >
              <Radio.Button value={true}>Yes</Radio.Button>
              <Radio.Button value={false}>No</Radio.Button>
            </Radio.Group>
          </Form.Item>

          {suggestEsi && !esiApplicable && (
            <Alert
              type="info"
              showIcon
              style={{ flex: 1, minWidth: 260 }}
              message={
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span>
                    Gross is {formatCurrency(monthlyGross)} (≤ ₹21,000) — ESI is suggested.
                  </span>
                  <Button
                    size="small"
                    type="primary"
                    onClick={() => {
                      form.setFieldValue(['statutory', 'esiApplicable'], true);
                      if (!form.getFieldValue(['statutory', 'esiJoiningDate']) && dateOfJoining) {
                        form.setFieldValue(['statutory', 'esiJoiningDate'], dateOfJoining);
                      }
                    }}
                  >
                    Apply Yes
                  </Button>
                </div>
              }
            />
          )}
        </div>

        {esiApplicable && (
          <div className="emp-form-grid emp-form-grid--2" style={{ marginTop: '0.75rem' }}>
            <Form.Item
              name={['statutory', 'esiIpNumber']}
              label={<FieldLabel label="ESI IP number" tier="required" />}
              rules={[
                {
                  required: true,
                  whitespace: true,
                  message: 'ESI IP number is required',
                },
              ]}
            >
              <Input placeholder="10 to 17 digit ESI IP number" />
            </Form.Item>

            <Form.Item
              name={['statutory', 'esiJoiningDate']}
              label={<FieldLabel label="ESI joining date" tier="required" />}
              rules={[{ required: true, message: 'ESI joining date is required' }]}
            >
              <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
            </Form.Item>
          </div>
        )}
      </div>

      {/* Professional Tax & Tax Regime */}
      <div className="emp-form-grid emp-form-grid--2">
        <Form.Item
          name={['statutory', 'ptApplicable']}
          label={<FieldLabel label="Professional Tax applicable" tier="required" />}
          rules={[{ required: true, message: 'Select Professional Tax applicability' }]}
          extra={
            <span>
              State taken from primary branch:{' '}
              <Tag color="blue" style={{ marginInlineStart: 4 }}>
                {ptState}
              </Tag>
            </span>
          }
        >
          <Radio.Group optionType="button" buttonStyle="solid">
            <Radio.Button value={true}>Yes</Radio.Button>
            <Radio.Button value={false}>No</Radio.Button>
          </Radio.Group>
        </Form.Item>

        <Form.Item
          name={['statutory', 'taxRegime']}
          label={<FieldLabel label="Tax regime" tier="optional" />}
        >
          <Radio.Group optionType="button" buttonStyle="solid">
            {TAX_REGIME_OPTIONS.map((opt) => (
              <Radio.Button key={opt.value} value={opt.value}>
                {opt.label}
              </Radio.Button>
            ))}
          </Radio.Group>
        </Form.Item>
      </div>
    </div>
  );
};
