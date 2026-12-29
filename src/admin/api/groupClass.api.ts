import dayjs from 'dayjs';
import { USE_MOCK } from '@/constants';
import { delay } from '@/mocks/data';
import type {
  GroupClass,
  GroupClassBooking,
  GroupClassBookingStatus,
  PaginatedRequest,
  PaginatedResponse,
  WeekDay,
} from '@/types';
import { filterBySearch, generateId, paginate } from '@/utils/query';
import { apiClient } from './axios';
import { ENDPOINTS } from './endpoints';

const todayStr = dayjs().format('YYYY-MM-DD');
const tomorrowStr = dayjs().add(1, 'day').format('YYYY-MM-DD');

let mockCategories: string[] = [
  'Yoga',
  'Zumba',
  'HIIT',
  'Strength',
  'CrossFit',
  'Pilates',
  'Spin',
  'Boxing',
  'Other',
];

let mockClasses: GroupClass[] = [
  {
    id: 'gc_1',
    title: 'Morning Zumba',
    category: 'Zumba',
    description: 'High-energy dance cardio session suitable for all fitness levels.',
    branchId: '1',
    branchName: 'JP Nagar',
    daysOfWeek: ['Monday', 'Wednesday', 'Friday'],
    startTime: '07:00',
    endTime: '07:45',
    status: 'active',
    bookingsByDate: {
      [todayStr]: 14,
    },
  },
  {
    id: 'gc_2',
    title: 'Power Yoga Flow',
    category: 'Yoga',
    description: 'Strength-focused vinyasa flow and mobility.',
    branchId: '2',
    branchName: 'Akshayanagar',
    daysOfWeek: ['Tuesday', 'Thursday', 'Saturday'],
    startTime: '06:30',
    endTime: '07:30',
    status: 'active',
    bookingsByDate: {
      [tomorrowStr]: 11,
    },
  },
  {
    id: 'gc_3',
    title: 'Evening HIIT Burn',
    category: 'HIIT',
    description: '45-minute metabolic conditioning circuit.',
    branchId: '3',
    branchName: 'Arekere',
    daysOfWeek: ['Monday', 'Tuesday', 'Thursday', 'Friday'],
    startTime: '18:30',
    endTime: '19:15',
    status: 'active',
    bookingsByDate: {
      [todayStr]: 9,
      [tomorrowStr]: 12,
    },
  },
];

let mockBookings: GroupClassBooking[] = [
  {
    id: 'gcb_1',
    classId: 'gc_1',
    classDate: todayStr,
    customerId: 'c_101',
    name: 'Ananya Sharma',
    mobile: '9845012345',
    branchName: 'JP Nagar',
    bookedAt: dayjs().subtract(4, 'hour').toISOString(),
    status: 'booked',
  },
  {
    id: 'gcb_2',
    classId: 'gc_1',
    classDate: todayStr,
    customerId: 'c_102',
    name: 'Rohan Kulkarni',
    mobile: '9900112233',
    branchName: 'JP Nagar',
    bookedAt: dayjs().subtract(2, 'hour').toISOString(),
    status: 'attended',
  },
  {
    id: 'gcb_3',
    classId: 'gc_2',
    classDate: tomorrowStr,
    customerId: 'c_103',
    name: 'Meera Nair',
    mobile: '9741234567',
    branchName: 'Akshayanagar',
    bookedAt: dayjs().subtract(1, 'day').toISOString(),
    status: 'booked',
  },
];

interface BackendResponse<T = unknown> {
  success?: boolean;
  data?: T;
  message?: string;
}

const mapBackendGroupClass = (raw: Record<string, unknown>): GroupClass => {
  const daysRaw = raw.daysOfWeek ?? raw.days_of_week;
  const daysOfWeek = Array.isArray(daysRaw) ? (daysRaw as WeekDay[]) : [];

  return {
    id: String(raw.id ?? ''),
    title: String(raw.title ?? raw.name ?? ''),
    category: String(raw.category ?? 'Other'),
    description: raw.description ? String(raw.description) : undefined,
    branchId: String(raw.branchId ?? raw.branch_id ?? ''),
    branchName: String(raw.branchName ?? raw.branch_name ?? ''),
    daysOfWeek,
    startTime: String(raw.startTime ?? raw.start_time ?? '07:00'),
    endTime: String(raw.endTime ?? raw.end_time ?? '08:00'),
    status: raw.status === 'paused' ? 'paused' : 'active',
    bookingsByDate:
      raw.bookingsByDate && typeof raw.bookingsByDate === 'object'
        ? (raw.bookingsByDate as Record<string, number>)
        : raw.bookings_by_date && typeof raw.bookings_by_date === 'object'
          ? (raw.bookings_by_date as Record<string, number>)
          : undefined,
  };
};

const mapBackendBooking = (raw: Record<string, unknown>): GroupClassBooking => ({
  id: String(raw.id ?? ''),
  classId: String(raw.classId ?? raw.class_id ?? ''),
  classDate: String(raw.classDate ?? raw.class_date ?? ''),
  customerId: String(raw.customerId ?? raw.customer_id ?? ''),
  name: String(raw.name ?? raw.customer_name ?? 'Member'),
  mobile: raw.mobile ? String(raw.mobile) : undefined,
  image: raw.image ? String(raw.image) : undefined,
  branchName: raw.branchName
    ? String(raw.branchName)
    : raw.branch_name
      ? String(raw.branch_name)
      : undefined,
  bookedAt: String(raw.bookedAt ?? raw.booked_at ?? raw.created_at ?? ''),
  status:
    raw.status === 'attended' || raw.status === 'cancelled'
      ? raw.status
      : 'booked',
});

const applyLocalFilters = (list: GroupClass[], params: PaginatedRequest) => {
  let filtered = filterBySearch(
    list as unknown as Record<string, unknown>[],
    params.search,
    ['title', 'category', 'branchName'],
  ) as unknown as GroupClass[];

  if (params.status) {
    filtered = filtered.filter((c) => c.status === params.status);
  }
  if (params.branchId) {
    filtered = filtered.filter((c) => c.branchId === params.branchId);
  }
  return filtered;
};

export const groupClassApi = {
  fetchCategories: async (): Promise<string[]> => {
    if (USE_MOCK) {
      await delay();
      return [...mockCategories];
    }
    const { data } = await apiClient.get<
      BackendResponse<Array<{ id?: number | string; name?: string } | string>>
    >(ENDPOINTS.GROUP_CLASSES.CATEGORIES);
    const rows = Array.isArray(data?.data) ? data.data : [];
    return rows
      .map((r) => (typeof r === 'string' ? r : String(r?.name ?? '')).trim())
      .filter(Boolean);
  },

  createCategory: async (name: string): Promise<string> => {
    const trimmed = name.trim();
    if (USE_MOCK) {
      await delay();
      const exists = mockCategories.some(
        (c) => c.toLowerCase() === trimmed.toLowerCase(),
      );
      if (!exists && trimmed) {
        mockCategories = [...mockCategories, trimmed].sort((a, b) =>
          a.localeCompare(b),
        );
      }
      return trimmed;
    }
    const { data } = await apiClient.post<
      BackendResponse<{ id?: number | string; name?: string }>
    >(ENDPOINTS.GROUP_CLASSES.CATEGORIES, { name: trimmed });
    return String(data?.data?.name ?? trimmed).trim();
  },

  fetchAll: async (): Promise<GroupClass[]> => {
    if (USE_MOCK) {
      await delay();
      return [...mockClasses];
    }
    const { data } = await apiClient.get<BackendResponse<Record<string, unknown>[]>>(
      ENDPOINTS.GROUP_CLASSES.ROOT,
    );
    const rows = Array.isArray(data?.data) ? data.data : [];
    return rows.map(mapBackendGroupClass);
  },

  list: async (
    params: PaginatedRequest = {},
  ): Promise<PaginatedResponse<GroupClass>> => {
    const all = await groupClassApi.fetchAll();
    return paginate(applyLocalFilters(all, params), params);
  },

  create: async (payload: Omit<GroupClass, 'id'>): Promise<GroupClass> => {
    if (USE_MOCK) {
      await delay();
      const created: GroupClass = {
        ...payload,
        id: generateId('gc'),
        bookingsByDate: payload.bookingsByDate ?? {},
      };
      mockClasses = [created, ...mockClasses];
      return created;
    }
    const { data } = await apiClient.post<BackendResponse<Record<string, unknown>>>(
      ENDPOINTS.GROUP_CLASSES.CREATE,
      payload,
    );
    return mapBackendGroupClass((data?.data ?? payload) as Record<string, unknown>);
  },

  update: async (
    id: string,
    payload: Partial<GroupClass>,
  ): Promise<GroupClass> => {
    if (USE_MOCK) {
      await delay();
      mockClasses = mockClasses.map((item) =>
        item.id === id ? { ...item, ...payload } : item,
      );
      const updated = mockClasses.find((item) => item.id === id);
      if (!updated) throw { message: 'Group class not found', status: 404 };
      return updated;
    }
    const { data } = await apiClient.put<BackendResponse<Record<string, unknown>>>(
      ENDPOINTS.GROUP_CLASSES.UPDATE(id),
      payload,
    );
    return mapBackendGroupClass((data?.data ?? { id, ...payload }) as Record<string, unknown>);
  },

  remove: async (id: string): Promise<void> => {
    if (USE_MOCK) {
      await delay();
      mockClasses = mockClasses.filter((item) => item.id !== id);
      mockBookings = mockBookings.filter((b) => b.classId !== id);
      return;
    }
    await apiClient.delete(ENDPOINTS.GROUP_CLASSES.DELETE(id));
  },

  bookingsByDate: async (
    classId: string,
    date: string,
  ): Promise<GroupClassBooking[]> => {
    if (USE_MOCK) {
      await delay();
      return mockBookings.filter(
        (b) => b.classId === classId && b.classDate === date,
      );
    }
    const { data } = await apiClient.get<BackendResponse<Record<string, unknown>[]>>(
      ENDPOINTS.GROUP_CLASSES.BOOKINGS(classId),
      { params: { date } },
    );
    const rows = Array.isArray(data?.data) ? data.data : [];
    return rows.map(mapBackendBooking);
  },

  updateBookingStatus: async (
    classId: string,
    bookingId: string,
    status: GroupClassBookingStatus,
  ): Promise<GroupClassBooking> => {
    if (USE_MOCK) {
      await delay();
      mockBookings = mockBookings.map((b) =>
        b.id === bookingId && b.classId === classId ? { ...b, status } : b,
      );
      const found = mockBookings.find((b) => b.id === bookingId);
      if (!found) throw { message: 'Booking not found', status: 404 };
      return found;
    }
    const { data } = await apiClient.patch<BackendResponse<Record<string, unknown>>>(
      ENDPOINTS.GROUP_CLASSES.BOOKING_STATUS(classId, bookingId),
      { status },
    );
    return mapBackendBooking((data?.data ?? { id: bookingId, status }) as Record<string, unknown>);
  },
};

