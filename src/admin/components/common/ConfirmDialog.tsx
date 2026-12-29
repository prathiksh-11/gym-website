import { Modal } from 'antd';
import { AlertCircleIcon } from 'lucide-react';

interface ConfirmOptions {
  title?: string;
  content?: string;
  onOk: () => void | Promise<void>;
}

export const confirmDelete = ({
  title = 'Delete item?',
  content = 'This action cannot be undone.',
  onOk,
}: ConfirmOptions) => {
  Modal.confirm({
    title,
    content,
    icon: <AlertCircleIcon className="admin-icon" />,
    okText: 'Delete',
    okType: 'danger',
    cancelText: 'Cancel',
    onOk,
  });
};
