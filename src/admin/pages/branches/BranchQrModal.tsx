import { PrinterIcon } from 'lucide-react';
import { Button, Modal, Result, Skeleton } from 'antd';
import { useRef, useState } from 'react';
import { useBranchQrPoster } from '@/hooks/useBranches';
import type { Branch } from '@/types';

interface BranchQrModalProps {
  branch: Branch | null;
  onClose: () => void;
}

/** Shows the QR poster of a branch and prints it on one A4 page. */
export const BranchQrModal = ({ branch, onClose }: BranchQrModalProps) => {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const { data: html, isFetching, error, refetch } = useBranchQrPoster(branch?.id);
  const message = (error as { message?: string } | null)?.message;

  const print = () => {
    frame.current?.contentWindow?.focus();
    frame.current?.contentWindow?.print();
  };

  const close = () => {
    setReady(false);
    onClose();
  };

  return (
    <Modal
      open={Boolean(branch)}
      onCancel={close}
      title="Gym QR poster"
      width={440}
      centered
      destroyOnHidden
      footer={[
        <Button key="close" onClick={close}>
          Close
        </Button>,
        <Button
          key="print"
          type="primary"
          icon={<PrinterIcon className="admin-icon" />}
          disabled={!html || isFetching || !ready}
          onClick={print}
        >
          Print
        </Button>,
      ]}
    >
      {isFetching ? (
        <div className="brch-qr">
          <Skeleton.Node active className="brch-qr__loading" />
        </div>
      ) : error || !html ? (
        <Result
          status="warning"
          title="Could not load the QR poster"
          subTitle={message}
          extra={<Button onClick={() => void refetch()}>Try again</Button>}
        />
      ) : (
        <>
          <div className="brch-qr">
            <iframe
              ref={frame}
              title={`QR poster of ${branch?.name ?? 'branch'}`}
              srcDoc={html}
              sandbox="allow-same-origin allow-modals"
              onLoad={() => setReady(true)}
            />
          </div>
          <p className="brch-qr__help">
            Print on A4 and place it at the gym entrance. The code stays the
            same each time you print.
          </p>
        </>
      )}
    </Modal>
  );
};
