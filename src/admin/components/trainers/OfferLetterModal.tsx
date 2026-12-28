import { EditOutlined, MailOutlined, PrinterOutlined } from '@ant-design/icons';
import { Alert, Button, DatePicker, Input, Modal, Tag, Tooltip } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuthStore } from '@/store/auth.store';
import type { Branch, Trainer } from '@/types';
import { formatCurrency } from '@/utils/format';
import {
  buildInitialOfferConfig,
  buildOfferLetterHtml,
  evaluateOfferLetterState,
  type OfferLetterConfig,
} from '@/utils/offer-letter-template';

interface OfferLetterModalProps {
  open: boolean;
  trainer: Trainer;
  branchNameById: Record<string, string>;
  branchById?: Record<string, Branch>;
  canViewSalary: boolean;
  onClose: () => void;
  onEditOnboarding?: (trainer: Trainer) => void;
}

/** Modal for reviewing, editing letterhead/address details, previewing, and printing an A4 offer letter. */
export const OfferLetterModal = ({
  open,
  trainer,
  branchNameById,
  branchById,
  canViewSalary,
  onClose,
  onEditOnboarding,
}: OfferLetterModalProps) => {
  const user = useAuthStore((s) => s.user);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const [config, setConfig] = useState<OfferLetterConfig>(() =>
    buildInitialOfferConfig({
      trainer,
      branchNameById,
      branchById,
      signatoryName: user?.name,
      signatoryTitle: user?.role,
    }),
  );

  useEffect(() => {
    if (!open) return;
    setConfig(
      buildInitialOfferConfig({
        trainer,
        branchNameById,
        branchById,
        signatoryName: user?.name,
        signatoryTitle: user?.role,
      }),
    );
  }, [open, trainer, branchNameById, branchById, user?.name, user?.role]);

  const { compensation, validation } = useMemo(
    () =>
      evaluateOfferLetterState({
        trainer,
        branchById,
        config,
      }),
    [trainer, branchById, config],
  );

  const html = useMemo(
    () =>
      buildOfferLetterHtml({
        trainer,
        branchNameById,
        branchById,
        config,
        includeSalary: canViewSalary,
      }),
    [trainer, branchNameById, branchById, config, canViewSalary],
  );

  const updateField = <K extends keyof OfferLetterConfig>(
    key: K,
    value: OfferLetterConfig[K],
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handlePrint = () => {
    if (!validation.isValid) return;
    frameRef.current?.contentWindow?.focus();
    frameRef.current?.contentWindow?.print();
  };

  const mailtoHref =
    trainer.email && validation.isValid
      ? `mailto:${encodeURIComponent(trainer.email)}?subject=${encodeURIComponent(
          `Offer of Appointment — ${config.designation} | ${config.companyName}`,
        )}&body=${encodeURIComponent(
          `Dear ${trainer.firstName || trainer.name},\n\nPlease find attached your official Offer of Appointment (Ref: ${config.refNo}) for the position of ${config.designation} at ${config.companyName} (${config.primaryBranchName}).\n\nMonthly CTC: ${formatCurrency(compensation.monthlyCtc)} | Annual CTC: ${formatCurrency(compensation.annualCtc)}\nDate of Joining: ${config.dateOfJoining ? dayjs(config.dateOfJoining).format('DD MMM YYYY') : 'As scheduled'}\n\nKindly review, sign, and return a copy on or before ${config.acceptanceDeadline ? dayjs(config.acceptanceDeadline).format('DD MMM YYYY') : 'the offer validity date'}.\n\nRegards,\n${config.signatoryName}\n${config.signatoryTitle}\n${config.companyName}`,
        )}`
      : undefined;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={`Offer Letter — ${trainer.name}`}
      width={1220}
      centered
      destroyOnHidden
      footer={[
        <Button key="close" onClick={onClose}>
          Close
        </Button>,
        mailtoHref && (
          <Button key="email" icon={<MailOutlined />} href={mailtoHref}>
            Compose Email
          </Button>
        ),
        <Tooltip
          key="print-tip"
          title={
            validation.isValid
              ? 'Opens browser print dialog — choose "Save as PDF" (A4 Portrait)'
              : 'Resolve all validation errors before generating the final PDF'
          }
        >
          <Button
            type="primary"
            icon={<PrinterOutlined />}
            disabled={!validation.isValid}
            onClick={handlePrint}
          >
            Print / Save as PDF
          </Button>
        </Tooltip>,
      ]}
    >
      {!validation.isValid && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 12, borderRadius: 12 }}
          message={
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span>
                <strong>
                  {validation.errors.length}{' '}
                  {validation.errors.length === 1 ? 'validation issue' : 'validation issues'}
                </strong>{' '}
                must be resolved before exporting the official Offer Letter PDF:
              </span>
              {onEditOnboarding && (
                <Button
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() => {
                    onClose();
                    onEditOnboarding(trainer);
                  }}
                >
                  Edit Onboarding Profile
                </Button>
              )}
            </div>
          }
          description={
            <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
              {validation.errors.map((err) => (
                <li key={`${err.section}-${err.field}`} style={{ fontSize: 12.5 }}>
                  <Tag color="red" style={{ borderRadius: 4, marginInlineEnd: 6 }}>
                    {err.section}
                  </Tag>
                  {err.message}
                </li>
              ))}
            </ul>
          }
        />
      )}

      {validation.warnings.length > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12, borderRadius: 12 }}
          message="Payroll / Shift Verification Warnings"
          description={
            <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
              {validation.warnings.map((w) => (
                <li key={`${w.section}-${w.field}`} style={{ fontSize: 12 }}>
                  <strong>{w.section}:</strong> {w.message}
                </li>
              ))}
            </ul>
          }
        />
      )}

      <div className="offer-modal">
        <div className="offer-modal__controls">
          <div className="offer-modal__panel">
            <h4 className="offer-modal__panel-title">Company &amp; Letterhead</h4>

            <div className="offer-modal__field">
              <label>Company Name</label>
              <Input
                value={config.companyName}
                onChange={(e) => updateField('companyName', e.target.value)}
              />
            </div>

            <div className="offer-modal__field">
              <label>Company / Branch Address</label>
              <Input.TextArea
                rows={2}
                value={config.companyAddress}
                onChange={(e) => updateField('companyAddress', e.target.value)}
                placeholder="Registered or primary club address"
              />
            </div>

            <div className="offer-modal__row">
              <div className="offer-modal__field">
                <label>Official Contact</label>
                <Input
                  value={config.companyPhone}
                  onChange={(e) => updateField('companyPhone', e.target.value)}
                  placeholder="+91 ..."
                />
              </div>
              <div className="offer-modal__field">
                <label>Offer Ref No.</label>
                <Input
                  value={config.refNo}
                  onChange={(e) => updateField('refNo', e.target.value)}
                />
              </div>
            </div>

            <div className="offer-modal__row">
              <div className="offer-modal__field">
                <label>Issue Date</label>
                <DatePicker
                  style={{ width: '100%' }}
                  format="DD MMM YYYY"
                  value={config.issueDate ? dayjs(config.issueDate) : null}
                  onChange={(d) => updateField('issueDate', d ? d.format('YYYY-MM-DD') : '')}
                />
              </div>
              <div className="offer-modal__field">
                <label>Offer Valid Until</label>
                <DatePicker
                  style={{ width: '100%' }}
                  format="DD MMM YYYY"
                  value={config.acceptanceDeadline ? dayjs(config.acceptanceDeadline) : null}
                  onChange={(d) =>
                    updateField('acceptanceDeadline', d ? d.format('YYYY-MM-DD') : '')
                  }
                />
              </div>
            </div>

            <div className="offer-modal__row">
              <div className="offer-modal__field">
                <label>Signatory Name</label>
                <Input
                  value={config.signatoryName}
                  onChange={(e) => updateField('signatoryName', e.target.value)}
                  placeholder="HR / Director Name"
                />
              </div>
              <div className="offer-modal__field">
                <label>Signatory Designation</label>
                <Input
                  value={config.signatoryTitle}
                  onChange={(e) => updateField('signatoryTitle', e.target.value)}
                  placeholder="e.g. HR Manager"
                />
              </div>
            </div>
          </div>

          <div className="offer-modal__panel">
            <h4 className="offer-modal__panel-title">Basic Details &amp; Address</h4>

            <div className="offer-modal__row">
              <div className="offer-modal__field">
                <label>Employee Name</label>
                <Input value={trainer.name} disabled />
              </div>
              <div className="offer-modal__field">
                <label>Designation</label>
                <Input value={config.designation} disabled />
              </div>
            </div>

            <div className="offer-modal__field">
              <label>Candidate Residential Address</label>
              <Input.TextArea
                rows={2}
                value={config.employeeAddress}
                onChange={(e) => updateField('employeeAddress', e.target.value)}
                placeholder="House / Street, City, State - PIN"
              />
            </div>

            <div className="offer-modal__field">
              <label>Additional Notes (Optional)</label>
              <Input.TextArea
                rows={2}
                value={config.additionalNotes}
                onChange={(e) => updateField('additionalNotes', e.target.value)}
                placeholder="Optional joining instructions…"
              />
            </div>
          </div>

          <div className="offer-modal__readonly-note">
            <span>
              Employment terms, shift timings, salary/CTC, and commission are locked to the
              employee&apos;s onboarding profile.
            </span>
            {onEditOnboarding && (
              <Button
                size="small"
                icon={<EditOutlined />}
                onClick={() => {
                  onClose();
                  onEditOnboarding(trainer);
                }}
              >
                Edit Onboarding Profile
              </Button>
            )}
          </div>
        </div>

        <div className="offer-modal__preview">
          <iframe
            ref={frameRef}
            title={`Offer Letter Preview — ${trainer.name}`}
            srcDoc={html}
          />
        </div>
      </div>
    </Modal>
  );
};
