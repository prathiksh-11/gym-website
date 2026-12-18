import { DeleteOutlined, FileTextOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, DatePicker, Form, Input, Tag, Upload, message } from 'antd';
import type { FormInstance } from 'antd';
import { EMPLOYEE_DOCUMENT_TYPES } from '@/constants';
import type {
  EmployeeDocumentFormItem,
  EmployeeStepperFormValues,
} from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface DocumentsStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
}

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export const DocumentsStep = ({ form }: DocumentsStepProps) => {
  const documents = Form.useWatch('documents', form) ?? {};

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Documents & Certifications</h3>
        <p>
          All documents are optional when adding. For Trainer certification and CPR / First aid,
          an expiry date is required if uploaded or numbered.
        </p>
      </div>

      <div className="emp-docs-grid">
        {EMPLOYEE_DOCUMENT_TYPES.map((doc) => {
          const item = documents[doc.key];
          const hasDocEntry = Boolean(
            item?.fileUrl || item?.fileName || item?.documentNumber?.trim(),
          );
          const expiryRequired = doc.expiryRequired && hasDocEntry;

          return (
            <div key={doc.key} className="emp-doc-card">
              <div className="emp-doc-card__head">
                <FieldLabel
                  label={doc.label}
                  tier="optional"
                  hint={
                    doc.expiryRequired ? (
                      <Tag color="orange" style={{ margin: 0 }}>
                        Expiry required if added
                      </Tag>
                    ) : null
                  }
                />
                {item?.fileName && (
                  <Tag icon={<FileTextOutlined />} color="processing" style={{ margin: 0 }}>
                    {item.fileName}
                  </Tag>
                )}
              </div>

              <div className="emp-doc-card__fields">
                <div className="emp-doc-upload-row">
                  <Upload
                    accept="image/*,.pdf"
                    showUploadList={false}
                    beforeUpload={async (file) => {
                      if (file.size > 8 * 1024 * 1024) {
                        message.error('Document file must be smaller than 8 MB');
                        return Upload.LIST_IGNORE;
                      }
                      const fileUrl = await readFileAsDataUrl(file);
                      form.setFieldValue(['documents', doc.key, 'fileName'], file.name);
                      form.setFieldValue(['documents', doc.key, 'fileUrl'], fileUrl);
                      return false;
                    }}
                  >
                    <Button icon={<UploadOutlined />} size="middle">
                      {item?.fileName ? 'Replace file' : 'Upload file'}
                    </Button>
                  </Upload>
                  {item?.fileName && (
                    <Button
                      size="middle"
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => {
                        form.setFieldValue(['documents', doc.key, 'fileName'], undefined);
                        form.setFieldValue(['documents', doc.key, 'fileUrl'], undefined);
                      }}
                    >
                      Remove
                    </Button>
                  )}
                </div>

                {/* Register hidden fileUrl / fileName fields so Form tracks them */}
                <Form.Item name={['documents', doc.key, 'fileName']} hidden>
                  <Input />
                </Form.Item>
                <Form.Item name={['documents', doc.key, 'fileUrl']} hidden>
                  <Input />
                </Form.Item>

                <Form.Item
                  name={['documents', doc.key, 'documentNumber']}
                  label="Document number"
                  style={{ marginBottom: 0 }}
                >
                  <Input placeholder="Number / ID (optional)" />
                </Form.Item>

                <Form.Item
                  name={['documents', doc.key, 'expiryDate']}
                  label={
                    expiryRequired ? (
                      <FieldLabel label="Expiry date" tier="required" />
                    ) : (
                      'Expiry date'
                    )
                  }
                  dependencies={[
                    ['documents', doc.key, 'fileUrl'],
                    ['documents', doc.key, 'documentNumber'],
                  ]}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator: async (_, val) => {
                        if (!doc.expiryRequired) return;
                        const docState = getFieldValue(['documents', doc.key]) as
                          | EmployeeDocumentFormItem
                          | undefined;
                        const filled = Boolean(
                          docState?.fileUrl ||
                            docState?.fileName ||
                            docState?.documentNumber?.trim(),
                        );
                        if (filled && !val) {
                          throw new Error(`Expiry date is required for ${doc.label}`);
                        }
                      },
                    }),
                  ]}
                  style={{ marginBottom: 0 }}
                >
                  <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
                </Form.Item>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
