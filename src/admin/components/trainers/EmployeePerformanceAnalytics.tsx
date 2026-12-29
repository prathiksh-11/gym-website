import { Empty, Input, Progress, Select, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  PlayCircle,
  ShieldCheck,
  SearchIcon,
  UserIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Trainer, TrainerCustomerTotal, TrainerDetails } from '@/types';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatDateTime,
} from '@/utils/format';

interface EmployeePerformanceAnalyticsProps {
  trainer: Trainer;
  details?: TrainerDetails;
}

type ClientSortKey = 'revenue' | 'used' | 'remaining' | 'name';

const shortBranch = (name?: string | null) =>
  !name
    ? ''
    : name
        .replace(/^Game On Fitness\s*/i, '')
        .replace(/^(Premium Club|Luxury Club)\s*-?\s*/i, '')
        .trim() || name;

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

const firstNameLabel = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return name;
  return `${parts[0]} ${parts[1]?.[0] ?? ''}.`.trim();
};

const formatDurationShort = (minutes?: number | null) => {
  if (minutes == null || minutes <= 0) return null;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (hrs === 0) return `${rem}m`;
  if (rem === 0) return `${hrs}h`;
  return `${hrs}h ${rem}m`;
};

const ClientBarTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{
    payload: {
      fullName: string;
      revenue: number;
      used: number;
      purchased: number;
      completionPct: number;
    };
  }>;
}) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="emp-perf-tooltip">
      <strong>{d.fullName}</strong>
      <div className="emp-perf-tooltip__row">
        <span>Revenue</span>
        <b>{formatCurrency(d.revenue)}</b>
      </div>
      <div className="emp-perf-tooltip__row">
        <span>Sessions</span>
        <b>
          {d.used} / {d.purchased} ({d.completionPct}%)
        </b>
      </div>
    </div>
  );
};

export const EmployeePerformanceAnalytics = ({
  trainer,
  details,
}: EmployeePerformanceAnalyticsProps) => {
  const [clientSearch, setClientSearch] = useState('');
  const [clientSort, setClientSort] = useState<ClientSortKey>('revenue');

  const summary = details?.summary ?? {
    totalSessionsTaken: 0,
    totalSessionsCompleted: 0,
    totalAmount: 0,
    totalCustomers: 0,
  };

  const customers = useMemo(() => details?.customers ?? [], [details?.customers]);
  const startedSessions = details?.startedSession ?? [];
  const todayBookings = details?.todayBookings ?? [];

  const totalRevenue = details?.totalPurchasedSessionAmount ?? summary.totalAmount ?? 0;
  const totalPurchasedQty = details?.totalSessionsPurchasedQty ?? summary.totalSessionsTaken ?? 0;
  const totalCompleted = summary.totalSessionsCompleted ?? 0;
  const remainingSessions = Math.max(0, totalPurchasedQty - totalCompleted);
  const completionRate =
    totalPurchasedQty > 0
      ? Math.min(100, Math.round((totalCompleted / totalPurchasedQty) * 100))
      : 0;
  const todayTotal = details?.todaySessionsTotal ?? 0;
  const myEarnings = details?.myEarnings;
  const configuredCommissionPct =
    details?.ptCommissionPercentage ??
    details?.trainer?.onboarding?.trainerCommission?.ptCommissionPercentage ??
    trainer.onboarding?.trainerCommission?.ptCommissionPercentage;
  const formattedCommissionPct =
    configuredCommissionPct != null && Number.isFinite(Number(configuredCommissionPct))
      ? Number(Number(configuredCommissionPct).toFixed(2))
      : null;

  const avgSessionsPerClient =
    customers.length > 0 ? Math.round((totalPurchasedQty / customers.length) * 10) / 10 : 0;

  // Donut chart data
  const utilizationData = useMemo(() => {
    if (totalPurchasedQty <= 0) {
      return [{ name: 'No Sessions', value: 1, color: '#e2e8f0' }];
    }
    const slices = [];
    if (totalCompleted > 0) {
      slices.push({ name: 'Completed', value: totalCompleted, color: '#ff5000' });
    }
    if (remainingSessions > 0) {
      slices.push({ name: 'Remaining', value: remainingSessions, color: '#cbd5e1' });
    }
    return slices.length ? slices : [{ name: 'No Sessions', value: 1, color: '#e2e8f0' }];
  }, [totalPurchasedQty, totalCompleted, remainingSessions]);

  // Top 6 clients for bar chart
  const topClientsChart = useMemo(
    () =>
      [...customers]
        .sort((a, b) => (b.totalAmount || 0) - (a.totalAmount || 0))
        .slice(0, 6)
        .map((c) => {
          const used = c.totalUsedSessions || 0;
          const purchased = c.totalPurchasedSessions || 0;
          const pct = purchased > 0 ? Math.min(100, Math.round((used / purchased) * 100)) : 0;
          return {
            name: firstNameLabel(c.customerName),
            fullName: c.customerName,
            revenue: Number(c.totalAmount || 0),
            used,
            purchased,
            completionPct: pct,
          };
        }),
    [customers],
  );

  // Filtered & sorted client table rows
  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    const list = q
      ? customers.filter(
          (c) =>
            c.customerName.toLowerCase().includes(q) ||
            (c.mobile ?? '').toLowerCase().includes(q),
        )
      : [...customers];

    list.sort((a, b) => {
      if (clientSort === 'used') {
        return (b.totalUsedSessions || 0) - (a.totalUsedSessions || 0);
      }
      if (clientSort === 'remaining') {
        const remA = (a.totalPurchasedSessions || 0) - (a.totalUsedSessions || 0);
        const remB = (b.totalPurchasedSessions || 0) - (b.totalUsedSessions || 0);
        return remA - remB;
      }
      if (clientSort === 'name') {
        return a.customerName.localeCompare(b.customerName);
      }
      return (b.totalAmount || 0) - (a.totalAmount || 0);
    });

    return list;
  }, [customers, clientSearch, clientSort]);

  const branchTags = useMemo(() => {
    const raw = trainer.branchNames?.length ? trainer.branchNames : [trainer.branchName];
    return raw.filter((b): b is string => Boolean(b && b.trim())).map(shortBranch);
  }, [trainer.branchNames, trainer.branchName]);

  const clientColumns: ColumnsType<TrainerCustomerTotal> = [
    {
      title: 'Client',
      key: 'client',
      width: '32%',
      render: (_, c) => (
        <div className="emp-perf-client-cell">
          {c.image ? (
            <img src={c.image} alt={c.customerName} className="emp-detail__chart-avatar" />
          ) : (
            <span className="emp-detail__chart-avatar emp-detail__chart-avatar--fallback">
              {initials(c.customerName) || <UserIcon className="admin-icon" />}
            </span>
          )}
          <div className="emp-perf-client-cell__copy">
            <strong>{c.customerName}</strong>
            {c.mobile ? (
              <a href={`tel:${c.mobile}`}>{c.mobile}</a>
            ) : (
              <span className="coupon-muted">—</span>
            )}
          </div>
        </div>
      ),
    },
    {
      title: 'Session Progress',
      key: 'progress',
      width: '30%',
      render: (_, c) => {
        const used = c.totalUsedSessions || 0;
        const purchased = c.totalPurchasedSessions || 0;
        const pct = purchased > 0 ? Math.min(100, Math.round((used / purchased) * 100)) : 0;
        return (
          <div className="emp-perf-progress-cell">
            <div className="emp-perf-progress-cell__meta">
              <span>
                <strong>{used}</strong> / {purchased} sessions
              </span>
              <b>{pct}%</b>
            </div>
            <Progress
              percent={pct}
              showInfo={false}
              size="small"
              strokeColor={{ '0%': '#ff5000', '100%': '#f59e0b' }}
              style={{ margin: 0, lineHeight: 1 }}
            />
          </div>
        );
      },
    },
    {
      title: 'Balance',
      key: 'balance',
      width: '16%',
      render: (_, c) => {
        const rem = Math.max(0, (c.totalPurchasedSessions || 0) - (c.totalUsedSessions || 0));
        if (rem === 0) {
          return (
            <Tag color="default" style={{ borderRadius: 6, margin: 0, fontWeight: 600 }}>
              Completed
            </Tag>
          );
        }
        return (
          <Tag
            color={rem <= 2 ? 'warning' : 'success'}
            style={{ borderRadius: 6, margin: 0, fontWeight: 600 }}
          >
            {rem} left
          </Tag>
        );
      },
    },
    {
      title: 'Package Value',
      key: 'revenue',
      width: '22%',
      align: 'right',
      render: (_, c) => {
        const sharePct =
          totalRevenue > 0 ? Math.round(((c.totalAmount || 0) / totalRevenue) * 100) : 0;
        return (
          <div className="emp-perf-rev-cell">
            <strong>{formatCurrency(c.totalAmount)}</strong>
            <span>{sharePct}% share</span>
          </div>
        );
      },
    },
  ];

  const lastWorkDur = formatDurationShort(details?.lastAttendance?.workMinutes);

  return (
    <div className="emp-perf">
      {/* 1. Executive KPI Strip */}
      <section className="emp-perf__section" aria-label="Key performance metrics">
        <div className="emp-perf__kpis">
          <article className="emp-kpi">
            <div className="emp-kpi__head">
              <span>Total Revenue</span>
            </div>
            <strong>{formatCurrency(totalRevenue)}</strong>
            <small>{totalPurchasedQty} sessions</small>
          </article>

          <article className="emp-kpi">
            <div className="emp-kpi__head">
              <span>Earnings</span>
            </div>
            <strong>{myEarnings != null ? formatCurrency(myEarnings) : '—'}</strong>
            <small>
              {formattedCommissionPct != null
                ? `${formattedCommissionPct}% PT commission`
                : 'PT commission not set'}
            </small>
          </article>

          <article className="emp-kpi">
            <div className="emp-kpi__head">
              <span>Completion</span>
            </div>
            <strong>{completionRate}%</strong>
            <small>
              {totalCompleted} of {totalPurchasedQty} done
            </small>
          </article>

          <article className="emp-kpi">
            <div className="emp-kpi__head">
              <span>Remaining</span>
            </div>
            <strong>{remainingSessions}</strong>
            <small>Pending delivery</small>
          </article>

          <article className="emp-kpi">
            <div className="emp-kpi__head">
              <span>Today</span>
            </div>
            <strong>{todayTotal}</strong>
            <small>
              {startedSessions.length} active · {todayBookings.length} booked
            </small>
          </article>

          <article className="emp-kpi">
            <div className="emp-kpi__head">
              <span>Clients</span>
            </div>
            <strong>{summary.totalCustomers}</strong>
            <small>{avgSessionsPerClient} avg / client</small>
          </article>
        </div>
      </section>

      {/* 2. Data Visualization Band */}
      <section className="emp-perf__charts-grid" aria-label="Session and revenue charts">
        {/* Session Delivery Donut Card */}
        <article className="emp-perf__panel">
          <header className="emp-perf__panel-head">
            <div>
              <h3>Session Delivery Overview</h3>
              <p>Completed sessions vs remaining client package balance</p>
            </div>
            <Tag color="orange" style={{ borderRadius: 8, margin: 0, fontWeight: 600 }}>
              {completionRate}% Complete
            </Tag>
          </header>

          <div className="emp-perf-donut-wrap">
            <div className="emp-perf-donut-box">
              <ResponsiveContainer width="100%" height={200} minWidth={0}>
                <PieChart>
                  <Pie
                    data={utilizationData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={60}
                    outerRadius={82}
                    paddingAngle={totalPurchasedQty > 0 && remainingSessions > 0 ? 3 : 0}
                    stroke="none"
                  >
                    {utilizationData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  {totalPurchasedQty > 0 && (
                    <RechartsTooltip
                      formatter={(val, name) => [`${val} sessions`, String(name)]}
                    />
                  )}
                </PieChart>
              </ResponsiveContainer>
              <div className="emp-perf-donut-center">
                <strong>{completionRate}%</strong>
                <span>Delivered</span>
              </div>
            </div>

            <div className="emp-perf-donut-stats">
              <div className="emp-perf-stat-row">
                <span className="emp-perf-stat-row__label">
                  <i style={{ background: '#ff5000' }} />
                  Completed Sessions
                </span>
                <strong>{totalCompleted}</strong>
              </div>
              <div className="emp-perf-stat-row">
                <span className="emp-perf-stat-row__label">
                  <i style={{ background: '#cbd5e1' }} />
                  Remaining Balance
                </span>
                <strong>{remainingSessions}</strong>
              </div>
              <div className="emp-perf-stat-row">
                <span className="emp-perf-stat-row__label">
                  <i style={{ background: '#0f172a' }} />
                  Total Purchased
                </span>
                <strong>{totalPurchasedQty}</strong>
              </div>
              <div className="emp-perf-stat-row">
                <span className="emp-perf-stat-row__label">
                  <i style={{ background: '#16a34a' }} />
                  Live Right Now
                </span>
                <strong>{startedSessions.length}</strong>
              </div>
            </div>
          </div>
        </article>

        {/* Top Clients Revenue Comparison Chart */}
        <article className="emp-perf__panel">
          <header className="emp-perf__panel-head">
            <div>
              <h3>Top Clients by Revenue</h3>
              <p>Package contribution across highest-value clients</p>
            </div>
            <Tag style={{ borderRadius: 8, margin: 0, fontWeight: 600 }}>
              Top {topClientsChart.length}
            </Tag>
          </header>

          {topClientsChart.length > 0 ? (
            <div style={{ width: '100%', height: 210, minWidth: 0 }}>
              <ResponsiveContainer width="100%" height={210} minWidth={0}>
                <BarChart
                  data={topClientsChart}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 6, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(148,163,184,0.22)" />
                  <XAxis
                    type="number"
                    tickFormatter={(v) => formatCompactCurrency(Number(v))}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={84}
                    tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip content={<ClientBarTooltip />} cursor={{ fill: 'rgba(255,80,0,0.06)' }} />
                  <Bar dataKey="revenue" radius={[0, 8, 8, 0]} maxBarSize={22} fill="#ff5000" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="emp-perf__empty-chart">
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No client revenue records yet"
              />
            </div>
          )}
        </article>
      </section>

      {/* 3. Today's Operations: Live vs Scheduled */}
      <section className="emp-perf__ops-grid" aria-label="Today sessions activity">
        <article className="emp-perf__panel">
          <header className="emp-perf__panel-head">
            <div className="emp-perf__panel-title">
              <PlayCircle size={17} style={{ color: '#16a34a' }} />
              <div>
                <h3>Live Active Sessions</h3>
                <p>Sessions currently in progress</p>
              </div>
            </div>
            <Tag
              color={startedSessions.length > 0 ? 'success' : 'default'}
              style={{ borderRadius: 8, margin: 0, fontWeight: 600 }}
            >
              {startedSessions.length} Live
            </Tag>
          </header>

          {startedSessions.length > 0 ? (
            <div className="emp-perf__ops-list">
              {startedSessions.map((s) => (
                <div
                  key={s.checkinId}
                  className="emp-detail__session-row emp-detail__session-row--active"
                >
                  <div className="emp-detail__session-left">
                    {s.customerImage ? (
                      <img src={s.customerImage} alt={s.customerName} className="emp-detail__chart-avatar" />
                    ) : (
                      <span className="emp-detail__chart-avatar emp-detail__chart-avatar--fallback">
                        {initials(s.customerName) || <UserIcon className="admin-icon" />}
                      </span>
                    )}
                    <div className="emp-detail__session-copy">
                      <strong>{s.customerName}</strong>
                      <small>
                        {s.sessionName}
                        {s.branchName ? ` · ${shortBranch(s.branchName)}` : ''}
                      </small>
                    </div>
                  </div>
                  <div className="emp-detail__session-right">
                    <Tag color="green" style={{ borderRadius: 6, fontWeight: 600, margin: 0 }}>
                      In Progress
                    </Tag>
                    {s.slotStart && (
                      <small className="emp-perf-time-note">
                        <Clock size={11} />
                        {formatDateTime(s.slotStart)}
                      </small>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="emp-perf__ops-empty">
              No live sessions currently started.
            </div>
          )}
        </article>

        <article className="emp-perf__panel">
          <header className="emp-perf__panel-head">
            <div className="emp-perf__panel-title">
              <Calendar size={17} style={{ color: '#2563eb' }} />
              <div>
                <h3>Today&apos;s Booked Schedule</h3>
                <p>Upcoming or completed bookings for today</p>
              </div>
            </div>
            <Tag
              color={todayBookings.length > 0 ? 'blue' : 'default'}
              style={{ borderRadius: 8, margin: 0, fontWeight: 600 }}
            >
              {todayBookings.length} Booked
            </Tag>
          </header>

          {todayBookings.length > 0 ? (
            <div className="emp-perf__ops-list">
              {todayBookings.map((b) => (
                <div key={b.bookingId} className="emp-detail__session-row">
                  <div className="emp-detail__session-left">
                    {b.customerImage ? (
                      <img src={b.customerImage} alt={b.customerName} className="emp-detail__chart-avatar" />
                    ) : (
                      <span className="emp-detail__chart-avatar emp-detail__chart-avatar--fallback">
                        {initials(b.customerName) || <UserIcon className="admin-icon" />}
                      </span>
                    )}
                    <div className="emp-detail__session-copy">
                      <strong>{b.customerName}</strong>
                      <small>{b.sessionName}</small>
                    </div>
                  </div>
                  <div className="emp-detail__session-right">
                    <Tag
                      color="orange"
                      style={{
                        borderRadius: 6,
                        fontWeight: 600,
                        textTransform: 'capitalize',
                        margin: 0,
                      }}
                    >
                      {b.status}
                    </Tag>
                    {b.slotStart && (
                      <small className="emp-perf-time-note">
                        <Clock size={11} />
                        {formatDate(b.slotStart, 'hh:mm A')}
                        {b.slotEnd ? ` – ${formatDate(b.slotEnd, 'hh:mm A')}` : ''}
                      </small>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="emp-perf__ops-empty">
              No booked sessions scheduled for today.
            </div>
          )}
        </article>
      </section>

      {/* 4. Client Portfolio Table */}
      <section className="emp-perf__panel" aria-label="Client breakdown table">
        <header className="emp-perf__panel-head emp-perf__panel-head--wrap">
          <div>
            <h3>Client Portfolio &amp; Package Utilization</h3>
            <p>
              Structured comparison across {customers.length}{' '}
              {customers.length === 1 ? 'client' : 'clients'} assigned to {trainer.name}
            </p>
          </div>
          {customers.length > 0 && (
            <div className="emp-perf__table-tools">
              <Input
                allowClear
                size="middle"
                prefix={<SearchIcon className="admin-icon" />}
                placeholder="Search client or mobile…"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                style={{ width: 210 }}
              />
              <Select<ClientSortKey>
                size="middle"
                value={clientSort}
                onChange={setClientSort}
                style={{ width: 165 }}
                options={[
                  { label: 'Highest Revenue', value: 'revenue' },
                  { label: 'Most Sessions Used', value: 'used' },
                  { label: 'Lowest Balance', value: 'remaining' },
                  { label: 'Name (A–Z)', value: 'name' },
                ]}
              />
            </div>
          )}
        </header>

        {customers.length > 0 ? (
          <Table<TrainerCustomerTotal>
            rowKey={(c) => `${c.customerId}-${c.customerName}`}
            columns={clientColumns}
            dataSource={filteredClients}
            size="middle"
            pagination={
              filteredClients.length > 8
                ? { pageSize: 8, showSizeChanger: false, size: 'small' }
                : false
            }
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="No matching clients"
                />
              ),
            }}
            scroll={{ x: 640 }}
          />
        ) : (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="No client session totals recorded"
          />
        )}
      </section>

      {/* 5. Contact, Branch Coverage & Last Punch */}
      <section className="emp-perf__panel" aria-label="Contact and branch overview">
        <header className="emp-perf__panel-head">
          <div className="emp-perf__panel-title">
            <ShieldCheck size={17} style={{ color: '#ff5000' }} />
            <div>
              <h3>Contact, Branch Coverage &amp; Last Punch</h3>
              <p>Assigned branches and latest check-in activity</p>
            </div>
          </div>
        </header>

        <div className="emp-perf__meta-grid">
          <div className="emp-detail__info-item">
            <div className="emp-detail__info-icon">
              <Phone size={15} />
            </div>
            <div className="emp-detail__info-copy">
              <span className="emp-detail__info-label">Mobile</span>
              {trainer.phone ? (
                <a href={`tel:${trainer.phone}`} className="emp-detail__info-link">
                  {trainer.phone}
                </a>
              ) : (
                <span className="emp-detail__info-value">—</span>
              )}
            </div>
          </div>

          <div className="emp-detail__info-item">
            <div className="emp-detail__info-icon">
              <Mail size={15} />
            </div>
            <div className="emp-detail__info-copy">
              <span className="emp-detail__info-label">Email</span>
              <span className="emp-detail__info-value">{trainer.email || '—'}</span>
            </div>
          </div>

          <div className="emp-detail__info-item">
            <div className="emp-detail__info-icon">
              <ShieldCheck size={15} />
            </div>
            <div className="emp-detail__info-copy">
              <span className="emp-detail__info-label">Specialization</span>
              <span className="emp-detail__info-value">
                {trainer.description || trainer.specialization || 'Trainer'}
              </span>
            </div>
          </div>

          <div className="emp-detail__info-item">
            <div className="emp-detail__info-icon">
              <MapPin size={15} />
            </div>
            <div className="emp-detail__info-copy">
              <span className="emp-detail__info-label">Assigned Branches</span>
              <div className="emp-perf__branch-tags">
                {branchTags.length > 0 ? (
                  branchTags.map((b) => (
                    <Tag key={b} style={{ margin: 0, borderRadius: 6, fontWeight: 600 }}>
                      {b}
                    </Tag>
                  ))
                ) : (
                  <span className="emp-detail__info-value">Unassigned</span>
                )}
              </div>
            </div>
          </div>

          {details?.lastAttendance?.checkInTime && (
            <div className="emp-detail__info-item emp-perf__meta-span-full">
              <div className="emp-detail__info-icon">
                <Clock size={15} />
              </div>
              <div className="emp-detail__info-copy">
                <span className="emp-detail__info-label">Last Attendance Check-In</span>
                <span className="emp-detail__info-value">
                  {formatDateTime(details.lastAttendance.checkInTime)}
                  {details.lastAttendance.checkOutTime
                    ? ` → Out: ${formatDateTime(details.lastAttendance.checkOutTime)}`
                    : ' · Currently Checked In'}
                  {lastWorkDur ? ` (${lastWorkDur})` : ''}
                </span>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

