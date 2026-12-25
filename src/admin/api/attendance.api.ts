import dayjs from 'dayjs';
import { USE_MOCK } from '@/constants';
import { delay } from '@/mocks/data';
import { apiClient } from './axios';
import { ENDPOINTS } from './endpoints';

export type DailyAttendanceStatus = 'Present' | 'Ongoing' | 'Absent';

export interface DailyAttendanceSession {
  attendance_id: number;
  trainer_id: number;
  trainer_name: string | null;
  trainer_mobile: string | null;
  trainer_role_id: number | null;
  trainer_role_name: string | null;
  trainer_type: string | null;
  image: string | null;
  branch_id: number | null;
  branch_name: string | null;
  attendance_date: string | null;
  check_in_time: string | null;
  check_out_time: string | null;
  next_check_in_time: string | null;
  work_minutes: number | null;
  working_hours: string;
  shift_id: number | null;
  slot_no: number | null;
  slot_start: string | null;
  slot_end: string | null;
  is_late: boolean;
  late_minutes: number;
  is_early_exit: boolean;
  early_exit_minutes: number;
  overtime_minutes: number;
  is_unscheduled: boolean;
  ot_status: string;
  auto_closed: boolean;
  is_missed_checkout: boolean;
  status: DailyAttendanceStatus;
  regularized_by: number | null;
  regularized_by_name: string | null;
  regularized_at: string | null;
  regularize_reason: string | null;
}

export interface DailyAttendanceSessionsParams {
  from_date?: string;
  to_date?: string;
  branch_id?: number;
  trainer_id?: number;
  role_id?: number;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface DailyAttendanceStats {
  total: number;
  missedCount: number;
  presentCount: number;
  ongoingCount: number;
  absentCount: number;
}

export interface DailyAttendancePagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface DailyAttendanceSessionsResponse {
  from_date: string | null;
  to_date: string | null;
  sessions: DailyAttendanceSession[];
  stats: DailyAttendanceStats;
  pagination: DailyAttendancePagination;
}

export interface RegularizeCheckoutPayload {
  attendance_id: number;
  check_out_time: string;
  reason: string;
}

export interface MonthlyShiftSlot {
  day_of_week: number;
  slot_no: number;
  start_time: string;
  end_time: string;
}

export interface EmployeeMonthlyDayLeave {
  id: number;
  status: string;
  leave_type: string;
  leave_type_name: string;
  is_paid: boolean;
  is_half_day: boolean;
  half_day_session: string | null;
}

export interface EmployeeMonthlyAttendanceDay {
  date: string;
  day_of_week: number;
  day_name: string;
  is_future: boolean;
  is_today: boolean;
  is_working_day: boolean;
  is_off_day: boolean;
  scheduled_slots: MonthlyShiftSlot[];
  scheduled_minutes: number;
  holiday: { id: number; name: string } | null;
  leave: EmployeeMonthlyDayLeave | null;
  sessions: DailyAttendanceSession[];
  total_work_minutes: number;
  approved_ot_minutes: number;
  pending_ot_minutes: number;
  rejected_ot_minutes: number;
  late_minutes: number;
  early_exit_minutes: number;
  missed_checkout_count: number;
  day_status: string;
}

export interface EmployeeMonthlyAttendanceSummary {
  days_in_month: number;
  elapsed_days: number;
  scheduled_working_days: number;
  present_full_days: number;
  half_days: number;
  short_days: number;
  worked_days: number;
  absent_days: number;
  missed_checkout_count: number;
  weekly_off_days: number;
  holiday_days: number;
  paid_leave_days: number;
  lop_leave_days: number;
  ot_worked_days: number;
  total_punches: number;
  total_work_minutes: number;
  avg_work_minutes: number;
  late_count: number;
  late_minutes_total: number;
  early_exit_count: number;
  early_exit_minutes_total: number;
  ot_sessions_count: number;
  approved_ot_minutes: number;
  pending_ot_minutes: number;
  rejected_ot_minutes: number;
}

export interface EmployeeMonthlyAttendanceResponse {
  month: number;
  year: number;
  month_label: string;
  from_date: string;
  to_date: string;
  user: {
    id: number;
    name: string;
    mobile: string | null;
    role_id: number | null;
    role_name: string | null;
    date_of_joining: string | null;
    last_working_date: string | null;
  };
  has_shift_schedule: boolean;
  current_shift: {
    id: number;
    effective_from: string | null;
    effective_to: string | null;
    remarks: string | null;
    slots: MonthlyShiftSlot[];
  } | null;
  summary: EmployeeMonthlyAttendanceSummary;
  sessions: DailyAttendanceSession[];
  days: EmployeeMonthlyAttendanceDay[];
}

const mockSessions: DailyAttendanceSession[] = [];

export const attendanceApi = {
  getSessions: async (
    params: DailyAttendanceSessionsParams = {},
  ): Promise<DailyAttendanceSessionsResponse> => {
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;

    if (USE_MOCK) {
      await delay();
      return {
        from_date: params.from_date ?? null,
        to_date: params.to_date ?? null,
        sessions: [...mockSessions],
        stats: {
          total: 0,
          missedCount: 0,
          presentCount: 0,
          ongoingCount: 0,
          absentCount: 0,
        },
        pagination: {
          page,
          limit,
          total: 0,
          total_pages: 0,
          has_next: false,
          has_prev: false,
        },
      };
    }

    const body: Record<string, unknown> = {
      page,
      limit,
    };
    if (params.from_date) body.from_date = params.from_date;
    if (params.to_date) body.to_date = params.to_date;
    if (params.branch_id != null) body.branch_id = params.branch_id;
    if (params.trainer_id != null) body.trainer_id = params.trainer_id;
    if (params.role_id != null) body.role_id = params.role_id;
    if (params.status && params.status !== 'all') body.status = params.status;
    if (params.search && params.search.trim()) body.search = params.search.trim();

    try {
      const { data } = await apiClient.post<{
        data?: Partial<DailyAttendanceSessionsResponse>;
      }>(ENDPOINTS.ATTENDANCE.SESSIONS, body);

      const payload = data?.data;
      const sessions = Array.isArray(payload?.sessions) ? payload.sessions : [];

      return {
        from_date: payload?.from_date ?? params.from_date ?? null,
        to_date: payload?.to_date ?? params.to_date ?? null,
        sessions,
        stats: payload?.stats ?? {
          total: sessions.length,
          missedCount: sessions.filter((s) => s.is_missed_checkout).length,
          presentCount: sessions.filter((s) => s.status === 'Present').length,
          ongoingCount: sessions.filter((s) => s.status === 'Ongoing').length,
          absentCount: sessions.filter((s) => s.status === 'Absent').length,
        },
        pagination: payload?.pagination ?? {
          page,
          limit,
          total: sessions.length,
          total_pages: sessions.length > 0 ? 1 : 0,
          has_next: false,
          has_prev: false,
        },
      };
    } catch (err: unknown) {
      const statusCode = (err as { status?: number })?.status;
      if (statusCode && statusCode !== 404 && statusCode !== 405) {
        throw err;
      }

      // Fallback when backend exposes /attendance/list + /attendance/overtime-summary
      const [{ data: listRes }, otRes] = await Promise.all([
        apiClient.post<{
          data?: {
            from_date?: string | null;
            start_date?: string | null;
            end_date?: string | null;
            trainers?: Array<{
              trainer_id: number;
              trainer_name: string | null;
              trainer_mobile: string | null;
              role_id: number | null;
              role_name: string | null;
              image: string | null;
              attendance?: Array<{
                attendance_date: string | null;
                attendance_id: number | null;
                branch_id: number | null;
                branch_name: string | null;
                check_in_time: string | null;
                check_out_time: string | null;
                auto_closed?: boolean;
                work_minutes: number | null;
                working_hours?: string;
                status: string;
              }>;
            }>;
          };
        }>(ENDPOINTS.ATTENDANCE.LIST, {
          filter: params.from_date && params.to_date ? 'custom' : 'all',
          start_date: params.from_date,
          end_date: params.to_date,
          trainer_id: params.trainer_id,
          branch_id: params.branch_id,
        }),
        apiClient
          .post<{
            data?: {
              sessions?: Array<{
                attendance_id: number;
                overtime_minutes: number;
                ot_status: string;
              }>;
            };
          }>(ENDPOINTS.ATTENDANCE.OVERTIME_SUMMARY, {
            from_date: params.from_date,
            to_date: params.to_date,
            trainer_id: params.trainer_id,
            branch_id: params.branch_id,
          })
          .catch(() => null),
      ]);

      const otByAttendanceId = new Map<
        number,
        { overtime_minutes: number; ot_status: string }
      >();
      for (const ot of otRes?.data?.data?.sessions ?? []) {
        if (ot.attendance_id != null) {
          otByAttendanceId.set(Number(ot.attendance_id), {
            overtime_minutes: Number(ot.overtime_minutes ?? 0),
            ot_status: ot.ot_status || 'none',
          });
        }
      }

      const todayStart = dayjs().startOf('day');
      const flattened: DailyAttendanceSession[] = [];

      for (const trainer of listRes?.data?.trainers ?? []) {
        for (const row of trainer.attendance ?? []) {
          if (!row.attendance_id && !row.check_in_time) continue;
          const otInfo =
            row.attendance_id != null
              ? otByAttendanceId.get(Number(row.attendance_id))
              : undefined;
          const isAutoClosed = Boolean(row.auto_closed);
          const hasCompletePunch = Boolean(
            row.check_in_time && row.check_out_time && !isAutoClosed,
          );
          const attDay = row.attendance_date ? dayjs(row.attendance_date) : null;
          const isToday = Boolean(attDay?.isValid() && attDay.isSame(todayStart, 'day'));
          const isOpenPast = Boolean(
            row.check_in_time && !row.check_out_time && !isAutoClosed && !isToday,
          );
          const isMissedCheckout = isAutoClosed || isOpenPast;
          const status: DailyAttendanceStatus = hasCompletePunch
            ? 'Present'
            : row.check_in_time && !row.check_out_time && !isAutoClosed && isToday
              ? 'Ongoing'
              : 'Absent';

          flattened.push({
            attendance_id: Number(row.attendance_id ?? 0),
            trainer_id: Number(trainer.trainer_id),
            trainer_name: trainer.trainer_name,
            trainer_mobile: trainer.trainer_mobile,
            trainer_role_id: trainer.role_id,
            trainer_role_name: trainer.role_name,
            trainer_type: null,
            image: trainer.image,
            branch_id: row.branch_id,
            branch_name: row.branch_name,
            attendance_date: row.attendance_date,
            check_in_time: row.check_in_time,
            check_out_time: row.check_out_time,
            next_check_in_time: null,
            work_minutes: row.work_minutes,
            working_hours: row.working_hours || '--',
            shift_id: null,
            slot_no: null,
            slot_start: null,
            slot_end: null,
            is_late: false,
            late_minutes: 0,
            is_early_exit: false,
            early_exit_minutes: 0,
            overtime_minutes: otInfo?.overtime_minutes ?? 0,
            is_unscheduled: false,
            ot_status: otInfo?.ot_status ?? 'none',
            auto_closed: isAutoClosed,
            is_missed_checkout: isMissedCheckout,
            status,
            regularized_by: null,
            regularized_by_name: null,
            regularized_at: null,
            regularize_reason: null,
          });
        }
      }

      flattened.sort((a, b) =>
        (b.attendance_date || '').localeCompare(a.attendance_date || ''),
      );

      return {
        from_date: listRes?.data?.start_date ?? params.from_date ?? null,
        to_date: listRes?.data?.end_date ?? params.to_date ?? null,
        sessions: flattened,
        stats: {
          total: flattened.length,
          missedCount: flattened.filter((s) => s.is_missed_checkout).length,
          presentCount: flattened.filter((s) => s.status === 'Present').length,
          ongoingCount: flattened.filter((s) => s.status === 'Ongoing').length,
          absentCount: flattened.filter((s) => s.status === 'Absent').length,
        },
        pagination: {
          page,
          limit,
          total: flattened.length,
          total_pages: flattened.length > 0 ? 1 : 0,
          has_next: false,
          has_prev: false,
        },
      };
    }
  },

  regularizeCheckout: async (
    payload: RegularizeCheckoutPayload,
  ): Promise<void> => {
    if (USE_MOCK) {
      await delay();
      return;
    }

    await apiClient.post(ENDPOINTS.ATTENDANCE.REGULARIZE_CHECKOUT, payload);
  },

  getMonthlyDetail: async (params: {
    user_id: number;
    month: number;
    year: number;
  }): Promise<EmployeeMonthlyAttendanceResponse> => {
    const monthStart = dayjs()
      .year(params.year)
      .month(params.month - 1)
      .startOf('month');
    const daysInMonth = monthStart.daysInMonth();
    const fromDate = monthStart.format('YYYY-MM-DD');
    const toDate = monthStart.date(daysInMonth).format('YYYY-MM-DD');

    if (USE_MOCK) {
      await delay();
      return {
        month: params.month,
        year: params.year,
        month_label: monthStart.format('MMMM YYYY'),
        from_date: fromDate,
        to_date: toDate,
        user: {
          id: params.user_id,
          name: '',
          mobile: null,
          role_id: null,
          role_name: null,
          date_of_joining: null,
          last_working_date: null,
        },
        has_shift_schedule: false,
        current_shift: null,
        summary: {
          days_in_month: daysInMonth,
          elapsed_days: 0,
          scheduled_working_days: 0,
          present_full_days: 0,
          half_days: 0,
          short_days: 0,
          worked_days: 0,
          absent_days: 0,
          missed_checkout_count: 0,
          weekly_off_days: 0,
          holiday_days: 0,
          paid_leave_days: 0,
          lop_leave_days: 0,
          ot_worked_days: 0,
          total_punches: 0,
          total_work_minutes: 0,
          avg_work_minutes: 0,
          late_count: 0,
          late_minutes_total: 0,
          early_exit_count: 0,
          early_exit_minutes_total: 0,
          ot_sessions_count: 0,
          approved_ot_minutes: 0,
          pending_ot_minutes: 0,
          rejected_ot_minutes: 0,
        },
        sessions: [],
        days: [],
      };
    }

    try {
      const { data } = await apiClient.post<{
        data?: EmployeeMonthlyAttendanceResponse;
      }>(ENDPOINTS.ATTENDANCE.MONTHLY_DETAIL, params);

      if (!data?.data) {
        throw new Error('Unable to load employee monthly attendance.');
      }

      return data.data;
    } catch (err: unknown) {
      const statusCode = (err as { status?: number })?.status;
      if (statusCode && statusCode !== 404 && statusCode !== 405) {
        throw err;
      }

      const fallbackRes = await attendanceApi.getSessions({
        trainer_id: params.user_id,
        from_date: fromDate,
        to_date: toDate,
        page: 1,
        limit: 200,
      });

      const byDate = new Map<string, DailyAttendanceSession[]>();
      let totalWorkMinutes = 0;
      let lateCount = 0;
      let lateMins = 0;
      let earlyCount = 0;
      let earlyMins = 0;
      let missedCount = 0;
      let approvedOt = 0;
      let pendingOt = 0;
      let rejectedOt = 0;

      for (const s of fallbackRes.sessions) {
        if (s.attendance_date) {
          if (!byDate.has(s.attendance_date)) byDate.set(s.attendance_date, []);
          byDate.get(s.attendance_date)!.push(s);
        }
        if (s.status === 'Present') totalWorkMinutes += Number(s.work_minutes ?? 0);
        if (s.is_late) {
          lateCount += 1;
          lateMins += Number(s.late_minutes ?? 0);
        }
        if (s.is_early_exit) {
          earlyCount += 1;
          earlyMins += Number(s.early_exit_minutes ?? 0);
        }
        if (s.is_missed_checkout) missedCount += 1;
        if (s.ot_status === 'approved') approvedOt += Number(s.overtime_minutes ?? 0);
        else if (s.ot_status === 'pending') pendingOt += Number(s.overtime_minutes ?? 0);
        else if (s.ot_status === 'rejected') rejectedOt += Number(s.overtime_minutes ?? 0);
      }

      const workedDays = Array.from(byDate.values()).filter((list) =>
        list.some((s) => s.status === 'Present'),
      ).length;

      return {
        month: params.month,
        year: params.year,
        month_label: monthStart.format('MMMM YYYY'),
        from_date: fromDate,
        to_date: toDate,
        user: {
          id: params.user_id,
          name: '',
          mobile: null,
          role_id: null,
          role_name: null,
          date_of_joining: null,
          last_working_date: null,
        },
        has_shift_schedule: false,
        current_shift: null,
        summary: {
          days_in_month: daysInMonth,
          elapsed_days: Math.min(daysInMonth, dayjs().date()),
          scheduled_working_days: workedDays,
          present_full_days: workedDays,
          half_days: 0,
          short_days: 0,
          worked_days: workedDays,
          absent_days: 0,
          missed_checkout_count: missedCount,
          weekly_off_days: 0,
          holiday_days: 0,
          paid_leave_days: 0,
          lop_leave_days: 0,
          ot_worked_days: 0,
          total_punches: fallbackRes.sessions.length,
          total_work_minutes: totalWorkMinutes,
          avg_work_minutes: workedDays > 0 ? Math.round(totalWorkMinutes / workedDays) : 0,
          late_count: lateCount,
          late_minutes_total: lateMins,
          early_exit_count: earlyCount,
          early_exit_minutes_total: earlyMins,
          ot_sessions_count: 0,
          approved_ot_minutes: approvedOt,
          pending_ot_minutes: pendingOt,
          rejected_ot_minutes: rejectedOt,
        },
        sessions: fallbackRes.sessions,
        days: [],
      };
    }
  },
};

