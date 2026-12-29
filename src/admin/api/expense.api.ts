import type {
  CreateExpensePayload,
  EmployeeExpense,
  ExpenseCategory,
  ExpenseStatus,
  ExpenseSummary,
} from '@/types';
import { apiClient } from './axios';
import { ENDPOINTS } from './endpoints';

const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};

const asStr = (v: unknown, fallback = ''): string =>
  v == null ? fallback : String(v);

const asOptStr = (v: unknown): string | null =>
  v == null || v === '' ? null : String(v);

export const mapBackendExpense = (
  raw: Record<string, unknown>,
): EmployeeExpense => ({
  id: asStr(raw.id),
  userId: asStr(raw.userId ?? raw.user_id),
  employeeName: asStr(raw.employeeName ?? raw.employee_name ?? 'Employee'),
  employeeMobile: asOptStr(raw.employeeMobile ?? raw.employee_mobile),
  employeeRoleId:
    raw.employee_role_id != null ? Number(raw.employee_role_id) : null,
  employeeType: asOptStr(raw.employeeType ?? raw.employee_type),
  branchId: asOptStr(raw.branchId ?? raw.branch_id),
  branchName: asOptStr(raw.branchName ?? raw.branch_name),
  category: asStr(raw.category ?? 'other') as ExpenseCategory,
  amount: Number(raw.amount ?? 0),
  expenseDate: asStr(raw.expenseDate ?? raw.expense_date),
  payrollMonth: asStr(raw.payrollMonth ?? raw.payroll_month),
  description: asStr(raw.description),
  receiptUrl: asOptStr(raw.receiptUrl ?? raw.receipt_url),
  status: asStr(raw.status ?? 'pending') as ExpenseStatus,
  reviewedBy: asOptStr(raw.reviewedBy ?? raw.reviewed_by),
  reviewedByName: asOptStr(raw.reviewedByName ?? raw.reviewed_by_name),
  reviewedAt: asOptStr(raw.reviewedAt ?? raw.reviewed_at),
  rejectionReason: asOptStr(raw.rejectionReason ?? raw.rejection_reason),
  createdAt: asStr(raw.createdAt ?? raw.created_at),
  updatedAt: asStr(raw.updatedAt ?? raw.updated_at),
});

const mapSummary = (raw: unknown): ExpenseSummary => {
  const s = asRecord(raw);
  return {
    total: Number(s.total ?? 0),
    pending: Number(s.pending ?? 0),
    approved: Number(s.approved ?? 0),
    rejected: Number(s.rejected ?? 0),
    approvedAmount: Number(s.approvedAmount ?? s.approved_amount ?? 0),
    pendingAmount: Number(s.pendingAmount ?? s.pending_amount ?? 0),
  };
};

export interface ExpenseListFilters {
  branchId?: string;
  status?: string;
  category?: string;
  month?: string;
  search?: string;
}

export const expenseApi = {
  list: async (
    filters?: ExpenseListFilters,
  ): Promise<{ items: EmployeeExpense[]; summary: ExpenseSummary }> => {
    const { data } = await apiClient.get(ENDPOINTS.EXPENSES.LIST, {
      params: {
        ...(filters?.branchId && filters.branchId !== 'all'
          ? { branch_id: filters.branchId }
          : {}),
        ...(filters?.status && filters.status !== 'all'
          ? { status: filters.status }
          : {}),
        ...(filters?.category && filters.category !== 'all'
          ? { category: filters.category }
          : {}),
        ...(filters?.month ? { month: filters.month } : {}),
        ...(filters?.search ? { search: filters.search } : {}),
      },
    });
    const root = asRecord(data);
    const rows = Array.isArray(root.data) ? root.data : [];
    return {
      items: rows.map((r) => mapBackendExpense(asRecord(r))),
      summary: mapSummary(root.summary),
    };
  },

  submit: async (payload: CreateExpensePayload): Promise<EmployeeExpense> => {
    const { data } = await apiClient.post(ENDPOINTS.EXPENSES.SUBMIT, {
      user_id: payload.userId ? Number(payload.userId) : undefined,
      branch_id: payload.branchId ? Number(payload.branchId) : undefined,
      category: payload.category,
      amount: payload.amount,
      expense_date: payload.expenseDate,
      description: payload.description,
      receipt_url: payload.receiptUrl || undefined,
    });
    const root = asRecord(data);
    return mapBackendExpense(asRecord(root.data));
  },

  approve: async (id: string): Promise<EmployeeExpense> => {
    const { data } = await apiClient.post(ENDPOINTS.EXPENSES.APPROVE, {
      id: Number(id) || id,
    });
    const root = asRecord(data);
    return mapBackendExpense(asRecord(root.data));
  },

  reject: async (id: string, reason: string): Promise<EmployeeExpense> => {
    const { data } = await apiClient.post(ENDPOINTS.EXPENSES.REJECT, {
      id: Number(id) || id,
      reason,
    });
    const root = asRecord(data);
    return mapBackendExpense(asRecord(root.data));
  },
};

