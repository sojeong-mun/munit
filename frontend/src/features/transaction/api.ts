import { apiFetch } from '@/lib/apiClient';
import type { Attachment } from '@/features/attachment/api';
import type { Category, TransactionType } from '@/features/category/api';
import type { PaymentMethod } from '@/features/paymentMethod/api';
import type { BudgetAlert } from '@/features/budget/api';

export interface Transaction {
  id: number;
  type: TransactionType;
  amount: number;
  category: Category | null;
  paymentMethod?: PaymentMethod;
  /** ISO 8601 UTC */
  occurredAt: string;
  memo?: string;
  recurring: boolean;
  recurringRuleId?: number;
  /** 응답에는 항상 실린다(빈 배열 포함). 목록 응답이 아닌 손으로 만든 테스트 객체를 위해 선택으로 둔다 */
  attachments?: Attachment[];
}

/** 저장(생성·수정) 응답만 예산 경고를 싣는다. 목록·단건 조회는 Transaction 그대로다 */
export type TransactionSaveResult = Transaction & { budgetAlerts: BudgetAlert[] };

export interface TransactionPage {
  items: Transaction[];
  /** 다음 쪽이 없으면 비어 있다 */
  nextCursor?: string;
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  categoryId: number;
  paymentMethodId?: number | null;
  occurredAt: string;
  memo?: string | null;
}

export interface TransactionSearch {
  /** 반개구간 [from, to) */
  from?: string;
  to?: string;
  type?: TransactionType;
  categoryId?: number[];
  paymentMethodId?: number[];
  cursor?: string;
  size?: number;
}

function toQuery(search: TransactionSearch): string {
  const query = new URLSearchParams();
  if (search.from) query.set('from', search.from);
  if (search.to) query.set('to', search.to);
  if (search.type) query.set('type', search.type);
  // 다중 필터는 같은 이름을 여러 번 넘긴다
  search.categoryId?.forEach((id) => query.append('categoryId', String(id)));
  search.paymentMethodId?.forEach((id) => query.append('paymentMethodId', String(id)));
  if (search.cursor) query.set('cursor', search.cursor);
  if (search.size) query.set('size', String(search.size));

  const serialized = query.toString();
  return serialized ? `?${serialized}` : '';
}

export const transactionApi = {
  search: (search: TransactionSearch = {}) =>
    apiFetch<TransactionPage>(`/api/transactions${toQuery(search)}`),

  findOne: (id: number) => apiFetch<Transaction>(`/api/transactions/${id}`),

  create: (input: TransactionInput) =>
    apiFetch<TransactionSaveResult>('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  update: (id: number, input: TransactionInput) =>
    apiFetch<TransactionSaveResult>(`/api/transactions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  remove: (id: number) => apiFetch<void>(`/api/transactions/${id}`, { method: 'DELETE' }),
};
