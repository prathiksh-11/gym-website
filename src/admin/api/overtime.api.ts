import { USE_MOCK } from '@/constants';
import { delay } from '@/mocks/data';
import { apiClient } from './axios';
import { ENDPOINTS } from './endpoints';

export type OvertimeStatus = 'pending' | 'approved' | 'rejected' | 'none';

export interface OvertimeSessionRow {
  attendance_id: number;
  trainer_id: number;
  trainer_name: string | null;
  trainer_mobile: string | null;
  image: string | null;
  branch_id: number | null;
  branch_name: string | null;
  attendance_date: string | null;
  check_in_time: string | null;
  check_out_time: string | null;
  work_minutes: number;
  overtime_minutes: number;
  is_unscheduled: boolean;
  ot_status: OvertimeStatus;
}

export interface OvertimeDaySummary {
  date: string;
  attendance_id: number | null;
  ot_minutes: number;
  is_unscheduled: boolean;
  ot_status: OvertimeStatus;
}

export interface OvertimeEmployeeSummary {
  trainer_id: number;
  trainer_name: string | null;
  trainer_mobile: string | null;
  image: string | null;
  ot_days: number;
  total_ot_minutes: number;
  approved_ot_minutes: number;
  pending_ot_minutes: number;
  rejected_ot_minutes: number;
  days: OvertimeDaySummary[];
}

export interface OvertimeSummaryResponse {
  from_date: string | null;
  to_date: string | null;
  employees: OvertimeEmployeeSummary[];
  sessions: OvertimeSessionRow[];
}

export interface OvertimeSummaryParams {
  from_date?: string;
  to_date?: string;
  branch_id?: number;
  trainer_id?: number;
}

const mockSessions: OvertimeSessionRow[] = [
  {
    attendance_id: 9001,
    trainer_id: 101,
    trainer_name: 'Rahul Sharma',
    trainer_mobile: '9876543210',
    image: null,
    branch_id: 1,
    branch_name: 'Akshayanagar',
    attendance_date: '2026-12-20',
    check_in_time: '2026-12-20T11:05:00+05:30',
    check_out_time: '2026-12-20T13:00:00+05:30',
    work_minutes: 115,
    overtime_minutes: 115,
    is_unscheduled: true,
    ot_status: 'pending',
  },
];

export const overtimeApi = {
  getSummary: async (
    params: OvertimeSummaryParams = {},
  ): Promise<OvertimeSummaryResponse> => {
    if (USE_MOCK) {
      await delay();
      return {
        from_date: params.from_date ?? null,
        to_date: params.to_date ?? null,
        employees: [],
        sessions: [...mockSessions],
      };
    }

    const body: Record<string, unknown> = {};
    if (params.from_date) body.from_date = params.from_date;
    if (params.to_date) body.to_date = params.to_date;
    if (params.branch_id != null) body.branch_id = params.branch_id;
    if (params.trainer_id != null) body.trainer_id = params.trainer_id;

    const { data } = await apiClient.post<{ data?: OvertimeSummaryResponse }>(
      ENDPOINTS.ATTENDANCE.OVERTIME_SUMMARY,
      body,
    );

    const payload = data?.data;
    return {
      from_date: payload?.from_date ?? params.from_date ?? null,
      to_date: payload?.to_date ?? params.to_date ?? null,
      employees: Array.isArray(payload?.employees) ? payload.employees : [],
      sessions: Array.isArray(payload?.sessions) ? payload.sessions : [],
    };
  },

  updateStatus: async (
    attendanceId: number,
    otStatus: 'approved' | 'rejected',
  ): Promise<void> => {
    if (USE_MOCK) {
      await delay();
      const target = mockSessions.find((s) => s.attendance_id === attendanceId);
      if (target) target.ot_status = otStatus;
      return;
    }

    await apiClient.post(ENDPOINTS.ATTENDANCE.OVERTIME_APPROVAL, {
      attendance_id: attendanceId,
      ot_status: otStatus,
    });
  },
};

