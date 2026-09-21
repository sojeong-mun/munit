import { useQuery } from '@tanstack/react-query';
import type { TransactionType } from '@/features/category/api';
import { transactionApi, type Transaction } from '@/features/transaction/api';
import { addDays, isoDate, startOfMonth, startOfNextMonth } from './dateUtils';

export interface RecordFilters {
  type: TransactionType | 'ALL';
  categoryIds: number[];
  paymentMethodIds: number[];
}

export const ALL_FILTERS: RecordFilters = { type: 'ALL', categoryIds: [], paymentMethodIds: [] };

const PAGE_SIZE = 200;

/**
 * 한 구간[from, to)의 거래를 한 번에 받는다 — 달력·머리글 합계·일간 기록이 같은 데이터를 나눠 쓰므로
 * 날짜별로 따로 조회하지 않는다(R1 작업 지시 §11). 커서 페이지가 남아 있으면 이어 받는다.
 */
async function fetchAllTransactions(from: Date, to: Date, filters: RecordFilters): Promise<Transaction[]> {
  const all: Transaction[] = [];
  let cursor: string | undefined;

  do {
    const page = await transactionApi.search({
      from: from.toISOString(),
      to: to.toISOString(),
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

export function useMonthTransactions(month: Date, filters: RecordFilters, enabled = true) {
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
    queryFn: () => fetchAllTransactions(startOfMonth(month), startOfNextMonth(month), filters),
    enabled,
  });
}

/**
 * 주간 보기의 한 주(일~토). 월 데이터를 잘라 쓰지 않는다 — 월을 걸친 주(8/30~9/5)에서는
 * 앞뒤 달의 기록이 빠진다. 키가 'transactions' 로 시작해 기록 저장·삭제 시 함께 갱신된다.
 */
export function useWeekTransactions(weekStart: Date, filters: RecordFilters, enabled = true) {
  return useQuery({
    queryKey: [
      'transactions',
      'week',
      isoDate(weekStart),
      filters.type,
      filters.categoryIds,
      filters.paymentMethodIds,
    ],
    queryFn: () => fetchAllTransactions(weekStart, addDays(weekStart, 7), filters),
    enabled,
  });
}
