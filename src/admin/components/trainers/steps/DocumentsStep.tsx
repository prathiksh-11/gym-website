import { DownloadIcon, EyeIcon, FileTextIcon, Trash2Icon, UploadIcon } from 'lucide-react';
import { Button, Form, Input, Modal, Tag, Upload, message } from 'antd';
import type { FormInstance } from 'antd';
import { useEffect, useState } from 'react';
import { EMPLOYEE_DOCUMENT_TYPES } from '@/constants';
import type { EmployeeStepperFormValues } from '../formTypes';
import { FieldLabel } from '../RequirementBadge';

interface DocumentsStepProps {
  form: FormInstance<EmployeeStepperFormValues>;
}

interface PreviewDocState {
  title: string;
  fileName: string;
  fileUrl: string;
  isPdf: boolean;
}

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const dataUrlToBlobUrl = (dataUrl: string): string | null => {
  try {
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return null;
    const mime = match[1];
    const binary = atob(match[2]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
};

export const DocumentsStep = ({ form }: DocumentsStepProps) => {
  const documents = Form.useWatch('documents', form) ?? {};
  const [previewDoc, setPreviewDoc] = useState<PreviewDocState | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!previewDoc) {
      setPreviewObjectUrl(null);
      return;
    }
    if (previewDoc.fileUrl.startsWith('data:')) {
      const blobUrl = dataUrlToBlobUrl(previewDoc.fileUrl);
      setPreviewObjectUrl(blobUrl);
      return () => {
        if (blobUrl) URL.revokeObjectURL(blobUrl);
      };
    }
    setPreviewObjectUrl(null);
    return undefined;
  }, [previewDoc]);

  const resolvedPreviewSrc = previewObjectUrl ?? previewDoc?.fileUrl ?? '';

  return (
    <div className="emp-step-body">
      <div className="emp-step-intro">
        <h3>Documents & Certifications</h3>
        <p>All documents are optional when adding.</p>
      </div>

      <div className="emp-docs-grid">
        {EMPLOYEE_DOCUMENT_TYPES.map((doc) => {
          const item = documents[doc.key];
          const hasFileUrl = Boolean(item?.fileUrl);

          return (
            <div key={doc.key} className="emp-doc-card">
              <div className="emp-doc-card__head">
                <FieldLabel label={doc.label} tier="optional" />
                {item?.fileName && (
                  <Tag icon={<FileTextIcon className="admin-icon" />} color="processing" style={{ margin: 0 }}>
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
                    <Button icon={<UploadIcon className="admin-icon" />} size="middle">
                      {item?.fileName ? 'Replace file' : 'Upload file'}
                    </Button>
                  </Upload>
                  {hasFileUrl && (
                    <Button
                      size="middle"
                      type="link"
                      icon={<EyeIcon className="admin-icon" />}
                      onClick={() => {
                        const url = item?.fileUrl ?? '';
                        const name = item?.fileName || doc.label;
                        const isPdf =
                          url.startsWith('data:application/pdf') ||
                          /\.pdf($|\?)/i.test(url) ||
                          /\.pdf$/i.test(name);
                        setPreviewDoc({
                          title: doc.label,
                          fileName: name,
                          fileUrl: url,
                          isPdf,
                        });
                      }}
                    >
                      View
                    </Button>
                  )}
                  {(item?.fileName || hasFileUrl) && (
                    <Button
                      size="middle"
                      type="text"
                      danger
                      icon={<Trash2Icon className="admin-icon" />}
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
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(previewDoc)}
        onCancel={() => setPreviewDoc(null)}
        title={previewDoc ? `${previewDoc.title} — ${previewDoc.fileName}` : 'Document Preview'}
        width={760}
        centered
        destroyOnClose
        footer={[
          resolvedPreviewSrc ? (
            <Button
              key="open"
              icon={<DownloadIcon className="admin-icon" />}
              href={resolvedPreviewSrc}
              target="_blank"
              rel="noopener noreferrer"
              download={previewDoc?.fileName}
            >
              Open / Download
            </Button>
          ) : null,
          <Button key="close" type="primary" onClick={() => setPreviewDoc(null)}>
            Close
          </Button>,
        ]}
      >
        {previewDoc && resolvedPreviewSrc && (
          previewDoc.isPdf ? (
            <iframe
              src={resolvedPreviewSrc}
              title={previewDoc.fileName}
              style={{
                width: '100%',
                height: '68vh',
                border: '1px solid rgba(22, 24, 31, 0.1)',
                borderRadius: 8,
              }}
            />
          ) : (
            <img
              src={resolvedPreviewSrc}
              alt={previewDoc.fileName}
              style={{
                maxWidth: '100%',
                maxHeight: '68vh',
                display: 'block',
                margin: '0 auto',
                borderRadius: 8,
                objectFit: 'contain',
              }}
            />
          )
        )}
      </Modal>
    </div>
  );
};
