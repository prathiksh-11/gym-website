import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { useMemo } from 'react';
import { trainerService } from '@/services/trainer.service';
import type { EmployeeExitDetails, PaginatedRequest, Trainer } from '@/types';
import { filterBySearch, paginate } from '@/utils/query';
import { resolveTrainerType } from '@/constants';

const TRAINERS_QUERY_KEY = ['trainers', 'all'] as const;

export const filterTrainers = (
  trainers: Trainer[],
  params: PaginatedRequest = {},
  branchNameById?: Record<string, string>,
): Trainer[] => {
  let filtered = filterBySearch(
    trainers as unknown as Record<string, unknown>[],
    params.search,
    ['name', 'employeeCode', 'phone', 'specialization', 'branchName', 'roleName', 'description'],
  ) as unknown as Trainer[];

  if (params.status) {
    filtered = filtered.filter((t) => t.status === params.status);
  }

  if (params.branchId) {
    const branchId = params.branchId;
    const branchName = branchNameById?.[branchId];
    filtered = filtered.filter((t) => {
      if (t.branchId && t.branchId === branchId) return true;
      if (t.branchIds && t.branchIds.includes(branchId)) return true;
      if (!branchName) return false;
      return t.branchNames.some(
        (n) => n.toLowerCase() === branchName.toLowerCase(),
      );
    });
  }

  if (params.trainerType) {
    filtered = filtered.filter(
      (t) => resolveTrainerType(t) === params.trainerType,
    );
  }

  return filtered;
};

export const useTrainersAll = () =>
  useQuery<Trainer[]>({
    queryKey: TRAINERS_QUERY_KEY,
    queryFn: () => trainerService.fetchAll(),
    staleTime: 60_000,
  });

export const useTrainers = (
  params: PaginatedRequest = {},
  branchNameById?: Record<string, string>,
) => {
  const query = useTrainersAll();

  const page = useMemo(() => {
    const filtered = filterTrainers(query.data ?? [], params, branchNameById);
    return paginate(filtered, {
      ...params,
      pageSize: params.pageSize ?? 12,
    });
  }, [query.data, params, branchNameById]);

  return {
    ...query,
    data: page,
  };
};

export const useTrainerDetails = (
  id?: string | null,
  range?: { fromDate?: string; toDate?: string },
) =>
  useQuery({
    queryKey: ['trainers', 'details', id, range?.fromDate, range?.toDate],
    queryFn: () => trainerService.getDetails(id!, range),
    enabled: Boolean(id),
    staleTime: 30_000,
  });

export const useTrainerMutations = () => {
  const queryClient = useQueryClient();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['trainers'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['reports'] });
  };

  const create = useMutation({
    mutationFn: (payload: Omit<Trainer, 'id'>) => trainerService.create(payload),
    onSuccess: () => {
      message.success('Employee created');
      invalidate();
    },
    onError: (error: { message?: string }) => {
      message.error(error.message ?? 'Failed to create employee');
    },
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Trainer> }) =>
      trainerService.update(id, payload),
    onSuccess: () => {
      message.success('Employee updated');
      invalidate();
    },
    onError: (error: { message?: string }) => {
      message.error(error.message ?? 'Failed to update employee');
    },
  });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'active' | 'inactive' }) =>
      trainerService.setStatus(id, status),
    onSuccess: (_data, { status }) => {
      message.success(status === 'inactive' ? 'Employee disabled' : 'Employee enabled');
      invalidate();
    },
    onError: (error: { message?: string }) => {
      message.error(error.message ?? 'Failed to change employee status');
    },
  });

  const initiateExit = useMutation({
    mutationFn: ({ id, exit }: { id: string; exit: EmployeeExitDetails }) =>
      trainerService.initiateExit(id, exit),
    onSuccess: () => {
      message.success('Employee exit details saved');
      invalidate();
    },
    onError: (error: { message?: string }) => {
      message.error(error.message ?? 'Failed to save exit details');
    },
  });

  return { create, update, setStatus, initiateExit };
};
