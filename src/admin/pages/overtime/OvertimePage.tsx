import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import {
  Button,
  DatePicker,
  Empty,
  Input,
  Popconfirm,
  Segmented,
  Select,
  Table,
  Tag,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs, { type Dayjs } from 'dayjs';
import { CheckCircle2, Clock3, Timer, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  overtimeApi,
  type OvertimeEmployeeSummary,
  type OvertimeSessionRow,
} from '@/api/overtime.api';
import { PAGE_SIZE_OPTIONS } from '@/constants';
import { useBranchesAll } from '@/hooks/useBranches';
import { useAuthStore } from '@/store/auth.store';

type StatusFilter = 'pending' | 'approved' | 'rejected' | 'all';
type ViewMode = 'sessions' | 'employees';

const formatMinutesReadable = (totalMinutes: number) => {
  const mins = Math.max(0, Math.round(totalMinutes || 0));
  if (mins === 0) return '0 min';
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs === 0) return `${rem} min`;
  if (rem === 0) return `${hrs} hr`;
  return `${hrs} hr ${rem} min`;
};

const formatTime12 = (iso?: string | null) => {
  if (!iso) return '—';
  const d = dayjs(iso);
  return d.isValid() ? d.format('hh:mm A') : '—';
};

const formatDateLabel = (dateStr?: string | null) => {
  if (!dateStr) return '—';
  const d = dayjs(dateStr);
  return d.isValid() ? d.format('DD MMM YYYY') : dateStr;
};

const shortBranch = (name?: string | null) =>
  !name
    ? '—'
    : name
        .replace(/^Game On Fitness\s*/i, '')
        .replace(/^(Premium Club|Luxury Club)\s*-?\s*/i, '')
        .trim() || name;

const statusLabel = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const OvertimePage = () => {
  const qc = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const [viewMode, setViewMode] = useState<ViewMode>('sessions');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');
  const [search, setSearch] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState<number | undefined>();
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>([
    dayjs().startOf('month'),
    dayjs().endOf('month'),
  ]);

  const fromDate = dateRange[0].format('YYYY-MM-DD');
  const toDate = dateRange[1].format('YYYY-MM-DD');

  const { data: branches = [] } = useBranchesAll();

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['overtime', 'summary', fromDate, toDate, selectedBranchId ?? 'all'],
    queryFn: () =>
      overtimeApi.getSummary({
        from_date: fromDate,
        to_date: toDate,
        branch_id: selectedBranchId,
      }),
    refetchInterval: 30000,
  });

  const sessions = data?.sessions ?? [];
  const employees = data?.employees ?? [];

  const stats = useMemo(() => {
    let pendingCount = 0;
    let pendingMinutes = 0;
    let approvedCount = 0;
    let approvedMinutes = 0;
    let rejectedCount = 0;
    let rejectedMinutes = 0;

    for (const s of sessions) {
      if (s.ot_status === 'pending') {
        pendingCount += 1;
        pendingMinutes += s.overtime_minutes;
      } else if (s.ot_status === 'approved') {
        approvedCount += 1;
        approvedMinutes += s.overtime_minutes;
      } else if (s.ot_status === 'rejected') {
        rejectedCount += 1;
        rejectedMinutes += s.overtime_minutes;
      }
    }

    return {
      totalCount: sessions.length,
      pendingCount,
      pendingMinutes,
      approvedCount,
      approvedMinutes,
      rejectedCount,
      rejectedMinutes,
    };
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((row) => {
      if (statusFilter !== 'all' && row.ot_status !== statusFilter) return false;
      if (!q) return true;
      return (
        (row.trainer_name ?? '').toLowerCase().includes(q) ||
        (row.trainer_mobile ?? '').includes(q) ||
        (row.branch_name ?? '').toLowerCase().includes(q)
      );
    });
  }, [sessions, statusFilter, search]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      if (!q) return true;
      return (
        (emp.trainer_name ?? '').toLowerCase().includes(q) ||
        (emp.trainer_mobile ?? '').includes(q)
      );
    });
  }, [employees, search]);

  const decideMutation = useMutation({
    mutationFn: ({
      attendanceId,
      status,
    }: {
      attendanceId: number;
      status: 'approved' | 'rejected';
    }) => overtimeApi.updateStatus(attendanceId, status),
    onSuccess: (_data, vars) => {
      message.success(
        vars.status === 'approved'
          ? 'Overtime approved and added to employee OT hours'
          : 'Overtime request rejected',
      );
      void qc.invalidateQueries({ queryKey: ['overtime'] });
      void qc.invalidateQueries({ queryKey: ['reports'] });
    },
    onError: (err: { message?: string }) => {
      message.error(err.message ?? 'Failed to update overtime status');
    },
  });

  const sessionColumns: ColumnsType<OvertimeSessionRow> = [
    {
      title: 'Employee',
      width: '24%',
      render: (_, r) => (
        <div className="devreq-person">
          <span className="devreq-avatar">
            {(r.trainer_name || '?').charAt(0).toUpperCase()}
          </span>
          <div className="coupon-cell">
            <strong>{r.trainer_name || `Employee #${r.trainer_id}`}</strong>
            <span className="coupon-muted">{r.trainer_mobile || '—'}</span>
          </div>
        </div>
      ),
    },
    {
      title: 'Branch & Date',
      width: '18%',
      render: (_, r) => (
        <div className="coupon-cell">
          <strong>{formatDateLabel(r.attendance_date)}</strong>
          <span className="coupon-muted">{shortBranch(r.branch_name)}</span>
        </div>
      ),
    },
    {
      title: 'OT Session & Type',
      width: '24%',
      render: (_, r) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
          <span className="coupon-meta" style={{ fontSize: 13 }}>
            <Clock3 size={13} />
            <span>
              {formatTime12(r.check_in_time)} – {formatTime12(r.check_out_time)}
            </span>
          </span>
          <Tag color={r.is_unscheduled ? 'orange' : 'blue'} style={{ margin: 0 }}>
            {r.is_unscheduled ? 'Post-shift / Off-day' : 'Scheduled'}
          </Tag>
        </div>
      ),
    },
    {
      title: 'OT Hours & Status',
      width: '16%',
      render: (_, r) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
          <strong>{formatMinutesReadable(r.overtime_minutes)}</strong>
          <span className={`coupon-status devreq-status--${r.ot_status}`}>
            {statusLabel(r.ot_status)}
          </span>
        </div>
      ),
    },
    {
      title: 'Action',
      width: 190,
      align: 'right',
      render: (_, r) => {
        const isSelfNonSuperAdmin =
          currentUser?.id != null &&
          Number(r.trainer_id) === Number(currentUser.id) &&
          Number(currentUser.roleId) !== 1;
        if (isSelfNonSuperAdmin) {
          return <Tag color="default">Senior review</Tag>;
        }

        const busy =
          decideMutation.isPending &&
          decideMutation.variables?.attendanceId === r.attendance_id;
        return (
          <div className="devreq-actions" style={{ justifyContent: 'flex-end' }}>
            {r.ot_status !== 'approved' && (
              <Popconfirm
                title="Approve overtime?"
                description={`Add ${formatMinutesReadable(r.overtime_minutes)} OT to ${r.trainer_name || 'this employee'}?`}
                okText="Approve"
                onConfirm={() =>
                  decideMutation.mutate({
                    attendanceId: r.attendance_id,
                    status: 'approved',
                  })
                }
              >
                <Button
                  type="primary"
                  size="small"
                  style={{ boxShadow: 'none' }}
                  icon={<CheckCircle2 size={14} />}
                  loading={busy && decideMutation.variables?.status === 'approved'}
                >
                  Approve
                </Button>
              </Popconfirm>
            )}
            {r.ot_status !== 'rejected' && (
              <Popconfirm
                title="Reject overtime?"
                description="Rejected OT hours will not be counted in payroll."
                okText="Reject"
                okButtonProps={{ danger: true }}
                onConfirm={() =>
                  decideMutation.mutate({
                    attendanceId: r.attendance_id,
                    status: 'rejected',
                  })
                }
              >
                <Button
                  danger
                  size="small"
                  icon={<XCircle size={14} />}
                  loading={busy && decideMutation.variables?.status === 'rejected'}
                >
                  Reject
                </Button>
              </Popconfirm>
            )}
          </div>
        );
      },
    },
  ];

  const employeeColumns: ColumnsType<OvertimeEmployeeSummary> = [
    {
      title: 'Employee',
      width: '28%',
      render: (_, emp) => (
        <div className="devreq-person">
          <span className="devreq-avatar">
            {(emp.trainer_name || '?').charAt(0).toUpperCase()}
          </span>
          <div className="coupon-cell">
            <strong>{emp.trainer_name || `Employee #${emp.trainer_id}`}</strong>
            <span className="coupon-muted">{emp.trainer_mobile || '—'}</span>
          </div>
        </div>
      ),
    },
    {
      title: 'OT Days',
      dataIndex: 'ot_days',
      width: '12%',
      render: (days: number) => <strong>{days}</strong>,
    },
    {
      title: 'Approved OT',
      dataIndex: 'approved_ot_minutes',
      width: '16%',
      render: (mins: number) => (
        <Tag color="green" style={{ fontWeight: 600 }}>
          {formatMinutesReadable(mins)}
        </Tag>
      ),
    },
    {
      title: 'Pending Approval',
      dataIndex: 'pending_ot_minutes',
      width: '16%',
      render: (mins: number) => (
        <Tag color={mins > 0 ? 'gold' : 'default'} style={{ fontWeight: 600 }}>
          {formatMinutesReadable(mins)}
        </Tag>
      ),
    },
    {
      title: 'Rejected OT',
      dataIndex: 'rejected_ot_minutes',
      width: '14%',
      render: (mins: number) => (
        <Tag color={mins > 0 ? 'red' : 'default'}>
          {formatMinutesReadable(mins)}
        </Tag>
      ),
    },
    {
      title: 'Submitted Total',
      dataIndex: 'total_ot_minutes',
      width: '14%',
      render: (mins: number) => <strong>{formatMinutesReadable(mins)}</strong>,
    },
  ];

  return (
    <div className="coupon">
      <header className="coupon__hero">
        <div>
          <p className="coupon__kicker">Time & Attendance</p>
          <h1>Overtime Approvals</h1>
          <p className="coupon__sub">
            Review extra hours logged after shift checkout or on off-days. Only approved hours count toward payroll.
          </p>
        </div>
        <div className="coupon__hero-actions">
          <div className="coupon__hero-meta">
            <Timer size={18} />
            <div>
              <strong>{stats.pendingCount}</strong>
              <span>Awaiting approval</span>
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

      <section className="coupon__stats devreq-stats" aria-label="Overtime stats">
        <article className="coupon-stat">
          <span>Pending Sessions</span>
          <strong>{stats.pendingCount}</strong>
        </article>
        <article className="coupon-stat">
          <span>Pending OT Hours</span>
          <strong>{formatMinutesReadable(stats.pendingMinutes)}</strong>
        </article>
        <article className="coupon-stat">
          <span>Approved OT Hours</span>
          <strong>{formatMinutesReadable(stats.approvedMinutes)}</strong>
        </article>
        <article className="coupon-stat">
          <span>Rejected OT Hours</span>
          <strong>{formatMinutesReadable(stats.rejectedMinutes)}</strong>
        </article>
      </section>

      <section className="coupon__panel">
        <div className="coupon__toolbar" style={{ flexWrap: 'wrap', gap: 12 }}>
          <Input
            allowClear
            size="large"
            prefix={<SearchOutlined />}
            placeholder="Search employee, mobile or branch…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="coupon__search"
          />

          <Select
            allowClear
            size="large"
            placeholder="All branches"
            value={selectedBranchId}
            onChange={(v) => setSelectedBranchId(v)}
            style={{ minWidth: 190 }}
            options={branches.map((b) => ({
              label: shortBranch(b.name),
              value: Number(b.id),
            }))}
          />

          <DatePicker.RangePicker
            size="large"
            allowClear={false}
            format="DD MMM YYYY"
            value={dateRange}
            onChange={(vals) => {
              if (vals && vals[0] && vals[1]) {
                setDateRange([vals[0], vals[1]]);
              }
            }}
          />

          <Segmented
            size="large"
            value={viewMode}
            onChange={(v) => setViewMode(v as ViewMode)}
            options={[
              { label: 'OT Sessions', value: 'sessions' },
              { label: 'Employee Totals', value: 'employees' },
            ]}
          />
        </div>

        {viewMode === 'sessions' ? (
          <>
            <div style={{ marginBottom: 14 }}>
              <Segmented
                size="middle"
                value={statusFilter}
                onChange={(v) => setStatusFilter(v as StatusFilter)}
                options={[
                  { label: `Pending (${stats.pendingCount})`, value: 'pending' },
                  { label: `Approved (${stats.approvedCount})`, value: 'approved' },
                  { label: `Rejected (${stats.rejectedCount})`, value: 'rejected' },
                  { label: `All (${stats.totalCount})`, value: 'all' },
                ]}
              />
            </div>

            <Table<OvertimeSessionRow>
              rowKey="attendance_id"
              loading={isLoading}
              columns={sessionColumns}
              dataSource={filteredSessions}
              locale={{
                emptyText: (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="No overtime sessions found for this filter"
                  />
                ),
              }}
              pagination={{
                defaultPageSize: 20,
                showSizeChanger: true,
                pageSizeOptions: PAGE_SIZE_OPTIONS.map(String),
              }}
              scroll={{ x: 760 }}
            />
          </>
        ) : (
          <Table<OvertimeEmployeeSummary>
            rowKey="trainer_id"
            loading={isLoading}
            columns={employeeColumns}
            dataSource={filteredEmployees}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="No employee overtime summary for this range"
                />
              ),
            }}
            pagination={{
              defaultPageSize: 20,
              showSizeChanger: true,
              pageSizeOptions: PAGE_SIZE_OPTIONS.map(String),
            }}
            scroll={{ x: 760 }}
          />
        )}
      </section>
    </div>
  );
};

