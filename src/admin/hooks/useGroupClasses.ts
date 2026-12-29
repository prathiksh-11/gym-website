import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { useMemo } from 'react';
import { groupClassService } from '@/services/groupClass.service';
import type {
  GroupClass,
  GroupClassBookingStatus,
  PaginatedRequest,
  WeekDay,
} from '@/types';
import { filterBySearch, paginate } from '@/utils/query';

const GROUP_CLASSES_QUERY_KEY = ['group-classes', 'all'] as const;
const GROUP_CLASS_CATEGORIES_KEY = ['group-classes', 'categories'] as const;

export interface GroupClassFilterParams extends PaginatedRequest {
  day?: WeekDay;
}

export const useGroupClassCategories = () =>
  useQuery({
    queryKey: GROUP_CLASS_CATEGORIES_KEY,
    queryFn: () => groupClassService.fetchCategories(),
    staleTime: 60_000,
  });

export const useGroupClassesAll = () =>
  useQuery({
    queryKey: GROUP_CLASSES_QUERY_KEY,
    queryFn: () => groupClassService.fetchAll(),
    staleTime: 60_000,
  });

export const useGroupClassBookings = (classId?: string, date?: string) =>
  useQuery({
    queryKey: ['group-class-bookings', classId, date],
    queryFn: () => groupClassService.bookingsByDate(classId!, date!),
    enabled: Boolean(classId && date),
    staleTime: 0,
  });

export const useGroupClasses = (
  params: GroupClassFilterParams = {},
  branchNameById?: Record<string, string>,
) => {
  const query = useGroupClassesAll();

  const page = useMemo(() => {
    const all = query.data ?? [];
    let filtered = filterBySearch(
      all as unknown as Record<string, unknown>[],
      params.search,
      ['title', 'category', 'branchName'],
    ) as unknown as GroupClass[];

    if (params.status) {
      filtered = filtered.filter((c) => c.status === params.status);
    }

    if (params.branchId) {
      const branchName = branchNameById?.[params.branchId];
      filtered = filtered.filter((c) => {
        if (c.branchId === params.branchId) return true;
        if (!branchName) return false;
        return c.branchName.toLowerCase() === branchName.toLowerCase();
      });
    }

    if (params.day) {
      filtered = filtered.filter((c) => c.daysOfWeek.includes(params.day!));
    }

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

export const useGroupClassMutations = () => {
  const queryClient = useQueryClient();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['group-classes'] });
    void queryClient.invalidateQueries({ queryKey: GROUP_CLASS_CATEGORIES_KEY });
  };

  const create = useMutation({
    mutationFn: (payload: Omit<GroupClass, 'id'>) =>
      groupClassService.create(payload),
    onSuccess: () => {
      message.success('Group class added');
      invalidate();
    },
    onError: (error: { message?: string }) => {
      message.error(error.message ?? 'Failed to add group class');
    },
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<GroupClass> }) =>
      groupClassService.update(id, payload),
    onSuccess: () => {
      message.success('Group class updated');
      invalidate();
    },
    onError: (error: { message?: string }) => {
      message.error(error.message ?? 'Failed to update group class');
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => groupClassService.remove(id),
    onSuccess: () => {
      message.success('Group class deleted');
      invalidate();
    },
    onError: (error: { message?: string }) => {
      message.error(error.message ?? 'Failed to delete group class');
    },
  });

  const updateBookingStatus = useMutation({
    mutationFn: ({
      classId,
      bookingId,
      status,
    }: {
      classId: string;
      bookingId: string;
      status: GroupClassBookingStatus;
    }) => groupClassService.updateBookingStatus(classId, bookingId, status),
    onSuccess: (_data, variables) => {
      message.success('Member status updated');
      void queryClient.invalidateQueries({
        queryKey: ['group-class-bookings', variables.classId],
      });
    },
    onError: (error: { message?: string }) => {
      message.error(error.message ?? 'Failed to update status');
    },
  });

  const createCategory = useMutation({
    mutationFn: (name: string) => groupClassService.createCategory(name),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: GROUP_CLASS_CATEGORIES_KEY });
    },
    onError: (error: { message?: string }) => {
      message.error(error.message ?? 'Failed to add category');
    },
  });

  return { create, update, remove, updateBookingStatus, createCategory };
};

