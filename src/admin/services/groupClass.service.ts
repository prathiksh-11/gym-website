import { groupClassApi } from '@/api/groupClass.api';
import type {
  GroupClass,
  GroupClassBookingStatus,
  PaginatedRequest,
} from '@/types';

export const groupClassService = {
  fetchCategories: () => groupClassApi.fetchCategories(),
  createCategory: (name: string) => groupClassApi.createCategory(name),
  fetchAll: () => groupClassApi.fetchAll(),
  list: (params?: PaginatedRequest) => groupClassApi.list(params),
  create: (payload: Omit<GroupClass, 'id'>) => groupClassApi.create(payload),
  update: (id: string, payload: Partial<GroupClass>) =>
    groupClassApi.update(id, payload),
  remove: (id: string) => groupClassApi.remove(id),
  bookingsByDate: (classId: string, date: string) =>
    groupClassApi.bookingsByDate(classId, date),
  updateBookingStatus: (
    classId: string,
    bookingId: string,
    status: GroupClassBookingStatus,
  ) => groupClassApi.updateBookingStatus(classId, bookingId, status),
};

