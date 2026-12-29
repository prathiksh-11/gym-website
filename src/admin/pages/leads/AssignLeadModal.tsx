import { Avatar, Modal, Select, Tag } from 'antd';
import { UserIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { trainerTypeLabel, trainerTypeTagColor } from '@/constants';
import type { Lead, Trainer } from '@/types';
import { trainerMatchesBranch } from './leadHelpers';

interface AssignLeadModalProps {
  open: boolean;
  lead: Lead | null;
  trainers: Trainer[];
  leadCountByTrainer?: Map<string, number>;
  saving: boolean;
  onCancel: () => void;
  onConfirm: (leadId: string, assignedTo: string | null) => Promise<void>;
}

export const AssignLeadModal = ({
  open,
  lead,
  trainers,
  leadCountByTrainer,
  saving,
  onCancel,
  onConfirm,
}: AssignLeadModalProps) => {
  const [selectedTrainerId, setSelectedTrainerId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (open) {
      setSelectedTrainerId(lead?.assignedTo ?? null);
    }
  }, [open, lead]);

  const candidates = useMemo(() => {
    if (!lead) return [];
    return trainers.filter(
      (t) =>
        t.status !== 'inactive' &&
        trainerMatchesBranch(t, lead.branchId),
    );
  }, [lead, trainers]);

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      onOk={async () => {
        if (!lead) return;
        await onConfirm(lead.id, selectedTrainerId);
      }}
      confirmLoading={saving}
      destroyOnClose
      centered
      width={480}
      title="Assign Lead to Trainer"
      okText="Save Assignment"
    >
      {lead ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: '#f8fafc',
              border: '1px solid rgba(22, 24, 31, 0.08)',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 15, color: '#16181f' }}>
              {lead.name}
            </div>
            <div style={{ fontSize: 13, color: '#6f7685', marginTop: 2 }}>
              {lead.mobile}
              {lead.branchName ? ` · ${lead.branchName}` : ''}
            </div>
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: 13,
                fontWeight: 600,
                marginBottom: 6,
                color: '#16181f',
              }}
            >
              Select Trainer / Employee
            </label>
            <Select
              allowClear
              showSearch
              size="large"
              style={{ width: '100%' }}
              optionFilterProp="label"
              placeholder="Choose a trainer or leave empty to unassign"
              value={selectedTrainerId ?? undefined}
              onChange={(val) => setSelectedTrainerId(val ?? null)}
              options={candidates.map((t) => {
                const count = leadCountByTrainer?.get(t.id) ?? 0;
                return {
                  value: t.id,
                  label: `${t.name} ${t.phone ?? ''}`,
                  trainer: t,
                  count,
                };
              })}
              optionRender={(option) => {
                const data = option.data as {
                  trainer: Trainer;
                  count: number;
                };
                const t = data.trainer;
                return (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '2px 0',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Avatar size={26} src={t.avatar} icon={<UserIcon className="admin-icon" />} />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>
                          {t.name}
                        </div>
                        <div style={{ fontSize: 11, color: '#6f7685' }}>
                          {trainerTypeLabel(t.trainerType)}
                          {t.phone ? ` · ${t.phone}` : ''}
                        </div>
                      </div>
                    </div>
                    <Tag color={trainerTypeTagColor(t.trainerType)}>
                      {data.count} leads
                    </Tag>
                  </div>
                );
              }}
            />
          </div>
        </div>
      ) : null}
    </Modal>
  );
};

