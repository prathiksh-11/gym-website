import { PlusOutlined, UserAddOutlined } from '@ant-design/icons';
import { Button, Empty, Select, Table, Tag } from 'antd';
import { useMemo, useState } from 'react';
import { useBranchesAll } from '@/hooks/useBranches';
import { useLeadMutations, useLeads } from '@/hooks/useLeads';
import { useTrainersAll } from '@/hooks/useTrainers';
import type { CreateLeadPayload, Lead, UpdateLeadPayload } from '@/types';
import { LeadDetailDrawer } from './LeadDetailDrawer';
import { LeadFormModal } from './LeadFormModal';
import {
  conversionStatusMeta,
  leadStatusMeta,
  renderReminderTag,
  trainerMatchesBranch,
} from './leadHelpers';

interface TrainerLeadsTabProps {
  trainerId: string;
  trainerName: string;
  trainerBranchIds?: string[];
}

export const TrainerLeadsTab = ({
  trainerId,
  trainerName,
  trainerBranchIds,
}: TrainerLeadsTabProps) => {
  const { data: branches = [] } = useBranchesAll();
  const { data: trainers = [] } = useTrainersAll();
  const { data: trainerLeadsData, isLoading } = useLeads({
    assignedTo: trainerId,
    limit: 200,
  });
  const { data: unassignedData } = useLeads({
    assignedTo: 'unassigned',
    limit: 100,
  });
  const { create, update, assign } = useLeadMutations();

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [assignPickLeadId, setAssignPickLeadId] = useState<string | undefined>(
    undefined,
  );

  const leads = trainerLeadsData?.leads ?? [];
  const summary = trainerLeadsData?.summary;

  const eligibleUnassigned = useMemo(() => {
    const branchSet = new Set((trainerBranchIds ?? []).map(String));
    const list = unassignedData?.leads ?? [];
    if (!branchSet.size) return list;
    return list.filter(
      (l) => !l.branchId || branchSet.has(String(l.branchId)),
    );
  }, [unassignedData?.leads, trainerBranchIds]);

  const activeTrainers = useMemo(
    () => trainers.filter((t) => t.status !== 'inactive'),
    [trainers],
  );

  const selectedFallback = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) ?? null,
    [leads, selectedLeadId],
  );

  const handleAssignExisting = async () => {
    if (!assignPickLeadId) return;
    await assign.mutateAsync({ leadId: assignPickLeadId, assignedTo: trainerId });
    setAssignPickLeadId(undefined);
  };

  const handleSaveLead = async (
    values: CreateLeadPayload | { id: string; payload: UpdateLeadPayload },
  ) => {
    if ('id' in values) {
      await update.mutateAsync(values);
    } else {
      await create.mutateAsync(values);
    }
    setFormOpen(false);
  };

  const defaultBranchId =
    trainerBranchIds?.[0] ??
    branches.find((b) =>
      activeTrainers.some(
        (t) => t.id === trainerId && trainerMatchesBranch(t, b.id),
      ),
    )?.id ??
    branches[0]?.id;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        className="coupon__stats"
        style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}
      >
        <div className="coupon-stat">
          <span>Assigned Leads</span>
          <strong>{summary?.total ?? 0}</strong>
        </div>
        <div className="coupon-stat">
          <span>In Progress</span>
          <strong>{(summary?.newCount ?? 0) + (summary?.inProgress ?? 0)}</strong>
        </div>
        <div className="coupon-stat">
          <span>Due / Overdue</span>
          <strong>{(summary?.overdue ?? 0) + (summary?.dueToday ?? 0)}</strong>
        </div>
        <div className="coupon-stat">
          <span>Converted</span>
          <strong>
            {summary?.converted ?? 0} ({summary?.conversionRate ?? 0}%)
          </strong>
        </div>
      </div>

      {/* Assign unassigned lead to this trainer OR create new lead */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 12,
          borderRadius: 12,
          background: '#f8fafc',
          border: '1px solid rgba(22, 24, 31, 0.08)',
        }}
      >
        <div style={{ display: 'flex', gap: 8, flex: 1, minWidth: 260 }}>
          <Select
            allowClear
            showSearch
            style={{ flex: 1 }}
            optionFilterProp="label"
            placeholder={`Assign unassigned lead to ${trainerName}…`}
            value={assignPickLeadId}
            onChange={setAssignPickLeadId}
            options={eligibleUnassigned.map((l) => ({
              value: l.id,
              label: `${l.name} (${l.mobile})${l.branchName ? ` · ${l.branchName}` : ''}`,
            }))}
          />
          <Button
            icon={<UserAddOutlined />}
            disabled={!assignPickLeadId}
            loading={assign.isPending}
            onClick={() => void handleAssignExisting()}
          >
            Assign
          </Button>
        </div>

        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditingLead(null);
            setFormOpen(true);
          }}
        >
          Add Lead for Trainer
        </Button>
      </div>

      <Table<Lead>
        rowKey="id"
        loading={isLoading}
        size="small"
        dataSource={leads}
        pagination={{ pageSize: 8 }}
        locale={{
          emptyText: (
            <Empty description={`No leads assigned to ${trainerName} yet`} />
          ),
        }}
        onRow={(record) => ({
          onClick: () => setSelectedLeadId(record.id),
          style: { cursor: 'pointer' },
        })}
        columns={[
          {
            title: 'Lead',
            dataIndex: 'name',
            render: (_, r) => (
              <div>
                <strong>{r.name}</strong>
                <div style={{ fontSize: 12, color: '#6f7685' }}>
                  {r.mobile}
                </div>
              </div>
            ),
          },
          {
            title: 'Stage',
            dataIndex: 'status',
            render: (s: Lead['status']) => (
              <Tag color={leadStatusMeta(s).color}>
                {leadStatusMeta(s).label}
              </Tag>
            ),
          },
          {
            title: 'Conversion',
            dataIndex: 'conversionStatus',
            render: (c: Lead['conversionStatus']) => (
              <Tag color={conversionStatusMeta(c).color}>
                {conversionStatusMeta(c).label}
              </Tag>
            ),
          },
          {
            title: 'Next Follow-up',
            dataIndex: 'nextFollowUpAt',
            render: (_, r) => renderReminderTag(r),
          },
        ]}
      />

      <LeadFormModal
        open={formOpen}
        editing={editingLead}
        branches={branches}
        trainers={activeTrainers}
        defaultBranchId={defaultBranchId}
        defaultTrainerId={trainerId}
        saving={create.isPending || update.isPending}
        onCancel={() => setFormOpen(false)}
        onSubmit={handleSaveLead}
      />

      <LeadDetailDrawer
        leadId={selectedLeadId}
        fallbackLead={selectedFallback}
        trainers={activeTrainers}
        onClose={() => setSelectedLeadId(null)}
        onEdit={(lead) => {
          setSelectedLeadId(null);
          setEditingLead(lead);
          setFormOpen(true);
        }}
      />
    </div>
  );
};

