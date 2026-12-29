import { trainerApi, type OfferLetterEmail } from '@/api/trainer.api';
import type { EmployeeExitDetails, PaginatedRequest, Trainer } from '@/types';

export const trainerService = {
  fetchAll: () => trainerApi.fetchAll(),
  list: (params?: PaginatedRequest) => trainerApi.list(params),
  getById: (id: string) => trainerApi.getById(id),
  getDetails: (
    id: string,
    range?: { fromDate?: string; toDate?: string },
  ) => trainerApi.getDetails(id, range),
  create: (payload: Omit<Trainer, 'id'>) => trainerApi.create(payload),
  update: (id: string, payload: Partial<Trainer>) =>
    trainerApi.update(id, payload),
  setStatus: (id: string, status: 'active' | 'inactive') =>
    trainerApi.setStatus(id, status),
  initiateExit: (id: string, exit: EmployeeExitDetails) =>
    trainerApi.initiateExit(id, exit),
  emailOfferLetter: (id: string, email: OfferLetterEmail) =>
    trainerApi.emailOfferLetter(id, email),
  downloadSummaryReport: (params: {
    branchId?: number | string;
    fromDate?: string;
    toDate?: string;
  }) => trainerApi.downloadSummaryReport(params),
  downloadDetailedReport: (params: {
    trainerId: number | string;
    branchId?: number | string;
    fromDate?: string;
    toDate?: string;
  }) => trainerApi.downloadDetailedReport(params),
};
