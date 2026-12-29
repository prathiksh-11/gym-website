import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { expenseApi, type ExpenseListFilters } from '@/api/expense.api';
import type { CreateExpensePayload } from '@/types';

export const EXPENSES_QUERY_KEY = ['expenses'] as const;

export const useExpenses = (filters?: ExpenseListFilters) =>
  useQuery({
    queryKey: ['expenses', 'list', filters],
    queryFn: () => expenseApi.list(filters),
    staleTime: 20_000,
  });

export const useExpenseMutations = () => {
  const queryClient = useQueryClient();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: EXPENSES_QUERY_KEY });
  };

  const submit = useMutation({
    mutationFn: (payload: CreateExpensePayload) => expenseApi.submit(payload),
    onSuccess: () => {
      message.success('Expense submitted for approval');
      invalidate();
    },
    onError: (err: { message?: string }) => {
      message.error(err?.message ?? 'Failed to submit expense');
    },
  });

  const approve = useMutation({
    mutationFn: (id: string) => expenseApi.approve(id),
    onSuccess: () => {
      message.success('Expense approved — included in Monthly Salary & Payout');
      invalidate();
    },
    onError: (err: { message?: string }) => {
      message.error(err?.message ?? 'Failed to approve expense');
    },
  });

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      expenseApi.reject(id, reason),
    onSuccess: () => {
      message.success('Expense rejected');
      invalidate();
    },
    onError: (err: { message?: string }) => {
      message.error(err?.message ?? 'Failed to reject expense');
    },
  });

  return { submit, approve, reject };
};

