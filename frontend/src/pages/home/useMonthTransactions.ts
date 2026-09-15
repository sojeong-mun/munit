import { useQuery } from '@tanstack/react-query';
import type { TransactionType } from '@/features/category/api';
import { transactionApi, type Transaction } from '@/features/transaction/api';
import { startOfMonth, startOfNextMonth } from './dateUtils';

export interface RecordFilters {
  type: TransactionType | 'ALL';
  categoryIds: number[];
  paymentMethodIds: number[];
}

export const ALL_FILTERS: RecordFilters = { type: 'ALL', categoryIds: [], paymentMethodIds: [] };

const PAGE_SIZE = 200;

/**
 * 월 전체 거래를 한 번에 받는다 — 달력·머리글 합계·일간 기록이 같은 데이터를 나눠 쓰므로
 * 날짜별로 따로 조회하지 않는다(R1 작업 지시 §11). 커서 페이지가 남아 있으면 이어 받는다.
 */
async function fetchAllMonthTransactions(month: Date, filters: RecordFilters): Promise<Transaction[]> {
  const from = startOfMonth(month).toISOString();
  const to = startOfNextMonth(month).toISOString();
  const all: Transaction[] = [];
  let cursor: string | undefined;

  do {
    const page = await transactionApi.search({
      from,
      to,
      type: filters.type === 'ALL' ? undefined : filters.type,
      categoryId: filters.categoryIds.length ? filters.categoryIds : undefined,
      paymentMethodId: filters.paymentMethodIds.length ? filters.paymentMethodIds : undefined,
      cursor,
      size: PAGE_SIZE,
    });
    all.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);

  return all;
}

export function useMonthTransactions(month: Date, filters: RecordFilters) {
  return useQuery({
    queryKey: [
      'transactions',
      'month',
      month.getFullYear(),
      month.getMonth(),
      filters.type,
      filters.categoryIds,
      filters.paymentMethodIds,
    ],
    queryFn: () => fetchAllMonthTransactions(month, filters),
  });
}
