import {
  BellOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PhoneOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  UserAddOutlined,
  UserOutlined,
} from '@ant-design/icons';
import {
  Avatar,
  Button,
  Empty,
  Input,
  Popconfirm,
  Segmented,
  Select,
  Table,
  Tag,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  AlertCircle,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Target,
  UserCheck,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageSkeleton } from '@/components/common';
import {
  LEAD_CONVERSION_STATUS_OPTIONS,
  LEAD_STATUS_OPTIONS,
  PAGE_SIZE_OPTIONS,
  trainerTypeLabel,
  trainerTypeTagColor,
} from '@/constants';
import { useBranchesAll } from '@/hooks/useBranches';
import {
  useLeadMutations,
  useLeadReminders,
  useLeads,
  useLeadsByTrainer,
} from '@/hooks/useLeads';
import { useTrainersAll } from '@/hooks/useTrainers';
import { useAuthStore } from '@/store/auth.store';
import type {
  CreateLeadPayload,
  Lead,
  TrainerLeadOverviewItem,
  UpdateLeadPayload,
} from '@/types';
import { AssignLeadModal } from './AssignLeadModal';
import { LeadDetailDrawer } from './LeadDetailDrawer';
import { LeadFormModal } from './LeadFormModal';
import {
  conversionStatusMeta,
  leadStatusMeta,
  renderReminderTag,
  trainerMatchesBranch,
} from './leadHelpers';

type ViewMode = 'all' | 'by_trainer';

export const LeadsPage = () => {
  const user = useAuthStore((s) => s.user);
  const isBranchManager = user?.role === 'Branch Manager';

  const [viewMode, setViewMode] = useState<ViewMode>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [assignedFilter, setAssignedFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [conversionFilter, setConversionFilter] = useState<string>('all');
  const [reminderFilter, setReminderFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [showRemindersStrip, setShowRemindersStrip] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [defaultTrainerForCreate, setDefaultTrainerForCreate] = useState<
    string | undefined
  >(undefined);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [assigningLead, setAssigningLead] = useState<Lead | null>(null);

  const { data: branches = [] } = useBranchesAll();
  const { data: trainers = [] } = useTrainersAll();

  const visibleBranches = useMemo(() => {
    if (!isBranchManager) return branches;
    const allowed = new Set(
      (user?.branchIds?.length
        ? user.branchIds
        : user?.branchId
          ? [user.branchId]
          : []
      ).map(String),
    );
    if (!allowed.size) return branches;
    return branches.filter((b) => allowed.has(String(b.id)));
  }, [branches, isBranchManager, user?.branchId, user?.branchIds]);

  const {
    data: leadsData,
    isLoading: loadingLeads,
    isFetching: fetchingLeads,
    refetch: refetchLeads,
  } = useLeads({
    branchId: branchFilter,
    assignedTo: assignedFilter,
    status: statusFilter,
    conversionStatus: conversionFilter,
    reminderFilter,
    search,
    limit: 200,
  });

  const {
    data: trainerOverview,
    isLoading: loadingByTrainer,
    isFetching: fetchingByTrainer,
    refetch: refetchByTrainer,
  } = useLeadsByTrainer({
    branchId: branchFilter,
    status: statusFilter,
    conversionStatus: conversionFilter,
    reminderFilter,
    search: viewMode === 'by_trainer' ? search : undefined,
  });

  const { data: remindersData } = useLeadReminders({
    branchId: branchFilter,
  });

  const { create, update, assign, remove } = useLeadMutations();

  const leads = leadsData?.leads ?? [];
  const summary = leadsData?.summary ?? trainerOverview?.summary;

  const activeTrainers = useMemo(
    () => trainers.filter((t) => t.status !== 'inactive'),
    [trainers],
  );

  const leadCountByTrainer = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of trainerOverview?.trainers ?? []) {
      map.set(t.id, t.leadSummary.total);
    }
    return map;
  }, [trainerOverview?.trainers]);

  const selectedFallbackLead = useMemo(() => {
    if (!selectedLeadId) return null;
    const fromAll = leads.find((l) => l.id === selectedLeadId);
    if (fromAll) return fromAll;
    for (const t of trainerOverview?.trainers ?? []) {
      const hit = t.leads.find((l) => l.id === selectedLeadId);
      if (hit) return hit;
    }
    return (
      trainerOverview?.unassignedLeads.find((l) => l.id === selectedLeadId) ??
      null
    );
  }, [selectedLeadId, leads, trainerOverview]);

  const openCreateModal = (trainerId?: string) => {
    setEditingLead(null);
    setDefaultTrainerForCreate(trainerId);
    setFormOpen(true);
  };

  const openEditModal = (lead: Lead) => {
    setEditingLead(lead);
    setDefaultTrainerForCreate(undefined);
    setFormOpen(true);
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

  const buildColumns = (hideTrainerSelect = false): ColumnsType<Lead> => [
    {
      title: 'Lead',
      dataIndex: 'name',
      width: 220,
      render: (_, record) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <strong style={{ color: '#16181f', lineHeight: 1.3 }}>
            {record.name}
          </strong>
          <a
            href={`tel:${record.mobile}`}
            onClick={(e) => e.stopPropagation()}
            className="emp-phone"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 12.5,
              whiteSpace: 'nowrap',
              width: 'fit-content',
            }}
          >
            <PhoneOutlined style={{ fontSize: 12 }} />
            <span>{record.mobile}</span>
          </a>
        </div>
      ),
    },
    {
      title: 'Branch',
      dataIndex: 'branchName',
      width: 160,
      render: (_, record) => (
        <div style={{ fontWeight: 500, fontSize: 13 }}>
          {record.branchName || '—'}
        </div>
      ),
    },
    ...(!hideTrainerSelect
      ? [
          {
            title: 'Assigned Trainer',
            dataIndex: 'assignedTo',
            width: 210,
            render: (_: unknown, record: Lead) => {
              const branchCandidates = activeTrainers.filter((t) =>
                trainerMatchesBranch(t, record.branchId),
              );
              return (
                <div onClick={(e) => e.stopPropagation()}>
                  <Select
                    allowClear
                    showSearch
                    size="small"
                    style={{ width: '100%' }}
                    optionFilterProp="label"
                    placeholder="Assign trainer"
                    value={record.assignedTo ?? undefined}
                    loading={
                      assign.isPending && assign.variables?.leadId === record.id
                    }
                    onChange={(val) =>
                      void assign.mutateAsync({
                        leadId: record.id,
                        assignedTo: val ?? null,
                      })
                    }
                    options={branchCandidates.map((t) => ({
                      value: t.id,
                      label: `${t.name} (${trainerTypeLabel(t.trainerType)})`,
                    }))}
                  />
                </div>
              );
            },
          } as ColumnsType<Lead>[number],
        ]
      : []),
    {
      title: 'Stage',
      dataIndex: 'status',
      width: 130,
      render: (status: Lead['status']) => {
        const meta = leadStatusMeta(status);
        return (
          <Tag color={meta.color} style={{ borderRadius: 8, fontWeight: 600 }}>
            {meta.label}
          </Tag>
        );
      },
    },
    {
      title: 'Conversion',
      dataIndex: 'conversionStatus',
      width: 130,
      render: (status: Lead['conversionStatus']) => {
        const meta = conversionStatusMeta(status);
        return (
          <Tag color={meta.color} style={{ borderRadius: 8, fontWeight: 600 }}>
            {meta.label}
          </Tag>
        );
      },
    },
    {
      title: 'Follow-up & Reminder',
      dataIndex: 'nextFollowUpAt',
      width: 210,
      render: (_, record) => (
        <div>
          <div>{renderReminderTag(record)}</div>
          <div style={{ fontSize: 11.5, color: '#6f7685', marginTop: 3 }}>
            {record.followUpCount} follow-up{record.followUpCount === 1 ? '' : 's'}
            {record.lastFollowUpNotes
              ? ` · ${record.lastFollowUpNotes.slice(0, 32)}${record.lastFollowUpNotes.length > 32 ? '…' : ''}`
              : ''}
          </div>
        </div>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 155,
      render: (_, record) => (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ display: 'flex', gap: 4, alignItems: 'center' }}
        >
          <Tooltip title="Follow-ups & Details">
            <Button
              type="text"
              icon={<EyeOutlined style={{ color: '#ff5000' }} />}
              onClick={() => setSelectedLeadId(record.id)}
            />
          </Tooltip>
          <Tooltip title="Assign to Trainer">
            <Button
              type="text"
              icon={<UserAddOutlined />}
              onClick={() => setAssigningLead(record)}
            />
          </Tooltip>
          <Tooltip title="Edit Lead">
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => openEditModal(record)}
            />
          </Tooltip>
          <Popconfirm
            title="Delete this lead?"
            description="All follow-up history for this lead will also be removed."
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => void remove.mutateAsync(record.id)}
          >
            <Tooltip title="Delete">
              <Button type="text" danger icon={<DeleteOutlined />} />
            </Tooltip>
          </Popconfirm>
        </div>
      ),
    },
  ];

  const reminderActionableCount = remindersData?.counts.totalActionable ?? 0;

  if (loadingLeads && loadingByTrainer && !leadsData && !trainerOverview) {
    return <PageSkeleton variant="list" />;
  }

  return (
    <div className="emp">
      <header className="emp__hero">
        <div>
          <p className="emp__kicker">Sales Pipeline</p>
          <h1>Leads &amp; Follow-ups</h1>
          <p className="emp__sub">
            Track inquiries, assign leads to trainers, log follow-ups, and monitor conversion reminders.
          </p>
        </div>
        <div className="emp__hero-actions">
          <div className="emp__hero-meta">
            <Target size={18} style={{ color: '#ff5000' }} />
            <div>
              <strong>{summary?.conversionRate ?? 0}%</strong>
              <span>conversion</span>
            </div>
          </div>
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            onClick={() => openCreateModal()}
          >
            Add Lead
          </Button>
          <Button
            size="large"
            icon={<ReloadOutlined />}
            loading={fetchingLeads || fetchingByTrainer}
            onClick={() => {
              void refetchLeads();
              void refetchByTrainer();
            }}
          >
            Refresh
          </Button>
        </div>
      </header>

      {/* Follow-up Reminders Alert Banner */}
      {reminderActionableCount > 0 ? (
        <section
          style={{
            padding: '14px 18px',
            borderRadius: 18,
            background:
              (remindersData?.counts.overdue ?? 0) > 0
                ? 'linear-gradient(135deg, #fff5f5 0%, #fff0e8 100%)'
                : 'linear-gradient(135deg, #fff8f3 0%, #ffffff 100%)',
            border: '1px solid rgba(255, 80, 0, 0.2)',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background: '#ff5000',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <BellRing size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5, color: '#16181f' }}>
                  Follow-up Reminders ({reminderActionableCount} actionable)
                </div>
                <div style={{ fontSize: 12.5, color: '#6f7685' }}>
                  {remindersData?.counts.overdue ?? 0} overdue ·{' '}
                  {remindersData?.counts.dueToday ?? 0} due today ·{' '}
                  {remindersData?.counts.upcoming ?? 0} upcoming in 48h
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <Button
                size="small"
                danger={(remindersData?.counts.overdue ?? 0) > 0}
                type={reminderFilter === 'overdue' ? 'primary' : 'default'}
                onClick={() => {
                  setViewMode('all');
                  setReminderFilter(reminderFilter === 'overdue' ? 'all' : 'overdue');
                }}
              >
                Overdue ({remindersData?.counts.overdue ?? 0})
              </Button>
              <Button
                size="small"
                type={reminderFilter === 'due_today' ? 'primary' : 'default'}
                onClick={() => {
                  setViewMode('all');
                  setReminderFilter(reminderFilter === 'due_today' ? 'all' : 'due_today');
                }}
              >
                Due Today ({remindersData?.counts.dueToday ?? 0})
              </Button>
              <Button
                size="small"
                type={reminderFilter === 'upcoming' ? 'primary' : 'default'}
                onClick={() => {
                  setViewMode('all');
                  setReminderFilter(reminderFilter === 'upcoming' ? 'all' : 'upcoming');
                }}
              >
                Upcoming ({remindersData?.counts.upcoming ?? 0})
              </Button>
              <Button
                size="small"
                type="link"
                onClick={() => setShowRemindersStrip((prev) => !prev)}
              >
                {showRemindersStrip ? 'Hide queue' : 'Show queue'}
              </Button>
            </div>
          </div>

          {showRemindersStrip ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                gap: 10,
                marginTop: 12,
              }}
            >
              {[
                ...(remindersData?.overdue ?? []),
                ...(remindersData?.dueToday ?? []),
                ...(remindersData?.upcoming ?? []),
              ]
                .slice(0, 6)
                .map((lead) => (
                  <div
                    key={lead.id}
                    onClick={() => setSelectedLeadId(lead.id)}
                    style={{
                      cursor: 'pointer',
                      padding: '12px 14px',
                      borderRadius: 14,
                      background: '#fff',
                      border: '1px solid rgba(22, 24, 31, 0.08)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <strong
                        style={{
                          fontSize: 14,
                          color: '#16181f',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {lead.name}
                      </strong>
                      {renderReminderTag(lead)}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12.5,
                          color: '#6f7685',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {lead.assignedToName || 'Unassigned'} · {lead.mobile}
                      </span>
                      <Button
                        size="small"
                        type="primary"
                        ghost
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLeadId(lead.id);
                        }}
                      >
                        Follow up
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* KPI Summary Strip — 5 balanced columns */}
      <section className="coupon__stats" aria-label="Lead summary metrics">
        <article className="coupon-stat">
          <span>
            <Users size={12} style={{ marginRight: 5, verticalAlign: -2 }} />
            Total Leads
          </span>
          <strong>{summary?.total ?? 0}</strong>
        </article>
        <article className="coupon-stat">
          <span>
            <CalendarClock
              size={12}
              style={{ marginRight: 5, verticalAlign: -2 }}
            />
            In Pipeline
          </span>
          <strong>{(summary?.newCount ?? 0) + (summary?.inProgress ?? 0)}</strong>
        </article>
        <article className="coupon-stat">
          <span>
            <CheckCircle2
              size={12}
              style={{ marginRight: 5, verticalAlign: -2, color: '#16a34a' }}
            />
            Converted
          </span>
          <strong>{summary?.converted ?? 0}</strong>
        </article>
        <article className="coupon-stat">
          <span>
            <AlertCircle
              size={12}
              style={{ marginRight: 5, verticalAlign: -2, color: '#e11d48' }}
            />
            Overdue / Due Today
          </span>
          <strong>
            {(summary?.overdue ?? 0) + (summary?.dueToday ?? 0)}
          </strong>
        </article>
        <article className="coupon-stat">
          <span>
            <UserCheck
              size={12}
              style={{ marginRight: 5, verticalAlign: -2, color: '#ff5000' }}
            />
            Unassigned
          </span>
          <strong>{summary?.unassigned ?? 0}</strong>
        </article>
      </section>

      <section className="emp__panel">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            marginBottom: 16,
          }}
        >
          {/* Row 1: View mode switcher + Search */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 12,
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Segmented
              size="large"
              value={viewMode}
              onChange={(v) => setViewMode(v as ViewMode)}
              options={[
                {
                  label: `All Leads (${summary?.total ?? leads.length})`,
                  value: 'all',
                },
                {
                  label: `By Trainer (${trainerOverview?.trainers.length ?? 0})`,
                  value: 'by_trainer',
                },
              ]}
            />

            <Input
              allowClear
              size="large"
              prefix={<SearchOutlined />}
              placeholder={
                viewMode === 'by_trainer'
                  ? 'Search trainer name, mobile, or code…'
                  : 'Search lead name or mobile…'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ flex: '1 1 280px', maxWidth: 380 }}
            />
          </div>

          {/* Row 2: Balanced filter grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 10,
            }}
          >
            <Select
              size="large"
              value={branchFilter}
              onChange={setBranchFilter}
              options={[
                { value: 'all', label: 'All Branches' },
                ...visibleBranches.map((b) => ({
                  value: b.id,
                  label: b.name,
                })),
              ]}
            />

            {viewMode === 'all' ? (
              <Select
                size="large"
                showSearch
                optionFilterProp="label"
                value={assignedFilter}
                onChange={setAssignedFilter}
                options={[
                  { value: 'all', label: 'All Trainers' },
                  { value: 'unassigned', label: 'Unassigned Only' },
                  ...activeTrainers.map((t) => ({
                    value: t.id,
                    label: t.name,
                  })),
                ]}
              />
            ) : null}

            <Select
              size="large"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: 'All Stages' },
                ...LEAD_STATUS_OPTIONS,
              ]}
            />

            <Select
              size="large"
              value={conversionFilter}
              onChange={setConversionFilter}
              options={[
                { value: 'all', label: 'All Conversion' },
                ...LEAD_CONVERSION_STATUS_OPTIONS,
              ]}
            />

            <Select
              size="large"
              value={reminderFilter}
              onChange={setReminderFilter}
              options={[
                { value: 'all', label: 'All Follow-ups' },
                { value: 'overdue', label: 'Overdue' },
                { value: 'due_today', label: 'Due Today' },
                { value: 'due_or_overdue', label: 'Due or Overdue' },
                { value: 'upcoming', label: 'Upcoming (48h)' },
              ]}
            />
          </div>
        </div>

        {viewMode === 'all' ? (
          <Table<Lead>
            rowKey="id"
            loading={loadingLeads}
            dataSource={leads}
            className="emp__table"
            onRow={(record) => ({
              onClick: () => setSelectedLeadId(record.id),
              style: { cursor: 'pointer' },
            })}
            locale={{
              emptyText: (
                <Empty description="No leads found matching your filters" />
              ),
            }}
            pagination={{
              pageSize: 12,
              showSizeChanger: true,
              pageSizeOptions: PAGE_SIZE_OPTIONS.map(String),
              showTotal: (total) => `${total} ${total === 1 ? 'lead' : 'leads'}`,
            }}
            columns={buildColumns(false)}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Unassigned Leads Queue */}
            {(trainerOverview?.unassignedLeads.length ?? 0) > 0 ? (
              <div
                style={{
                  borderRadius: 14,
                  border: '1px dashed rgba(255, 80, 0, 0.35)',
                  background: '#fffaf7',
                  padding: 16,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 10,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 15, color: '#16181f' }}>
                    Unassigned Leads ({trainerOverview?.unassignedLeads.length ?? 0})
                    <span
                      style={{
                        fontWeight: 400,
                        fontSize: 12.5,
                        color: '#6f7685',
                        marginLeft: 8,
                      }}
                    >
                      Assign these leads to a trainer below
                    </span>
                  </div>
                </div>
                <Table<Lead>
                  rowKey="id"
                  size="small"
                  pagination={false}
                  dataSource={trainerOverview?.unassignedLeads ?? []}
                  columns={buildColumns(false)}
                  onRow={(record) => ({
                    onClick: () => setSelectedLeadId(record.id),
                    style: { cursor: 'pointer' },
                  })}
                />
              </div>
            ) : null}

            {/* Trainer List & Their Leads */}
            <Table<TrainerLeadOverviewItem>
              rowKey="id"
              loading={loadingByTrainer}
              dataSource={trainerOverview?.trainers ?? []}
              className="emp__table"
              locale={{
                emptyText: <Empty description="No trainers found" />,
              }}
              pagination={{
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (total) => `${total} trainers`,
              }}
              expandable={{
                defaultExpandAllRows: false,
                rowExpandable: () => true,
                expandedRowRender: (trainer) => (
                  <div style={{ padding: '6px 0' }}>
                    {trainer.leads.length > 0 ? (
                      <Table<Lead>
                        rowKey="id"
                        size="small"
                        pagination={false}
                        dataSource={trainer.leads}
                        columns={buildColumns(true)}
                        onRow={(record) => ({
                          onClick: () => setSelectedLeadId(record.id),
                          style: { cursor: 'pointer' },
                        })}
                      />
                    ) : (
                      <div
                        style={{
                          padding: '16px 12px',
                          textAlign: 'center',
                          color: '#6f7685',
                        }}
                      >
                        No leads assigned to {trainer.name} yet.{' '}
                        <Button
                          type="link"
                          size="small"
                          onClick={() => openCreateModal(trainer.id)}
                        >
                          + Add lead for {trainer.name}
                        </Button>
                      </div>
                    )}
                  </div>
                ),
              }}
              columns={[
                {
                  title: 'Trainer / Employee',
                  dataIndex: 'name',
                  render: (_, trainer) => (
                    <div className="emp-member">
                      <Avatar
                        size={38}
                        src={trainer.image}
                        icon={<UserOutlined />}
                      />
                      <div>
                        <strong>{trainer.name}</strong>
                        <small>
                          {trainer.employeeCode
                            ? `${trainer.employeeCode} · `
                            : ''}
                          <Tag
                            color={trainerTypeTagColor(trainer.type)}
                            style={{ marginLeft: 4 }}
                          >
                            {trainerTypeLabel(trainer.type)}
                          </Tag>
                        </small>
                        {trainer.branchNames.length ? (
                          <div style={{ fontSize: 11.5, color: '#6f7685' }}>
                            {trainer.branchNames.join(', ')}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ),
                },
                {
                  title: 'Total Leads',
                  dataIndex: ['leadSummary', 'total'],
                  width: 110,
                  render: (val: number) => <strong>{val}</strong>,
                },
                {
                  title: 'Active Pipeline',
                  width: 130,
                  render: (_, t) => (
                    <Tag color="blue">
                      {t.leadSummary.newCount + t.leadSummary.inProgress} active
                    </Tag>
                  ),
                },
                {
                  title: 'Reminders Due',
                  width: 155,
                  render: (_, t) => {
                    const overdue = t.leadSummary.overdue;
                    const dueToday = t.leadSummary.dueToday;
                    if (!overdue && !dueToday) {
                      return (
                        <span style={{ color: '#6f7685', fontSize: 12 }}>
                          All clear
                        </span>
                      );
                    }
                    return (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {overdue > 0 ? (
                          <Tag color="red">
                            <BellOutlined /> {overdue} overdue
                          </Tag>
                        ) : null}
                        {dueToday > 0 ? (
                          <Tag color="orange">{dueToday} today</Tag>
                        ) : null}
                      </div>
                    );
                  },
                },
                {
                  title: 'Converted',
                  width: 130,
                  render: (_, t) => (
                    <span>
                      <Tag color="green">{t.leadSummary.converted}</Tag>
                      <span style={{ fontSize: 12, color: '#6f7685' }}>
                        ({t.leadSummary.conversionRate}%)
                      </span>
                    </span>
                  ),
                },
                {
                  title: 'Actions',
                  key: 'trainer-actions',
                  width: 180,
                  render: (_, trainer) => (
                    <div
                      style={{ display: 'flex', gap: 6 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        size="small"
                        type="primary"
                        ghost
                        icon={<PlusOutlined />}
                        onClick={() => openCreateModal(trainer.id)}
                      >
                        Add Lead
                      </Button>
                      <Button
                        size="small"
                        onClick={() => {
                          setAssignedFilter(trainer.id);
                          setViewMode('all');
                        }}
                      >
                        View ({trainer.leadSummary.total})
                      </Button>
                    </div>
                  ),
                },
              ]}
            />
          </div>
        )}
      </section>

      <LeadFormModal
        open={formOpen}
        editing={editingLead}
        branches={visibleBranches}
        trainers={activeTrainers}
        defaultBranchId={
          branchFilter !== 'all' ? branchFilter : visibleBranches[0]?.id
        }
        defaultTrainerId={defaultTrainerForCreate}
        saving={create.isPending || update.isPending}
        onCancel={() => setFormOpen(false)}
        onSubmit={handleSaveLead}
      />

      <AssignLeadModal
        open={Boolean(assigningLead)}
        lead={assigningLead}
        trainers={activeTrainers}
        leadCountByTrainer={leadCountByTrainer}
        saving={assign.isPending}
        onCancel={() => setAssigningLead(null)}
        onConfirm={async (leadId, assignedTo) => {
          await assign.mutateAsync({ leadId, assignedTo });
          setAssigningLead(null);
        }}
      />

      <LeadDetailDrawer
        leadId={selectedLeadId}
        fallbackLead={selectedFallbackLead}
        trainers={activeTrainers}
        onClose={() => setSelectedLeadId(null)}
        onEdit={(lead) => {
          setSelectedLeadId(null);
          openEditModal(lead);
        }}
      />
    </div>
  );
};
