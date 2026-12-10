import { apiClient } from './axios';
import { ENDPOINTS } from './endpoints';

export type DeviceRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'all';

export interface DeviceRequest {
  id: number;
  trainerId: number;
  trainerName: string;
  trainerMobile: string;
  branchIds: number[] | null;
  requestType: 'initial' | 'change';
  existingDeviceId: string | null;
  requestedDeviceId: string;
  status: Exclude<DeviceRequestStatus, 'all'>;
  requestedAt: string;
  decidedAt: string | null;
  decidedByName: string | null;
  decidedByRole: string | null;
  rejectionReason: string | null;
}

export const deviceRequestApi = {
  list: async (status: DeviceRequestStatus = 'pending'): Promise<DeviceRequest[]> => {
    const { data } = await apiClient.post<{ data?: DeviceRequest[] }>(
      ENDPOINTS.DEVICE_REQUESTS.LIST,
      { status },
    );
    return data.data ?? [];
  },
  approve: async (requestId: number) => {
    await apiClient.post(ENDPOINTS.DEVICE_REQUESTS.APPROVE, { requestId });
  },
  reject: async (requestId: number, reason?: string) => {
    await apiClient.post(ENDPOINTS.DEVICE_REQUESTS.REJECT, { requestId, reason });
  },
};
