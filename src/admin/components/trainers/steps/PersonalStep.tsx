import { DeleteOutlined, PlusOutlined, UploadOutlined, UserOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Select,
  Tag,
  Upload,
  message,
} from 'antd';
import type { FormInstance } from 'antd';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import {
  BLOOD_GROUP_OPTIONS,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  RELATIONSHIP_OPTIONS,
} from '@/constants';
import type { Trainer } from '@/types';
import { normalizeMobile } from '@/utils/auth-map';
import { isAtLeast18YearsOld, MOBILE_10_REGEX, PIN_6_REGEX } from '@/utils/payroll';
import type { EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface PersonalStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
  existingTrainers: Trainer[];
  editingId?: string | null;
}

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export const PersonalStep = ({
  form,
  existingTrainers,
  editingId,
}: PersonalStepProps) => {
  const profilePhoto = Form.useWatch('profilePhoto', form);
  const permanentSameAsCurrent = Form.useWatch('permanentSameAsCurrent', form);
  const currentAddress = Form.useWatch('currentAddress', form);
  const pfApplicable = Form.useWatch(['statutory', 'pfApplicable'], form);
  const esiApplicable = Form.useWatch(['statutory', 'esiApplicable'], form);
  const nominees = Form.useWatch('nominees', form) ?? [];

  useEffect(() => {
    if (permanentSameAsCurrent) {
      form.setFieldValue('permanentAddress', {
        addressLine: currentAddress?.addressLine ?? '',
        city: currentAddress?.city ?? '',
        state: currentAddress?.state ?? '',
        pinCode: currentAddress?.pinCode ?? '',
      });
    }
  }, [permanentSameAsCurrent, currentAddress, form]);

  const totalNomineeShare = nominees.reduce(
    (sum, item) => sum + (Number(item?.sharePercent) || 0),
    0,
  );
  const maxDobDate = dayjs().subtract(18, 'year').endOf('day');

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Personal Details</h3>
        <p>Core identity, contact details, address, emergency contact, and PF nominees.</p>
      </div>

      <Form.Item name="profilePhoto" hidden>
        <Input />
      </Form.Item>

      {/* Profile Photo & Identity Row */}
      <div className="emp-photo-banner">
        <div className="emp-photo-preview">
          {profilePhoto ? (
            <img src={profilePhoto} alt="Employee preview" />
          ) : (
            <span className="emp-photo-fallback">
              <UserOutlined />
            </span>
          )}
        </div>
        <div className="emp-photo-actions">
          <FieldLabel label="Profile photo" tier="optional" />
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: 6 }}>
            <Upload
              accept="image/jpeg,image/png,image/webp"
              showUploadList={false}
              beforeUpload={async (file) => {
                if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                  message.error('Upload a JPG, PNG, or WebP image');
                  return Upload.LIST_IGNORE;
                }
                if (file.size > 5 * 1024 * 1024) {
                  message.error('Image must be smaller than 5 MB');
                  return Upload.LIST_IGNORE;
                }
                const dataUrl = await readFileAsDataUrl(file);
                form.setFieldValue('profilePhoto', dataUrl);
                return false;
              }}
            >
              <Button icon={<UploadOutlined />}>
                {profilePhoto ? 'Replace photo' : 'Upload photo'}
              </Button>
            </Upload>
            {profilePhoto && (
              <Button
                danger
                type="text"
                onClick={() => form.setFieldValue('profilePhoto', undefined)}
              >
                Remove
              </Button>
            )}
          </div>
          <small className="emp-field-help">JPG, PNG, or WebP up to 5 MB</small>
        </div>
      </div>

      <div className="emp-form-grid emp-form-grid--3">
        <Form.Item
          name="employeeCode"
          label={<FieldLabel label="Employee code" tier="auto" />}
        >
          <Input disabled />
        </Form.Item>

        <Form.Item
          name="firstName"
          label={<FieldLabel label="First name" tier="required" />}
          rules={[
            { required: true, whitespace: true, message: 'First name is required' },
          ]}
        >
          <Input placeholder="e.g. Rahul" />
        </Form.Item>

        <Form.Item
          name="lastName"
          label={<FieldLabel label="Last name" tier="optional" />}
        >
          <Input placeholder="e.g. Sharma" />
        </Form.Item>

        <Form.Item
          name="mobile"
          label={<FieldLabel label="Mobile number" tier="required" />}
          rules={[
            { required: true, message: 'Mobile number is required' },
            {
              validator: async (_, val: string) => {
                if (!val) return;
                const clean = normalizeMobile(val);
                if (!MOBILE_10_REGEX.test(clean)) {
                  throw new Error('Enter a valid 10-digit mobile number');
                }
                const duplicate = existingTrainers.find(
                  (t) =>
                    t.id !== editingId &&
                    normalizeMobile(t.phone ?? '') === clean,
                );
                if (duplicate) {
                  throw new Error(`Mobile already used by ${duplicate.name}`);
                }
              },
            },
          ]}
        >
          <Input
            maxLength={10}
            placeholder="10-digit login mobile"
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
              form.setFieldValue('mobile', digits);
            }}
          />
        </Form.Item>

        <Form.Item
          name="email"
          label={<FieldLabel label="Email" tier="optional" />}
          rules={[
            { type: 'email', message: 'Enter a valid email address' },
            {
              validator: async (_, val: string) => {
                const normalized = (val ?? '').trim().toLowerCase();
                if (!normalized) return;
                const duplicate = existingTrainers.find(
                  (t) =>
                    t.id !== editingId &&
                    (t.email ?? '').trim().toLowerCase() === normalized,
                );
                if (duplicate) {
                  throw new Error(`Email already used by ${duplicate.name}`);
                }
              },
            },
          ]}
        >
          <Input placeholder="name@example.com" />
        </Form.Item>

        <Form.Item
          name="gender"
          label={<FieldLabel label="Gender" tier="required" />}
          rules={[{ required: true, message: 'Gender is required' }]}
        >
          <Select options={[...GENDER_OPTIONS]} placeholder="Select gender" />
        </Form.Item>

        <Form.Item
          name="dateOfBirth"
          label={<FieldLabel label="Date of birth" tier="before_payroll" />}
          extra="Must be 18 years or older"
          rules={[
            {
              validator: async (_, val) => {
                if (!val) return;
                if (!isAtLeast18YearsOld(val)) {
                  throw new Error('Employee must be 18 years or older');
                }
              },
            },
          ]}
        >
          <DatePicker
            style={{ width: '100%' }}
            format="YYYY-MM-DD"
            defaultPickerValue={dayjs().subtract(25, 'year')}
            disabledDate={(current) => Boolean(current && current.isAfter(maxDobDate, 'day'))}
          />
        </Form.Item>

        <Form.Item
          name="fatherOrSpouseName"
          label={
            <FieldLabel
              label="Father's / spouse's name"
              tier={pfApplicable || esiApplicable ? 'before_payroll' : 'optional'}
            />
          }
          extra={
            pfApplicable || esiApplicable
              ? 'Required before payroll for PF / ESI'
              : 'Needed before payroll if PF or ESI applies'
          }
        >
          <Input placeholder="Father's or spouse's full name" />
        </Form.Item>

        <Form.Item
          name="maritalStatus"
          label={<FieldLabel label="Marital status" tier="optional" />}
        >
          <Select
            allowClear
            options={MARITAL_STATUS_OPTIONS}
            placeholder="Select marital status"
          />
        </Form.Item>

        <Form.Item
          name="bloodGroup"
          label={<FieldLabel label="Blood group" tier="optional" />}
        >
          <Select
            allowClear
            options={BLOOD_GROUP_OPTIONS}
            placeholder="Select blood group"
          />
        </Form.Item>
      </div>

      {/* Current Address */}
      <div className="emp-section-card">
        <div className="emp-section-card__head">
          <FieldLabel label="Current address" tier="before_payroll" />
        </div>
        <div className="emp-form-grid emp-form-grid--2">
          <Form.Item
            name={['currentAddress', 'addressLine']}
            label="Address line"
            style={{ gridColumn: '1 / -1' }}
          >
            <Input placeholder="House / Flat no., Street, Locality" />
          </Form.Item>
          <Form.Item name={['currentAddress', 'city']} label="City">
            <Input placeholder="e.g. Bengaluru" />
          </Form.Item>
          <Form.Item name={['currentAddress', 'state']} label="State">
            <Input placeholder="e.g. Karnataka" />
          </Form.Item>
          <Form.Item
            name={['currentAddress', 'pinCode']}
            label="PIN code"
            rules={[
              {
                validator: async (_, val: string) => {
                  if (!val) return;
                  if (!PIN_6_REGEX.test(val.trim())) {
                    throw new Error('PIN code must be 6 digits');
                  }
                },
              },
            ]}
          >
            <Input maxLength={6} placeholder="6-digit PIN" />
          </Form.Item>
        </div>
      </div>

      {/* Permanent Address */}
      <div className="emp-section-card">
        <div className="emp-section-card__head">
          <FieldLabel label="Permanent address" tier="optional" />
          <Form.Item name="permanentSameAsCurrent" valuePropName="checked" noStyle>
            <Checkbox>Same as current</Checkbox>
          </Form.Item>
        </div>
        <div className="emp-form-grid emp-form-grid--2">
          <Form.Item
            name={['permanentAddress', 'addressLine']}
            label="Address line"
            style={{ gridColumn: '1 / -1' }}
          >
            <Input
              disabled={Boolean(permanentSameAsCurrent)}
              placeholder="House / Flat no., Street, Locality"
            />
          </Form.Item>
          <Form.Item name={['permanentAddress', 'city']} label="City">
            <Input
              disabled={Boolean(permanentSameAsCurrent)}
              placeholder="e.g. Bengaluru"
            />
          </Form.Item>
          <Form.Item name={['permanentAddress', 'state']} label="State">
            <Input
              disabled={Boolean(permanentSameAsCurrent)}
              placeholder="e.g. Karnataka"
            />
          </Form.Item>
          <Form.Item
            name={['permanentAddress', 'pinCode']}
            label="PIN code"
            rules={[
              {
                validator: async (_, val: string) => {
                  if (!val) return;
                  if (!PIN_6_REGEX.test(val.trim())) {
                    throw new Error('PIN code must be 6 digits');
                  }
                },
              },
            ]}
          >
            <Input
              disabled={Boolean(permanentSameAsCurrent)}
              maxLength={6}
              placeholder="6-digit PIN"
            />
          </Form.Item>
        </div>
      </div>

      {/* Emergency Contact */}
      <div className="emp-section-card">
        <div className="emp-section-card__head">
          <FieldLabel label="Emergency contact" tier="before_payroll" />
        </div>
        <div className="emp-form-grid emp-form-grid--3">
          <Form.Item name={['emergencyContact', 'name']} label="Contact name">
            <Input placeholder="Full name" />
          </Form.Item>
          <Form.Item name={['emergencyContact', 'relationship']} label="Relationship">
            <Select
              allowClear
              options={RELATIONSHIP_OPTIONS}
              placeholder="Select relationship"
            />
          </Form.Item>
          <Form.Item
            name={['emergencyContact', 'mobile']}
            label="Mobile"
            rules={[
              {
                validator: async (_, val: string) => {
                  if (!val) return;
                  if (!MOBILE_10_REGEX.test(normalizeMobile(val))) {
                    throw new Error('Enter a valid 10-digit mobile number');
                  }
                },
              },
            ]}
          >
            <Input maxLength={10} placeholder="10-digit mobile" />
          </Form.Item>
        </div>
      </div>

      {/* Nominee(s) */}
      <div className="emp-section-card">
        <div className="emp-section-card__head">
          <FieldLabel
            label="Nominee(s)"
            tier={pfApplicable ? 'before_payroll' : 'optional'}
            hint={
              nominees.length > 0 ? (
                <Tag color={Math.round(totalNomineeShare) === 100 ? 'success' : 'error'}>
                  Total Share: {totalNomineeShare}%
                </Tag>
              ) : null
            }
          />
          <small className="emp-field-help">
            {pfApplicable
              ? 'Required before payroll for PF; shares must total 100%.'
              : 'Required before payroll if PF applies; shares must total 100%.'}
          </small>
        </div>

        <Form.List
          name="nominees"
          rules={[
            {
              validator: async (_, list: EmployeeStepperFormValues['nominees']) => {
                if (!list || list.length === 0) return;
                const total = list.reduce(
                  (sum, item) => sum + (Number(item?.sharePercent) || 0),
                  0,
                );
                if (Math.round(total) !== 100) {
                  throw new Error(`Nominee shares must total 100% (currently ${total}%)`);
                }
              },
            },
          ]}
        >
          {(fields, { add, remove }, { errors }) => (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {fields.map((field, idx) => (
                <div key={field.key} className="emp-nominee-row">
                  <Form.Item
                    name={[field.name, 'name']}
                    label={`Nominee ${idx + 1} name`}
                    rules={[{ required: true, whitespace: true, message: 'Name required' }]}
                    style={{ marginBottom: 0 }}
                  >
                    <Input placeholder="Full name" />
                  </Form.Item>
                  <Form.Item
                    name={[field.name, 'relationship']}
                    label="Relationship"
                    rules={[{ required: true, message: 'Relationship required' }]}
                    style={{ marginBottom: 0 }}
                  >
                    <Select options={RELATIONSHIP_OPTIONS} placeholder="Select" />
                  </Form.Item>
                  <Form.Item
                    name={[field.name, 'dateOfBirth']}
                    label="Date of birth"
                    rules={[{ required: true, message: 'DOB required' }]}
                    style={{ marginBottom: 0 }}
                  >
                    <DatePicker
                      style={{ width: '100%' }}
                      format="YYYY-MM-DD"
                      disabledDate={(d) => Boolean(d && d.isAfter(dayjs(), 'day'))}
                    />
                  </Form.Item>
                  <Form.Item
                    name={[field.name, 'sharePercent']}
                    label="Share %"
                    rules={[
                      { required: true, message: 'Share % required' },
                      {
                        type: 'number',
                        min: 1,
                        max: 100,
                        message: '1–100%',
                      },
                    ]}
                    style={{ marginBottom: 0 }}
                  >
                    <InputNumber
                      min={1}
                      max={100}
                      style={{ width: '100%' }}
                      suffix="%"
                    />
                  </Form.Item>
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => remove(field.name)}
                    aria-label={`Remove nominee ${idx + 1}`}
                    style={{ alignSelf: 'end', marginBottom: 2 }}
                  />
                </div>
              ))}

              <Form.ErrorList errors={errors} />

              {fields.length > 0 && Math.round(totalNomineeShare) !== 100 && (
                <Alert
                  type="warning"
                  showIcon
                  message={`Nominee shares currently total ${totalNomineeShare}%. Adjust shares to equal 100%.`}
                />
              )}

              <div>
                <Button
                  type="dashed"
                  icon={<PlusOutlined />}
                  onClick={() =>
                    add({
                      sharePercent:
                        fields.length === 0
                          ? 100
                          : Math.max(0, 100 - totalNomineeShare),
                    })
                  }
                >
                  Add Nominee
                </Button>
              </div>
            </div>
          )}
        </Form.List>
      </div>
    </div>
  );
};
