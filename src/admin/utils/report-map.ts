import type {
  GymReport,
  ReportBranch,
  ReportBranchHighlights,
  ReportBranchSummary,
  ReportStaffCounts,
  ReportTrainer,
  ReportTrainerAttendance,
  Status,
} from '@/types';

const asNumber = (value: unknown, fallback = 0) => {
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^0-9.-]/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : fallback;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const asString = (value: unknown, fallback = '') =>
  value == null ? fallback : String(value);

const resolveImageUrl = (image: unknown) => {
  if (!image) return undefined;
  const path = asString(image);
  if (!path) return undefined;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
  const origin = apiBase.replace(/\/api\/?$/, '');
  return `${origin}/${path.replace(/^\//, '')}`;
};

const mapSummary = (raw: Record<string, unknown> = {}): ReportBranchSummary => {
  const totalRevenue = asNumber(raw.total_revenue ?? raw.totalRevenue);
  return {
    totalCustomers: asNumber(
      raw.total_customers ?? raw.totalCustomers ?? raw.total_clients,
    ),
    subscriberClients: asNumber(
      raw.subscriber_clients ?? raw.subscriberClients,
    ),
    subscriberRevenue: asNumber(
      raw.subscriber_revenue ?? raw.subscriberRevenue,
    ),
    ptClients: asNumber(
      raw.pt_clients ?? raw.ptClients ?? raw.total_pt_clients ?? raw.total_pt_customers,
    ),
    ptRevenue: asNumber(raw.pt_revenue),
    eventClients: asNumber(raw.event_clients),
    eventRevenue: asNumber(raw.event_revenue),
    totalRevenue,
    paidAmount: asNumber(raw.paid_amount, totalRevenue),
    pendingAmount: asNumber(raw.pending_amount),
    pendingCount: asNumber(raw.pending_count),
    failedAmount: asNumber(raw.failed_amount),
    failedCount: asNumber(raw.failed_count),
    partialPaidAmount: asNumber(raw.partial_paid_amount),
    partialPaidCount: asNumber(raw.partial_paid_count),
    partialPackageAmount: asNumber(raw.partial_package_amount),
    amountDue: asNumber(raw.amount_due),
    partialOpenCount: asNumber(raw.partial_open_count),
    packageAmount: asNumber(raw.package_amount),
    amountPaidPurchases: asNumber(raw.amount_paid_purchases),
  };
};

const mapStaff = (raw: Record<string, unknown> = {}): ReportStaffCounts => ({
  generalTrainer: asNumber(raw.general_trainer ?? raw.generalTrainer),
  ptTrainer: asNumber(raw.pt_trainer ?? raw.ptTrainer),
  membershipCoordinator: asNumber(
    raw.membership_coordinator ?? raw.membershipCoordinator,
  ),
  receptionist: asNumber(raw.receptionist),
  manager: asNumber(raw.manager),
  total: asNumber(raw.total),
  managerNames: Array.isArray(raw.manager_names)
    ? raw.manager_names.map((n) => asString(n)).filter(Boolean)
    : Array.isArray(raw.managerNames)
      ? (raw.managerNames as unknown[]).map((n) => asString(n)).filter(Boolean)
      : [],
});
const mapHighlights = (
  raw: Record<string, unknown> = {},
): ReportBranchHighlights => ({
  activeTrainers: asNumber(raw.active_trainers),
  sessionsPurchased: asNumber(raw.total_sessions_purchased),
  sessionsCompleted: asNumber(raw.total_sessions_completed),
  sessionsRemaining: asNumber(raw.total_sessions_remaining),
  sessionUtilization: asNumber(raw.session_utilization_percentage),
});

const mapAttendance = (
  raw: Record<string, unknown> = {},
): ReportTrainerAttendance => ({
  presentDays: asNumber(raw.present_days),
  totalDays: asNumber(raw.total_days),
  scheduledDays: asNumber(raw.scheduled_days, asNumber(raw.total_days)),
  presentFullDays: asNumber(raw.present_full_days),
  halfDays: asNumber(raw.half_days),
  shortDays: asNumber(raw.short_days),
  absentDays: asNumber(raw.absent_days),
  weeklyOffDays: asNumber(raw.weekly_off_days),
  holidayDays: asNumber(raw.holiday_days),
  paidLeaveDays: asNumber(raw.paid_leave_days),
  lopLeaveDays: asNumber(raw.lop_leave_days),
  otWorkedDays: asNumber(raw.ot_worked_days),
  missedCheckoutCount: asNumber(raw.missed_checkout_count),
  lateCount: asNumber(raw.late_count),
  totalLateMinutes: asNumber(raw.total_late_minutes),
  earlyExitCount: asNumber(raw.early_exit_count),
  approvedOtMinutes: asNumber(raw.approved_ot_minutes),
  hasShiftSchedule: Boolean(raw.has_shift_schedule),
  attendanceDisplay: asString(raw.attendance_display, '0'),
  attendancePercentage: asNumber(raw.attendance_percentage),
});

const mapTrainerStatus = (raw: Record<string, unknown>): Status | undefined => {
  const isActive = raw.is_active ?? raw.isActive;
  if (typeof isActive === 'boolean') return isActive ? 'active' : 'inactive';
  if (typeof isActive === 'number') return isActive === 0 ? 'inactive' : 'active';
  if (isActive != null) {
    const normalizedActive = asString(isActive).trim().toLowerCase();
    if (normalizedActive === '0' || normalizedActive === 'false') return 'inactive';
    if (normalizedActive === '1' || normalizedActive === 'true') return 'active';
  }

  const rawStatus = raw.status ?? raw.trainer_status ?? raw.trainerStatus;
  if (rawStatus == null || rawStatus === '') return undefined;
  const normalized = asString(rawStatus).trim().toLowerCase();
  if (normalized === 'inactive' || normalized === 'disabled' || normalized === '0' || normalized === 'false') {
    return 'inactive';
  }
  if (normalized === 'active' || normalized === '1' || normalized === 'true') {
    return 'active';
  }
  return undefined;
};

const mapTrainer = (
  raw: Record<string, unknown>,
  branchId: string,
  branchName: string,
): ReportTrainer => ({
  id: asString(raw.trainer_id),
  name: asString(raw.trainer_name, 'Trainer'),
  mobile: raw.trainer_mobile ? asString(raw.trainer_mobile) : undefined,
  image: resolveImageUrl(raw.trainer_image),
  status: mapTrainerStatus(raw),
  ptClients: asNumber(raw.total_pt_clients),
  sessionsPurchased: asNumber(raw.sessions_purchased),
  sessionsCompleted: asNumber(raw.sessions_completed),
  sessionsDisplay: asString(raw.sessions_display, '0/0'),
  completionPercentage: asNumber(raw.session_completion_percentage),
  totalRevenue: asNumber(raw.total_revenue),
  utilizedRevenue: asNumber(raw.utilized_revenue),
  revenueUtilization: asNumber(raw.revenue_utilization_percentage),
  attendance: mapAttendance(
    (raw.attendance as Record<string, unknown> | undefined) ?? {},
  ),
  workingHours: asString(raw.total_working_hours, '00:00'),
  branchId,
  branchName,
});

export const emptySummary = (): ReportBranchSummary => ({
  totalCustomers: 0,
  subscriberClients: 0,
  subscriberRevenue: 0,
  ptClients: 0,
  ptRevenue: 0,
  eventClients: 0,
  eventRevenue: 0,
  totalRevenue: 0,
  paidAmount: 0,
  pendingAmount: 0,
  pendingCount: 0,
  failedAmount: 0,
  failedCount: 0,
  partialPaidAmount: 0,
  partialPaidCount: 0,
  partialPackageAmount: 0,
  amountDue: 0,
  partialOpenCount: 0,
  packageAmount: 0,
  amountPaidPurchases: 0,
});

const emptyHighlights = (): ReportBranchHighlights => ({
  activeTrainers: 0,
  sessionsPurchased: 0,
  sessionsCompleted: 0,
  sessionsRemaining: 0,
  sessionUtilization: 0,
});

export const mapBackendGymReport = (
  raw: Record<string, unknown>,
): GymReport => {
  const branchRows = Array.isArray(raw.branches) ? raw.branches : [];

  const branches: ReportBranch[] = branchRows.map((row) => {
    const b = row as Record<string, unknown>;
    const id = asString(b.branch_id);
    const name = asString(b.branch_name, 'Branch');
    const trainersRaw = Array.isArray(b.trainers) ? b.trainers : [];

    return {
      id,
      name,
      managerName: asString(b.manager_name ?? b.managerName) || undefined,
      summary: mapSummary((b.summary as Record<string, unknown>) ?? {}),
      highlights: mapHighlights((b.highlights as Record<string, unknown>) ?? {}),
      staff: mapStaff((b.staff as Record<string, unknown>) ?? {}),
      trainers: trainersRaw.map((t) =>
        mapTrainer(t as Record<string, unknown>, id, name),
      ),
    };
  });

  const totals = branches.reduce(
    (acc, branch) => {
      acc.totalCustomers += branch.summary.totalCustomers;
      acc.subscriberClients += branch.summary.subscriberClients;
      acc.subscriberRevenue += branch.summary.subscriberRevenue;
      acc.ptClients += branch.summary.ptClients;
      acc.ptRevenue += branch.summary.ptRevenue;
      acc.eventClients += branch.summary.eventClients;
      acc.eventRevenue += branch.summary.eventRevenue;
      acc.totalRevenue += branch.summary.totalRevenue;
      acc.paidAmount += branch.summary.paidAmount;
      acc.pendingAmount += branch.summary.pendingAmount;
      acc.pendingCount += branch.summary.pendingCount;
      acc.failedAmount += branch.summary.failedAmount;
      acc.failedCount += branch.summary.failedCount;
      acc.partialPaidAmount += branch.summary.partialPaidAmount;
      acc.partialPaidCount += branch.summary.partialPaidCount;
      acc.partialPackageAmount += branch.summary.partialPackageAmount;
      acc.amountDue += branch.summary.amountDue;
      acc.partialOpenCount += branch.summary.partialOpenCount;
      acc.packageAmount += branch.summary.packageAmount;
      acc.amountPaidPurchases += branch.summary.amountPaidPurchases;
      acc.activeTrainers += branch.highlights.activeTrainers;
      acc.sessionsPurchased += branch.highlights.sessionsPurchased;
      acc.sessionsCompleted += branch.highlights.sessionsCompleted;
      acc.sessionsRemaining += branch.highlights.sessionsRemaining;
      acc.trainerCount += branch.trainers.length;
      return acc;
    },
    {
      ...emptySummary(),
      ...emptyHighlights(),
      branchCount: branches.length,
      trainerCount: 0,
    },
  );

  totals.sessionUtilization =
    totals.sessionsPurchased > 0
      ? Number(
          (
            (totals.sessionsCompleted / totals.sessionsPurchased) *
            100
          ).toFixed(2),
        )
      : 0;

  return {
    branchIds: branches.map((b) => b.id),
    branches,
    staff: mapStaff((raw.staff as Record<string, unknown>) ?? {}),
    totals,
  };
};

export const emptyGymReport = (): GymReport => ({
  branchIds: [],
  branches: [],
  staff: {
    generalTrainer: 0,
    ptTrainer: 0,
    membershipCoordinator: 0,
    receptionist: 0,
    manager: 0,
    total: 0,
    managerNames: [],
  },
  totals: {
    ...emptySummary(),
    ...emptyHighlights(),
    branchCount: 0,
    trainerCount: 0,
  },
});
