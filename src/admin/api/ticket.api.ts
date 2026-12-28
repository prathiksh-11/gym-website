import { USE_MOCK } from '@/constants';
import { delay } from '@/mocks/data';
import { useAuthStore } from '@/store/auth.store';
import type {
  AssignTicketPayload,
  CreateTicketPayload,
  ReplyTicketPayload,
  Ticket,
  TicketActivityLog,
  TicketAttachment,
  TicketCategory,
  TicketMessage,
  TicketPriority,
  TicketSenderRole,
  TicketStatus,
  UpdateTicketStatusPayload,
} from '@/types';
import { resolveImageUrl } from '@/utils/entity-map';
import { generateId } from '@/utils/query';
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

const normalizeStatus = (v: unknown): TicketStatus => {
  const s = asStr(v, 'open').toLowerCase().replace(/[\s-]+/g, '_');
  if (
    s === 'open' ||
    s === 'in_progress' ||
    s === 'waiting_on_customer' ||
    s === 'resolved' ||
    s === 'closed'
  ) {
    return s;
  }
  if (s === 'waiting' || s === 'pending_customer') return 'waiting_on_customer';
  return 'open';
};

const normalizePriority = (v: unknown): TicketPriority => {
  const p = asStr(v, 'medium').toLowerCase();
  if (p === 'low' || p === 'medium' || p === 'high' || p === 'urgent') {
    return p;
  }
  return 'medium';
};

const normalizeCategory = (v: unknown): TicketCategory => {
  const c = asStr(v, 'other').toLowerCase().replace(/[\s-]+/g, '_');
  if (
    c === 'equipment' ||
    c === 'facility_hygiene' ||
    c === 'trainer_staff' ||
    c === 'billing_subscription' ||
    c === 'pt_session' ||
    c === 'app_technical' ||
    c === 'other'
  ) {
    return c;
  }
  return 'other';
};

const normalizeSenderRole = (v: unknown): TicketSenderRole => {
  const r = asStr(v, 'customer').toLowerCase().replace(/[\s-]+/g, '_');
  if (
    r === 'customer' ||
    r === 'employee' ||
    r === 'branch_manager' ||
    r === 'admin' ||
    r === 'super_admin'
  ) {
    return r;
  }
  if (r === 'manager') return 'branch_manager';
  return 'employee';
};

const mapAttachments = (raw: unknown): TicketAttachment[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx) => {
      if (typeof item === 'string') {
        return { id: String(idx), url: resolveImageUrl(item) ?? item };
      }
      const r = asRecord(item);
      const url = asStr(r.url ?? r.file_url ?? r.path);
      if (!url) return null;
      return {
        id: r.id != null ? String(r.id) : String(idx),
        url,
        name: asStr(r.name ?? r.file_name) || undefined,
        mimeType: asStr(r.mimeType ?? r.mime_type) || undefined,
      };
    })
    .filter(Boolean) as TicketAttachment[];
};

const mapMessage = (raw: Record<string, unknown>, ticketId: string): TicketMessage => ({
  id: asStr(raw.id ?? generateId('msg')),
  ticketId: asStr(raw.ticketId ?? raw.ticket_id ?? ticketId),
  senderId: asStr(raw.senderId ?? raw.sender_id ?? ''),
  senderName: asStr(raw.senderName ?? raw.sender_name ?? 'User'),
  senderRole: normalizeSenderRole(raw.senderRole ?? raw.sender_role),
  message: asStr(raw.message ?? raw.body ?? raw.text ?? ''),
  attachments: mapAttachments(raw.attachments),
  isInternal: Boolean(raw.isInternal ?? raw.is_internal),
  createdAt: asStr(raw.createdAt ?? raw.created_at ?? new Date().toISOString()),
});

const mapActivityLog = (
  raw: Record<string, unknown>,
  ticketId: string,
): TicketActivityLog => ({
  id: asStr(raw.id ?? generateId('log')),
  ticketId: asStr(raw.ticketId ?? raw.ticket_id ?? ticketId),
  actorId: asStr(raw.actorId ?? raw.actor_id) || undefined,
  actorName: asStr(raw.actorName ?? raw.actor_name ?? 'System'),
  actorRole: asStr(raw.actorRole ?? raw.actor_role) || undefined,
  action: (asStr(raw.action, 'replied') as TicketActivityLog['action']),
  note: asStr(raw.note ?? raw.description) || undefined,
  createdAt: asStr(raw.createdAt ?? raw.created_at ?? new Date().toISOString()),
});

export const mapBackendTicket = (raw: Record<string, unknown>): Ticket => {
  const id = asStr(raw.id);
  const customer = asRecord(raw.customer);
  const branch = asRecord(raw.branch);
  const assignee = asRecord(raw.assignee ?? raw.assigned_user);

  const messagesRaw = Array.isArray(raw.messages) ? raw.messages : undefined;
  const logsRaw = Array.isArray(raw.activityLogs ?? raw.activity_logs)
    ? ((raw.activityLogs ?? raw.activity_logs) as unknown[])
    : undefined;

  return {
    id,
    ticketNumber: asStr(
      raw.ticketNumber ?? raw.ticket_number ?? `TKT-${id.padStart(4, '0')}`,
    ),
    customerId: asStr(raw.customerId ?? raw.customer_id ?? customer.id ?? ''),
    customerName: asStr(
      raw.customerName ?? raw.customer_name ?? customer.name ?? 'Customer',
    ),
    customerMobile:
      asStr(
        raw.customerMobile ??
          raw.customer_mobile ??
          raw.mobile ??
          customer.mobile ??
          customer.phone,
      ) || undefined,
    customerEmail:
      asStr(raw.customerEmail ?? raw.customer_email ?? customer.email) || undefined,
    customerAvatar:
      asStr(raw.customerAvatar ?? raw.customer_avatar ?? customer.image) ||
      undefined,
    branchId: asStr(raw.branchId ?? raw.branch_id ?? branch.id ?? ''),
    branchName:
      asStr(raw.branchName ?? raw.branch_name ?? branch.name) || undefined,
    category: normalizeCategory(raw.category),
    subject: asStr(raw.subject ?? raw.title ?? 'Customer Complaint'),
    description: asStr(raw.description ?? raw.message ?? ''),
    priority: normalizePriority(raw.priority),
    status: normalizeStatus(raw.status),
    source: (asStr(raw.source, 'mobile_app') as Ticket['source']) || 'mobile_app',
    attachments: mapAttachments(raw.attachments),
    voiceNoteUrl: resolveImageUrl(raw.voice_note),
    isNew: Boolean(raw.is_new),
    assignedToId: asOptStr(
      raw.assignedToId ?? raw.assigned_to ?? raw.assigned_to_id ?? assignee.id,
    ),
    assignedToName: asOptStr(
      raw.assignedToName ?? raw.assigned_to_name ?? assignee.name,
    ),
    assignedToRole: asOptStr(
      raw.assignedToRole ?? raw.assigned_to_role ?? assignee.role_name,
    ),
    assignedByName: asOptStr(raw.assignedByName ?? raw.assigned_by_name),
    assignedAt: asOptStr(raw.assignedAt ?? raw.assigned_at),
    resolvedByName: asOptStr(raw.resolvedByName ?? raw.resolved_by_name),
    resolvedAt: asOptStr(raw.resolvedAt ?? raw.resolved_at),
    resolutionNote: asOptStr(raw.resolutionNote ?? raw.resolution_note),
    closedByName: asOptStr(raw.closedByName ?? raw.closed_by_name),
    closedByRole: asOptStr(raw.closedByRole ?? raw.closed_by_role),
    closedAt: asOptStr(raw.closedAt ?? raw.closed_at),
    closedReason: asOptStr(raw.closedReason ?? raw.closed_reason),
    customerRating:
      raw.customerRating != null || raw.customer_rating != null
        ? Number(raw.customerRating ?? raw.customer_rating)
        : null,
    customerFeedback: asOptStr(raw.customerFeedback ?? raw.customer_feedback),
    lastReplyAt: asOptStr(raw.lastReplyAt ?? raw.last_reply_at),
    lastReplyByRole: raw.lastReplyByRole || raw.last_reply_by_role
      ? normalizeSenderRole(raw.lastReplyByRole ?? raw.last_reply_by_role)
      : null,
    unreadCount:
      raw.unreadCount != null || raw.unread_count != null
        ? Number(raw.unreadCount ?? raw.unread_count)
        : 0,
    createdAt: asStr(raw.createdAt ?? raw.created_at ?? new Date().toISOString()),
    updatedAt: asStr(
      raw.updatedAt ??
        raw.updated_at ??
        raw.createdAt ??
        raw.created_at ??
        new Date().toISOString(),
    ),
    messages: messagesRaw?.map((m) => mapMessage(asRecord(m), id)),
    activityLogs: logsRaw?.map((l) => mapActivityLog(asRecord(l), id)),
  };
};

let mockTickets: Ticket[] = [];

const getActorInfo = () => {
  const user = useAuthStore.getState().user;
  const senderRole: TicketSenderRole =
    user?.role === 'Super Admin'
      ? 'super_admin'
      : user?.role === 'Admin'
        ? 'admin'
        : 'branch_manager';
  return {
    id: user?.id ?? 'admin',
    name: user?.name ?? 'Admin',
    roleLabel: user?.role ?? 'Admin',
    senderRole,
  };
};

const extractRows = (data: unknown): Record<string, unknown>[] => {
  if (Array.isArray(data)) return data.map(asRecord);
  const root = asRecord(data);
  if (Array.isArray(root.data)) return root.data.map(asRecord);
  if (Array.isArray(root.tickets)) return root.tickets.map(asRecord);
  const nested = asRecord(root.data);
  if (Array.isArray(nested.tickets)) return nested.tickets.map(asRecord);
  if (Array.isArray(nested.rows)) return nested.rows.map(asRecord);
  return [];
};

const extractSingle = (data: unknown): Record<string, unknown> => {
  const root = asRecord(data);
  if (root.ticket && typeof root.ticket === 'object') return asRecord(root.ticket);
  if (root.data && typeof root.data === 'object' && !Array.isArray(root.data)) {
    const inner = asRecord(root.data);
    if (inner.ticket && typeof inner.ticket === 'object') {
      return asRecord(inner.ticket);
    }
    return inner;
  }
  return root;
};

export const ticketApi = {
  fetchAll: async (filters?: {
    branchId?: string;
    status?: string;
    priority?: string;
    category?: string;
    search?: string;
  }): Promise<Ticket[]> => {
    if (USE_MOCK) {
      await delay(250);
      return [...mockTickets];
    }

    const { data } = await apiClient.get(ENDPOINTS.TICKETS.ROOT, {
      params: {
        ...(filters?.branchId ? { branch_id: filters.branchId } : {}),
        ...(filters?.status && filters.status !== 'all'
          ? { status: filters.status }
          : {}),
        ...(filters?.priority && filters.priority !== 'all'
          ? { priority: filters.priority }
          : {}),
        ...(filters?.category && filters.category !== 'all'
          ? { category: filters.category }
          : {}),
        ...(filters?.search ? { search: filters.search } : {}),
      },
    });

    return extractRows(data).map(mapBackendTicket);
  },

  getById: async (id: string): Promise<Ticket> => {
    if (USE_MOCK) {
      await delay(150);
      const found = mockTickets.find((t) => t.id === id);
      if (!found) throw { message: 'Ticket not found', status: 404 };
      return { ...found };
    }

    const { data } = await apiClient.get(ENDPOINTS.TICKETS.BY_ID(id));
    return mapBackendTicket(extractSingle(data));
  },

  create: async (payload: CreateTicketPayload): Promise<Ticket> => {
    if (USE_MOCK) {
      await delay(250);
      const actor = getActorInfo();
      const now = new Date().toISOString();
      const num = mockTickets.length + 1001;
      const ticket: Ticket = {
        id: generateId('tkt'),
        ticketNumber: `TKT-${num}`,
        customerId: payload.customerId ?? generateId('cust'),
        customerName: payload.customerName ?? 'Walk-in Client',
        customerMobile: payload.customerMobile,
        branchId: payload.branchId,
        category: payload.category,
        priority: payload.priority,
        status: payload.assignedToId ? 'in_progress' : 'open',
        source: 'web',
        subject: payload.subject,
        description: payload.description,
        assignedToId: payload.assignedToId ?? null,
        createdAt: now,
        updatedAt: now,
        messages: [],
        activityLogs: [
          {
            id: generateId('log'),
            ticketId: '',
            actorName: actor.name,
            actorRole: actor.roleLabel,
            action: 'created',
            note: 'Ticket created from admin panel',
            createdAt: now,
          },
        ],
      };
      mockTickets = [ticket, ...mockTickets];
      return ticket;
    }

    const { data } = await apiClient.post(ENDPOINTS.TICKETS.CREATE, {
      customer_id: payload.customerId ? Number(payload.customerId) || payload.customerId : undefined,
      customer_name: payload.customerName,
      customer_mobile: payload.customerMobile,
      branch_id: Number(payload.branchId) || payload.branchId,
      category: payload.category,
      priority: payload.priority,
      subject: payload.subject,
      description: payload.description,
      assigned_to: payload.assignedToId
        ? Number(payload.assignedToId) || payload.assignedToId
        : undefined,
      source: 'web',
    });

    return mapBackendTicket(extractSingle(data));
  },

  assign: async ({
    ticketId,
    assignedToId,
    assigneeName,
    assigneeRole,
  }: AssignTicketPayload & {
    assigneeName?: string | null;
    assigneeRole?: string | null;
  }): Promise<Ticket> => {
    if (USE_MOCK) {
      await delay(200);
      const actor = getActorInfo();
      const now = new Date().toISOString();
      let updated: Ticket | null = null;
      mockTickets = mockTickets.map((t) => {
        if (t.id !== ticketId) return t;
        const nextStatus: TicketStatus =
          assignedToId && t.status === 'open' ? 'in_progress' : t.status;
        updated = {
          ...t,
          assignedToId: assignedToId ?? null,
          assignedToName: assigneeName ?? null,
          assignedToRole: assigneeRole ?? null,
          assignedByName: actor.name,
          assignedAt: assignedToId ? now : null,
          status: nextStatus,
          updatedAt: now,
          activityLogs: [
            ...(t.activityLogs ?? []),
            {
              id: generateId('log'),
              ticketId,
              actorName: actor.name,
              actorRole: actor.roleLabel,
              action: t.assignedToId ? 'reassigned' : 'assigned',
              note: assignedToId
                ? `Assigned to ${assigneeName ?? assignedToId}`
                : 'Unassigned ticket',
              createdAt: now,
            },
          ],
        };
        return updated;
      });
      if (!updated) throw { message: 'Ticket not found', status: 404 };
      return updated;
    }

    const { data } = await apiClient.post(ENDPOINTS.TICKETS.ASSIGN(ticketId), {
      assigned_to: assignedToId ? Number(assignedToId) || assignedToId : null,
    });
    return mapBackendTicket(extractSingle(data));
  },

  reply: async (payload: ReplyTicketPayload): Promise<Ticket> => {
    if (USE_MOCK) {
      await delay(200);
      const actor = getActorInfo();
      const now = new Date().toISOString();
      let updated: Ticket | null = null;
      mockTickets = mockTickets.map((t) => {
        if (t.id !== payload.ticketId) return t;
        const msg: TicketMessage = {
          id: generateId('msg'),
          ticketId: t.id,
          senderId: actor.id,
          senderName: actor.name,
          senderRole: actor.senderRole,
          message: payload.message,
          attachments: payload.attachments,
          isInternal: Boolean(payload.isInternal),
          createdAt: now,
        };
        const nextStatus =
          payload.nextStatus ??
          (!payload.isInternal && t.status === 'open' ? 'in_progress' : t.status);
        updated = {
          ...t,
          status: nextStatus,
          lastReplyAt: now,
          lastReplyByRole: actor.senderRole,
          updatedAt: now,
          closedAt: nextStatus === 'closed' ? now : t.closedAt,
          closedByName: nextStatus === 'closed' ? actor.name : t.closedByName,
          closedByRole:
            nextStatus === 'closed' ? actor.roleLabel : t.closedByRole,
          resolvedAt: nextStatus === 'resolved' ? now : t.resolvedAt,
          resolvedByName:
            nextStatus === 'resolved' ? actor.name : t.resolvedByName,
          messages: [...(t.messages ?? []), msg],
          activityLogs: [
            ...(t.activityLogs ?? []),
            {
              id: generateId('log'),
              ticketId: t.id,
              actorName: actor.name,
              actorRole: actor.roleLabel,
              action: payload.isInternal ? 'internal_note' : 'replied',
              note: payload.isInternal
                ? 'Added internal staff note'
                : 'Replied to client',
              createdAt: now,
            },
          ],
        };
        return updated;
      });
      if (!updated) throw { message: 'Ticket not found', status: 404 };
      return updated;
    }

    const { data } = await apiClient.post(
      ENDPOINTS.TICKETS.REPLY(payload.ticketId),
      {
        message: payload.message,
        is_internal: Boolean(payload.isInternal),
        next_status: payload.nextStatus,
        attachments: payload.attachments,
      },
    );
    return mapBackendTicket(extractSingle(data));
  },

  updateStatus: async (payload: UpdateTicketStatusPayload): Promise<Ticket> => {
    if (USE_MOCK) {
      await delay(200);
      const actor = getActorInfo();
      const now = new Date().toISOString();
      let updated: Ticket | null = null;
      mockTickets = mockTickets.map((t) => {
        if (t.id !== payload.ticketId) return t;
        const nextStatus = payload.status ?? t.status;
        const nextPriority = payload.priority ?? t.priority;
        updated = {
          ...t,
          status: nextStatus,
          priority: nextPriority,
          updatedAt: now,
          resolvedAt:
            nextStatus === 'resolved' ? now : nextStatus === 'open' ? null : t.resolvedAt,
          resolvedByName:
            nextStatus === 'resolved' ? actor.name : t.resolvedByName,
          resolutionNote:
            nextStatus === 'resolved' && payload.note
              ? payload.note
              : t.resolutionNote,
          closedAt: nextStatus === 'closed' ? now : nextStatus === 'open' ? null : t.closedAt,
          closedByName: nextStatus === 'closed' ? actor.name : t.closedByName,
          closedByRole: nextStatus === 'closed' ? actor.roleLabel : t.closedByRole,
          closedReason:
            nextStatus === 'closed' && payload.note ? payload.note : t.closedReason,
          activityLogs: [
            ...(t.activityLogs ?? []),
            {
              id: generateId('log'),
              ticketId: t.id,
              actorName: actor.name,
              actorRole: actor.roleLabel,
              action:
                nextStatus === 'closed'
                  ? 'closed'
                  : nextStatus === 'resolved'
                    ? 'resolved'
                    : payload.status && payload.status !== t.status
                      ? 'status_changed'
                      : 'priority_changed',
              note: payload.note ?? `Updated to ${nextStatus}`,
              createdAt: now,
            },
          ],
        };
        return updated;
      });
      if (!updated) throw { message: 'Ticket not found', status: 404 };
      return updated;
    }

    if (payload.status === 'closed') {
      const { data } = await apiClient.post(
        ENDPOINTS.TICKETS.CLOSE(payload.ticketId),
        { reason: payload.note, resolution_note: payload.note },
      );
      return mapBackendTicket(extractSingle(data));
    }

    if (payload.status === 'open' && payload.note) {
      const { data } = await apiClient.post(
        ENDPOINTS.TICKETS.REOPEN(payload.ticketId),
        { reason: payload.note },
      );
      return mapBackendTicket(extractSingle(data));
    }

    const { data } = await apiClient.patch(
      ENDPOINTS.TICKETS.STATUS(payload.ticketId),
      {
        status: payload.status,
        priority: payload.priority,
        note: payload.note,
      },
    );
    return mapBackendTicket(extractSingle(data));
  },
};

