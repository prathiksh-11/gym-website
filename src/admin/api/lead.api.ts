import type {
  AddLeadFollowUpPayload,
  CreateLeadPayload,
  Lead,
  LeadConversionStatus,
  LeadFollowUp,
  LeadFollowUpOutcome,
  LeadFollowUpType,
  LeadReminderState,
  LeadRemindersResponse,
  LeadSource,
  LeadStatus,
  LeadSummary,
  TrainerLeadOverviewItem,
  TrainerLeadOverviewResponse,
  UpdateLeadPayload,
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

const mapFollowUp = (raw: Record<string, unknown>): LeadFollowUp => ({
  id: asStr(raw.id),
  leadId: asStr(raw.leadId ?? raw.lead_id),
  createdBy: asOptStr(raw.createdBy ?? raw.created_by),
  createdByName: asStr(raw.createdByName ?? raw.created_by_name ?? 'Staff'),
  createdByImage: asOptStr(raw.createdByImage ?? raw.created_by_image),
  createdByRole: asOptStr(raw.createdByRole ?? raw.created_by_role),
  followUpType: asStr(
    raw.followUpType ?? raw.follow_up_type ?? 'call',
  ) as LeadFollowUpType,
  followUpDate: asStr(raw.followUpDate ?? raw.follow_up_date),
  outcome: asOptStr(raw.outcome) as LeadFollowUpOutcome | null,
  notes: asStr(raw.notes),
  leadStatus: asOptStr(raw.leadStatus ?? raw.lead_status) as LeadStatus | null,
  conversionStatus: asOptStr(
    raw.conversionStatus ?? raw.conversion_status,
  ) as LeadConversionStatus | null,
  nextFollowUpAt: asOptStr(raw.nextFollowUpAt ?? raw.next_follow_up_at),
  reminderEnabled: Boolean(raw.reminderEnabled ?? raw.reminder_enabled ?? true),
  createdAt: asStr(raw.createdAt ?? raw.created_at),
});

export const mapBackendLead = (raw: Record<string, unknown>): Lead => {
  const followUpsRaw = Array.isArray(raw.followUps ?? raw.follow_ups)
    ? ((raw.followUps ?? raw.follow_ups) as unknown[])
    : undefined;

  return {
    id: asStr(raw.id),
    name: asStr(raw.name),
    mobile: asStr(raw.mobile),
    email: asOptStr(raw.email),
    branchId: asOptStr(raw.branchId ?? raw.branch_id),
    branchName: asOptStr(raw.branchName ?? raw.branch_name),
    source: asStr(raw.source ?? 'walk_in') as LeadSource,
    interest: asOptStr(raw.interest),
    status: asStr(raw.status ?? 'new') as LeadStatus,
    conversionStatus: asStr(
      raw.conversionStatus ?? raw.conversion_status ?? 'pending',
    ) as LeadConversionStatus,
    assignedTo: asOptStr(raw.assignedTo ?? raw.assigned_to),
    assignedToName: asOptStr(raw.assignedToName ?? raw.assigned_to_name),
    assignedToMobile: asOptStr(raw.assignedToMobile ?? raw.assigned_to_mobile),
    assignedToImage: asOptStr(raw.assignedToImage ?? raw.assigned_to_image),
    assignedToType: asOptStr(raw.assignedToType ?? raw.assigned_to_type),
    assignedToRole: asOptStr(raw.assignedToRole ?? raw.assigned_to_role),
    assignedByName: asOptStr(raw.assignedByName ?? raw.assigned_by_name),
    assignedAt: asOptStr(raw.assignedAt ?? raw.assigned_at),
    createdByName: asOptStr(raw.createdByName ?? raw.created_by_name),
    nextFollowUpAt: asOptStr(raw.nextFollowUpAt ?? raw.next_follow_up_at),
    lastFollowUpAt: asOptStr(raw.lastFollowUpAt ?? raw.last_follow_up_at),
    reminderEnabled: Boolean(raw.reminderEnabled ?? raw.reminder_enabled ?? true),
    reminderSentAt: asOptStr(raw.reminderSentAt ?? raw.reminder_sent_at),
    reminderState: asStr(
      raw.reminderState ?? raw.reminder_state ?? 'none',
    ) as LeadReminderState,
    isOverdue: Boolean(raw.isOverdue ?? raw.is_overdue),
    isDueToday: Boolean(raw.isDueToday ?? raw.is_due_today),
    convertedAt: asOptStr(raw.convertedAt ?? raw.converted_at),
    lostReason: asOptStr(raw.lostReason ?? raw.lost_reason),
    notes: asOptStr(raw.notes),
    followUpCount: Number(raw.followUpCount ?? raw.follow_up_count ?? 0),
    lastFollowUpNotes: asOptStr(
      raw.lastFollowUpNotes ?? raw.last_follow_up_notes,
    ),
    lastFollowUpType: asOptStr(
      raw.lastFollowUpType ?? raw.last_follow_up_type,
    ) as LeadFollowUpType | null,
    lastFollowUpOutcome: asOptStr(
      raw.lastFollowUpOutcome ?? raw.last_follow_up_outcome,
    ) as LeadFollowUpOutcome | null,
    createdAt: asStr(raw.createdAt ?? raw.created_at),
    updatedAt: asStr(raw.updatedAt ?? raw.updated_at),
    followUps: followUpsRaw?.map((f) => mapFollowUp(asRecord(f))),
  };
};

const mapSummary = (raw: unknown): LeadSummary => {
  const s = asRecord(raw);
  return {
    total: Number(s.total ?? 0),
    newCount: Number(s.newCount ?? s.new_count ?? 0),
    inProgress: Number(s.inProgress ?? s.in_progress ?? 0),
    converted: Number(s.converted ?? 0),
    lost: Number(s.lost ?? 0),
    unassigned: Number(s.unassigned ?? 0),
    overdue: Number(s.overdue ?? 0),
    dueToday: Number(s.dueToday ?? s.due_today ?? 0),
    upcoming: Number(s.upcoming ?? 0),
    conversionRate: Number(s.conversionRate ?? s.conversion_rate ?? 0),
  };
};

const mapTrainerOverviewItem = (
  raw: Record<string, unknown>,
): TrainerLeadOverviewItem => {
  const leadsRaw = Array.isArray(raw.leads) ? raw.leads : [];
  const branchIdsRaw = Array.isArray(raw.branchIds ?? raw.branch_ids)
    ? ((raw.branchIds ?? raw.branch_ids) as unknown[])
    : [];
  const branchNamesRaw = Array.isArray(raw.branchNames ?? raw.branch_names)
    ? ((raw.branchNames ?? raw.branch_names) as unknown[])
    : [];

  return {
    id: asStr(raw.id),
    name: asStr(raw.name),
    mobile: asOptStr(raw.mobile) ?? undefined,
    email: asOptStr(raw.email),
    image: asOptStr(raw.image),
    type: asOptStr(raw.type),
    roleId: raw.role_id != null ? Number(raw.role_id) : undefined,
    roleName: asOptStr(raw.roleName ?? raw.role_name),
    employeeCode: asOptStr(raw.employeeCode ?? raw.employee_code),
    branchIds: branchIdsRaw.map(String),
    branchNames: branchNamesRaw.map(String),
    leadSummary: mapSummary(raw.leadSummary ?? raw.lead_summary),
    leads: leadsRaw.map((l) => mapBackendLead(asRecord(l))),
  };
};

export interface LeadListFilters {
  branchId?: string;
  assignedTo?: string;
  status?: string;
  conversionStatus?: string;
  source?: string;
  reminderFilter?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const leadApi = {
  list: async (
    filters?: LeadListFilters,
  ): Promise<{ leads: Lead[]; summary: LeadSummary; total: number }> => {
    const { data } = await apiClient.get(ENDPOINTS.LEADS.ROOT, {
      params: {
        ...(filters?.branchId && filters.branchId !== 'all'
          ? { branch_id: filters.branchId }
          : {}),
        ...(filters?.assignedTo && filters.assignedTo !== 'all'
          ? { assigned_to: filters.assignedTo }
          : {}),
        ...(filters?.status && filters.status !== 'all'
          ? { status: filters.status }
          : {}),
        ...(filters?.conversionStatus && filters.conversionStatus !== 'all'
          ? { conversion_status: filters.conversionStatus }
          : {}),
        ...(filters?.source && filters.source !== 'all'
          ? { source: filters.source }
          : {}),
        ...(filters?.reminderFilter && filters.reminderFilter !== 'all'
          ? { reminder_filter: filters.reminderFilter }
          : {}),
        ...(filters?.search ? { search: filters.search } : {}),
        page: filters?.page ?? 1,
        limit: filters?.limit ?? 100,
      },
    });

    const root = asRecord(data);
    const rows = Array.isArray(root.leads)
      ? root.leads
      : Array.isArray(root.data)
        ? root.data
        : [];
    const pagination = asRecord(root.pagination);

    return {
      leads: rows.map((r) => mapBackendLead(asRecord(r))),
      summary: mapSummary(root.summary),
      total: Number(pagination.total ?? rows.length),
    };
  },

  byTrainer: async (filters?: {
    branchId?: string;
    status?: string;
    conversionStatus?: string;
    reminderFilter?: string;
    search?: string;
  }): Promise<TrainerLeadOverviewResponse> => {
    const { data } = await apiClient.get(ENDPOINTS.LEADS.BY_TRAINER, {
      params: {
        ...(filters?.branchId && filters.branchId !== 'all'
          ? { branch_id: filters.branchId }
          : {}),
        ...(filters?.status && filters.status !== 'all'
          ? { status: filters.status }
          : {}),
        ...(filters?.conversionStatus && filters.conversionStatus !== 'all'
          ? { conversion_status: filters.conversionStatus }
          : {}),
        ...(filters?.reminderFilter && filters.reminderFilter !== 'all'
          ? { reminder_filter: filters.reminderFilter }
          : {}),
        ...(filters?.search ? { search: filters.search } : {}),
      },
    });

    const root = asRecord(data);
    const payload = asRecord(root.data);
    const trainersRaw = Array.isArray(root.trainers ?? payload.trainers)
      ? ((root.trainers ?? payload.trainers) as unknown[])
      : [];
    const unassignedRaw = Array.isArray(
      root.unassigned_leads ?? payload.unassigned_leads,
    )
      ? ((root.unassigned_leads ?? payload.unassigned_leads) as unknown[])
      : [];

    return {
      trainers: trainersRaw.map((t) => mapTrainerOverviewItem(asRecord(t))),
      unassignedLeads: unassignedRaw.map((l) => mapBackendLead(asRecord(l))),
      summary: mapSummary(root.summary ?? payload.summary),
    };
  },

  reminders: async (filters?: {
    branchId?: string;
    assignedTo?: string;
  }): Promise<LeadRemindersResponse> => {
    const { data } = await apiClient.get(ENDPOINTS.LEADS.REMINDERS, {
      params: {
        ...(filters?.branchId && filters.branchId !== 'all'
          ? { branch_id: filters.branchId }
          : {}),
        ...(filters?.assignedTo && filters.assignedTo !== 'all'
          ? { assigned_to: filters.assignedTo }
          : {}),
      },
    });

    const root = asRecord(data);
    const d = asRecord(root.data);
    const overdueRaw = Array.isArray(d.overdue) ? d.overdue : [];
    const dueTodayRaw = Array.isArray(d.due_today) ? d.due_today : [];
    const upcomingRaw = Array.isArray(d.upcoming) ? d.upcoming : [];
    const counts = asRecord(d.counts);

    return {
      overdue: overdueRaw.map((l) => mapBackendLead(asRecord(l))),
      dueToday: dueTodayRaw.map((l) => mapBackendLead(asRecord(l))),
      upcoming: upcomingRaw.map((l) => mapBackendLead(asRecord(l))),
      counts: {
        overdue: Number(counts.overdue ?? overdueRaw.length),
        dueToday: Number(counts.due_today ?? dueTodayRaw.length),
        upcoming: Number(counts.upcoming ?? upcomingRaw.length),
        totalActionable: Number(
          counts.total_actionable ??
            overdueRaw.length + dueTodayRaw.length + upcomingRaw.length,
        ),
      },
    };
  },

  getById: async (id: string): Promise<Lead> => {
    const { data } = await apiClient.get(ENDPOINTS.LEADS.BY_ID(id));
    const root = asRecord(data);
    const item = asRecord(root.lead ?? root.data);
    return mapBackendLead(item);
  },

  create: async (payload: CreateLeadPayload): Promise<Lead> => {
    const { data } = await apiClient.post(ENDPOINTS.LEADS.ROOT, {
      name: payload.name,
      mobile: payload.mobile,
      email: payload.email || undefined,
      branch_id: payload.branchId ? Number(payload.branchId) || payload.branchId : undefined,
      source: payload.source,
      interest: payload.interest || undefined,
      status: payload.status,
      conversion_status: payload.conversionStatus,
      assigned_to: payload.assignedTo
        ? Number(payload.assignedTo) || payload.assignedTo
        : null,
      next_follow_up_at: payload.nextFollowUpAt ?? null,
      reminder_enabled: payload.reminderEnabled ?? true,
      notes: payload.notes || undefined,
      follow_up_notes: payload.followUpNotes || undefined,
      follow_up_type: payload.followUpType,
      outcome: payload.outcome,
    });
    const root = asRecord(data);
    return mapBackendLead(asRecord(root.lead ?? root.data));
  },

  update: async (id: string, payload: UpdateLeadPayload): Promise<Lead> => {
    const body: Record<string, unknown> = {};
    if (payload.name !== undefined) body.name = payload.name;
    if (payload.mobile !== undefined) body.mobile = payload.mobile;
    if (payload.email !== undefined) body.email = payload.email;
    if (payload.branchId !== undefined) {
      body.branch_id = Number(payload.branchId) || payload.branchId;
    }
    if (payload.source !== undefined) body.source = payload.source;
    if (payload.interest !== undefined) body.interest = payload.interest;
    if (payload.status !== undefined) body.status = payload.status;
    if (payload.conversionStatus !== undefined) {
      body.conversion_status = payload.conversionStatus;
    }
    if (payload.assignedTo !== undefined) {
      body.assigned_to = payload.assignedTo
        ? Number(payload.assignedTo) || payload.assignedTo
        : null;
    }
    if (payload.nextFollowUpAt !== undefined) {
      body.next_follow_up_at = payload.nextFollowUpAt;
    }
    if (payload.reminderEnabled !== undefined) {
      body.reminder_enabled = payload.reminderEnabled;
    }
    if (payload.lostReason !== undefined) body.lost_reason = payload.lostReason;
    if (payload.notes !== undefined) body.notes = payload.notes;

    const { data } = await apiClient.patch(ENDPOINTS.LEADS.BY_ID(id), body);
    const root = asRecord(data);
    return mapBackendLead(asRecord(root.lead ?? root.data));
  },

  assign: async (leadId: string, assignedTo: string | null): Promise<Lead> => {
    const { data } = await apiClient.post(ENDPOINTS.LEADS.ASSIGN(leadId), {
      assigned_to: assignedTo ? Number(assignedTo) || assignedTo : null,
    });
    const root = asRecord(data);
    return mapBackendLead(asRecord(root.lead ?? root.data));
  },

  addFollowUp: async (payload: AddLeadFollowUpPayload): Promise<Lead> => {
    const { data } = await apiClient.post(
      ENDPOINTS.LEADS.FOLLOW_UPS(payload.leadId),
      {
        follow_up_type: payload.followUpType,
        follow_up_date: payload.followUpDate,
        outcome: payload.outcome ?? null,
        notes: payload.notes,
        lead_status: payload.leadStatus,
        conversion_status: payload.conversionStatus,
        next_follow_up_at: payload.nextFollowUpAt,
        reminder_enabled: payload.reminderEnabled,
        lost_reason: payload.lostReason,
      },
    );
    const root = asRecord(data);
    return mapBackendLead(asRecord(root.lead ?? root.data));
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(ENDPOINTS.LEADS.BY_ID(id));
  },
};

