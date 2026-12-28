import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { leadApi, type LeadListFilters } from '@/api/lead.api';
import type {
  AddLeadFollowUpPayload,
  CreateLeadPayload,
  UpdateLeadPayload,
} from '@/types';

export const LEADS_QUERY_KEY = ['leads'] as const;

export const useLeads = (filters?: LeadListFilters) =>
  useQuery({
    queryKey: ['leads', 'list', filters],
    queryFn: () => leadApi.list(filters),
    staleTime: 20_000,
  });

export const useLeadsByTrainer = (filters?: {
  branchId?: string;
  status?: string;
  conversionStatus?: string;
  reminderFilter?: string;
  search?: string;
}) =>
  useQuery({
    queryKey: ['leads', 'by-trainer', filters],
    queryFn: () => leadApi.byTrainer(filters),
    staleTime: 20_000,
  });

export const useLeadReminders = (filters?: {
  branchId?: string;
  assignedTo?: string;
}) =>
  useQuery({
    queryKey: ['leads', 'reminders', filters],
    queryFn: () => leadApi.reminders(filters),
    staleTime: 20_000,
  });

export const useLeadDetails = (id?: string | null) =>
  useQuery({
    queryKey: ['leads', 'detail', id],
    queryFn: () => leadApi.getById(id!),
    enabled: Boolean(id),
    staleTime: 10_000,
  });

export const useLeadMutations = () => {
  const queryClient = useQueryClient();

  const invalidate = (leadId?: string) => {
    void queryClient.invalidateQueries({ queryKey: LEADS_QUERY_KEY });
    if (leadId) {
      void queryClient.invalidateQueries({ queryKey: ['leads', 'detail', leadId] });
    }
  };

  const create = useMutation({
    mutationFn: (payload: CreateLeadPayload) => leadApi.create(payload),
    onSuccess: () => {
      message.success('Lead created successfully');
      invalidate();
    },
    onError: (err: { message?: string }) => {
      message.error(err?.message ?? 'Failed to create lead');
    },
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateLeadPayload }) =>
      leadApi.update(id, payload),
    onSuccess: (lead) => {
      message.success('Lead updated');
      invalidate(lead.id);
    },
    onError: (err: { message?: string }) => {
      message.error(err?.message ?? 'Failed to update lead');
    },
  });

  const assign = useMutation({
    mutationFn: ({
      leadId,
      assignedTo,
    }: {
      leadId: string;
      assignedTo: string | null;
    }) => leadApi.assign(leadId, assignedTo),
    onSuccess: (lead) => {
      message.success(
        lead.assignedToName
          ? `Lead assigned to ${lead.assignedToName}`
          : 'Lead unassigned',
      );
      invalidate(lead.id);
    },
    onError: (err: { message?: string }) => {
      message.error(err?.message ?? 'Failed to assign lead');
    },
  });

  const addFollowUp = useMutation({
    mutationFn: (payload: AddLeadFollowUpPayload) =>
      leadApi.addFollowUp(payload),
    onSuccess: (lead) => {
      message.success('Follow-up recorded');
      invalidate(lead.id);
    },
    onError: (err: { message?: string }) => {
      message.error(err?.message ?? 'Failed to add follow-up');
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => leadApi.remove(id),
    onSuccess: () => {
      message.success('Lead deleted');
      invalidate();
    },
    onError: (err: { message?: string }) => {
      message.error(err?.message ?? 'Failed to delete lead');
    },
  });

  return { create, update, assign, addFollowUp, remove };
};

