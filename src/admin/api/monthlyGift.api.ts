import { apiClient } from './axios';
import { ENDPOINTS } from './endpoints';

export interface MonthlyGift {
  /** YYYY-MM */
  month: string;
  title: string;
  note: string | null;
  winners: number;
  given: number;
}

export interface GiftWinner {
  id: number;
  name: string;
  mobile: string | null;
  branch: string | null;
  title: string;
  won_at: string;
  given_at: string | null;
}

export type MonthlyGiftForm = Pick<MonthlyGift, 'month' | 'title'> & { note?: string };

export const monthlyGiftApi = {
  list: async () => {
    const { data } = await apiClient.get<{
      data: { this_month: string; gifts: MonthlyGift[] };
    }>(ENDPOINTS.MONTHLY_GIFTS.ROOT);
    return data.data;
  },
  save: async (gift: MonthlyGiftForm) => {
    await apiClient.post(ENDPOINTS.MONTHLY_GIFTS.ROOT, gift);
  },
  remove: async (month: string) => {
    await apiClient.delete(ENDPOINTS.MONTHLY_GIFTS.BY_MONTH(month));
  },
  winners: async (month: string) => {
    const { data } = await apiClient.get<{ data: GiftWinner[] }>(
      ENDPOINTS.MONTHLY_GIFTS.WINNERS(month),
    );
    return data.data;
  },
  setGiven: async (id: number, given: boolean) => {
    await apiClient.put(ENDPOINTS.MONTHLY_GIFTS.WINNER(id), { given });
  },
};
