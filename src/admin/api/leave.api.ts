import { USE_MOCK } from '@/constants';
import { delay } from '@/mocks/data';
import { apiClient } from './axios';
import { ENDPOINTS } from './endpoints';

export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type LeaveDuration = 'full_day' | 'half_day';
export type HalfDaySession = 'first_half' | 'second_half' | null;

export interface LeaveDayBreakdownItem {
  date: string;
  leave_type: 'WO' | 'SL' | 'LOP' | string;
  leave_type_name: string;
  is_paid: boolean;
}

export interface LeaveRequestItem {
  id: number;
  user_id: number;
  branch_id: number | null;
  leave_type_id: number | null;
  leave_type: string | null;
  leave_type_name?: string | null;
  from_date: string;
  to_date: string;
  duration: LeaveDuration;
  is_half_day: boolean;
  half_day_session: HalfDaySession;
  total_days: number;
  paid_days?: number;
  unpaid_days?: number;
  is_paid?: boolean;
  day_wise_breakdown?: LeaveDayBreakdownItem[];
  reason: string;
  attachment_url: string | null;
  status: LeaveStatus;
  needs_approval: boolean;
  auto_approved: boolean;
  requested_at: string;
  decided_by: number | null;
  decided_by_name: string | null;
  decided_at: string | null;
  rejection_reason: string | null;
  cancelled_at: string | null;
  employee_name: string | null;
  employee_mobile: string | null;
  employee_image: string | null;
  employee_role: string | null;
  branch_name: string | null;
}

export interface LeaveCounts {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
  cancelled: number;
}

export interface LeavePagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface LeaveListResponse {
  status: string;
  items: LeaveRequestItem[];
  counts: LeaveCounts;
  pagination: LeavePagination;
}

export interface LeaveListParams {
  status?: string;
  branch_id?: number;
  user_id?: number;
  from_date?: string;
  to_date?: string;
  month?: number;
  year?: number;
  search?: string;
  page?: number;
  limit?: number;
}

export interface LeaveBucketBalance {
  code: string;
  entitlement: number;
  used: number;
  pending: number;
  remaining: number;
  subtitle: string;
}

export interface LeaveBalanceResponse {
  user_id: number | null;
  role_id: number | null;
  month: number;
  year: number;
  month_label: string;
  weekly_off: LeaveBucketBalance;
  sick_leave: LeaveBucketBalance;
  loss_of_pay: {
    code: string;
    used: number;
    pending: number;
    total_days: number;
    label: string;
  };
  policy: {
    id: number | null;
    role_id: number | null;
    weekly_off_mode: string;
    weekly_off_days: number | null;
    sick_leave_days: number;
    other_leave_as_lop: boolean;
  };
  summary: {
    total_paid_entitlement: number;
    total_used_days: number;
    total_pending_days: number;
    total_leave_days: number;
    lop_days: number;
    exceeded_paid_quota: boolean;
  };
  payroll?: EmployeePayrollBalance;
}

export interface EmployeePayrollBalance {
  base_salary: number;
  basic_salary?: number | null;
  deduction_base_salary?: number;
  deduction_basis_source?: 'basic' | 'gross' | 'unset' | string;
  monthly_gross: number;
  has_salary: boolean;
  salary_source: string;
  days_in_month: number;
  daily_rate: number;
  gross_daily_rate?: number;
  cut_daily_rate?: number;
  deduct_leave_salary: boolean;
  studio_lop_cut_percent: number;
  employee_lop_cut_percent: number | null;
  effective_lop_cut_percent: number;
  approved_lop_days: number;
  pending_lop_days: number;
  total_lop_days: number;
  approved_deduction_amount: number;
  pending_deduction_amount: number;
  total_deduction_amount: number;
  overtime_eligible: boolean;
  studio_overtime_pay_enabled: boolean;
  studio_overtime_hourly_rate: number;
  employee_overtime_hourly_rate: number | null;
  effective_overtime_hourly_rate: number;
  overtime_rate_source: 'employee' | 'studio' | 'none' | 'ineligible' | string;
  approved_overtime_minutes: number;
  pending_overtime_minutes: number;
  approved_overtime_hours: number;
  overtime_amount: number;
  net_salary_after_approved_lop: number;
  net_salary_after_total_lop: number;
}

export interface LeaveDeductionSettings {
  deduct_leave_salary: boolean;
  lop_cut_percent: number;
  half_day_cut_percent: number;
  allow_half_day_leave: boolean;
  sandwich_rule: boolean;
  paid_holidays: boolean;
  overtime_pay_enabled: boolean;
  overtime_hourly_rate: number;
  updated_at?: string | null;
}

export interface CompanyHolidayItem {
  id?: number;
  date: string;
  name: string;
  is_paid?: boolean;
}

export interface LeaveSettingsData {
  settings: LeaveDeductionSettings;
  holidays: CompanyHolidayItem[];
}

export interface SaveLeaveSettingsPayload extends Omit<LeaveDeductionSettings, 'updated_at'> {
  holidays?: CompanyHolidayItem[];
}

export interface SaveEmployeeSalaryPayload {
  user_id: number;
  base_salary: number | null;
  basic_salary?: number | null;
  lop_cut_percent: number | null;
  overtime_hourly_rate?: number | null;
}

export interface SubmitLeavePayload {
  from_date: string;
  to_date: string;
  duration: 'full_day' | 'half_day' | 'first_half' | 'second_half';
  reason: string;
  attachment?: File | null;
}

const resolveUploadUrl = (path?: string | null): string | null => {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
  const origin = apiBase.replace(/\/api\/?$/, '');
  return `${origin}/${trimmed.replace(/^\//, '')}`;
};

const normalizeLeaveRow = (row: LeaveRequestItem): LeaveRequestItem => ({
  ...row,
  total_days: Number(row.total_days ?? 0),
  paid_days: row.paid_days != null ? Number(row.paid_days) : undefined,
  unpaid_days: row.unpaid_days != null ? Number(row.unpaid_days) : undefined,
  attachment_url: resolveUploadUrl(row.attachment_url),
  employee_image: resolveUploadUrl(row.employee_image),
  day_wise_breakdown: Array.isArray(row.day_wise_breakdown)
    ? row.day_wise_breakdown
    : [],
});

const EMPTY_COUNTS: LeaveCounts = {
  all: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  cancelled: 0,
};

let mockLeaveSettings: LeaveSettingsData = {
  settings: {
    deduct_leave_salary: true,
    lop_cut_percent: 100,
    half_day_cut_percent: 50,
    allow_half_day_leave: true,
    sandwich_rule: false,
    paid_holidays: true,
    overtime_pay_enabled: false,
    overtime_hourly_rate: 0,
    updated_at: null,
  },
  holidays: [
    { id: 1, date: '2026-01-26', name: 'Republic Day', is_paid: true },
    { id: 2, date: '2026-08-15', name: 'Independence Day', is_paid: true },
    { id: 3, date: '2026-10-02', name: 'Gandhi Jayanti', is_paid: true },
    { id: 4, date: '2026-12-25', name: 'Christmas Day', is_paid: true },
  ],
};

let mockLeaves: LeaveRequestItem[] = [
  {
    id: 101,
    user_id: 24,
    branch_id: 1,
    leave_type_id: null,
    leave_type: 'SL',
    leave_type_name: 'Sick Leave',
    from_date: '2026-12-22',
    to_date: '2026-12-22',
    duration: 'full_day',
    is_half_day: false,
    half_day_session: null,
    total_days: 1,
    paid_days: 1,
    unpaid_days: 0,
    is_paid: true,
    day_wise_breakdown: [
      {
        date: '2026-12-22',
        leave_type: 'SL',
        leave_type_name: 'Sick Leave',
        is_paid: true,
      },
    ],
    reason: 'Fever and doctor consultation',
    attachment_url: null,
    status: 'pending',
    needs_approval: true,
    auto_approved: false,
    requested_at: '2026-12-21T08:45:00+05:30',
    decided_by: null,
    decided_by_name: null,
    decided_at: null,
    rejection_reason: null,
    cancelled_at: null,
    employee_name: 'Rahul Sharma',
    employee_mobile: '9876543210',
    employee_image: null,
    employee_role: 'Employee',
    branch_name: 'Akshayanagar',
  },
];

const buildQueryParams = (params: LeaveListParams): Record<string, unknown> => {
  const query: Record<string, unknown> = {};
  if (params.status && params.status !== 'all') query.status = params.status;
  if (params.branch_id != null) query.branch_id = params.branch_id;
  if (params.user_id != null) query.user_id = params.user_id;
  if (params.from_date) query.from_date = params.from_date;
  if (params.to_date) query.to_date = params.to_date;
  if (params.month != null) query.month = params.month;
  if (params.year != null) query.year = params.year;
  if (params.search?.trim()) query.search = params.search.trim();
  if (params.page != null) query.page = params.page;
  if (params.limit != null) query.limit = params.limit;
  return query;
};

const filterMockLeaves = (
  rows: LeaveRequestItem[],
  params: LeaveListParams,
): LeaveListResponse => {
  const q = (params.search ?? '').trim().toLowerCase();
  const base = rows.filter((item) => {
    if (params.branch_id != null && item.branch_id !== params.branch_id) return false;
    if (params.user_id != null && item.user_id !== params.user_id) return false;
    if (params.from_date && item.to_date < params.from_date) return false;
    if (params.to_date && item.from_date > params.to_date) return false;
    if (q) {
      const hit =
        (item.employee_name ?? '').toLowerCase().includes(q) ||
        (item.employee_mobile ?? '').includes(q) ||
        (item.branch_name ?? '').toLowerCase().includes(q) ||
        (item.reason ?? '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const counts: LeaveCounts = {
    all: base.length,
    pending: base.filter((i) => i.status === 'pending').length,
    approved: base.filter((i) => i.status === 'approved').length,
    rejected: base.filter((i) => i.status === 'rejected').length,
    cancelled: base.filter((i) => i.status === 'cancelled').length,
  };

  const filtered =
    params.status && params.status !== 'all'
      ? base.filter((i) => i.status === params.status)
      : base;

  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, params.limit ?? 20);
  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit);
  const total = filtered.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    status: params.status || 'all',
    items,
    counts,
    pagination: {
      page,
      limit,
      total,
      total_pages: totalPages,
      has_next: page < totalPages,
      has_prev: page > 1 && totalPages > 0,
    },
  };
};

const fetchLeaveList = async (
  endpoint: string,
  params: LeaveListParams = {},
): Promise<LeaveListResponse> => {
  if (USE_MOCK) {
    await delay();
    return filterMockLeaves(mockLeaves, params);
  }

  const { data } = await apiClient.get<{ data?: LeaveListResponse }>(endpoint, {
    params: buildQueryParams(params),
  });
  const payload = data?.data;
  const items = Array.isArray(payload?.items)
    ? payload.items.map(normalizeLeaveRow)
    : [];

  return {
    status: payload?.status ?? params.status ?? 'all',
    items,
    counts: payload?.counts ?? EMPTY_COUNTS,
    pagination: payload?.pagination ?? {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      total: items.length,
      total_pages: items.length ? 1 : 0,
      has_next: false,
      has_prev: false,
    },
  };
};

export const leaveApi = {
  list: (params: LeaveListParams = {}) =>
    fetchLeaveList(ENDPOINTS.LEAVE.LIST, params),

  my: (params: LeaveListParams = {}) =>
    fetchLeaveList(ENDPOINTS.LEAVE.MY, params),

  getBalance: async (params: {
    user_id?: number;
    month?: number;
    year?: number;
  } = {}): Promise<LeaveBalanceResponse> => {
    if (USE_MOCK) {
      await delay();
      return {
        user_id: params.user_id ?? 1,
        role_id: 2,
        month: params.month ?? 12,
        year: params.year ?? 2026,
        month_label: 'December 2026',
        weekly_off: {
          code: 'WO',
          entitlement: 4,
          used: 1,
          pending: 0,
          remaining: 3,
          subtitle: '4 Sundays in December 2026',
        },
        sick_leave: {
          code: 'SL',
          entitlement: 1,
          used: 0,
          pending: 1,
          remaining: 0,
          subtitle: 'Monthly entitlement: 1 day',
        },
        loss_of_pay: {
          code: 'LOP',
          used: 0,
          pending: 0,
          total_days: 0,
          label: 'Unpaid Leave',
        },
        policy: {
          id: 1,
          role_id: 2,
          weekly_off_mode: 'sundays_in_month',
          weekly_off_days: null,
          sick_leave_days: 1,
          other_leave_as_lop: true,
        },
        summary: {
          total_paid_entitlement: 5,
          total_used_days: 1,
          total_pending_days: 1,
          total_leave_days: 2,
          lop_days: 0,
          exceeded_paid_quota: false,
        },
        payroll: {
          base_salary: 25000,
          basic_salary: 12500,
          deduction_base_salary: 12500,
          deduction_basis_source: 'basic',
          monthly_gross: 25000,
          has_salary: true,
          salary_source: 'custom_base',
          days_in_month: 31,
          daily_rate: 403.23,
          gross_daily_rate: 806.45,
          cut_daily_rate: 403.23,
          deduct_leave_salary: mockLeaveSettings.settings.deduct_leave_salary,
          studio_lop_cut_percent: mockLeaveSettings.settings.lop_cut_percent,
          employee_lop_cut_percent: null,
          effective_lop_cut_percent: mockLeaveSettings.settings.lop_cut_percent,
          approved_lop_days: 0,
          pending_lop_days: 0,
          total_lop_days: 0,
          approved_deduction_amount: 0,
          pending_deduction_amount: 0,
          total_deduction_amount: 0,
          overtime_eligible: true,
          studio_overtime_pay_enabled: mockLeaveSettings.settings.overtime_pay_enabled,
          studio_overtime_hourly_rate: mockLeaveSettings.settings.overtime_hourly_rate,
          employee_overtime_hourly_rate: null,
          effective_overtime_hourly_rate: mockLeaveSettings.settings.overtime_pay_enabled
            ? mockLeaveSettings.settings.overtime_hourly_rate
            : 0,
          overtime_rate_source:
            mockLeaveSettings.settings.overtime_pay_enabled &&
            mockLeaveSettings.settings.overtime_hourly_rate > 0
              ? 'studio'
              : 'none',
          approved_overtime_minutes: 0,
          pending_overtime_minutes: 0,
          approved_overtime_hours: 0,
          overtime_amount: 0,
          net_salary_after_approved_lop: 25000,
          net_salary_after_total_lop: 25000,
        },
      };
    }

    const query: Record<string, unknown> = {};
    if (params.user_id != null) query.user_id = params.user_id;
    if (params.month != null) query.month = params.month;
    if (params.year != null) query.year = params.year;

    const { data } = await apiClient.get<{ data?: LeaveBalanceResponse }>(
      ENDPOINTS.LEAVE.BALANCE,
      { params: query },
    );
    if (!data?.data) {
      throw { message: 'Failed to load leave balance' };
    }
    return data.data;
  },

  getSettings: async (): Promise<LeaveSettingsData> => {
    if (USE_MOCK) {
      await delay();
      return mockLeaveSettings;
    }

    const { data } = await apiClient.get<{ data?: LeaveSettingsData }>(
      ENDPOINTS.LEAVE.SETTINGS,
    );
    if (!data?.data) {
      throw { message: 'Failed to load leave settings' };
    }
    return data.data;
  },

  saveSettings: async (
    payload: SaveLeaveSettingsPayload,
  ): Promise<LeaveSettingsData> => {
    if (USE_MOCK) {
      await delay();
      mockLeaveSettings = {
        settings: {
          deduct_leave_salary: payload.deduct_leave_salary,
          lop_cut_percent: payload.lop_cut_percent,
          half_day_cut_percent: payload.half_day_cut_percent,
          allow_half_day_leave: payload.allow_half_day_leave,
          sandwich_rule: payload.sandwich_rule,
          paid_holidays: payload.paid_holidays,
          overtime_pay_enabled: payload.overtime_pay_enabled,
          overtime_hourly_rate: payload.overtime_hourly_rate,
          updated_at: new Date().toISOString(),
        },
        holidays: (payload.holidays ?? mockLeaveSettings.holidays).map((h, i) => ({
          id: h.id ?? i + 1,
          date: h.date,
          name: h.name,
          is_paid: h.is_paid !== false,
        })),
      };
      return mockLeaveSettings;
    }

    const { data } = await apiClient.post<{ data?: LeaveSettingsData }>(
      ENDPOINTS.LEAVE.SETTINGS,
      payload,
    );
    if (!data?.data) {
      throw { message: 'Failed to save leave settings' };
    }
    return data.data;
  },

  saveEmployeeSalary: async (
    payload: SaveEmployeeSalaryPayload,
  ): Promise<{
    user_id: number;
    base_salary: number | null;
    lop_cut_percent: number | null;
    overtime_hourly_rate?: number | null;
  }> => {
    if (USE_MOCK) {
      await delay();
      return {
        user_id: payload.user_id,
        base_salary: payload.base_salary,
        lop_cut_percent: payload.lop_cut_percent,
        overtime_hourly_rate: payload.overtime_hourly_rate ?? null,
      };
    }

    const { data } = await apiClient.post<{
      data?: {
        user_id: number;
        base_salary: number | null;
        lop_cut_percent: number | null;
        overtime_hourly_rate?: number | null;
      };
    }>(ENDPOINTS.LEAVE.EMPLOYEE_SALARY, payload);
    if (!data?.data) {
      throw { message: 'Failed to save employee salary' };
    }
    return data.data;
  },

  submit: async (payload: SubmitLeavePayload): Promise<LeaveRequestItem> => {
    if (USE_MOCK) {
      await delay();
      const created: LeaveRequestItem = {
        id: Date.now(),
        user_id: 1,
        branch_id: 1,
        leave_type_id: null,
        leave_type: 'WO',
        leave_type_name: 'Weekly Off',
        from_date: payload.from_date,
        to_date: payload.to_date,
        duration: payload.duration === 'full_day' ? 'full_day' : 'half_day',
        is_half_day: payload.duration !== 'full_day',
        half_day_session:
          payload.duration === 'first_half' || payload.duration === 'second_half'
            ? payload.duration
            : null,
        total_days: payload.duration === 'full_day' ? 1 : 0.5,
        paid_days: payload.duration === 'full_day' ? 1 : 0.5,
        unpaid_days: 0,
        is_paid: true,
        day_wise_breakdown: [],
        reason: payload.reason,
        attachment_url: null,
        status: 'pending',
        needs_approval: true,
        auto_approved: false,
        requested_at: new Date().toISOString(),
        decided_by: null,
        decided_by_name: null,
        decided_at: null,
        rejection_reason: null,
        cancelled_at: null,
        employee_name: 'Admin User',
        employee_mobile: null,
        employee_image: null,
        employee_role: 'Admin',
        branch_name: 'Akshayanagar',
      };
      mockLeaves = [created, ...mockLeaves];
      return created;
    }

    const formData = new FormData();
    formData.append('from_date', payload.from_date);
    formData.append('to_date', payload.to_date);
    formData.append('duration', payload.duration);
    formData.append('reason', payload.reason);
    if (payload.attachment) {
      formData.append('attachment', payload.attachment);
    }

    const { data } = await apiClient.post<{ data?: LeaveRequestItem }>(
      ENDPOINTS.LEAVE.SUBMIT,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    if (!data?.data) {
      throw { message: 'Failed to submit leave request' };
    }
    return normalizeLeaveRow(data.data);
  },

  approve: async (id: number): Promise<LeaveRequestItem | null> => {
    if (USE_MOCK) {
      await delay();
      let updatedItem: LeaveRequestItem | null = null;
      mockLeaves = mockLeaves.map((item) => {
        if (item.id !== id) return item;
        updatedItem = {
          ...item,
          status: 'approved',
          decided_at: new Date().toISOString(),
          decided_by_name: 'Admin',
          rejection_reason: null,
        };
        return updatedItem;
      });
      return updatedItem;
    }

    try {
      const { data } = await apiClient.post<{ data?: LeaveRequestItem }>(
        ENDPOINTS.LEAVE.APPROVE,
        { id, leave_id: id },
      );
      return data?.data ? normalizeLeaveRow(data.data) : null;
    } catch (err: unknown) {
      const apiErr = err as { status?: number; message?: string };
      if (apiErr?.status === 404) {
        throw {
          ...apiErr,
          message:
            'Leave approval endpoint (/api/leave/approve) is not enabled on the backend yet.',
        };
      }
      throw err;
    }
  },

  reject: async (
    id: number,
    reason: string,
  ): Promise<LeaveRequestItem | null> => {
    if (USE_MOCK) {
      await delay();
      let updatedItem: LeaveRequestItem | null = null;
      mockLeaves = mockLeaves.map((item) => {
        if (item.id !== id) return item;
        updatedItem = {
          ...item,
          status: 'rejected',
          rejection_reason: reason || null,
          decided_at: new Date().toISOString(),
          decided_by_name: 'Admin',
          paid_days: 0,
          unpaid_days: 0,
          is_paid: false,
          day_wise_breakdown: [],
        };
        return updatedItem;
      });
      return updatedItem;
    }

    try {
      const { data } = await apiClient.post<{ data?: LeaveRequestItem }>(
        ENDPOINTS.LEAVE.REJECT,
        {
          id,
          leave_id: id,
          rejection_reason: reason || undefined,
          reason: reason || undefined,
        },
      );
      return data?.data ? normalizeLeaveRow(data.data) : null;
    } catch (err: unknown) {
      const apiErr = err as { status?: number; message?: string };
      if (apiErr?.status === 404) {
        throw {
          ...apiErr,
          message:
            'Leave rejection endpoint (/api/leave/reject) is not enabled on the backend yet.',
        };
      }
      throw err;
    }
  },
};
