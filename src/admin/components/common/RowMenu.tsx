import { Button, Dropdown, type MenuProps } from 'antd';
import { MoreHorizontal } from 'lucide-react';

interface RowMenuProps {
  /** Whose row this is, for screen readers. */
  name: string;
  items: MenuProps['items'];
}

/** The "⋯" menu at the end of a table row. A click never opens the row. */
export const RowMenu = ({ name, items }: RowMenuProps) => (
  <span onClick={(e) => e.stopPropagation()}>
    <Dropdown menu={{ items }} trigger={['click']} placement="bottomRight">
      <Button
        type="text"
        icon={<MoreHorizontal size={18} />}
        aria-label={`More actions for ${name}`}
      />
    </Dropdown>
  </span>
);
