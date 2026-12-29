import { FileTextIcon, SendIcon } from 'lucide-react';
import { Alert, Button, Input, message as toast, Modal } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { trainerService } from '@/services/trainer.service';
import type { Trainer } from '@/types';
import { keyTerms, type OfferLetterConfig } from '@/utils/offer-letter-template';

interface OfferLetterEmailModalProps {
  trainer: Trainer;
  config: OfferLetterConfig;
  letterHtml: string;
  termsHtml: string;
  onClose: () => void;
}

const WEBSITE = 'https://gameonfitness.in';

/** The salary stays out of the message: it is only in the attached letter. */
const buildMessage = (trainer: Trainer, config: OfferLetterConfig) =>
  [
    `Hi ${trainer.firstName || trainer.name},`,
    'Congratulations!',
    `As informed, your date of joining will be ${dayjs(config.dateOfJoining).format('DD-MM-YYYY')}. We are pleased to offer you a job in our company as ${config.designation}. We trust that your knowledge, skills and experience will be among our most valuable assets.`,
    'Below are a few terms and conditions.',
    keyTerms(config)
      .map((term, index) => `${index + 1}) ${term}`)
      .join('\n'),
    'The offer letter and the Terms & Conditions are attached to this email.',
    'Please acknowledge this email and send us the signed Terms & Conditions document.',
    [
      'Regards,',
      config.signatoryName,
      config.signatoryTitle,
      config.companyName,
      config.companyAddress,
      `Mobile: ${config.companyPhone}`,
      `Web: ${WEBSITE}`,
    ].join('\n'),
  ].join('\n\n');

/** Write the email and send it with the offer letter and the terms attached as PDFs. */
export const OfferLetterEmailModal = ({
  trainer,
  config,
  letterHtml,
  termsHtml,
  onClose,
}: OfferLetterEmailModalProps) => {
  const [subject, setSubject] = useState(
    `Offer Letter – ${config.designation} | ${config.companyName}`,
  );
  const [message, setMessage] = useState(() => buildMessage(trainer, config));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const send = async () => {
    setSending(true);
    setError('');
    try {
      const { email } = await trainerService.emailOfferLetter(trainer.id, {
        subject,
        message,
        letterHtml,
        termsHtml,
        refNo: config.refNo,
      });
      toast.success(`Offer letter sent to ${email}`);
      onClose();
    } catch (err) {
      setError((err as { message?: string }).message || 'The email could not be sent.');
      setSending(false);
    }
  };

  return (
    <Modal
      open
      centered
      width={640}
      title="Email Offer Letter"
      onCancel={onClose}
      closable={!sending}
      keyboard={!sending}
      maskClosable={false}
      footer={[
        <Button key="cancel" onClick={onClose} disabled={sending}>
          Cancel
        </Button>,
        <Button
          key="send"
          type="primary"
          icon={<SendIcon className="admin-icon" />}
          loading={sending}
          disabled={!subject.trim() || !message.trim()}
          onClick={send}
        >
          {sending ? 'Sending…' : 'Send Email'}
        </Button>,
      ]}
    >
      <div className="offer-email">
        {error && <Alert type="error" showIcon message={error} />}

        <div className="offer-modal__field">
          <label htmlFor="offer-email-to">To</label>
          <Input id="offer-email-to" value={trainer.email} readOnly variant="filled" />
        </div>

        <div className="offer-modal__field">
          <label htmlFor="offer-email-subject">Subject</label>
          <Input
            id="offer-email-subject"
            value={subject}
            maxLength={200}
            disabled={sending}
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>

        <div className="offer-modal__field">
          <label htmlFor="offer-email-message">Message</label>
          <Input.TextArea
            id="offer-email-message"
            value={message}
            maxLength={5000}
            autoSize={{ minRows: 10, maxRows: 16 }}
            disabled={sending}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        <div className="offer-email__file">
          <FileTextIcon className="admin-icon" />
          <span>2 PDFs attached: Offer Letter, Terms &amp; Conditions</span>
        </div>
      </div>
    </Modal>
  );
};
