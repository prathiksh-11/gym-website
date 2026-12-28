import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Segmented,
  Select,
  Table,
  Tag,
  TimePicker,
  Tooltip,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import dayjs, { type Dayjs } from 'dayjs';
import { Clock3, UserCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  attendanceApi,
  type DailyAttendanceSession,
} from '@/api/attendance.api';
import { PAGE_SIZE_OPTIONS } from '@/constants';
import { useBranchesAll } from '@/hooks/useBranches';
import { useAuthStore } from '@/store/auth.store';

type StatusFilter = 'all' | 'missed' | 'Present' | 'Ongoing' | 'Absent';

interface RegularizeFormValues {
  checkOutTime: Dayjs;
  reason: string;
}

const formatTime12 = (iso?: string | null) => {
  if (!iso) return '—';
  const d = dayjs(iso);
  return d.isValid() ? d.format('hh:mm A') : '—';
};

const formatHHMM12 = (hhmm?: string | null) => {
  if (!hhmm) return null;
  const parsed = dayjs(hhmm, ['HH:mm', 'HH:mm:ss'], true);
  return parsed.isValid() ? parsed.format('hh:mm A') : hhmm;
};

const formatDateLabel = (dateStr?: string | null) => {
  if (!dateStr) return '—';
  const d = dayjs(dateStr);
  return d.isValid() ? d.format('DD MMM YYYY') : dateStr;
};

const formatMinutesReadable = (totalMinutes: number | null | undefined) => {
  if (totalMinutes == null) return '--';
  const mins = Math.max(0, Math.round(totalMinutes));
  if (mins === 0) return '0 min';
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs === 0) return `${rem} min`;
  if (rem === 0) return `${hrs} hr`;
  return `${hrs} hr ${rem} min`;
};

const shortBranch = (name?: string | null) =>
  !name
    ? '—'
    : name
        .replace(/^Game On Fitness\s*/i, '')
        .replace(/^(Premium Club|Luxury Club)\s*-?\s*/i, '')
        .trim() || name;

const resolveCheckOutDateTime = (
  session: DailyAttendanceSession | null,
  timeVal?: Dayjs | null,
) => {
  if (!session?.check_in_time || !timeVal) return null;
  const checkIn = dayjs(session.check_in_time);
  if (!checkIn.isValid()) return null;

  let combined = checkIn
    .startOf('day')
    .hour(timeVal.hour())
    .minute(timeVal.minute())
    .second(0)
    .millisecond(0);

  const isOvernightSlot = Boolean(
    session.slot_start &&
      session.slot_end &&
      session.slot_end < session.slot_start,
  );

  if (isOvernightSlot && !combined.isAfter(checkIn)) {
    combined = combined.add(1, 'day');
  }

  return combined;
};

export const AttendancePage = () => {
  const qc = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const viewerRoleId = Number(currentUser?.roleId ?? 4);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [roleFilter, setRoleFilter] = useState<number | 'all'>('all');
  const [selectedBranchId, setSelectedBranchId] = useState<number | undefined>();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>([
    dayjs().subtract(6, 'day'),
    dayjs(),
  ]);

  const [editingSession, setEditingSession] =
    useState<DailyAttendanceSession | null>(null);
  const [form] = Form.useForm<RegularizeFormValues>();

  const watchedOutTime = Form.useWatch('checkOutTime', form);

  useEffect(() => {
    const trimmed = search.trim();
    const t = setTimeout(() => {
      setDebouncedSearch((prev) => {
        if (prev !== trimmed) {
          setPage(1);
        }
        return trimmed;
      });
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const fromDate = dateRange[0].format('YYYY-MM-DD');
  const toDate = dateRange[1].format('YYYY-MM-DD');

  const todayStr = dayjs().format('YYYY-MM-DD');
  const last7StartStr = dayjs().subtract(6, 'day').format('YYYY-MM-DD');
  const monthStartStr = dayjs().startOf('month').format('YYYY-MM-DD');
  const monthEndStr = dayjs().endOf('month').format('YYYY-MM-DD');

  const activeQuickRange =
    fromDate === todayStr && toDate === todayStr
      ? 'today'
      : fromDate === last7StartStr && toDate === todayStr
        ? 'last7'
        : fromDate === monthStartStr && toDate === monthEndStr
          ? 'month'
          : null;

  const { data: branches = [] } = useBranchesAll();

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      'attendance',
      'sessions',
      fromDate,
      toDate,
      selectedBranchId ?? 'all',
      roleFilter,
      statusFilter,
      debouncedSearch,
      page,
      pageSize,
    ],
    queryFn: () =>
      attendanceApi.getSessions({
        from_date: fromDate,
        to_date: toDate,
        branch_id: selectedBranchId,
        role_id: roleFilter === 'all' ? undefined : roleFilter,
        status: statusFilter,
        search: debouncedSearch || undefined,
        page,
        limit: pageSize,
      }),
    placeholderData: keepPreviousData,
    refetchInterval: 30000,
  });

  const sessions = data?.sessions ?? [];
  const stats = data?.stats ?? {
    total: 0,
    missedCount: 0,
    presentCount: 0,
    ongoingCount: 0,
    absentCount: 0,
  };
  const pagination = data?.pagination;

  const regularizeMutation = useMutation({
    mutationFn: attendanceApi.regularizeCheckout,
    onSuccess: () => {
      message.success('Check-out time added and attendance updated');
      setEditingSession(null);
      form.resetFields();
      void qc.invalidateQueries({ queryKey: ['attendance'] });
      void qc.invalidateQueries({ queryKey: ['overtime'] });
      void qc.invalidateQueries({ queryKey: ['reports'] });
    },
    onError: (err: { message?: string }) => {
      message.error(err.message ?? 'Failed to update check-out time');
    },
  });

  const canRegularizeRow = (row: DailyAttendanceSession) => {
    if (!row.is_missed_checkout) return false;
    if (viewerRoleId === 4) return false;
    const isSelf =
      currentUser?.id != null &&
      Number(row.trainer_id) === Number(currentUser.id);
    if (isSelf && viewerRoleId !== 1) return false;
    if (
      viewerRoleId === 3 &&
      row.trainer_role_id != null &&
      row.trainer_role_id < 3
    ) {
      return false;
    }
    if (viewerRoleId === 2 && row.trainer_role_id === 1) return false;
    return true;
  };

  const openRegularizeModal = (row: DailyAttendanceSession) => {
    setEditingSession(row);
    form.resetFields();
  };

  const previewDuration = useMemo(() => {
    if (!editingSession?.check_in_time) return null;
    const checkIn = dayjs(editingSession.check_in_time);
    const combined = resolveCheckOutDateTime(editingSession, watchedOutTime);
    if (!checkIn.isValid() || !combined || !combined.isAfter(checkIn)) return null;
    return Math.floor(combined.diff(checkIn, 'minutes'));
  }, [editingSession, watchedOutTime]);

  const roleOptions = useMemo(() => {
    const opts: Array<{ label: string; value: number | 'all' }> = [
      { label: 'All roles', value: 'all' },
      { label: 'Employee / Trainer', value: 4 },
      { label: 'Manager', value: 3 },
    ];
    if (viewerRoleId <= 2) {
      opts.push({ label: 'Admin', value: 2 });
    }
    if (viewerRoleId === 1) {
      opts.push({ label: 'Super Admin', value: 1 });
    }
    return opts;
  }, [viewerRoleId]);

  const showActionColumn =
    statusFilter !== 'Present' &&
    statusFilter !== 'Ongoing' &&
    (statusFilter === 'missed' ||
      statusFilter === 'Absent' ||
      sessions.some((s) => s.is_missed_checkout));

  const columns: ColumnsType<DailyAttendanceSession> = [
    {
      title: 'Employee',
      width: showActionColumn ? '22%' : '24%',
      render: (_, r) => (
        <div className="devreq-person">
          <span className="devreq-avatar">
            {(r.trainer_name || '?').charAt(0).toUpperCase()}
          </span>
          <div className="coupon-cell">
            <strong>{r.trainer_name || `User #${r.trainer_id}`}</strong>
            <span className="coupon-muted">{r.trainer_mobile || '—'}</span>
          </div>
        </div>
      ),
    },
    {
      title: 'Branch & Date',
      width: showActionColumn ? '17%' : '19%',
      render: (_, r) => (
        <div className="coupon-cell">
          <strong>{formatDateLabel(r.attendance_date)}</strong>
          <span className="coupon-muted">{shortBranch(r.branch_name)}</span>
        </div>
      ),
    },
    {
      title: 'Shift',
      width: showActionColumn ? '16%' : '18%',
      render: (_, r) => {
        if (r.is_unscheduled) {
          return <Tag color="orange">OT Session</Tag>;
        }
        const s = formatHHMM12(r.slot_start);
        const e = formatHHMM12(r.slot_end);
        if (s && e) {
          return (
            <span className="coupon-meta" style={{ fontSize: 12.5 }}>
              <Clock3 size={13} />
              <span>
                {s} – {e}
              </span>
            </span>
          );
        }
        return <span className="coupon-muted">No fixed shift</span>;
      },
    },
    {
      title: 'Check-In / Out',
      width: showActionColumn ? '23%' : '25%',
      render: (_, r) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span className="coupon-muted" style={{ fontSize: 11, minWidth: 22 }}>
              In
            </span>
            <strong>{formatTime12(r.check_in_time)}</strong>
            {r.is_late && (
              <Tag color="volcano" style={{ margin: 0, lineHeight: '18px' }}>
                Late {r.late_minutes}m
              </Tag>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span className="coupon-muted" style={{ fontSize: 11, minWidth: 22 }}>
              Out
            </span>
            {r.is_missed_checkout || !r.check_out_time ? (
              r.is_missed_checkout ? (
                <Tag color="warning" style={{ margin: 0 }}>
                  Missed checkout
                </Tag>
              ) : (
                <span className="coupon-muted">In progress</span>
              )
            ) : (
              <>
                <strong>{formatTime12(r.check_out_time)}</strong>
                {r.regularized_at && (
                  <Tooltip
                    title={`Added by ${r.regularized_by_name || 'Manager'} on ${dayjs(r.regularized_at).format('DD MMM YYYY, hh:mm A')}${r.regularize_reason ? ` — Reason: ${r.regularize_reason}` : ''}`}
                  >
                    <Tag color="geekblue" style={{ margin: 0 }}>
                      Manual fix{r.regularized_by_name ? ` · ${r.regularized_by_name}` : ''}
                    </Tag>
                  </Tooltip>
                )}
              </>
            )}
          </div>
        </div>
      ),
    },
    {
      title: 'Hours & Status',
      width: showActionColumn ? '12%' : '14%',
      render: (_, r) => {
        const tone =
          r.status === 'Present'
            ? 'approved'
            : r.status === 'Ongoing'
              ? 'pending'
              : 'rejected';
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
            <strong>{formatMinutesReadable(r.work_minutes)}</strong>
            <span className={`coupon-status devreq-status--${tone}`}>
              {r.status}
            </span>
          </div>
        );
      },
    },
    ...(showActionColumn
      ? [
          {
            title: 'Action',
            width: 136,
            align: 'right' as const,
            render: (_: unknown, r: DailyAttendanceSession) => {
              if (r.status === 'Present' || !r.is_missed_checkout) return null;
              if (!canRegularizeRow(r)) {
                return <Tag color="default">Senior review</Tag>;
              }
              return (
                <Button size="small" onClick={() => openRegularizeModal(r)}>
                  Add Checkout
                </Button>
              );
            },
          },
        ]
      : []),
  ];

  const applyDateRange = (nextRange: [Dayjs, Dayjs]) => {
    setDateRange(nextRange);
    setPage(1);
  };

  const handleRegularizeSubmit = async () => {
    if (!editingSession) return;
    try {
      const vals = await form.validateFields();
      const combined = resolveCheckOutDateTime(editingSession, vals.checkOutTime);
      if (!combined) return;
      await regularizeMutation.mutateAsync({
        attendance_id: editingSession.attendance_id,
        check_out_time: combined.format('YYYY-MM-DD HH:mm:ss'),
        reason: vals.reason.trim(),
      });
    } catch {
      // Ant Design Form highlights validation errors inline
    }
  };

  return (
    <div className="coupon">
      <header className="coupon__hero">
        <div>
          <p className="coupon__kicker">Time & Attendance</p>
          <h1>Staff Attendance</h1>
          <p className="coupon__sub">
            Monitor staff check-ins across branches and add missing check-out timings.
          </p>
        </div>
        <div className="coupon__hero-actions">
          <div className="coupon__hero-meta">
            <UserCheck size={18} />
            <div>
              <strong>{stats.missedCount}</strong>
              <span>Missed checkouts</span>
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

      <section className="coupon__stats devreq-stats" aria-label="Attendance stats">
        <article className="coupon-stat">
          <span>Total Punches</span>
          <strong>{stats.total}</strong>
        </article>
        <article className="coupon-stat">
          <span>Present</span>
          <strong>{stats.presentCount}</strong>
        </article>
        <article className="coupon-stat">
          <span>Missed Check-outs</span>
          <strong>{stats.missedCount}</strong>
        </article>
        <article className="coupon-stat">
          <span>Currently Checked In</span>
          <strong>{stats.ongoingCount}</strong>
        </article>
      </section>

      <section className="coupon__panel">
        <div className="coupon__toolbar" style={{ flexWrap: 'wrap', gap: 10 }}>
          <Input
            allowClear
            size="large"
            prefix={<SearchOutlined />}
            placeholder="Search name, mobile or branch…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="coupon__search"
          />

          <Select
            size="large"
            value={roleFilter}
            onChange={(v) => {
              setRoleFilter(v);
              setPage(1);
            }}
            style={{ minWidth: 170 }}
            options={roleOptions}
          />

          <Select
            allowClear
            size="large"
            placeholder="All branches"
            value={selectedBranchId}
            onChange={(v) => {
              setSelectedBranchId(v);
              setPage(1);
            }}
            style={{ minWidth: 175 }}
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
                applyDateRange([vals[0], vals[1]]);
              }
            }}
          />
        </div>

        <div
          style={{
            marginBottom: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <Segmented
            size="middle"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v as StatusFilter);
              setPage(1);
            }}
            options={[
              { label: `All (${stats.total})`, value: 'all' },
              { label: `Missed Check-out (${stats.missedCount})`, value: 'missed' },
              { label: `Present (${stats.presentCount})`, value: 'Present' },
              { label: `Ongoing (${stats.ongoingCount})`, value: 'Ongoing' },
              { label: `Absent (${stats.absentCount})`, value: 'Absent' },
            ]}
          />

          <Segmented
            size="middle"
            value={activeQuickRange ?? ''}
            onChange={(v) => {
              if (v === 'today') applyDateRange([dayjs(), dayjs()]);
              else if (v === 'last7') {
                applyDateRange([dayjs().subtract(6, 'day'), dayjs()]);
              } else if (v === 'month') {
                applyDateRange([dayjs().startOf('month'), dayjs().endOf('month')]);
              }
            }}
            options={[
              { label: 'Today', value: 'today' },
              { label: 'Last 7 days', value: 'last7' },
              { label: 'This month', value: 'month' },
            ]}
          />
        </div>

        <Table<DailyAttendanceSession>
          rowKey="attendance_id"
          loading={isLoading}
          columns={columns}
          dataSource={sessions}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No attendance records found for this date range"
              />
            ),
          }}
          pagination={{
            current: pagination?.page ?? page,
            pageSize: pagination?.limit ?? pageSize,
            total: pagination?.total ?? 0,
            showSizeChanger: true,
            pageSizeOptions: PAGE_SIZE_OPTIONS.map(String),
            showTotal: (total, range) => `${range[0]}–${range[1]} of ${total} records`,
            onChange: (nextPage, nextPageSize) => {
              if (nextPageSize !== pageSize) {
                setPageSize(nextPageSize);
                setPage(1);
              } else {
                setPage(nextPage);
              }
            },
          }}
          scroll={{ x: 760 }}
        />
      </section>

      <Modal
        title={`Add Missed Check-Out — ${editingSession?.trainer_name ?? ''}`}
        open={!!editingSession}
        centered
        okText="Save Check-Out"
        confirmLoading={regularizeMutation.isPending}
        onCancel={() => {
          setEditingSession(null);
          form.resetFields();
        }}
        onOk={() => void handleRegularizeSubmit()}
      >
        {editingSession && (
          <>
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
              message={
                <div>
                  <div>
                    <strong>Date:</strong> {formatDateLabel(editingSession.attendance_date)} ·{' '}
                    <strong>Check-In:</strong> {formatTime12(editingSession.check_in_time)}
                  </div>
                  {editingSession.slot_start && editingSession.slot_end && (
                    <div>
                      <strong>Shift:</strong> {formatHHMM12(editingSession.slot_start)} –{' '}
                      {formatHHMM12(editingSession.slot_end)}
                    </div>
                  )}
                  {editingSession.next_check_in_time && (
                    <div>
                      <strong>Next Check-In:</strong>{' '}
                      {formatTime12(editingSession.next_check_in_time)} (must end before this)
                    </div>
                  )}
                </div>
              }
            />

            <Form form={form} layout="vertical" requiredMark>
              <Form.Item
                name="checkOutTime"
                label="Check-Out Time"
                rules={[
                  { required: true, message: 'Select check-out time' },
                  {
                    validator: async (_, val: Dayjs | undefined) => {
                      if (!val || !editingSession.check_in_time) return;
                      const combined = resolveCheckOutDateTime(editingSession, val);
                      if (!combined) return;

                      const checkIn = dayjs(editingSession.check_in_time);
                      if (!combined.isAfter(checkIn)) {
                        throw new Error(
                          `Must be after check-in (${checkIn.format('hh:mm A')})`,
                        );
                      }
                      if (combined.isAfter(dayjs().add(2, 'minute'))) {
                        throw new Error('Check-out time cannot be in the future');
                      }
                      if (combined.diff(checkIn, 'minutes') > 16 * 60) {
                        throw new Error('Session cannot exceed 16 hours');
                      }
                      if (editingSession.next_check_in_time) {
                        const nextCi = dayjs(editingSession.next_check_in_time);
                        if (nextCi.isValid() && combined.isAfter(nextCi)) {
                          throw new Error(
                            `Must be before next check-in (${nextCi.format('hh:mm A')})`,
                          );
                        }
                      }
                    },
                  },
                ]}
              >
                <TimePicker
                  use12Hours
                  format="hh:mm A"
                  placeholder="Select check-out time"
                  style={{ width: '100%' }}
                  needConfirm={false}
                />
              </Form.Item>

              {previewDuration != null && (
                <div
                  style={{
                    marginBottom: 14,
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    color: '#166534',
                    fontSize: 13,
                    fontWeight: 500,
                  }}
                >
                  Updated duration: <strong>{formatMinutesReadable(previewDuration)}</strong> · Status
                  will become <strong>Present</strong> (0 OT)
                </div>
              )}

              <Form.Item
                name="reason"
                label="Reason for Manual Check-Out"
                rules={[
                  {
                    required: true,
                    whitespace: true,
                    message: 'Please enter a reason',
                  },
                  {
                    min: 3,
                    message: 'Reason must be at least 3 characters',
                  },
                ]}
              >
                <Input.TextArea
                  rows={3}
                  maxLength={500}
                  showCount
                  placeholder="e.g. Employee forgot to punch out after morning batch"
                />
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>
    </div>
  );
};

