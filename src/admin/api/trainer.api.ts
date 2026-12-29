import dayjs from 'dayjs';
import { USE_MOCK } from '@/constants';
import { delay, MOCK_TRAINERS } from '@/mocks/data';
import type {
  EmployeeExitDetails,
  PaginatedRequest,
  PaginatedResponse,
  Trainer,
  TrainerDetails,
} from '@/types';
import {
  mapBackendTrainer,
  mapBackendTrainerHistory,
  toBackendEmployeePayload,
} from '@/utils/entity-map';
import { downloadBlob } from '@/utils/format';
import { filterBySearch, generateId, paginate } from '@/utils/query';
import { apiClient } from './axios';
import { ENDPOINTS } from './endpoints';

let trainers = [...MOCK_TRAINERS];

interface BackendListResponse {
  success?: boolean;
  status?: boolean;
  data?: Record<string, unknown>[] | Record<string, unknown>;
  message?: string;
}

const isTrainerRole = (t: Trainer) => {
  if (t.roleId == null || t.roleId === 0) return false;
  if (t.roleId === 1) return false;
  return (
    t.roleId === 4 ||
    t.roleId === 3 ||
    t.roleId === 2 ||
    /employee|trainer|manager|admin/i.test(t.roleName ?? '')
  );
};

const fetchAllFromBackend = async (): Promise<Trainer[]> => {
  const { data } = await apiClient.get<BackendListResponse>(
    ENDPOINTS.TRAINERS.ROOT,
  );
  const rows = Array.isArray(data?.data) ? data.data : [];
  return rows.map((row) => mapBackendTrainer(row)).filter(isTrainerRole);
};

const applyLocalFilters = (list: Trainer[], params: PaginatedRequest) => {
  let mapped = filterBySearch(
    list as unknown as Record<string, unknown>[],
    params.search,
    [
      'name',
      'employeeCode',
      'phone',
      'specialization',
      'branchName',
      'roleName',
      'description',
      'trainerType',
    ],
  ) as unknown as Trainer[];

  if (params.status) {
    mapped = mapped.filter((t) => t.status === params.status);
  }
  if (params.branchId) {
    const branchId = params.branchId;
    mapped = mapped.filter(
      (t) =>
        t.branchId === branchId ||
        (t.branchIds && t.branchIds.includes(branchId)),
    );
  }
  return mapped;
};

export interface OfferLetterEmail {
  subject: string;
  message: string;
  letterHtml: string;
  termsHtml: string;
  refNo: string;
}

export const trainerApi = {
  /** Sends the offer letter and the terms as PDFs to the email address in the employee's profile. */
  emailOfferLetter: async (id: string, email: OfferLetterEmail): Promise<{ email: string }> => {
    if (USE_MOCK) {
      await delay(400);
      return { email: trainers.find((t) => t.id === id)?.email ?? '' };
    }
    const { data } = await apiClient.post<{ data: { email: string } }>(
      ENDPOINTS.TRAINERS.OFFER_LETTER_EMAIL(id),
      {
        subject: email.subject,
        message: email.message,
        letter_html: email.letterHtml,
        terms_html: email.termsHtml,
        ref_no: email.refNo,
      },
      { timeout: 120_000 },
    );
    return { email: data.data.email };
  },

  fetchAll: async (): Promise<Trainer[]> => {
    if (USE_MOCK) {
      await delay();
      return [...trainers];
    }
    return fetchAllFromBackend();
  },

  list: async (
    params: PaginatedRequest = {},
  ): Promise<PaginatedResponse<Trainer>> => {
    const all = await trainerApi.fetchAll();
    return paginate(applyLocalFilters(all, params), params);
  },

  getById: async (id: string): Promise<Trainer> => {
    const all = await trainerApi.fetchAll();
    const found = all.find((t) => t.id === id);
    if (!found) throw { message: 'Employee not found', status: 404 };
    return found;
  },

  /** POST /employee-details/ — session purchase history */
  getDetails: async (
    id: string,
    range?: { fromDate?: string; toDate?: string },
  ): Promise<TrainerDetails> => {
    const trainer = await trainerApi.getById(id);

    if (USE_MOCK) {
      await delay();
      return {
        trainer,
        summary: {
          totalSessionsTaken: 40,
          totalSessionsCompleted: 28,
          totalAmount: 48000,
          totalCustomers: 6,
        },
        customers: [],
      };
    }

    const { data } = await apiClient.post<BackendListResponse>(
      ENDPOINTS.TRAINERS.DETAILS,
      {
        employee_id: Number(id),
        from_date: range?.fromDate,
        to_date: range?.toDate,
      },
    );
    const raw = data?.data;
    if (!raw || Array.isArray(raw)) {
      return {
        trainer,
        summary: {
          totalSessionsTaken: 0,
          totalSessionsCompleted: 0,
          totalAmount: 0,
          totalCustomers: 0,
        },
        customers: [],
      };
    }
    return mapBackendTrainerHistory(trainer, raw);
  },

  create: async (payload: Omit<Trainer, 'id'>): Promise<Trainer> => {
    if (USE_MOCK) {
      await delay();
      const created: Trainer = {
        ...payload,
        id: generateId('t'),
        branchNames: payload.branchNames?.length
          ? payload.branchNames
          : [payload.branchName].filter(Boolean),
      };
      trainers = [created, ...trainers];
      return created;
    }

    const { data } = await apiClient.post<BackendListResponse>(
      ENDPOINTS.TRAINERS.CREATE,
      toBackendEmployeePayload(payload),
    );
    const raw = data?.data;
    const row = Array.isArray(raw) ? raw[0] : raw;
    if (row) {
      const mapped = mapBackendTrainer(row);
      return {
        ...payload,
        ...mapped,
        onboarding: mapped.onboarding ?? payload.onboarding,
        payrollReady: mapped.payrollReady ?? payload.payrollReady,
        missingPayrollFields:
          mapped.missingPayrollFields ?? payload.missingPayrollFields,
      };
    }

    return {
      ...payload,
      id: 'new',
      branchNames: payload.branchNames?.length
        ? payload.branchNames
        : [payload.branchName].filter(Boolean),
    };
  },

  update: async (id: string, payload: Partial<Trainer>): Promise<Trainer> => {
    if (USE_MOCK) {
      await delay();
      trainers = trainers.map((t) => (t.id === id ? { ...t, ...payload } : t));
      const updated = trainers.find((t) => t.id === id);
      if (!updated) throw { message: 'Employee not found', status: 404 };
      return updated;
    }

    const { data } = await apiClient.post<BackendListResponse>(
      ENDPOINTS.TRAINERS.UPDATE,
      {
        id: Number(id),
        ...toBackendEmployeePayload(payload),
      },
    );
    const raw = data?.data;
    const row = Array.isArray(raw) ? raw[0] : raw;
    if (row) {
      const mapped = mapBackendTrainer(row);
      return {
        ...mapped,
        onboarding: mapped.onboarding ?? payload.onboarding,
        payrollReady: mapped.payrollReady ?? payload.payrollReady,
        missingPayrollFields:
          mapped.missingPayrollFields ?? payload.missingPayrollFields,
      };
    }
    return { ...(await trainerApi.getById(id)), ...payload };
  },

  initiateExit: async (
    id: string,
    exit: EmployeeExitDetails,
  ): Promise<Trainer> => {
    const nextStatus = exit.targetStatus === 'inactive' ? 'inactive' : 'active';
    const nextLifecycle = exit.targetStatus ?? 'on_notice';

    if (USE_MOCK) {
      await delay();
      trainers = trainers.map((t) =>
        t.id === id
          ? {
              ...t,
              status: nextStatus,
              employmentStatus: nextLifecycle,
              onboarding: {
                ...(t.onboarding ?? {}),
                employmentStatus: nextLifecycle,
                exit,
              },
            }
          : t,
      );
      const updated = trainers.find((t) => t.id === id);
      if (!updated) throw { message: 'Employee not found', status: 404 };
      return updated;
    }

    const { data } = await apiClient.post<BackendListResponse>(
      ENDPOINTS.TRAINERS.UPDATE,
      {
        id: Number(id),
        status: nextStatus,
        employment_status: nextLifecycle,
        exit,
      },
    );
    const raw = data?.data;
    const row = Array.isArray(raw) ? raw[0] : raw;
    if (row) return mapBackendTrainer(row);
    return {
      ...(await trainerApi.getById(id)),
      status: nextStatus,
      employmentStatus: nextLifecycle,
    };
  },

  setStatus: async (id: string, status: 'active' | 'inactive'): Promise<void> => {
    if (USE_MOCK) {
      await delay();
      trainers = trainers.map((t) => (t.id === id ? { ...t, status } : t));
      return;
    }
    await apiClient.post(ENDPOINTS.TRAINERS.UPDATE, { id: Number(id), status });
  },

  downloadSummaryReport: async (params: {
    branchId?: number | string;
    fromDate?: string;
    toDate?: string;
  }): Promise<void> => {
    if (USE_MOCK) {
      await delay(400);
      downloadBlob(
        'Mock Trainer Summary Excel Data',
        `Trainer_Summary_Report_${Date.now()}.xlsx`,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      return;
    }

    const payload: Record<string, unknown> = {};
    if (params.branchId != null && params.branchId !== '') {
      payload.branch_id =
        params.branchId === 'all' ? 'all' : Number(params.branchId);
    }
    if (params.fromDate) payload.from_date = params.fromDate;
    if (params.toDate) payload.to_date = params.toDate;

    let response;
    try {
      response = await apiClient.post<Blob>(
        ENDPOINTS.TRAINERS.SUMMARY_EXCEL_REPORT,
        payload,
        { responseType: 'blob', timeout: 120_000 },
      );
    } catch (err: unknown) {
      try {
        response = await apiClient.post<Blob>(
          '/api/trainer-summary-excel-report',
          payload,
          { responseType: 'blob', timeout: 120_000 },
        );
      } catch {
        throw err;
      }
    }

    if (response?.data?.type?.includes('application/json')) {
      const text = await response.data.text();
      try {
        const parsed = JSON.parse(text);
        throw { message: parsed.message || 'Failed to download report' };
      } catch (e) {
        if (typeof e === 'object' && e !== null && 'message' in e) throw e;
        throw { message: 'Failed to download report' };
      }
    }

    const stamp = dayjs().format('YYYY-MM-DD');
    downloadBlob(
      response.data,
      `Trainer_Summary_Report_${stamp}.xlsx`,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  },

  downloadDetailedReport: async (params: {
    trainerId: number | string;
    branchId?: number | string;
    fromDate?: string;
    toDate?: string;
  }): Promise<void> => {
    if (USE_MOCK) {
      await delay(400);
      downloadBlob(
        'Mock Trainer Detailed Excel Data',
        `Trainer_Detailed_Report_${params.trainerId}_${Date.now()}.xlsx`,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      return;
    }

    const payload: Record<string, unknown> = {
      trainer_id: Number(params.trainerId),
    };
    if (params.branchId != null && params.branchId !== '') {
      payload.branch_id = Number(params.branchId);
    }
    if (params.fromDate) payload.from_date = params.fromDate;
    if (params.toDate) payload.to_date = params.toDate;

    let response;
    try {
      response = await apiClient.post<Blob>(
        ENDPOINTS.TRAINERS.DETAILED_EXCEL_REPORT,
        payload,
        { responseType: 'blob', timeout: 120_000 },
      );
    } catch (err: unknown) {
      try {
        response = await apiClient.post<Blob>(
          '/api/trainer-excel-report',
          payload,
          { responseType: 'blob', timeout: 120_000 },
        );
      } catch {
        throw err;
      }
    }

    if (response?.data?.type?.includes('application/json')) {
      const text = await response.data.text();
      try {
        const parsed = JSON.parse(text);
        throw { message: parsed.message || 'Failed to download detailed report' };
      } catch (e) {
        if (typeof e === 'object' && e !== null && 'message' in e) throw e;
        throw { message: 'Failed to download detailed report' };
      }
    }

    const stamp = dayjs().format('YYYY-MM-DD');
    downloadBlob(
      response.data,
      `Trainer_Detailed_Report_${params.trainerId}_${stamp}.xlsx`,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  },
};

