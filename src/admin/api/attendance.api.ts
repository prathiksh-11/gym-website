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
};

