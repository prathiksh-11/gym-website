import {
  Alert,
  Button,
  Empty,
  Flex,
  Form,
  Input,
  InputNumber,
  Modal,
  Skeleton,
  Tag,
  TimePicker,
  message,
} from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs, { type Dayjs } from 'dayjs';
import {
  CalendarDays,
  FileText,
  IndianRupee,
  UserCheck,
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  SaveIcon,
  XIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  attendanceApi,
  type DailyAttendanceSession,
} from '@/api/attendance.api';
import {
  leaveApi,
  type EmployeePayrollBalance,
  type LeaveBalanceResponse,
  type LeaveRequestItem,
} from '@/api/leave.api';
import { useAuthStore } from '@/store/auth.store';
import { useExpenses } from '@/hooks/useExpenses';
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

const formatHHMM12 = (hhmm?: string | null) => {
  if (!hhmm) return '—';
  const parsed = dayjs(hhmm, ['HH:mm', 'HH:mm:ss'], true);
  return parsed.isValid() ? parsed.format('hh:mm A') : hhmm;
};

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
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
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

      <div className="emp-leave-policy-note">
        <span>
          Weekly Off rule:{' '}
          <strong>
            {balance.policy.weekly_off_mode === 'fixed_days'
              ? `${balance.policy.weekly_off_days ?? wo.entitlement} fixed days/mo`
              : 'Sundays in month'}
          </strong>
        </span>
        <span>
          Excess leave:{' '}
          <strong>{balance.policy.other_leave_as_lop ? 'Marked as LOP' : 'Paid'}</strong>
        </span>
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
  absentDays,
  absentLoading,
  approvedExpenseAmount = 0,
  loading,
}: {
  trainerId: number;
  monthLabel: string;
  daysInMonth: number;
  payroll?: EmployeePayrollBalance;
  lopUsed: number;
  lopPending: number;
  absentDays: number;
  absentLoading?: boolean;
  approvedExpenseAmount?: number;
  loading: boolean;
}) => {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [draftBaseSalary, setDraftBaseSalary] = useState<number | null>(null);
  const [draftBasicSalary, setDraftBasicSalary] = useState<number | null>(null);
  const [draftCutPercent, setDraftCutPercent] = useState<number | null>(null);
  const [draftOvertimeRate, setDraftOvertimeRate] = useState<number | null>(null);

  useEffect(() => {
    if (!payroll) return;
    setDraftBaseSalary(payroll.base_salary > 0 ? payroll.base_salary : null);
    setDraftBasicSalary(
      payroll.basic_salary != null && payroll.basic_salary > 0
        ? payroll.basic_salary
        : null,
    );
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
        basic_salary: draftBasicSalary ?? null,
        lop_cut_percent: draftCutPercent,
        ...(overtimeEligible ? { overtime_hourly_rate: draftOvertimeRate } : {}),
      }),
    onSuccess: () => {
      message.success('Salary, Basic cut basis & overtime rate saved');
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
  const savedBasic =
    payroll?.basic_salary != null && Number(payroll.basic_salary) > 0
      ? Number(payroll.basic_salary)
      : null;
  const savedEmpOtRate = payroll?.employee_overtime_hourly_rate ?? null;
  const studioCut = payroll?.studio_lop_cut_percent ?? 100;
  const studioOtEnabled = payroll?.studio_overtime_pay_enabled ?? false;
  const studioOtRate = Number(payroll?.studio_overtime_hourly_rate ?? 0);
  const baseSalary = Math.max(0, Number(draftBaseSalary ?? savedBase));
  const hasExplicitBasic = draftBasicSalary != null && Number(draftBasicSalary) > 0;
  const cutBaseSalary = hasExplicitBasic
    ? Math.max(0, Number(draftBasicSalary))
    : baseSalary;
  const cutBasisLabel = hasExplicitBasic ? 'Basic' : 'Monthly Gross';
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
  const grossDailyRate = baseSalary > 0 && daysInMonth > 0 ? baseSalary / daysInMonth : 0;
  const cutDailyRate =
    cutBaseSalary > 0 && daysInMonth > 0 ? cutBaseSalary / daysInMonth : 0;
  const approvedDeduction =
    deductEnabled && cutBaseSalary > 0
      ? roundMoney(cutDailyRate * lopUsed * (effectiveCut / 100))
      : 0;
  const totalDeduction =
    deductEnabled && cutBaseSalary > 0
      ? roundMoney(cutDailyRate * totalLop * (effectiveCut / 100))
      : 0;
  const absentCount = Math.max(0, Number(absentDays || 0));
  const absentDeduction =
    cutBaseSalary > 0 && absentCount > 0
      ? roundMoney(cutDailyRate * absentCount)
      : 0;

  const approvedOtMinutes = Number(payroll?.approved_overtime_minutes ?? 0);
  const pendingOtMinutes = Number(payroll?.pending_overtime_minutes ?? 0);
  const overtimeAmount =
    overtimeEligible && effectiveOtRate > 0 && approvedOtMinutes > 0
      ? roundMoney((approvedOtMinutes / 60) * effectiveOtRate)
      : 0;

  const netAfterApproved = Math.max(
    0,
    roundMoney(
      baseSalary -
        approvedDeduction -
        absentDeduction +
        overtimeAmount +
        approvedExpenseAmount,
    ),
  );
  const netAfterTotal = Math.max(
    0,
    roundMoney(
      baseSalary -
        totalDeduction -
        absentDeduction +
        overtimeAmount +
        approvedExpenseAmount,
    ),
  );
  const otRateSourceLabel = draftOvertimeRate != null ? 'Custom' : 'Studio';

  const cancelEdit = () => {
    setDraftBaseSalary(savedBase > 0 ? savedBase : null);
    setDraftBasicSalary(savedBasic);
    setDraftCutPercent(payroll?.effective_lop_cut_percent ?? studioCut);
    setDraftOvertimeRate(savedEmpOtRate);
    setEditing(false);
  };

  return (
    <div className="emp-detail__card emp-att-card">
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
              icon={<PencilIcon className="admin-icon" />}
              onClick={() => setEditing(true)}
            >
              Edit
            </Button>
          )}
        </div>
      </div>

      {editing && (
        <div className="emp-salary-editor">
          <div className="emp-salary-editor__grid">
            <div>
              <span className="emp-salary-editor__label">Monthly Gross (₹)</span>
              <InputNumber
                size="middle"
                controls={false}
                min={0}
                step={500}
                style={{ width: '100%' }}
                prefix="₹"
                placeholder="e.g. 25000"
                value={draftBaseSalary}
                onChange={(v) => setDraftBaseSalary(v != null ? Number(v) : null)}
              />
            </div>

            <div>
              <span className="emp-salary-editor__label">Basic for Cuts (₹)</span>
              <InputNumber
                size="middle"
                controls={false}
                min={0}
                step={500}
                style={{ width: '100%' }}
                prefix="₹"
                placeholder={baseSalary > 0 ? `Gross (${baseSalary})` : 'e.g. 12500'}
                value={draftBasicSalary}
                onChange={(v) => setDraftBasicSalary(v != null ? Number(v) : null)}
              />
            </div>

            <div>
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
              <div>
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

            <div className="emp-salary-editor__btns">
              <Button
                type="primary"
                size="middle"
                icon={<SaveIcon className="admin-icon" />}
                loading={saveSalaryMutation.isPending}
                onClick={() => saveSalaryMutation.mutate()}
              >
                Save
              </Button>
              {(savedBase > 0 || savedBasic != null || savedEmpOtRate != null) && (
                <Button
                  size="middle"
                  icon={<XIcon className="admin-icon" />}
                  onClick={cancelEdit}
                  aria-label="Cancel salary edit"
                />
              )}
            </div>
          </div>
        </div>
      )}

      <div className="emp-payout-ledger">
        <div className="emp-payout-row">
          <div className="emp-payout-row__left">
            <strong>Monthly Gross Salary</strong>
            <small>
              {baseSalary > 0
                ? hasExplicitBasic
                  ? `Basic: ${formatCurrency(cutBaseSalary)} (${formatCurrency(roundMoney(cutDailyRate))}/day cut) · Gross: ${formatCurrency(roundMoney(grossDailyRate))}/day (${daysInMonth}d)`
                  : `${formatCurrency(roundMoney(grossDailyRate))}/day across ${daysInMonth} days`
                : 'Not set yet — enter monthly gross above'}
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
                  ? `${formatDaysCount(lopUsed)} approved at ${effectiveCut}% on ${cutBasisLabel} (${formatCurrency(roundMoney(cutDailyRate))}/day)${lopPending > 0 ? ` · ${formatDaysCount(lopPending)} pending` : ''}`
                  : `No LOP days taken (${effectiveCut}% on ${cutBasisLabel})`}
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
            <strong>Less: Absent Deduction</strong>
            <small>
              {absentLoading
                ? 'Checking absent days...'
                : absentCount > 0
                  ? cutBaseSalary > 0
                    ? `${formatDaysCount(absentCount)} × ${formatCurrency(roundMoney(cutDailyRate))}/day (${cutBasisLabel}, 100% cut)`
                    : `${formatDaysCount(absentCount)} recorded — set salary above`
                  : `No absent days (${cutBasisLabel}, 100% full day cut)`}
            </small>
          </div>
          <strong
            className={`emp-payout-row__amt ${absentDeduction > 0 ? 'emp-payout-row__amt--cut' : ''}`}
          >
            {absentDeduction > 0 ? `− ${formatCurrency(absentDeduction)}` : '₹0'}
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

        <div className="emp-payout-row">
          <div className="emp-payout-row__left">
            <strong>Approved Expenses</strong>
            <small>Reimbursements approved for {monthLabel}</small>
          </div>
          <strong
            className={`emp-payout-row__amt ${approvedExpenseAmount > 0 ? 'emp-payout-row__amt--add' : ''}`}
          >
            {approvedExpenseAmount > 0
              ? `+ ${formatCurrency(approvedExpenseAmount)}`
              : '+ ₹0'}
          </strong>
        </div>
      </div>

      <div className="emp-payout-total">
        <div className="emp-payout-total__left">
          <span>Final Salary to Pay ({monthLabel})</span>
          <small>
            {formatCurrency(baseSalary)} Gross − {formatCurrency(approvedDeduction)} LOP −{' '}
            {formatCurrency(absentDeduction)} Absent + {formatCurrency(overtimeAmount)} OT +{' '}
            {formatCurrency(approvedExpenseAmount)} Expenses
            {lopPending > 0 && baseSalary > 0
              ? ` · If pending LOP approved: ${formatCurrency(netAfterTotal)}`
              : ''}
          </small>
        </div>
        <strong className="emp-payout-total__amt">
          {baseSalary > 0 || overtimeAmount > 0 || approvedExpenseAmount > 0
            ? formatCurrency(netAfterApproved)
            : '—'}
        </strong>
      </div>
    </div>
  );
};

interface RegularizeFormValues {
  checkOutTime: Dayjs;
  reason: string;
}

export const EmployeeAttendanceLeaveTab = ({
  trainerId,
  canViewSalary = false,
}: EmployeeAttendanceLeaveTabProps) => {
  const qc = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const viewerRoleId = Number(currentUser?.roleId ?? 4);

  const numericUserId = Number(trainerId);
  const validUserId = Number.isFinite(numericUserId) && numericUserId > 0;

  const [cursorMonth, setCursorMonth] = useState<Dayjs>(() => dayjs().startOf('month'));
  const [editingSession, setEditingSession] =
    useState<DailyAttendanceSession | null>(null);
  const [form] = Form.useForm<RegularizeFormValues>();
  const watchedOutTime = Form.useWatch('checkOutTime', form);

  const month = cursorMonth.month() + 1;
  const year = cursorMonth.year();
  const daysInMonth = cursorMonth.daysInMonth();
  const monthLabel = cursorMonth.format('MMMM YYYY');
  const isCurrentMonth = cursorMonth.isSame(dayjs(), 'month');

  const { data: approvedExpensesData } = useExpenses({
    month: cursorMonth.format('YYYY-MM'),
    status: 'approved',
  });
  const approvedExpenseAmount = useMemo(() => {
    const items = approvedExpensesData?.items ?? [];
    return items
      .filter((e) => Number(e.userId) === numericUserId)
      .reduce((sum, e) => sum + e.amount, 0);
  }, [approvedExpensesData?.items, numericUserId]);

  const {
    data: monthlyAttData,
    isLoading: loadingAttendance,
    isError: attendanceError,
  } = useQuery({
    queryKey: ['trainer-drawer', 'attendance-monthly', numericUserId, month, year],
    queryFn: () =>
      attendanceApi.getMonthlyDetail({
        user_id: numericUserId,
        month,
        year,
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

  const regularizeMutation = useMutation({
    mutationFn: attendanceApi.regularizeCheckout,
    onSuccess: () => {
      message.success('Check-out time added and attendance updated');
      setEditingSession(null);
      form.resetFields();
      void qc.invalidateQueries({ queryKey: ['trainer-drawer'] });
      void qc.invalidateQueries({ queryKey: ['attendance'] });
      void qc.invalidateQueries({ queryKey: ['overtime'] });
      void qc.invalidateQueries({ queryKey: ['reports'] });
    },
    onError: (err: { message?: string }) => {
      message.error(err.message ?? 'Failed to update check-out time');
    },
  });

  const canRegularizeSession = (s: DailyAttendanceSession) => {
    if (!s.is_missed_checkout) return false;
    if (viewerRoleId === 4) return false;
    const isSelf =
      currentUser?.id != null && Number(s.trainer_id) === Number(currentUser.id);
    if (isSelf && viewerRoleId !== 1) return false;
    if (viewerRoleId === 3 && s.trainer_role_id != null && s.trainer_role_id < 3) {
      return false;
    }
    if (viewerRoleId === 2 && s.trainer_role_id === 1) return false;
    return true;
  };

  const openRegularizeModal = (s: DailyAttendanceSession) => {
    setEditingSession(s);
    form.resetFields();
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
      // Ant Design highlights inline validation errors
    }
  };

  const previewDuration = useMemo(() => {
    if (!editingSession?.check_in_time) return null;
    const checkIn = dayjs(editingSession.check_in_time);
    const combined = resolveCheckOutDateTime(editingSession, watchedOutTime);
    if (!checkIn.isValid() || !combined || !combined.isAfter(checkIn)) return null;
    return Math.floor(combined.diff(checkIn, 'minutes'));
  }, [editingSession, watchedOutTime]);

  const attSummary = monthlyAttData?.summary;
  const sessions = useMemo(
    () => monthlyAttData?.sessions ?? [],
    [monthlyAttData?.sessions],
  );
  const missedSessions = useMemo(
    () => sessions.filter((s) => s.is_missed_checkout),
    [sessions],
  );

  const shiftBadgeText = useMemo(() => {
    if (!monthlyAttData?.has_shift_schedule || !monthlyAttData.current_shift?.slots?.length) {
      return 'No fixed shift';
    }
    const slots = monthlyAttData.current_shift.slots;
    const byDay = new Map<number, string>();
    for (const sl of slots) {
      const label = `${formatHHMM12(sl.start_time)} – ${formatHHMM12(sl.end_time)}`;
      byDay.set(sl.day_of_week, byDay.has(sl.day_of_week) ? `${byDay.get(sl.day_of_week)}, ${label}` : label);
    }
    const distinct = Array.from(new Set(byDay.values()));
    if (distinct.length === 1) {
      return `Shift: ${distinct[0]} (${byDay.size}d/wk)`;
    }
    return `Shift: ${byDay.size} working days/wk`;
  }, [monthlyAttData]);

  const leaveItems: LeaveRequestItem[] = leaveListData?.items ?? [];
  const leaveCounts = useMemo(() => {
    let approved = 0;
    let pending = 0;
    let rejected = 0;
    let cancelled = 0;
    for (const item of leaveItems) {
      if (item.status === 'approved') approved += 1;
      else if (item.status === 'pending') pending += 1;
      else if (item.status === 'rejected') rejected += 1;
      else if (item.status === 'cancelled') cancelled += 1;
    }
    return { approved, pending, rejected, cancelled };
  }, [leaveItems]);

  const offAndHolidayTotal =
    (attSummary?.weekly_off_days ?? 0) + (attSummary?.holiday_days ?? 0);
  const upcomingDaysCount = Math.max(
    0,
    (attSummary?.days_in_month ?? daysInMonth) - (attSummary?.elapsed_days ?? 0),
  );

  return (
    <div className="emp-att-tab">
      {/* Month Navigator */}
      <Flex
        align="center"
        justify="space-between"
        gap={12}
        className="emp-att-monthbar"
      >
        <Flex align="center" gap={8} wrap="wrap">
          <CalendarDays size={16} style={{ color: '#ff5000' }} />
          <strong style={{ fontSize: '0.96rem' }}>{monthLabel}</strong>
          <Tag style={{ margin: 0, borderRadius: 8, fontWeight: 600 }}>
            {daysInMonth} days
          </Tag>
          <Tag color="blue" style={{ margin: 0, borderRadius: 8, fontWeight: 600 }}>
            {shiftBadgeText}
          </Tag>
        </Flex>
        <Flex align="center" gap={6}>
          {!isCurrentMonth && (
            <Button size="small" onClick={() => setCursorMonth(dayjs().startOf('month'))}>
              This Month
            </Button>
          )}
          <Button
            size="small"
            icon={<ChevronLeftIcon className="admin-icon" />}
            aria-label="Previous month"
            onClick={() => setCursorMonth((m) => m.subtract(1, 'month'))}
          />
          <Button
            size="small"
            icon={<ChevronRightIcon className="admin-icon" />}
            aria-label="Next month"
            onClick={() => setCursorMonth((m) => m.add(1, 'month'))}
          />
        </Flex>
      </Flex>

      {/* Row 1: Overall Attendance Summary & Monthly Salary Payout */}
      <div className={`emp-att-row ${canViewSalary && validUserId ? 'emp-att-row--2' : ''}`}>
        {canViewSalary && validUserId && (
          <SalaryLopDeductionCard
            trainerId={numericUserId}
            monthLabel={monthLabel}
            daysInMonth={daysInMonth}
            payroll={balanceData?.payroll}
            lopUsed={balanceData?.loss_of_pay.used ?? 0}
            lopPending={balanceData?.loss_of_pay.pending ?? 0}
            absentDays={attSummary?.absent_days ?? 0}
            absentLoading={loadingAttendance && !monthlyAttData}
            approvedExpenseAmount={approvedExpenseAmount}
            loading={loadingBalance}
          />
        )}

        {/* Attendance Overview Counts Card (No 30-day list) */}
        <div className="emp-detail__card emp-att-card">
          <div className="emp-detail__card-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <UserCheck size={18} style={{ color: '#ff5000' }} />
              <span>Attendance Summary · {monthLabel}</span>
            </div>
            <Tag style={{ borderRadius: 8, fontWeight: 600, marginInlineEnd: 0 }}>
              {attSummary?.worked_days ?? 0} / {attSummary?.scheduled_working_days ?? 0} Worked
            </Tag>
          </div>

          {attendanceError ? (
            <Alert type="warning" showIcon title="Unable to load attendance summary for this employee." />
          ) : loadingAttendance ? (
            <Skeleton active paragraph={{ rows: 4 }} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
              <div className="emp-att-kpis--3">
                <div className="leave-quota-kpi">
                  <strong style={{ color: '#16a34a' }}>
                    {roundHalf(
                      (attSummary?.present_full_days ?? 0) +
                        (attSummary?.half_days ?? 0) * 0.5,
                    )}
                  </strong>
                  <span>Present Days</span>
                </div>
                <div
                  className={`leave-quota-kpi ${(attSummary?.absent_days ?? 0) > 0 ? 'leave-quota-kpi--lop' : ''}`}
                >
                  <strong>{attSummary?.absent_days ?? 0}</strong>
                  <span>Absent Days</span>
                </div>
                <div
                  className={`leave-quota-kpi ${(attSummary?.missed_checkout_count ?? 0) > 0 ? 'leave-quota-kpi--lop' : ''}`}
                >
                  <strong>{attSummary?.missed_checkout_count ?? 0}</strong>
                  <span>Missed Check-out</span>
                </div>
                <div className="leave-quota-kpi">
                  <strong style={{ color: '#2563eb' }}>{offAndHolidayTotal}</strong>
                  <span>Weekly Off &amp; Holiday</span>
                </div>
                <div className="leave-quota-kpi">
                  <strong
                    style={{
                      color:
                        (attSummary?.late_count ?? 0) + (attSummary?.early_exit_count ?? 0) > 0
                          ? '#d97706'
                          : undefined,
                    }}
                  >
                    {attSummary?.late_count ?? 0} / {attSummary?.early_exit_count ?? 0}
                  </strong>
                  <span>Late / Early Exit</span>
                </div>
                <div
                  className={`leave-quota-kpi ${(attSummary?.approved_ot_minutes ?? 0) > 0 ? 'leave-quota-kpi--ot' : ''}`}
                >
                  <strong>{formatMinutesReadable(attSummary?.approved_ot_minutes ?? 0)}</strong>
                  <span>Approved OT</span>
                </div>
              </div>

              <div className="emp-payout-ledger">
                <div className="emp-payout-row">
                  <div className="emp-payout-row__left">
                    <strong>Working Days Breakdown</strong>
                    <small>
                      {attSummary?.scheduled_working_days ?? 0} scheduled ·{' '}
                      {attSummary?.present_full_days ?? 0} full ·{' '}
                      {attSummary?.half_days ?? 0} half
                      {(attSummary?.short_days ?? 0) > 0 ? ` · ${attSummary?.short_days} short` : ''}
                      {upcomingDaysCount > 0 ? ` · ${upcomingDaysCount} upcoming` : ''}
                    </small>
                  </div>
                  <strong className="emp-payout-row__amt">
                    {attSummary?.worked_days ?? 0} days
                  </strong>
                </div>

                <div className="emp-payout-row">
                  <div className="emp-payout-row__left">
                    <strong>Total Hours &amp; Daily Average</strong>
                    <small>
                      Across {attSummary?.total_punches ?? sessions.length} total punches
                      {(attSummary?.ot_worked_days ?? 0) > 0
                        ? ` · ${attSummary?.ot_worked_days} off-day OT shifts`
                        : ''}
                    </small>
                  </div>
                  <strong className="emp-payout-row__amt">
                    {formatMinutesReadable(attSummary?.total_work_minutes ?? 0)}
                    {(attSummary?.avg_work_minutes ?? 0) > 0
                      ? ` (${formatMinutesReadable(attSummary?.avg_work_minutes)}/d)`
                      : ''}
                  </strong>
                </div>

                <div className="emp-payout-row">
                  <div className="emp-payout-row__left">
                    <strong>Punctuality &amp; Overtime</strong>
                    <small>
                      Late: {attSummary?.late_count ?? 0} ({attSummary?.late_minutes_total ?? 0}m) ·
                      Early Exit: {attSummary?.early_exit_count ?? 0} ({attSummary?.early_exit_minutes_total ?? 0}m)
                    </small>
                  </div>
                  <strong className="emp-payout-row__amt emp-payout-row__amt--add">
                    OT: {formatMinutesReadable(attSummary?.approved_ot_minutes ?? 0)}
                    {(attSummary?.pending_ot_minutes ?? 0) > 0
                      ? ` (+${formatMinutesReadable(attSummary?.pending_ot_minutes)} pend)`
                      : ''}
                  </strong>
                </div>
              </div>

              {missedSessions.length > 0 && (
                <div className="emp-att-missed-bar">
                  <div>
                    <strong>
                      {missedSessions.length} missed{' '}
                      {missedSessions.length === 1 ? 'check-out' : 'check-outs'} need timing
                    </strong>
                    <small>
                      {missedSessions
                        .slice(0, 3)
                        .map(
                          (m) =>
                            `${formatDateShort(m.attendance_date)} (${formatTime12(m.check_in_time)})`,
                        )
                        .join(', ')}
                      {missedSessions.length > 3 ? ` +${missedSessions.length - 3} more` : ''}
                    </small>
                  </div>
                  {canRegularizeSession(missedSessions[0]) && (
                    <Button
                      size="small"
                      onClick={() => openRegularizeModal(missedSessions[0])}
                    >
                      Add Checkout
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Complete Leave Information (Monthly Quota/Policy + Requests) */}
      <div className="emp-att-row emp-att-row--2">
        <div className="emp-detail__card emp-att-card">
          <div className="emp-detail__card-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CalendarDays size={18} style={{ color: '#ff5000' }} />
              <span>Monthly Leave Quota &amp; Policy</span>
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

        <div className="emp-detail__card emp-att-card">
          <div className="emp-detail__card-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText size={18} style={{ color: '#ff5000' }} />
              <span>Leave Requests &amp; Breakdown · {monthLabel}</span>
            </div>
            <Tag style={{ borderRadius: 8, fontWeight: 600, marginInlineEnd: 0 }}>
              {leaveItems.length} {leaveItems.length === 1 ? 'Request' : 'Requests'}
            </Tag>
          </div>

          <div className="leave-quota-kpis">
            <div className="leave-quota-kpi">
              <strong style={{ color: '#16a34a' }}>{leaveCounts.approved}</strong>
              <span>Approved</span>
            </div>
            <div className="leave-quota-kpi">
              <strong style={{ color: leaveCounts.pending > 0 ? '#d97706' : undefined }}>
                {leaveCounts.pending}
              </strong>
              <span>Pending</span>
            </div>
            <div className="leave-quota-kpi">
              <strong style={{ color: leaveCounts.rejected > 0 ? '#dc2626' : undefined }}>
                {leaveCounts.rejected}
              </strong>
              <span>Rejected</span>
            </div>
            <div className="leave-quota-kpi">
              <strong>{leaveCounts.cancelled}</strong>
              <span>Cancelled</span>
            </div>
          </div>

          {leavesError ? (
            <Alert type="warning" showIcon title="Unable to load leave history for this employee." />
          ) : loadingLeaves ? (
            <Skeleton active paragraph={{ rows: 3 }} />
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
                          {item.is_half_day
                            ? `Half day (${item.half_day_session === 'second_half' ? '2nd half' : '1st half'})`
                            : 'Full day'}{' '}
                          · {item.leave_type_name || item.leave_type || 'Auto Quota'}
                          {item.branch_name ? ` · ${shortBranch(item.branch_name)}` : ''}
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

                    <div className="emp-leave-row__decision">
                      {item.requested_at && (
                        <span>Requested: {formatDateTime(item.requested_at)}</span>
                      )}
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
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="emp-att-empty-wrap">
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={`No leave requests in ${monthLabel}`}
              />
            </div>
          )}
        </div>
      </div>

      {/* Inline Missed Check-Out Regularization Modal */}
      <Modal
        title={`Add Missed Check-Out — ${formatDateShort(editingSession?.attendance_date)}`}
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
                    <strong>Date:</strong> {formatDateShort(editingSession.attendance_date)} ·{' '}
                    <strong>Check-In:</strong> {formatTime12(editingSession.check_in_time)}
                  </div>
                  {editingSession.slot_start && editingSession.slot_end && (
                    <div>
                      <strong>Shift:</strong> {formatHHMM12(editingSession.slot_start)} –{' '}
                      {formatHHMM12(editingSession.slot_end)}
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
                        throw new Error(`Must be after check-in (${checkIn.format('hh:mm A')})`);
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
                          throw new Error(`Must be before next check-in (${nextCi.format('hh:mm A')})`);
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
                  { required: true, whitespace: true, message: 'Please enter a reason' },
                  { min: 3, message: 'Reason must be at least 3 characters' },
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
