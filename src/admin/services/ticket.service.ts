import { ticketApi } from '@/api/ticket.api';
import type {
  AssignTicketPayload,
  CreateTicketPayload,
  ReplyTicketPayload,
  UpdateTicketStatusPayload,
} from '@/types';

export const ticketService = {
  fetchAll: () => ticketApi.fetchAll(),
  getById: (id: string) => ticketApi.getById(id),
  create: (payload: CreateTicketPayload) => ticketApi.create(payload),
  assign: (
    payload: AssignTicketPayload & {
      assigneeName?: string | null;
      assigneeRole?: string | null;
    },
  ) => ticketApi.assign(payload),
  reply: (payload: ReplyTicketPayload) => ticketApi.reply(payload),
  updateStatus: (payload: UpdateTicketStatusPayload) =>
    ticketApi.updateStatus(payload),
};

