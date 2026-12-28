import {
  CheckCircleOutlined,
  MessageOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import {
  Button,
  Empty,
  Input,
  Modal,
  Segmented,
  Select,
  Switch,
  Table,
  Tag,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Clock3,
  LifeBuoy,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BranchCell } from '@/components/common';
import {
  PAGE_SIZE_OPTIONS,
  TICKET_CATEGORY_OPTIONS,
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS_OPTIONS,
  trainerTypeLabel,
} from '@/constants';
import { useBranchesAll } from '@/hooks/useBranches';
import {
  useTicketMutations,
  useTickets,
  useTicketsAll,
} from '@/hooks/useTickets';
import { useTrainersAll } from '@/hooks/useTrainers';
import { useAuthStore } from '@/store/auth.store';
import type {
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '@/types';
import { formatDateTime } from '@/utils/format';
import { CreateTicketModal } from './CreateTicketModal';
import { TicketDetailDrawer } from './TicketDetailDrawer';

type StatusFilter = 'all' | TicketStatus;

const statusMeta = (status: TicketStatus) =>
  TICKET_STATUS_OPTIONS.find((s) => s.value === status) ?? {
    value: status,
    label: status,
    color: 'default',
  };

const priorityMeta = (priority: TicketPriority) =>
  TICKET_PRIORITY_OPTIONS.find((p) => p.value === priority) ?? {
    value: priority,
    label: priority,
    color: 'default',
  };

const categoryLabel = (category: TicketCategory) =>
  TICKET_CATEGORY_OPTIONS.find((c) => c.value === category)?.label ?? category;

export const TicketList = () => {
  const user = useAuthStore((s) => s.user);
  const isBranchManager = user?.role === 'Branch Manager';

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TicketPriority>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TicketCategory>('all');
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // A notification opens its ticket with /tickets?id=…
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedId = searchParams.get('id');
  useEffect(() => {
    if (!linkedId) return;
    setSelectedTicketId(linkedId);
    setSearchParams({}, { replace: true });
  }, [linkedId, setSearchParams]);

  const [closingTicket, setClosingTicket] = useState<Ticket | null>(null);
  const [closeReason, setCloseReason] = useState('');

  const { data: allTickets = [] } = useTicketsAll();
  const {
    data: pagedTickets,
    isLoading,
    isFetching,
    refetch,
  } = useTickets({
    page,
    pageSize,
    search,
    status: statusFilter,
    branchId: branchFilter,
    priority: priorityFilter,
    category: categoryFilter,
    unassignedOnly,
  });

  const { data: branches = [] } = useBranchesAll();
  const { data: trainers = [] } = useTrainersAll();
  const { assign, updateStatus } = useTicketMutations();

  const branchNameById = useMemo(
    () => new Map(branches.map((b) => [String(b.id), b.name])),
    [branches],
  );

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
    return allowed.size > 0
      ? branches.filter((b) => allowed.has(String(b.id)))
      : branches;
  }, [branches, isBranchManager, user?.branchId, user?.branchIds]);

  const counts = useMemo(
    () => ({
      total: allTickets.length,
      open: allTickets.filter((t) => t.status === 'open').length,
      inProgress: allTickets.filter((t) => t.status === 'in_progress').length,
      waiting: allTickets.filter((t) => t.status === 'waiting_on_customer').length,
      closedOrResolved: allTickets.filter(
        (t) => t.status === 'resolved' || t.status === 'closed',
      ).length,
      unassigned: allTickets.filter(
        (t) => !t.assignedToId && t.status !== 'closed' && t.status !== 'resolved',
      ).length,
    }),
    [allTickets],
  );

  const selectedFallback = useMemo(
    () =>
      allTickets.find((t) => t.id === selectedTicketId) ??
      pagedTickets.data.find((t) => t.id === selectedTicketId) ??
      null,
    [allTickets, pagedTickets.data, selectedTicketId],
  );

  const employeesForBranch = (branchId?: string) => {
    const active = trainers.filter((t) => t.status !== 'inactive');
    if (!branchId) return active;
    const scoped = active.filter(
      (t) =>
        String(t.branchId) === String(branchId) ||
        t.branchIds?.some((id) => String(id) === String(branchId)),
    );
    return scoped.length > 0 ? scoped : active;
  };

  const handleQuickAssign = (ticket: Ticket, employeeId?: string) => {
    const chosen = employeeId
      ? trainers.find((t) => String(t.id) === String(employeeId))
      : undefined;

    void assign.mutateAsync({
      ticketId: ticket.id,
      assignedToId: employeeId ?? null,
      assigneeName: chosen?.name ?? null,
      assigneeRole: chosen
        ? trainerTypeLabel(chosen.trainerType ?? chosen.roleName)
        : null,
    });
  };

  const handleQuickClose = async () => {
    if (!closingTicket) return;
    await updateStatus.mutateAsync({
      ticketId: closingTicket.id,
      status: 'closed',
      note: closeReason.trim() || undefined,
    });
    setClosingTicket(null);
    setCloseReason('');
  };

  const columns: ColumnsType<Ticket> = [
    {
      title: 'Ticket',
      width: 280,
      render: (_, r) => (
        <div className="ticket-cell-main">
          <div className="ticket-cell-main__top">
            <span className="ticket-number-pill">{r.ticketNumber}</span>
            {r.isNew ? (
              <Tag color="red" style={{ margin: 0, fontSize: 11, fontWeight: 600 }}>
                New
              </Tag>
            ) : null}
            <Tag style={{ margin: 0, fontSize: 11 }}>
              {categoryLabel(r.category)}
            </Tag>
          </div>
          <button
            type="button"
            className="ticket-subject-link"
            onClick={() => setSelectedTicketId(r.id)}
          >
            {r.subject}
          </button>
          <span className="ticket-cell-main__desc">
            {r.description ||
              [
                r.voiceNoteUrl ? 'Voice note' : '',
                r.attachments?.length ? `${r.attachments.length} photo(s)` : '',
              ]
                .filter(Boolean)
                .join(' · ')}
          </span>
        </div>
      ),
    },
    {
      title: 'Client',
      width: 200,
      render: (_, r) => (
        <div className="devreq-person">
          <span className="devreq-avatar">
            {(r.customerName || 'C').charAt(0).toUpperCase()}
          </span>
          <div className="coupon-cell">
            <strong>{r.customerName}</strong>
            <span className="coupon-muted">
              <Smartphone size={11} style={{ verticalAlign: '-1px' }} />{' '}
              {r.customerMobile ?? 'Mobile App'}
            </span>
          </div>
        </div>
      ),
    },
    {
      title: 'Branch',
      width: 190,
      render: (_, r) => {
        const name =
          r.branchName || branchNameById.get(String(r.branchId)) || undefined;
        return <BranchCell names={name ? [name] : []} />;
      },
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      width: 110,
      render: (p: TicketPriority) => {
        const meta = priorityMeta(p);
        return (
          <Tag color={meta.color} style={{ fontWeight: 600 }}>
            {meta.label}
          </Tag>
        );
      },
    },
    {
      title: 'Assigned To',
      width: 210,
      render: (_, r) => (
        <Select
          allowClear
          showSearch
          size="small"
          optionFilterProp="label"
          style={{ width: '100%' }}
          placeholder="Assign staff…"
          value={r.assignedToId ?? undefined}
          disabled={r.status === 'closed'}
          onChange={(val) => handleQuickAssign(r, val)}
          options={employeesForBranch(r.branchId).map((emp) => ({
            value: String(emp.id),
            label: `${emp.name}`,
          }))}
        />
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      width: 150,
      render: (s: TicketStatus) => {
        const meta = statusMeta(s);
        return (
          <Tag color={meta.color} style={{ fontWeight: 600 }}>
            {meta.label}
          </Tag>
        );
      },
    },
    {
      title: 'Updated',
      width: 170,
      render: (_, r) => (
        <span className="coupon-meta">
          <Clock3 size={14} />
          {formatDateTime(r.updatedAt || r.createdAt)}
        </span>
      ),
    },
    {
      title: 'Action',
      width: 220,
      fixed: 'right',
      render: (_, r) => (
        <div className="devreq-actions">
          <Button
            type="primary"
            ghost
            size="small"
            icon={<MessageOutlined />}
            onClick={() => setSelectedTicketId(r.id)}
          >
            View &amp; Reply
          </Button>
          {r.status !== 'closed' ? (
            <Button
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => setClosingTicket(r)}
            >
              Close
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="coupon">
      <header className="coupon__hero ticket-hero">
        <div>
          <p className="coupon__kicker">Support &amp; Escalations</p>
          <h1>Tickets &amp; Complaints</h1>
          <p className="coupon__sub">
            Client complaints raised from the mobile app. Reply, assign branch
            staff, and resolve or close tickets.
          </p>
        </div>
        <div className="coupon__hero-actions">
          <div className="coupon__hero-meta">
            <LifeBuoy size={18} />
            <div>
              <strong>{counts.open + counts.inProgress}</strong>
              <span>Active issues</span>
            </div>
          </div>
          <div className="coupon__hero-meta">
            <UserCheck size={18} />
            <div>
              <strong>{counts.unassigned}</strong>
              <span>Unassigned</span>
            </div>
          </div>
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            onClick={() => setCreateOpen(true)}
          >
            Log Ticket
          </Button>
          <Button
            size="large"
            icon={<ReloadOutlined />}
            loading={isFetching}
            onClick={() => void refetch()}
          >
            Refresh
          </Button>
        </div>
      </header>

      <section className="coupon__stats" aria-label="Ticket stats">
        <article className="coupon-stat">
          <span>Total Tickets</span>
          <strong>{counts.total}</strong>
        </article>
        <article className="coupon-stat">
          <span>Open</span>
          <strong>{counts.open}</strong>
        </article>
        <article className="coupon-stat">
          <span>In Progress</span>
          <strong>{counts.inProgress}</strong>
        </article>
        <article className="coupon-stat">
          <span>Waiting on Client</span>
          <strong>{counts.waiting}</strong>
        </article>
        <article className="coupon-stat">
          <span>Resolved / Closed</span>
          <strong>{counts.closedOrResolved}</strong>
        </article>
      </section>

      <section className="coupon__panel">
        <div className="coupon__toolbar">
          <Input
            allowClear
            size="large"
            prefix={<SearchOutlined />}
            placeholder="Search ticket #, client name, mobile, or issue…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="coupon__search"
          />

          {visibleBranches.length > 1 || !isBranchManager ? (
            <Select
              size="large"
              className="coupon__select"
              value={branchFilter}
              onChange={(val) => {
                setBranchFilter(val);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Branches' },
                ...visibleBranches.map((b) => ({
                  value: String(b.id),
                  label: b.name,
                })),
              ]}
            />
          ) : null}

          <Select
            size="large"
            className="coupon__select"
            value={priorityFilter}
            onChange={(val) => {
              setPriorityFilter(val);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Priorities' },
              ...TICKET_PRIORITY_OPTIONS.map((p) => ({
                value: p.value,
                label: p.label,
              })),
            ]}
          />

          <Select
            size="large"
            className="coupon__select"
            value={categoryFilter}
            onChange={(val) => {
              setCategoryFilter(val);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Categories' },
              ...TICKET_CATEGORY_OPTIONS,
            ]}
          />

          <label className="ticket-unassigned-toggle">
            <Switch
              checked={unassignedOnly}
              onChange={(checked) => {
                setUnassignedOnly(checked);
                setPage(1);
              }}
            />
            <span>Unassigned only</span>
          </label>
        </div>

        <div style={{ marginBottom: 14, overflowX: 'auto' }}>
          <Segmented
            size="large"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val as StatusFilter);
              setPage(1);
            }}
            options={[
              { label: `All (${counts.total})`, value: 'all' },
              { label: `Open (${counts.open})`, value: 'open' },
              { label: `In Progress (${counts.inProgress})`, value: 'in_progress' },
              {
                label: `Waiting (${counts.waiting})`,
                value: 'waiting_on_customer',
              },
              {
                label: 'Resolved',
                value: 'resolved',
              },
              {
                label: 'Closed',
                value: 'closed',
              },
            ]}
          />
        </div>

        <Table<Ticket>
          rowKey="id"
          loading={isLoading}
          dataSource={pagedTickets.data}
          columns={columns}
          scroll={{ x: 1200 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No tickets match the current filters"
              />
            ),
          }}
          pagination={{
            current: pagedTickets.page,
            pageSize: pagedTickets.pageSize,
            total: pagedTickets.total,
            showSizeChanger: true,
            pageSizeOptions: PAGE_SIZE_OPTIONS,
            onChange: (nextPage, nextSize) => {
              setPage(nextPage);
              setPageSize(nextSize);
            },
          }}
        />
      </section>

      <TicketDetailDrawer
        ticketId={selectedTicketId}
        fallbackTicket={selectedFallback}
        branchNameById={branchNameById}
        onClose={() => setSelectedTicketId(null)}
      />

      <CreateTicketModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />

      <Modal
        open={Boolean(closingTicket)}
        title={`Close ${closingTicket?.ticketNumber ?? 'Ticket'}?`}
        okText="Close Ticket"
        okButtonProps={{ loading: updateStatus.isPending }}
        onCancel={() => {
          setClosingTicket(null);
          setCloseReason('');
        }}
        onOk={() => void handleQuickClose()}
        centered
      >
        <p style={{ marginBottom: 10, color: 'var(--admin-muted)' }}>
          The client will be notified on their mobile app. Add an optional
          resolution note:
        </p>
        <Input.TextArea
          rows={3}
          placeholder="Resolution summary (optional)…"
          value={closeReason}
          onChange={(e) => setCloseReason(e.target.value)}
        />
      </Modal>
    </div>
  );
};

