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

