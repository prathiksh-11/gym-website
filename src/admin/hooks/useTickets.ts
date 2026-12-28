import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, message } from 'antd';
import { useEffect, useMemo } from 'react';
import { getNotificationSocket } from '@/lib/socket';
import { ticketService } from '@/services/ticket.service';
import { useAuthStore } from '@/store/auth.store';
import { allowsNotificationType } from '@/store/settings.store';
import type {
  AssignTicketPayload,
  CreateTicketPayload,
  ReplyTicketPayload,
  Ticket,
  TicketListParams,
  UpdateTicketStatusPayload,
} from '@/types';
import { showPushToast } from '@/utils/push-toast';
import { filterBySearch, paginate } from '@/utils/query';

export const TICKETS_QUERY_KEY = ['tickets'] as const;
export const TICKET_FCM_EVENT = 'gym:ticket-event';

const applyBranchScope = (tickets: Ticket[], branchIds?: string[], isBranchManager?: boolean) => {
  if (!isBranchManager || !branchIds?.length) return tickets;
  const allowed = new Set(branchIds.map(String));
  return tickets.filter((t) => allowed.has(String(t.branchId)));
};

export const useTicketsAll = () => {
  const user = useAuthStore((s) => s.user);
  const isBranchManager = user?.role === 'Branch Manager';

  const query = useQuery({
    queryKey: [...TICKETS_QUERY_KEY, 'all'],
    queryFn: () => ticketService.fetchAll(),
    staleTime: 20_000,
    refetchInterval: 45_000,
  });

  const scopedData = useMemo(
    () =>
      applyBranchScope(
        query.data ?? [],
        user?.branchIds ?? (user?.branchId ? [user.branchId] : undefined),
        isBranchManager,
      ),
    [query.data, user?.branchId, user?.branchIds, isBranchManager],
  );

  return {
    ...query,
    data: scopedData,
  };
};

export const useTickets = (params: TicketListParams = {}) => {
  const query = useTicketsAll();

  const filtered = useMemo(() => {
    let list = query.data ?? [];

    if (params.branchId && params.branchId !== 'all') {
      list = list.filter((t) => String(t.branchId) === String(params.branchId));
    }
    if (params.status && params.status !== 'all') {
      list = list.filter((t) => t.status === params.status);
    }
    if (params.priority && params.priority !== 'all') {
      list = list.filter((t) => t.priority === params.priority);
    }
    if (params.category && params.category !== 'all') {
      list = list.filter((t) => t.category === params.category);
    }
    if (params.unassignedOnly) {
      list = list.filter((t) => !t.assignedToId);
    } else if (params.assignedTo && params.assignedTo !== 'all') {
      list = list.filter((t) => String(t.assignedToId) === String(params.assignedTo));
    }

    list = filterBySearch(
      list as unknown as Record<string, unknown>[],
      params.search,
      [
        'ticketNumber',
        'subject',
        'description',
        'customerName',
        'customerMobile',
        'branchName',
        'assignedToName',
      ],
    ) as unknown as Ticket[];

    return [...list].sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime(),
    );
  }, [query.data, params]);

  const page = useMemo(
    () =>
      paginate(filtered, {
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 12,
      }),
    [filtered, params.page, params.pageSize],
  );

  return {
    ...query,
    allFiltered: filtered,
    data: page,
  };
};

export const useTicketDetails = (id?: string | null) =>
  useQuery({
    queryKey: [...TICKETS_QUERY_KEY, 'detail', id],
    queryFn: () => ticketService.getById(id!),
    enabled: Boolean(id),
    staleTime: 10_000,
  });

export const useTicketMutations = () => {
  const queryClient = useQueryClient();

  const invalidate = (ticketId?: string) => {
    void queryClient.invalidateQueries({ queryKey: TICKETS_QUERY_KEY });
    if (ticketId) {
      void queryClient.invalidateQueries({
        queryKey: [...TICKETS_QUERY_KEY, 'detail', ticketId],
      });
    }
  };

  const onError = (err: { message?: string }) => {
    message.error(err.message ?? 'Ticket action failed');
  };

  const create = useMutation({
    mutationFn: (payload: CreateTicketPayload) => ticketService.create(payload),
    onSuccess: () => {
      message.success('Ticket created');
      invalidate();
    },
    onError,
  });

  const assign = useMutation({
    mutationFn: (
      payload: AssignTicketPayload & {
        assigneeName?: string | null;
        assigneeRole?: string | null;
      },
    ) => ticketService.assign(payload),
    onSuccess: (updated) => {
      message.success(
        updated.assignedToName
          ? `Assigned to ${updated.assignedToName}`
          : 'Ticket unassigned',
      );
      invalidate(updated.id);
    },
    onError,
  });

  const reply = useMutation({
    mutationFn: (payload: ReplyTicketPayload) => ticketService.reply(payload),
    onSuccess: (updated, vars) => {
      message.success(vars.isInternal ? 'Internal note added' : 'Reply sent to client');
      invalidate(updated.id);
    },
    onError,
  });

  const updateStatus = useMutation({
    mutationFn: (payload: UpdateTicketStatusPayload) =>
      ticketService.updateStatus(payload),
    onSuccess: (updated, vars) => {
      if (vars.status === 'closed') message.success('Ticket closed');
      else if (vars.status === 'resolved') message.success('Ticket marked resolved');
      else if (vars.status === 'open') message.success('Ticket reopened');
      else message.success('Ticket updated');
      invalidate(updated.id);
    },
    onError,
  });

  return { create, assign, reply, updateStatus };
};

/** Real-time Socket.IO & FCM listener for incoming mobile client tickets and replies. */
export const useTicketRealtime = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const { notification } = App.useApp();

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;

    const handleTicketEvent = (payload?: Record<string, unknown>, label?: string) => {
      const branchId =
        payload?.branch_id != null
          ? String(payload.branch_id)
          : payload?.branchId != null
            ? String(payload.branchId)
            : undefined;

      if (user.role === 'Branch Manager' && branchId) {
        const allowed = new Set(
          (user.branchIds?.length ? user.branchIds : user.branchId ? [user.branchId] : []).map(
            String,
          ),
        );
        if (allowed.size > 0 && !allowed.has(branchId)) {
          return;
        }
      }

      void queryClient.invalidateQueries({ queryKey: TICKETS_QUERY_KEY });

      if (label && allowsNotificationType('ticket')) {
        const ticketNo = payload?.ticket_number ?? payload?.ticketNumber ?? '';
        const subject = payload?.subject ?? '';
        showPushToast(notification, {
          title: ticketNo ? `${label} · ${String(ticketNo)}` : label,
          body: subject ? String(subject) : 'Click Tickets in the sidebar to view.',
          type: 'Support Ticket',
        });
      }
    };

    const socket = getNotificationSocket();
    const onCreated = (p: Record<string, unknown>) =>
      handleTicketEvent(p, 'New client ticket raised');
    const onReplied = (p: Record<string, unknown>) => {
      if (String(p?.sender_role ?? p?.senderRole ?? '').toLowerCase() === 'customer') {
        handleTicketEvent(p, 'Client replied on ticket');
      } else {
        handleTicketEvent(p);
      }
    };
    const onUpdated = (p: Record<string, unknown>) => handleTicketEvent(p);

    if (socket) {
      if (!socket.connected) socket.connect();
      socket.on('ticket_created', onCreated);
      socket.on('ticket_replied', onReplied);
      socket.on('ticket_updated', onUpdated);
      socket.on('ticket_closed', onUpdated);
    }

    const onFcmTicket = (event: Event) => {
      const detail = (event as CustomEvent<Record<string, unknown>>).detail;
      handleTicketEvent(detail);
    };
    window.addEventListener(TICKET_FCM_EVENT, onFcmTicket);

    return () => {
      if (socket) {
        socket.off('ticket_created', onCreated);
        socket.off('ticket_replied', onReplied);
        socket.off('ticket_updated', onUpdated);
        socket.off('ticket_closed', onUpdated);
      }
      window.removeEventListener(TICKET_FCM_EVENT, onFcmTicket);
    };
  }, [
    isAuthenticated,
    user?.id,
    user?.role,
    user?.branchId,
    user?.branchIds,
    queryClient,
    notification,
  ]);
};

