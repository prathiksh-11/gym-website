import {
  CheckOutlined,
  CloseOutlined,
  EyeOutlined,
  PaperClipOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  DatePicker,
  Drawer,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Segmented,
  Select,
  Skeleton,
  Table,
  Tag,
  Tooltip,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs, { type Dayjs } from 'dayjs';
import { CalendarOff, Clock3, FileText } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  leaveApi,
  type LeaveBalanceResponse,
  type LeaveRequestItem,
} from '@/api/leave.api';
import { PAGE_SIZE_OPTIONS } from '@/constants';
import { useBranchesAll } from '@/hooks/useBranches';
import { useAuthStore } from '@/store/auth.store';
import { formatDateTime } from '@/utils/format';

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected' | 'cancelled';

const shortBranch = (name?: string | null) =>
  !name
    ? '—'
    : name
        .replace(/^Game On Fitness\s*/i, '')
        .replace(/^(Premium Club|Luxury Club)\s*-?\s*/i, '')
        .trim() || name;

const statusLabel = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const formatDateShort = (dateStr?: string | null) => {
  if (!dateStr) return '—';
  const d = dayjs(dateStr);
  return d.isValid() ? d.format('DD MMM YYYY') : dateStr;
};

const formatDateRangeLabel = (fromStr?: string | null, toStr?: string | null) => {
  if (!fromStr) return '—';
  const from = dayjs(fromStr);
  const to = toStr ? dayjs(toStr) : from;
  if (!from.isValid()) return fromStr;
  if (!to.isValid() || from.isSame(to, 'day')) return from.format('DD MMM YYYY');
  if (from.year() === to.year()) {
    return `${from.format('DD MMM')} – ${to.format('DD MMM YYYY')}`;
  }
  return `${from.format('DD MMM YYYY')} – ${to.format('DD MMM YYYY')}`;
};

const formatDaysCount = (days?: number | null) => {
  const n = Number(days ?? 0);
  return `${n} ${n === 1 ? 'day' : 'days'}`;
};

const durationBadgeText = (item: LeaveRequestItem) => {
  if (!item.is_half_day && item.duration !== 'half_day') return 'Full day';
  if (item.half_day_session === 'first_half') return 'Half · 1st';
  if (item.half_day_session === 'second_half') return 'Half · 2nd';
  return 'Half day';
};

const isImageUrl = (url?: string | null) =>
  Boolean(url && /\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(url));

const roundHalf = (val: number) => Math.round((Number(val) || 0) * 10) / 10;

const EmployeeBalanceSummary = ({
  balance,
  loading,
}: {
  balance?: LeaveBalanceResponse;
  loading?: boolean;
}) => {
  if (loading) {
    return <Skeleton active paragraph={{ rows: 3 }} />;
  }
  if (!balance) return null;

  const wo = balance.weekly_off;
  const sl = balance.sick_leave;
  const lop = balance.loss_of_pay;

  const woUsedTotal = roundHalf(wo.used + wo.pending);
  const slUsedTotal = roundHalf(sl.used + sl.pending);
  const woPct =
    wo.entitlement > 0 ? Math.min(100, Math.round((woUsedTotal / wo.entitlement) * 100)) : 0;
  const slPct =
    sl.entitlement > 0 ? Math.min(100, Math.round((slUsedTotal / sl.entitlement) * 100)) : 0;

  const paidQuota = balance.summary.total_paid_entitlement;
  const paidUsed = roundHalf(woUsedTotal + slUsedTotal);
  const paidRemaining = Math.max(0, roundHalf(wo.remaining + sl.remaining));
  const lopTotal = lop.total_days;
  const totalLeavesTaken = roundHalf(paidUsed + lopTotal);

  return (
    <div>
      <div className="leave-quota-kpis">
        <div className="leave-quota-kpi">
          <strong>{paidQuota}d</strong>
          <span>Paid Quota</span>
        </div>
        <div className="leave-quota-kpi">
          <strong>{paidUsed}d</strong>
          <span>Paid Taken</span>
        </div>
        <div className="leave-quota-kpi">
          <strong style={{ color: paidRemaining > 0 ? '#16a34a' : '#d97706' }}>
            {paidRemaining}d
          </strong>
          <span>Paid Left</span>
        </div>
        <div className={`leave-quota-kpi ${lopTotal > 0 ? 'leave-quota-kpi--lop' : ''}`}>
          <strong>{lopTotal}d</strong>
          <span>Loss of Pay</span>
        </div>
      </div>

      <div className="leave-quota-rows">
        <div className="leave-quota-row">
          <div className="leave-quota-row__top">
            <span className="leave-quota-row__label">
              <i className="leave-quota-dot" style={{ background: '#2563eb' }} />
              Weekly Off (WO)
            </span>
            <div className="leave-quota-row__right">
              <strong>
                {woUsedTotal} / {wo.entitlement}d
              </strong>
              <Tag color={wo.remaining > 0 ? 'blue' : 'default'} style={{ margin: 0 }}>
                {wo.remaining} left
              </Tag>
            </div>
          </div>
          <div className="leave-quota-bar">
            <div
              className="leave-quota-bar__fill"
              style={{ width: `${woPct}%`, background: '#2563eb' }}
            />
          </div>
          <div className="leave-quota-row__sub">
            Approved: {wo.used}d · Pending: {wo.pending}d
          </div>
        </div>

        <div className="leave-quota-row">
          <div className="leave-quota-row__top">
            <span className="leave-quota-row__label">
              <i className="leave-quota-dot" style={{ background: '#16a34a' }} />
              Sick Leave (SL)
            </span>
            <div className="leave-quota-row__right">
              <strong>
                {slUsedTotal} / {sl.entitlement}d
              </strong>
              <Tag color={sl.remaining > 0 ? 'green' : 'default'} style={{ margin: 0 }}>
                {sl.remaining} left
              </Tag>
            </div>
          </div>
          <div className="leave-quota-bar">
            <div
              className="leave-quota-bar__fill"
              style={{ width: `${slPct}%`, background: '#16a34a' }}
            />
          </div>
          <div className="leave-quota-row__sub">
            Approved: {sl.used}d · Pending: {sl.pending}d
          </div>
        </div>

        <div className={`leave-quota-row ${lopTotal > 0 ? 'leave-quota-row--lop-active' : ''}`}>
          <div className="leave-quota-row__top">
            <span className="leave-quota-row__label">
              <i className="leave-quota-dot" style={{ background: '#dc2626' }} />
              Loss of Pay (LOP)
            </span>
            <div className="leave-quota-row__right">
              <strong style={{ color: lopTotal > 0 ? '#dc2626' : undefined }}>
                {formatDaysCount(lopTotal)}
              </strong>
              <Tag color={lopTotal > 0 ? 'error' : 'default'} style={{ margin: 0 }}>
                {lopTotal > 0 ? 'Unpaid Deduction' : 'No LOP'}
              </Tag>
            </div>
          </div>
          <div className="leave-quota-row__sub">
            Approved LOP: {lop.used}d · Pending LOP: {lop.pending}d · Total LOP: {lopTotal}d
          </div>
        </div>
      </div>

      <div className="leave-quota-footer">
        <span>Total Monthly Leave ({balance.month_label})</span>
        <strong>
          {formatDaysCount(totalLeavesTaken)} ({paidUsed}d Paid · {lopTotal}d LOP)
        </strong>
      </div>
    </div>
  );
};

export const LeaveRequestsPage = () => {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const currentUserId = user?.id ? Number(user.id) : null;

  useEffect(() => {
    document.title = 'Leave Requests | Game On Fitness Admin';
  }, []);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState<number | undefined>();
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [selectedLeave, setSelectedLeave] = useState<LeaveRequestItem | null>(null);
  const [rejecting, setRejecting] = useState<LeaveRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data: branches = [] } = useBranchesAll();

  const fromDate = dateRange?.[0] ? dateRange[0].format('YYYY-MM-DD') : undefined;
  const toDate = dateRange?.[1] ? dateRange[1].format('YYYY-MM-DD') : undefined;

  const listQueryParams = useMemo(
    () => ({
      status: statusFilter,
      branch_id: selectedBranchId,
      from_date: fromDate,
      to_date: toDate,
      search: search.trim() || undefined,
      page,
      limit: pageSize,
    }),
    [statusFilter, selectedBranchId, fromDate, toDate, search, page, pageSize],
  );

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['leave', 'team', listQueryParams],
    queryFn: () => leaveApi.list(listQueryParams),
    refetchInterval: 30000,
  });

  // Selected employee's quota snapshot inside the Details Drawer
  const detailMonthYear = useMemo(() => {
    if (!selectedLeave?.from_date) return null;
    const d = dayjs(selectedLeave.from_date);
    return d.isValid() ? { month: d.month() + 1, year: d.year() } : null;
  }, [selectedLeave?.from_date]);

  const { data: selectedUserBalance, isLoading: loadingSelectedBalance } = useQuery({
    queryKey: [
      'leave',
      'balance',
      selectedLeave?.user_id,
      detailMonthYear?.month,
      detailMonthYear?.year,
    ],
    queryFn: () =>
      leaveApi.getBalance({
        user_id: selectedLeave!.user_id,
        month: detailMonthYear?.month,
        year: detailMonthYear?.year,
      }),
    enabled: Boolean(selectedLeave?.user_id && detailMonthYear),
  });

  const invalidateLeaves = () => {
    void qc.invalidateQueries({ queryKey: ['leave'] });
  };

  const approveMutation = useMutation({
    mutationFn: (id: number) => leaveApi.approve(id),
    onSuccess: () => {
      message.success('Leave request approved');
      setSelectedLeave(null);
      invalidateLeaves();
    },
    onError: (err: { message?: string }) => {
      message.error(err.message ?? 'Failed to approve leave request');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      leaveApi.reject(id, reason),
    onSuccess: () => {
      message.success('Leave request rejected');
      setRejecting(null);
      setRejectReason('');
      setSelectedLeave(null);
      invalidateLeaves();
    },
    onError: (err: { message?: string }) => {
      message.error(err.message ?? 'Failed to reject leave request');
    },
  });

  const counts = data?.counts ?? {
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
  };
  const items = data?.items ?? [];
  const pagination = data?.pagination;

  const hasActiveFilters = Boolean(
    search.trim() || selectedBranchId || fromDate || toDate || statusFilter !== 'all',
  );

  const clearAllFilters = () => {
    setSearch('');
    setSelectedBranchId(undefined);
    setDateRange(null);
    setStatusFilter('all');
    setPage(1);
  };

  const canApproveRow = (row: LeaveRequestItem) =>
    row.status !== 'cancelled' &&
    row.status !== 'approved' &&
    currentUserId !== row.user_id;

  const canRejectRow = (row: LeaveRequestItem) =>
    row.status !== 'cancelled' &&
    row.status !== 'rejected' &&
    currentUserId !== row.user_id;

  const columns: ColumnsType<LeaveRequestItem> = [
    {
      title: 'Employee',
      width: 225,
      render: (_, r) => {
        const branch = shortBranch(r.branch_name);
        const sublineParts = [branch !== '—' ? branch : null, r.employee_role || null]
          .filter(Boolean)
          .join(' · ');
        return (
          <div className="leave-employee-cell">
            {r.employee_image ? (
              <img
                src={r.employee_image}
                alt={r.employee_name ?? ''}
                className="devreq-avatar"
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <span className="devreq-avatar">
                {(r.employee_name || '?').charAt(0).toUpperCase()}
              </span>
            )}
            <div className="leave-employee-meta">
              <Tooltip title={r.employee_name}>
                <span className="leave-employee-name">
                  {r.employee_name || `Employee #${r.user_id}`}
                </span>
              </Tooltip>
              {sublineParts && (
                <span className="leave-employee-sub">{sublineParts}</span>
              )}
              <span className="leave-employee-sub">{r.employee_mobile || '—'}</span>
            </div>
          </div>
        );
      },
    },
    {
      title: 'Leave Dates',
      width: 215,
      render: (_, r) => {
        const showPaySplit =
          r.status !== 'rejected' &&
          r.status !== 'cancelled' &&
          ((r.paid_days ?? 0) > 0 || (r.unpaid_days ?? 0) > 0);

        return (
          <div className="leave-dates-cell">
            <strong>{formatDateRangeLabel(r.from_date, r.to_date)}</strong>
            <div className="leave-tag-row">
              <Tag color="blue" style={{ margin: 0, fontWeight: 600 }}>
                {formatDaysCount(r.total_days)}
              </Tag>
              <Tag style={{ margin: 0 }}>{durationBadgeText(r)}</Tag>
            </div>
            <div className="leave-tag-row">
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>
                {r.leave_type_name || r.leave_type || 'Auto Quota'}
              </span>
              {showPaySplit && (r.paid_days ?? 0) > 0 && (
                <Tag color="success" style={{ margin: 0, fontSize: '0.72rem' }}>
                  Paid {r.paid_days}d
                </Tag>
              )}
              {showPaySplit && (r.unpaid_days ?? 0) > 0 && (
                <Tag color="error" style={{ margin: 0, fontSize: '0.72rem' }}>
                  LOP {r.unpaid_days}d
                </Tag>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Reason & Applied',
      render: (_, r) => (
        <div className="leave-reason-cell">
          <Tooltip title={r.reason}>
            <span className="leave-reason-text">{r.reason || '—'}</span>
          </Tooltip>
          <div className="leave-reason-meta">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Clock3 size={12} />
              {formatDateTime(r.requested_at)}
            </span>
            {r.attachment_url && (
              <a
                href={r.attachment_url}
                target="_blank"
                rel="noreferrer"
                className="leave-attach-link"
                onClick={(e) => e.stopPropagation()}
              >
                <PaperClipOutlined /> Attachment
              </a>
            )}
          </div>
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      width: 185,
      render: (s: string, r) => (
        <div className="leave-status-cell">
          <span className={`coupon-status devreq-status--${s}`}>
            {statusLabel(s)}
          </span>
          {r.decided_by_name && (
            <span className="leave-decided-by">by {r.decided_by_name}</span>
          )}
          {s === 'rejected' && r.rejection_reason && (
            <Tooltip title={r.rejection_reason}>
              <span className="leave-rejection-note">{r.rejection_reason}</span>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: 'Actions',
      width: 215,
      align: 'right',
      render: (_, r) => {
        const isSelfRequest = currentUserId !== null && currentUserId === r.user_id;
        const busyApprove =
          approveMutation.isPending && approveMutation.variables === r.id;

        return (
          <div
            className="devreq-actions"
            style={{ justifyContent: 'flex-end' }}
            onClick={(e) => e.stopPropagation()}
          >
            <Tooltip title="View details & quota">
              <Button
                size="small"
                icon={<EyeOutlined />}
                onClick={() => setSelectedLeave(r)}
                aria-label={`View leave request #${r.id}`}
              />
            </Tooltip>

            {canApproveRow(r) && (
              <Popconfirm
                title={
                  r.status === 'rejected'
                    ? 'Approve this previously rejected leave?'
                    : 'Approve leave request?'
                }
                description={`Approve ${formatDaysCount(r.total_days)} for ${r.employee_name || 'employee'}?`}
                okText="Approve"
                onConfirm={() => approveMutation.mutate(r.id)}
              >
                <Button
                  type="primary"
                  size="small"
                  className="leave-btn-approve"
                  icon={<CheckOutlined />}
                  loading={busyApprove}
                >
                  Approve
                </Button>
              </Popconfirm>
            )}

            {canRejectRow(r) && (
              <Button
                danger
                size="small"
                icon={<CloseOutlined />}
                onClick={() => {
                  setRejectReason('');
                  setRejecting(r);
                }}
              >
                Reject
              </Button>
            )}

            {isSelfRequest && r.status !== 'cancelled' && (
              <Tooltip title="You cannot approve or reject your own leave request">
                <Tag style={{ margin: 0 }}>Own request</Tag>
              </Tooltip>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="coupon">
      <header className="coupon__hero">
        <div>
          <p className="coupon__kicker">Time &amp; Attendance</p>
          <h1>Leave Requests</h1>
          <p className="coupon__sub">
            Review, approve, or reject staff leave requests across your branches.
          </p>
        </div>
        <div className="coupon__hero-actions" style={{ flexWrap: 'nowrap' }}>
          <div className="coupon__hero-meta">
            <CalendarOff size={18} />
            <div>
              <strong>{counts.pending}</strong>
              <span>Awaiting review</span>
            </div>
          </div>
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

      <section className="coupon__stats devreq-stats" aria-label="Leave request stats">
        <button
          type="button"
          className={`coupon-stat leave-stat-btn ${statusFilter === 'pending' ? 'leave-stat-btn--active' : ''}`}
          onClick={() => {
            setStatusFilter('pending');
            setPage(1);
          }}
        >
          <span className="leave-stat-label">
            <i className="leave-stat-dot leave-stat-dot--pending" />
            Pending
          </span>
          <strong>{counts.pending}</strong>
        </button>

        <button
          type="button"
          className={`coupon-stat leave-stat-btn ${statusFilter === 'approved' ? 'leave-stat-btn--active' : ''}`}
          onClick={() => {
            setStatusFilter('approved');
            setPage(1);
          }}
        >
          <span className="leave-stat-label">
            <i className="leave-stat-dot leave-stat-dot--approved" />
            Approved
          </span>
          <strong>{counts.approved}</strong>
        </button>

        <button
          type="button"
          className={`coupon-stat leave-stat-btn ${statusFilter === 'rejected' ? 'leave-stat-btn--active' : ''}`}
          onClick={() => {
            setStatusFilter('rejected');
            setPage(1);
          }}
        >
          <span className="leave-stat-label">
            <i className="leave-stat-dot leave-stat-dot--rejected" />
            Rejected
          </span>
          <strong>{counts.rejected}</strong>
        </button>

        <button
          type="button"
          className={`coupon-stat leave-stat-btn ${statusFilter === 'all' ? 'leave-stat-btn--active' : ''}`}
          onClick={() => {
            setStatusFilter('all');
            setPage(1);
          }}
        >
          <span className="leave-stat-label">
            <i className="leave-stat-dot leave-stat-dot--total" />
            Total Requests
          </span>
          <strong>{counts.all}</strong>
        </button>
      </section>

      <section className="coupon__panel">
        <div className="coupon__toolbar">
          <Input
            allowClear
            size="large"
            prefix={<SearchOutlined />}
            placeholder="Search employee name, mobile or reason…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="coupon__search"
          />

          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            size="large"
            placeholder="All branches"
            value={selectedBranchId}
            onChange={(v) => {
              setSelectedBranchId(v);
              setPage(1);
            }}
            style={{ minWidth: 185 }}
            options={branches.map((b) => ({
              label: shortBranch(b.name),
              value: Number(b.id),
            }))}
          />

          <DatePicker.RangePicker
            size="large"
            allowClear
            format="DD MMM YYYY"
            value={dateRange}
            onChange={(vals) => {
              setDateRange(vals ?? null);
              setPage(1);
            }}
          />
        </div>

        <div className="leave-toolbar-sub">
          <Segmented
            size="middle"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v as StatusFilter);
              setPage(1);
            }}
            options={[
              { label: `All (${counts.all})`, value: 'all' },
              { label: `Pending (${counts.pending})`, value: 'pending' },
              { label: `Approved (${counts.approved})`, value: 'approved' },
              { label: `Rejected (${counts.rejected})`, value: 'rejected' },
              { label: `Cancelled (${counts.cancelled})`, value: 'cancelled' },
            ]}
          />

          {hasActiveFilters && (
            <Button type="link" size="small" onClick={clearAllFilters}>
              Clear filters
            </Button>
          )}
        </div>

        <Table<LeaveRequestItem>
          rowKey="id"
          loading={isLoading}
          columns={columns}
          dataSource={items}
          onRow={(record) => ({
            onClick: () => setSelectedLeave(record),
            style: { cursor: 'pointer' },
          })}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No leave requests match your filters"
              />
            ),
          }}
          pagination={{
            current: pagination?.page ?? page,
            pageSize: pagination?.limit ?? pageSize,
            total: pagination?.total ?? items.length,
            showSizeChanger: true,
            pageSizeOptions: PAGE_SIZE_OPTIONS.map(String),
            showTotal: (total) => `${total} requests`,
            onChange: (nextPage, nextPageSize) => {
              setPage(nextPage);
              setPageSize(nextPageSize);
            },
          }}
          scroll={{ x: 960 }}
        />
      </section>

      {/* Leave Details Drawer */}
      <Drawer
        className="leave-drawer"
        title={
          selectedLeave ? (
            <div className="leave-drawer-title">
              <span className="leave-drawer-title__text">
                Leave Request #{selectedLeave.id}
              </span>
              <span className={`coupon-status devreq-status--${selectedLeave.status}`}>
                {statusLabel(selectedLeave.status)}
              </span>
            </div>
          ) : (
            'Leave Details'
          )
        }
        open={Boolean(selectedLeave)}
        onClose={() => setSelectedLeave(null)}
        width={560}
        destroyOnHidden
        footer={
          selectedLeave && (canApproveRow(selectedLeave) || canRejectRow(selectedLeave)) ? (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              {canRejectRow(selectedLeave) && (
                <Button
                  danger
                  size="large"
                  icon={<CloseOutlined />}
                  onClick={() => {
                    setRejectReason('');
                    setRejecting(selectedLeave);
                  }}
                >
                  Reject
                </Button>
              )}
              {canApproveRow(selectedLeave) && (
                <Popconfirm
                  title={
                    selectedLeave.status === 'rejected'
                      ? 'Approve previously rejected leave?'
                      : 'Approve leave request?'
                  }
                  description={`Approve ${formatDaysCount(selectedLeave.total_days)} for ${selectedLeave.employee_name || 'employee'}?`}
                  okText="Approve"
                  onConfirm={() => approveMutation.mutate(selectedLeave.id)}
                >
                  <Button
                    type="primary"
                    size="large"
                    className="leave-btn-approve"
                    icon={<CheckOutlined />}
                    loading={approveMutation.isPending}
                  >
                    Approve Leave
                  </Button>
                </Popconfirm>
              )}
            </div>
          ) : null
        }
      >
        {selectedLeave && (() => {
          const isInactive =
            selectedLeave.status === 'rejected' || selectedLeave.status === 'cancelled';
          const reqTotal = Number(selectedLeave.total_days ?? 0);
          const reqPaid = isInactive ? 0 : Number(selectedLeave.paid_days ?? 0);
          const reqLop = isInactive ? 0 : Number(selectedLeave.unpaid_days ?? 0);
          const paidRemaining = selectedUserBalance
            ? Math.max(
                0,
                roundHalf(
                  selectedUserBalance.weekly_off.remaining +
                    selectedUserBalance.sick_leave.remaining,
                ),
              )
            : null;
          const projectedPaid =
            paidRemaining != null ? Math.min(paidRemaining, reqTotal) : null;
          const projectedLop =
            projectedPaid != null ? Math.max(0, roundHalf(reqTotal - projectedPaid)) : null;

          return (
            <div className="leave-detail">
              <div className="leave-detail__hero">
                <div className="devreq-person">
                  {selectedLeave.employee_image ? (
                    <img
                      src={selectedLeave.employee_image}
                      alt={selectedLeave.employee_name ?? ''}
                      className="devreq-avatar"
                      style={{ width: 48, height: 48, objectFit: 'cover' }}
                    />
                  ) : (
                    <span className="devreq-avatar" style={{ width: 48, height: 48 }}>
                      {(selectedLeave.employee_name || '?').charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div>
                    <strong style={{ fontSize: '1.05rem', display: 'block' }}>
                      {selectedLeave.employee_name || `Employee #${selectedLeave.user_id}`}
                    </strong>
                    <span className="coupon-muted">
                      {shortBranch(selectedLeave.branch_name)}
                      {selectedLeave.employee_role ? ` · ${selectedLeave.employee_role}` : ''}
                      {selectedLeave.employee_mobile ? ` · ${selectedLeave.employee_mobile}` : ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className="leave-detail__grid">
                <div>
                  <small>Leave Period</small>
                  <strong>{formatDateRangeLabel(selectedLeave.from_date, selectedLeave.to_date)}</strong>
                </div>
                <div>
                  <small>Duration</small>
                  <strong>
                    {formatDaysCount(selectedLeave.total_days)} ({durationBadgeText(selectedLeave)})
                  </strong>
                </div>
                <div>
                  <small>Leave Category</small>
                  <strong>
                    {selectedLeave.leave_type_name || selectedLeave.leave_type || 'Auto Quota'}
                  </strong>
                </div>
                <div>
                  <small>Requested At</small>
                  <strong>{formatDateTime(selectedLeave.requested_at)}</strong>
                </div>
              </div>

              <div className="leave-detail__section">
                <div className="leave-detail__section-head">
                  <h4>Request Leave &amp; Loss of Pay Total</h4>
                  <Tag
                    color={isInactive ? 'default' : reqLop > 0 ? 'error' : 'success'}
                    style={{ margin: 0 }}
                  >
                    {isInactive
                      ? `${statusLabel(selectedLeave.status)} · 0d Charged`
                      : reqLop > 0
                        ? `Includes ${formatDaysCount(reqLop)} LOP`
                        : '100% Paid'}
                  </Tag>
                </div>
                <div className="leave-req-split">
                  <div className="leave-req-split__box">
                    <span>Total Requested</span>
                    <strong>{formatDaysCount(reqTotal)}</strong>
                  </div>
                  <div className="leave-req-split__box leave-req-split__box--paid">
                    <span>Paid Days</span>
                    <strong>{formatDaysCount(reqPaid)}</strong>
                  </div>
                  <div
                    className={`leave-req-split__box ${
                      reqLop > 0 || (projectedLop ?? 0) > 0
                        ? 'leave-req-split__box--lop'
                        : ''
                    }`}
                  >
                    <span>Loss of Pay (LOP)</span>
                    <strong>{formatDaysCount(reqLop)}</strong>
                  </div>
                </div>
                {isInactive && projectedPaid != null && projectedLop != null && (
                  <div
                    className={`leave-req-split__note ${
                      projectedLop > 0 ? 'leave-req-split__note--lop' : ''
                    }`}
                  >
                    Not counted in quota because this request is {selectedLeave.status}.{' '}
                    <strong>
                      If approved now: {formatDaysCount(projectedPaid)} Paid ·{' '}
                      {formatDaysCount(projectedLop)} Loss of Pay
                    </strong>{' '}
                    ({paidRemaining} paid {paidRemaining === 1 ? 'day' : 'days'} left in{' '}
                    {selectedUserBalance?.month_label}).
                  </div>
                )}
              </div>

              <div className="leave-detail__section">
                <h4>Reason</h4>
                <div className="leave-reason-box">{selectedLeave.reason || '—'}</div>
              </div>

              {selectedLeave.attachment_url && (
                <div className="leave-detail__section">
                  <h4>Attachment</h4>
                  {isImageUrl(selectedLeave.attachment_url) ? (
                    <a
                      href={selectedLeave.attachment_url}
                      target="_blank"
                      rel="noreferrer"
                      className="leave-attach-frame"
                    >
                      <img
                        src={selectedLeave.attachment_url}
                        alt="Leave attachment"
                      />
                      <div className="leave-attach-frame__bar">
                        <span>Uploaded document / photo</span>
                        <span>Open full size ↗</span>
                      </div>
                    </a>
                  ) : (
                    <a
                      href={selectedLeave.attachment_url}
                      target="_blank"
                      rel="noreferrer"
                      className="leave-attach-link"
                    >
                      <FileText size={16} /> Open attachment
                    </a>
                  )}
                </div>
              )}

              {(selectedLeave.decided_by_name ||
                selectedLeave.decided_at ||
                selectedLeave.rejection_reason) && (
                <div className="leave-detail__section">
                  <h4>Decision</h4>
                  <p style={{ margin: 0 }}>
                    {selectedLeave.decided_by_name ? (
                      <>
                        {selectedLeave.status === 'rejected' ? 'Rejected' : 'Approved'} by{' '}
                        <strong>{selectedLeave.decided_by_name}</strong>
                        {selectedLeave.decided_at
                          ? ` on ${formatDateTime(selectedLeave.decided_at)}`
                          : ''}
                      </>
                    ) : (
                      formatDateTime(selectedLeave.decided_at)
                    )}
                  </p>
                  {selectedLeave.rejection_reason && (
                    <Alert
                      type="error"
                      showIcon
                      style={{ marginTop: 10 }}
                      title={`Rejection reason: ${selectedLeave.rejection_reason}`}
                    />
                  )}
                </div>
              )}

              <div className="leave-detail__section">
                <div className="leave-detail__section-head">
                  <h4>
                    Monthly Leave Quota &amp; LOP Total
                    {selectedUserBalance ? ` · ${selectedUserBalance.month_label}` : ''}
                  </h4>
                  {selectedUserBalance && (
                    <Tag
                      color={
                        selectedUserBalance.weekly_off.remaining +
                          selectedUserBalance.sick_leave.remaining <=
                        0
                          ? 'error'
                          : 'success'
                      }
                      style={{ margin: 0 }}
                    >
                      {selectedUserBalance.weekly_off.remaining +
                        selectedUserBalance.sick_leave.remaining <=
                      0
                        ? 'Paid Quota Full'
                        : `${roundHalf(
                            selectedUserBalance.weekly_off.remaining +
                              selectedUserBalance.sick_leave.remaining,
                          )} Paid Left`}
                    </Tag>
                  )}
                </div>
                <EmployeeBalanceSummary
                  balance={selectedUserBalance}
                  loading={loadingSelectedBalance}
                />
              </div>

              {!isInactive &&
                selectedLeave.day_wise_breakdown &&
                selectedLeave.day_wise_breakdown.length > 0 && (
                  <div className="leave-detail__section">
                    <h4>Day-wise Pay Classification</h4>
                    <div className="leave-breakdown-list">
                      {selectedLeave.day_wise_breakdown.map((d) => (
                        <div key={d.date} className="leave-breakdown-row">
                          <span>{formatDateShort(d.date)}</span>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <Tag style={{ margin: 0 }}>{d.leave_type_name}</Tag>
                            <Tag color={d.is_paid ? 'success' : 'error'} style={{ margin: 0 }}>
                              {d.is_paid ? 'Paid' : 'LOP'}
                            </Tag>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          );
        })()}
      </Drawer>

      {/* Reject Reason Modal */}
      <Modal
        title={`Reject leave request · ${rejecting?.employee_name ?? 'Employee'}`}
        open={Boolean(rejecting)}
        centered
        okText="Reject Leave"
        okButtonProps={{
          danger: true,
          loading: rejectMutation.isPending,
        }}
        onCancel={() => {
          setRejecting(null);
          setRejectReason('');
        }}
        onOk={() => {
          if (!rejecting) return;
          rejectMutation.mutate({
            id: rejecting.id,
            reason: rejectReason.trim(),
          });
        }}
      >
        <p style={{ marginTop: 0, color: '#64748b' }}>
          Select a quick reason or type a custom note (shown to the employee in the mobile app).
        </p>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          {[
            'Staff shortage',
            'Peak branch hours',
            'Insufficient notice',
            'Overlapping team leave',
          ].map((preset) => (
            <Tag
              key={preset}
              style={{ cursor: 'pointer', margin: 0, padding: '2px 8px' }}
              color={rejectReason === preset ? 'red' : 'default'}
              onClick={() => setRejectReason(preset)}
            >
              {preset}
            </Tag>
          ))}
        </div>
        <Input.TextArea
          rows={3}
          maxLength={500}
          placeholder="Reason for rejection (optional)…"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>
    </div>
  );
};
