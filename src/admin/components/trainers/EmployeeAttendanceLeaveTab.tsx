import {
  CloseOutlined,
  EditOutlined,
  LeftOutlined,
  RightOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import { Alert, Button, Empty, Flex, InputNumber, Skeleton, Tag, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs, { type Dayjs } from 'dayjs';
import { CalendarDays, Clock, FileText, IndianRupee, UserCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { attendanceApi, type DailyAttendanceSession } from '@/api/attendance.api';
import {
  leaveApi,
  type EmployeePayrollBalance,
  type LeaveBalanceResponse,
  type LeaveRequestItem,
} from '@/api/leave.api';
import { formatCurrency, formatDateTime } from '@/utils/format';

interface EmployeeAttendanceLeaveTabProps {
  trainerId: string;
  canViewSalary?: boolean;
}

const roundHalf = (val: number) => Math.round((Number(val) || 0) * 10) / 10;
const roundMoney = (val: number) => Math.round((Number(val) || 0) * 100) / 100;

const shortBranch = (name?: string | null) =>
  !name
    ? ''
    : name
        .replace(/^Game On Fitness\s*/i, '')
        .replace(/^(Premium Club|Luxury Club)\s*-?\s*/i, '')
        .trim() || name;

const formatTime12 = (iso?: string | null) => {
  if (!iso) return '—';
  const d = dayjs(iso);
  return d.isValid() ? d.format('hh:mm A') : '—';
};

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

const formatMinutesReadable = (totalMinutes?: number | null) => {
  const mins = Math.max(0, Math.round(Number(totalMinutes ?? 0)));
  if (mins === 0) return '0 min';
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs === 0) return `${rem}m`;
  if (rem === 0) return `${hrs}h`;
  return `${hrs}h ${rem}m`;
};

const formatDaysCount = (days?: number | null) => {
  const n = Number(days ?? 0);
  return `${n} ${n === 1 ? 'day' : 'days'}`;
};

const statusLabel = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const sessionStatusTag = (s: DailyAttendanceSession) => {
  if (s.is_missed_checkout) {
    return <Tag color="error" style={{ borderRadius: 6, marginInlineEnd: 0, fontWeight: 600 }}>Missed Out</Tag>;
  }
  if (s.status === 'Present') {
    return <Tag color="success" style={{ borderRadius: 6, marginInlineEnd: 0, fontWeight: 600 }}>Present</Tag>;
  }
  if (s.status === 'Ongoing') {
    return <Tag color="processing" style={{ borderRadius: 6, marginInlineEnd: 0, fontWeight: 600 }}>Ongoing</Tag>;
  }
  return <Tag color="default" style={{ borderRadius: 6, marginInlineEnd: 0, fontWeight: 600 }}>Absent</Tag>;
};

const MonthlyLeaveBalanceCard = ({
  balance,
  loading,
}: {
  balance?: LeaveBalanceResponse;
  loading?: boolean;
}) => {
  if (loading) {
    return <Skeleton active paragraph={{ rows: 3 }} />;
  }
  if (!balance) {
    return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Quota data unavailable" />;
  }

  const wo = balance.weekly_off;
  const sl = balance.sick_leave;
  const lop = balance.loss_of_pay;

  const woUsedTotal = roundHalf(wo.used + wo.pending);
  const slUsedTotal = roundHalf(sl.used + sl.pending);
  const woPct = wo.entitlement > 0 ? Math.min(100, Math.round((woUsedTotal / wo.entitlement) * 100)) : 0;
  const slPct = sl.entitlement > 0 ? Math.min(100, Math.round((slUsedTotal / sl.entitlement) * 100)) : 0;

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
                {lopTotal > 0 ? 'Unpaid' : 'No LOP'}
              </Tag>
            </div>
          </div>
          <div className="leave-quota-row__sub">
            Approved LOP: {lop.used}d · Pending LOP: {lop.pending}d
          </div>
        </div>
      </div>

      <div className="leave-quota-footer">
        <span>Total Leave ({balance.month_label})</span>
        <strong>
          {formatDaysCount(totalLeavesTaken)} ({paidUsed}d Paid · {lopTotal}d LOP)
        </strong>
      </div>
    </div>
  );
};

const SalaryLopDeductionCard = ({
  trainerId,
  monthLabel,
  daysInMonth,
  payroll,
  lopUsed,
  lopPending,
  loading,
}: {
  trainerId: number;
  monthLabel: string;
  daysInMonth: number;
  payroll?: EmployeePayrollBalance;
  lopUsed: number;
  lopPending: number;
  loading: boolean;
}) => {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [draftBaseSalary, setDraftBaseSalary] = useState<number | null>(null);
  const [draftCutPercent, setDraftCutPercent] = useState<number | null>(null);
  const [draftOvertimeRate, setDraftOvertimeRate] = useState<number | null>(null);

  useEffect(() => {
    if (!payroll) return;
    setDraftBaseSalary(payroll.base_salary > 0 ? payroll.base_salary : null);
    setDraftCutPercent(payroll.effective_lop_cut_percent);
    setDraftOvertimeRate(
      payroll.employee_overtime_hourly_rate != null
        ? payroll.employee_overtime_hourly_rate
        : null,
    );
    setEditing(payroll.base_salary <= 0);
  }, [payroll]);

  const overtimeEligible = payroll?.overtime_eligible ?? true;

  const saveSalaryMutation = useMutation({
    mutationFn: () =>
      leaveApi.saveEmployeeSalary({
        user_id: trainerId,
        base_salary: draftBaseSalary ?? null,
        lop_cut_percent: draftCutPercent,
        ...(overtimeEligible ? { overtime_hourly_rate: draftOvertimeRate } : {}),
      }),
    onSuccess: () => {
      message.success('Salary, LOP cut & overtime rate saved');
      setEditing(false);
      void qc.invalidateQueries({ queryKey: ['trainer-drawer', 'leave-balance', trainerId] });
      void qc.invalidateQueries({ queryKey: ['trainers'] });
    },
    onError: (err: { message?: string }) => {
      message.error(err.message ?? 'Failed to save salary settings');
    },
  });

  if (loading && !payroll) {
    return (
      <div className="emp-detail__card">
        <Skeleton active paragraph={{ rows: 3 }} />
      </div>
    );
  }

  const savedBase = Number(payroll?.base_salary ?? 0);
  const savedEmpOtRate = payroll?.employee_overtime_hourly_rate ?? null;
  const studioCut = payroll?.studio_lop_cut_percent ?? 100;
  const studioOtEnabled = payroll?.studio_overtime_pay_enabled ?? false;
  const studioOtRate = Number(payroll?.studio_overtime_hourly_rate ?? 0);
  const baseSalary = Math.max(0, Number(draftBaseSalary ?? savedBase));
  const effectiveCut = Math.max(
    0,
    Number(draftCutPercent ?? payroll?.effective_lop_cut_percent ?? studioCut),
  );
  const effectiveOtRate = !overtimeEligible
    ? 0
    : draftOvertimeRate != null
      ? Math.max(0, Number(draftOvertimeRate))
      : studioOtEnabled && studioOtRate > 0
        ? studioOtRate
        : 0;

  const deductEnabled = payroll?.deduct_leave_salary ?? true;
  const totalLop = roundHalf(lopUsed + lopPending);
  const dailyRate = baseSalary > 0 && daysInMonth > 0 ? baseSalary / daysInMonth : 0;
  const approvedDeduction =
    deductEnabled && baseSalary > 0
      ? roundMoney(dailyRate * lopUsed * (effectiveCut / 100))
      : 0;
  const totalDeduction =
    deductEnabled && baseSalary > 0
      ? roundMoney(dailyRate * totalLop * (effectiveCut / 100))
      : 0;

  const approvedOtMinutes = Number(payroll?.approved_overtime_minutes ?? 0);
  const pendingOtMinutes = Number(payroll?.pending_overtime_minutes ?? 0);
  const overtimeAmount =
    overtimeEligible && effectiveOtRate > 0 && approvedOtMinutes > 0
      ? roundMoney((approvedOtMinutes / 60) * effectiveOtRate)
      : 0;

  const netAfterApproved = Math.max(0, roundMoney(baseSalary - approvedDeduction + overtimeAmount));
  const netAfterTotal = Math.max(0, roundMoney(baseSalary - totalDeduction + overtimeAmount));
  const otRateSourceLabel = draftOvertimeRate != null ? 'Custom' : 'Studio';

  const cancelEdit = () => {
    setDraftBaseSalary(savedBase > 0 ? savedBase : null);
    setDraftCutPercent(payroll?.effective_lop_cut_percent ?? studioCut);
    setDraftOvertimeRate(savedEmpOtRate);
    setEditing(false);
  };

  return (
    <div className="emp-detail__card">
      <div className="emp-detail__card-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <IndianRupee size={18} style={{ color: '#ff5000' }} />
          <span>Monthly Salary &amp; Payout</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {!overtimeEligible && (
            <Tag style={{ borderRadius: 8, fontWeight: 600, marginInlineEnd: 0 }}>
              OT Not Eligible
            </Tag>
          )}
          {!editing && (
            <Button
              size="small"
              icon={<EditOutlined />}
              onClick={() => setEditing(true)}
            >
              Edit
            </Button>
          )}
        </div>
      </div>

      {editing && (
        <div className="emp-salary-editor">
          <Flex gap={10} align="flex-end" wrap="wrap">
            <div style={{ flex: '1 1 155px', minWidth: 0 }}>
              <span className="emp-salary-editor__label">Monthly Base Salary (₹)</span>
              <InputNumber
                size="middle"
                controls={false}
                min={0}
                step={500}
                style={{ width: '100%' }}
                prefix="₹"
                placeholder="e.g. 20000"
                value={draftBaseSalary}
                onChange={(v) => setDraftBaseSalary(v != null ? Number(v) : null)}
              />
            </div>

            <div style={{ flex: '0 1 130px', minWidth: 115 }}>
              <span className="emp-salary-editor__label">
                LOP Cut % (Def: {studioCut}%)
              </span>
              <InputNumber
                size="middle"
                controls={false}
                min={0}
                max={200}
                step={5}
                style={{ width: '100%' }}
                suffix="%"
                placeholder={String(studioCut)}
                value={draftCutPercent}
                onChange={(v) => setDraftCutPercent(v != null ? Number(v) : null)}
              />
            </div>

            {overtimeEligible && (
              <div style={{ flex: '0 1 155px', minWidth: 130 }}>
                <span className="emp-salary-editor__label">
                  OT Rate (Def: {studioOtEnabled && studioOtRate > 0 ? `₹${studioOtRate}/hr` : 'Off'})
                </span>
                <InputNumber
                  size="middle"
                  controls={false}
                  min={0}
                  max={100000}
                  precision={2}
                  style={{ width: '100%' }}
                  prefix="₹"
                  suffix="/hr"
                  placeholder={studioOtEnabled && studioOtRate > 0 ? String(studioOtRate) : 'e.g. 200'}
                  value={draftOvertimeRate}
                  onChange={(v) => setDraftOvertimeRate(v != null ? Number(v) : null)}
                />
              </div>
            )}

            <Flex gap={6}>
              <Button
                type="primary"
                size="middle"
                icon={<SaveOutlined />}
                loading={saveSalaryMutation.isPending}
                onClick={() => saveSalaryMutation.mutate()}
              >
                Save
              </Button>
              {(savedBase > 0 || savedEmpOtRate != null) && (
                <Button
                  size="middle"
                  icon={<CloseOutlined />}
                  onClick={cancelEdit}
                  aria-label="Cancel salary edit"
                />
              )}
            </Flex>
          </Flex>
        </div>
      )}

      <div className="emp-payout-ledger">
        <div className="emp-payout-row">
          <div className="emp-payout-row__left">
            <strong>Base Salary</strong>
            <small>
              {baseSalary > 0
                ? `${formatCurrency(roundMoney(dailyRate))}/day across ${daysInMonth} days`
                : 'Not set yet — enter base salary above'}
            </small>
          </div>
          <strong className="emp-payout-row__amt">
            {baseSalary > 0 ? formatCurrency(baseSalary) : '₹0'}
          </strong>
        </div>

        <div className="emp-payout-row">
          <div className="emp-payout-row__left">
            <strong>Less: LOP Leave Cut</strong>
            <small>
              {!deductEnabled
                ? 'Leave deduction turned off in Settings'
                : lopUsed > 0 || lopPending > 0
                  ? `${formatDaysCount(lopUsed)} approved at ${effectiveCut}% cut${lopPending > 0 ? ` · ${formatDaysCount(lopPending)} pending` : ''}`
                  : `No LOP days taken (${effectiveCut}% cut rule)`}
            </small>
          </div>
          <strong
            className={`emp-payout-row__amt ${approvedDeduction > 0 ? 'emp-payout-row__amt--cut' : ''}`}
          >
            {approvedDeduction > 0 ? `− ${formatCurrency(approvedDeduction)}` : '₹0'}
          </strong>
        </div>

        <div className="emp-payout-row">
          <div className="emp-payout-row__left">
            <strong>Add: Overtime Pay</strong>
            <small>
              {!overtimeEligible
                ? 'Marked as not overtime eligible'
                : effectiveOtRate <= 0
                  ? `No OT hourly rate set${pendingOtMinutes > 0 ? ` · ${formatMinutesReadable(pendingOtMinutes)} OT pending` : ''}`
                  : `${formatMinutesReadable(approvedOtMinutes)} approved × ${formatCurrency(effectiveOtRate)}/hr (${otRateSourceLabel})${pendingOtMinutes > 0 ? ` · ${formatMinutesReadable(pendingOtMinutes)} pending` : ''}`}
            </small>
          </div>
          <strong
            className={`emp-payout-row__amt ${overtimeAmount > 0 ? 'emp-payout-row__amt--add' : ''}`}
          >
            {overtimeAmount > 0 ? `+ ${formatCurrency(overtimeAmount)}` : '+ ₹0'}
          </strong>
        </div>
      </div>

      <div className="emp-payout-total">
        <div className="emp-payout-total__left">
          <span>Final Salary to Pay ({monthLabel})</span>
          <small>
            {formatCurrency(baseSalary)} Base − {formatCurrency(approvedDeduction)} LOP +{' '}
            {formatCurrency(overtimeAmount)} OT
            {lopPending > 0 && baseSalary > 0
              ? ` · If pending LOP approved: ${formatCurrency(netAfterTotal)}`
              : ''}
          </small>
        </div>
        <strong className="emp-payout-total__amt">
          {baseSalary > 0 || overtimeAmount > 0 ? formatCurrency(netAfterApproved) : '—'}
        </strong>
      </div>
    </div>
  );
};

export const EmployeeAttendanceLeaveTab = ({
  trainerId,
  canViewSalary = false,
}: EmployeeAttendanceLeaveTabProps) => {
  const numericUserId = Number(trainerId);
  const validUserId = Number.isFinite(numericUserId) && numericUserId > 0;

  const [cursorMonth, setCursorMonth] = useState<Dayjs>(() => dayjs().startOf('month'));

  const month = cursorMonth.month() + 1;
  const year = cursorMonth.year();
  const daysInMonth = cursorMonth.daysInMonth();
  const monthStartStr = cursorMonth.startOf('month').format('YYYY-MM-DD');
  const monthEndStr = cursorMonth.endOf('month').format('YYYY-MM-DD');
  const monthLabel = cursorMonth.format('MMMM YYYY');
  const isCurrentMonth = cursorMonth.isSame(dayjs(), 'month');

  const {
    data: attendanceData,
    isLoading: loadingAttendance,
    isError: attendanceError,
  } = useQuery({
    queryKey: ['trainer-drawer', 'attendance', numericUserId, monthStartStr, monthEndStr],
    queryFn: () =>
      attendanceApi.getSessions({
        trainer_id: numericUserId,
        from_date: monthStartStr,
        to_date: monthEndStr,
        page: 1,
        limit: 100,
      }),
    enabled: validUserId,
  });

  const {
    data: balanceData,
    isLoading: loadingBalance,
    isError: balanceError,
  } = useQuery({
    queryKey: ['trainer-drawer', 'leave-balance', numericUserId, month, year],
    queryFn: () => leaveApi.getBalance({ user_id: numericUserId, month, year }),
    enabled: validUserId,
  });

  const {
    data: leaveListData,
    isLoading: loadingLeaves,
    isError: leavesError,
  } = useQuery({
    queryKey: ['trainer-drawer', 'leave-list', numericUserId, month, year],
    queryFn: () =>
      leaveApi.list({
        user_id: numericUserId,
        month,
        year,
        status: 'all',
        page: 1,
        limit: 50,
      }),
    enabled: validUserId,
  });

  const sessions = useMemo(
    () => attendanceData?.sessions ?? [],
    [attendanceData?.sessions],
  );
  const attStats = attendanceData?.stats ?? {
    total: 0,
    missedCount: 0,
    presentCount: 0,
    ongoingCount: 0,
    absentCount: 0,
  };

  const attendanceMetrics = useMemo(() => {
    let lateCount = 0;
    let totalWorkMinutes = 0;
    let totalOtMinutes = 0;
    let approvedOtMinutes = 0;

    for (const s of sessions) {
      if (s.is_late) lateCount += 1;
      totalWorkMinutes += Number(s.work_minutes ?? 0);
      totalOtMinutes += Number(s.overtime_minutes ?? 0);
      if (s.ot_status === 'approved') {
        approvedOtMinutes += Number(s.overtime_minutes ?? 0);
      }
    }
    return { lateCount, totalWorkMinutes, totalOtMinutes, approvedOtMinutes };
  }, [sessions]);

  const leaveItems: LeaveRequestItem[] = leaveListData?.items ?? [];

  return (
    <div className="emp-att-tab">
      {/* Month Navigator */}
      <Flex
        align="center"
        justify="space-between"
        gap={12}
        className="emp-att-monthbar"
        style={{
          padding: '0.65rem 0.95rem',
          borderRadius: 14,
          background: '#ffffff',
          border: '1px solid rgba(22, 24, 31, 0.08)',
        }}
      >
        <Flex align="center" gap={8}>
          <CalendarDays size={16} style={{ color: '#ff5000' }} />
          <strong style={{ fontSize: '0.94rem' }}>{monthLabel}</strong>
        </Flex>
        <Flex align="center" gap={6}>
          {!isCurrentMonth && (
            <Button size="small" onClick={() => setCursorMonth(dayjs().startOf('month'))}>
              This Month
            </Button>
          )}
          <Button
            size="small"
            icon={<LeftOutlined />}
            aria-label="Previous month"
            onClick={() => setCursorMonth((m) => m.subtract(1, 'month'))}
          />
          <Button
            size="small"
            icon={<RightOutlined />}
            aria-label="Next month"
            onClick={() => setCursorMonth((m) => m.add(1, 'month'))}
          />
        </Flex>
      </Flex>

      {/* Base Salary & LOP Deduction (Super Admin & Admin only) */}
      {canViewSalary && validUserId && (
        <SalaryLopDeductionCard
          trainerId={numericUserId}
          monthLabel={monthLabel}
          daysInMonth={daysInMonth}
          payroll={balanceData?.payroll}
          lopUsed={balanceData?.loss_of_pay.used ?? 0}
          lopPending={balanceData?.loss_of_pay.pending ?? 0}
          loading={loadingBalance}
        />
      )}

      {/* 1. Attendance Overview Card */}
      <div className="emp-detail__card">
        <div className="emp-detail__card-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <UserCheck size={18} style={{ color: '#ff5000' }} />
            <span>Attendance · {monthLabel}</span>
          </div>
          <Tag style={{ borderRadius: 8, fontWeight: 600, marginInlineEnd: 0 }}>
            {attStats.total} {attStats.total === 1 ? 'Log' : 'Logs'}
          </Tag>
        </div>

        {attendanceError ? (
          <Alert type="warning" showIcon title="Unable to load attendance logs for this employee." />
        ) : loadingAttendance ? (
          <Skeleton active paragraph={{ rows: 3 }} />
        ) : (
          <>
            <div className="leave-quota-kpis">
              <div className="leave-quota-kpi">
                <strong style={{ color: '#16a34a' }}>{attStats.presentCount}</strong>
                <span>Present</span>
              </div>
              <div className="leave-quota-kpi">
                <strong style={{ color: '#2563eb' }}>{attStats.ongoingCount}</strong>
                <span>Ongoing</span>
              </div>
              <div className="leave-quota-kpi">
                <strong style={{ color: attendanceMetrics.lateCount > 0 ? '#d97706' : undefined }}>
                  {attendanceMetrics.lateCount}
                </strong>
                <span>Late Check-ins</span>
              </div>
              <div className={`leave-quota-kpi ${attStats.missedCount > 0 ? 'leave-quota-kpi--lop' : ''}`}>
                <strong>{attStats.missedCount}</strong>
                <span>Missed Out</span>
              </div>
            </div>

            <div className="emp-att-workbar">
              <span>
                Total Worked: <strong>{formatMinutesReadable(attendanceMetrics.totalWorkMinutes)}</strong>
              </span>
              <span>
                Overtime:{' '}
                <strong>
                  {formatMinutesReadable(attendanceMetrics.totalOtMinutes)}
                  {attendanceMetrics.approvedOtMinutes > 0
                    ? ` (${formatMinutesReadable(attendanceMetrics.approvedOtMinutes)} approved)`
                    : ''}
                </strong>
              </span>
            </div>

            {sessions.length > 0 ? (
              <div className="emp-att-scroll">
                {sessions.map((s) => (
                  <div key={s.attendance_id} className="emp-detail__session-row">
                    <div className="emp-detail__session-copy" style={{ flex: 1 }}>
                      <strong>
                        {formatDateShort(s.attendance_date)}
                        {s.branch_name ? ` · ${shortBranch(s.branch_name)}` : ''}
                      </strong>
                      <small>
                        <Clock
                          size={11}
                          style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }}
                        />
                        {formatTime12(s.check_in_time)} – {formatTime12(s.check_out_time)}
                        {s.work_minutes != null ? ` (${formatMinutesReadable(s.work_minutes)})` : ''}
                      </small>
                    </div>
                    <div className="emp-detail__session-right">
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        {s.is_late && (
                          <Tag color="warning" style={{ borderRadius: 6, marginInlineEnd: 0, fontSize: '0.7rem' }}>
                            Late {s.late_minutes}m
                          </Tag>
                        )}
                        {s.overtime_minutes > 0 && (
                          <Tag
                            color={s.ot_status === 'approved' ? 'blue' : 'default'}
                            style={{ borderRadius: 6, marginInlineEnd: 0, fontSize: '0.7rem' }}
                          >
                            OT {formatMinutesReadable(s.overtime_minutes)}
                          </Tag>
                        )}
                        {sessionStatusTag(s)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={`No attendance records in ${monthLabel}`}
              />
            )}
          </>
        )}
      </div>

      {/* 2. Monthly Leave Quota & LOP */}
      <div className="emp-detail__card">
        <div className="emp-detail__card-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CalendarDays size={18} style={{ color: '#ff5000' }} />
            <span>Monthly Leave Quota &amp; LOP</span>
          </div>
          {balanceData && (
            <Tag
              color={
                balanceData.weekly_off.remaining + balanceData.sick_leave.remaining <= 0
                  ? 'error'
                  : 'success'
              }
              style={{ borderRadius: 8, fontWeight: 600, marginInlineEnd: 0 }}
            >
              {balanceData.weekly_off.remaining + balanceData.sick_leave.remaining <= 0
                ? 'Paid Quota Full'
                : `${roundHalf(balanceData.weekly_off.remaining + balanceData.sick_leave.remaining)} Paid Left`}
            </Tag>
          )}
        </div>

        {balanceError ? (
          <Alert type="warning" showIcon title="Unable to load leave balance for this employee." />
        ) : (
          <MonthlyLeaveBalanceCard balance={balanceData} loading={loadingBalance} />
        )}
      </div>

      {/* 3. Leave Requests History */}
      <div className="emp-detail__card">
        <div className="emp-detail__card-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={18} style={{ color: '#ff5000' }} />
            <span>Leave Requests · {monthLabel}</span>
          </div>
          <Tag style={{ borderRadius: 8, fontWeight: 600, marginInlineEnd: 0 }}>
            {leaveItems.length} {leaveItems.length === 1 ? 'Request' : 'Requests'}
          </Tag>
        </div>

        {leavesError ? (
          <Alert type="warning" showIcon title="Unable to load leave history for this employee." />
        ) : loadingLeaves ? (
          <Skeleton active paragraph={{ rows: 2 }} />
        ) : leaveItems.length > 0 ? (
          <div className="emp-att-scroll">
            {leaveItems.map((item) => {
              const showSplit = item.status === 'pending' || item.status === 'approved';
              return (
                <div key={item.id} className="emp-leave-row">
                  <div className="emp-leave-row__head">
                    <div>
                      <strong>{formatDateRangeLabel(item.from_date, item.to_date)}</strong>
                      <span className="emp-leave-row__meta">
                        {formatDaysCount(item.total_days)} ·{' '}
                        {item.is_half_day ? 'Half day' : 'Full day'} ·{' '}
                        {item.leave_type_name || item.leave_type || 'Auto Quota'}
                      </span>
                    </div>
                    <span className={`coupon-status devreq-status--${item.status}`}>
                      {statusLabel(item.status)}
                    </span>
                  </div>

                  {showSplit && ((item.paid_days ?? 0) > 0 || (item.unpaid_days ?? 0) > 0) && (
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {(item.paid_days ?? 0) > 0 && (
                        <Tag color="success" style={{ margin: 0, fontSize: '0.72rem' }}>
                          Paid {item.paid_days}d
                        </Tag>
                      )}
                      {(item.unpaid_days ?? 0) > 0 && (
                        <Tag color="error" style={{ margin: 0, fontSize: '0.72rem' }}>
                          LOP {item.unpaid_days}d
                        </Tag>
                      )}
                    </div>
                  )}

                  {item.reason && <p className="emp-leave-row__reason">{item.reason}</p>}

                  {(item.decided_by_name || item.rejection_reason) && (
                    <div className="emp-leave-row__decision">
                      {item.decided_by_name && (
                        <span>
                          {item.status === 'rejected' ? 'Rejected' : 'Approved'} by{' '}
                          <strong>{item.decided_by_name}</strong>
                          {item.decided_at ? ` · ${formatDateTime(item.decided_at)}` : ''}
                        </span>
                      )}
                      {item.status === 'rejected' && item.rejection_reason && (
                        <span className="leave-rejection-note" style={{ marginTop: 3 }}>
                          {item.rejection_reason}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={`No leave requests in ${monthLabel}`}
          />
        )}
      </div>
    </div>
  );
};
