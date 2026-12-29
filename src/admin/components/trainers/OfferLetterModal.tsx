import { CheckIcon, MailIcon, PencilIcon, PrinterIcon, Undo2Icon } from 'lucide-react';
import { Alert, Button, DatePicker, Input, Modal, Popconfirm, Segmented, Tag, Tooltip } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuthStore } from '@/store/auth.store';
import type { Branch, Trainer } from '@/types';
import {
  buildInitialOfferConfig,
  buildOfferLetterHtml,
  buildTermsHtml,
  evaluateOfferLetterState,
  type OfferLetterConfig,
} from '@/utils/offer-letter-template';
import { OfferDocumentPreview } from './OfferDocumentPreview';
import { OfferLetterEmailModal } from './OfferLetterEmailModal';

interface OfferLetterModalProps {
  open: boolean;
  trainer: Trainer;
  branchNameById: Record<string, string>;
  branchById?: Record<string, Branch>;
  onClose: () => void;
  onEditOnboarding?: (trainer: Trainer) => void;
}

type OfferDocument = 'letter' | 'terms';

/** Review, edit, print or email the offer letter and the Terms & Conditions. */
export const OfferLetterModal = ({
  open,
  trainer,
  branchNameById,
  branchById,
  onClose,
  onEditOnboarding,
}: OfferLetterModalProps) => {
  const user = useAuthStore((s) => s.user);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [composing, setComposing] = useState(false);
  const [shown, setShown] = useState<OfferDocument>('letter');
  const [editing, setEditing] = useState(false);
  /** Text the admin typed into a document. It replaces the generated one. */
  const [edits, setEdits] = useState<Partial<Record<OfferDocument, string>>>({});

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
    setEdits({});
    setEditing(false);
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

  const { validation } = useMemo(
    () =>
      evaluateOfferLetterState({
        trainer,
        branchById,
        config,
      }),
    [trainer, branchById, config],
  );

  const letterHtml = useMemo(
    () => buildOfferLetterHtml({ trainer, branchById, config }),
    [trainer, branchById, config],
  );
  const termsHtml = useMemo(() => buildTermsHtml({ trainer, config }), [trainer, config]);

  const documents: Record<OfferDocument, string> = {
    letter: edits.letter ?? letterHtml,
    terms: edits.terms ?? termsHtml,
  };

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
        <Tooltip
          key="email-tip"
          title={
            !trainer.email
              ? "Add the employee's email address in their profile first"
              : !validation.isValid
                ? 'Resolve all validation errors before sending the letter'
                : undefined
          }
        >
          <Button
            icon={<MailIcon className="admin-icon" />}
            disabled={!trainer.email || !validation.isValid}
            onClick={() => setComposing(true)}
          >
            Compose Email
          </Button>
        </Tooltip>,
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
            icon={<PrinterIcon className="admin-icon" />}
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
                  icon={<PencilIcon className="admin-icon" />}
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
                <label>Probation Period</label>
                <Input
                  value={config.probationPeriod}
                  onChange={(e) => updateField('probationPeriod', e.target.value)}
                  placeholder="e.g. 3 months"
                />
              </div>
            </div>

            <div className="offer-modal__row">
              <div className="offer-modal__field">
                <label>Service Agreement</label>
                <Input
                  value={config.serviceAgreement}
                  onChange={(e) => updateField('serviceAgreement', e.target.value)}
                  placeholder="Leave empty for none"
                />
              </div>
              <div className="offer-modal__field">
                <label>Notice Period</label>
                <Input
                  value={config.noticePeriod}
                  onChange={(e) => updateField('noticePeriod', e.target.value)}
                  placeholder="e.g. 60 days"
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
            <h4 className="offer-modal__panel-title">Employee</h4>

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
              Joining date, working hours, weekly off, salary and commission come from the
              employee&apos;s onboarding profile.
            </span>
            {onEditOnboarding && (
              <Button
                size="small"
                icon={<PencilIcon className="admin-icon" />}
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

        <div className={`offer-modal__preview${editing ? ' offer-modal__preview--editing' : ''}`}>
          <Segmented
            block
            value={shown}
            onChange={setShown}
            options={[
              { label: 'Offer Letter', value: 'letter' },
              { label: 'Terms & Conditions', value: 'terms' },
            ]}
          />
          <div className="offer-modal__edit-bar">
            <span>
              {edits[shown] !== undefined
                ? 'You edited this text. The boxes on the left no longer change this document.'
                : editing
                  ? 'Click anywhere in the document and type.'
                  : 'You can change any text in this document.'}
            </span>
            {edits[shown] !== undefined && (
              <Popconfirm
                title="Go back to the original text?"
                description="Your changes in this document will be lost."
                okText="Reset"
                onConfirm={() => setEdits((prev) => ({ ...prev, [shown]: undefined }))}
              >
                <Button size="small" icon={<Undo2Icon className="admin-icon" />}>
                  Reset
                </Button>
              </Popconfirm>
            )}
            <Button
              size="small"
              type={editing ? 'primary' : 'default'}
              icon={editing ? <CheckIcon className="admin-icon" /> : <PencilIcon className="admin-icon" />}
              onClick={() => setEditing((on) => !on)}
            >
              {editing ? 'Done' : 'Edit Text'}
            </Button>
          </div>
          <OfferDocumentPreview
            key={shown}
            frameRef={frameRef}
            title={`${shown === 'letter' ? 'Offer Letter' : 'Terms & Conditions'} — ${trainer.name}`}
            html={documents[shown]}
            editing={editing}
            onChange={(html) => setEdits((prev) => ({ ...prev, [shown]: html }))}
          />
        </div>
      </div>

      {composing && (
        <OfferLetterEmailModal
          trainer={trainer}
          config={config}
          letterHtml={documents.letter}
          termsHtml={documents.terms}
          onClose={() => setComposing(false)}
        />
      )}
    </Modal>
  );
};
