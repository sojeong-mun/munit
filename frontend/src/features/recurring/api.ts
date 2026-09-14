import { apiFetch } from '@/lib/apiClient';
import type { Category, TransactionType } from '@/features/category/api';
import type { PaymentMethod } from '@/features/paymentMethod/api';

export type RecurringFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY';

/**
 * 활성 여부와 종료일의 조합은 서버가 한 번 해석해 status 로 내려 준다.
 * 화면에서 다시 판단하면 같은 규칙이 화면마다 다른 배지를 달게 된다.
 */
export type RecurringRuleStatus = 'ACTIVE' | 'PAUSED' | 'ENDED';

export interface RecurringRule {
  id: number;
  type: TransactionType;
  amount: number;
  category: Category | null;
  paymentMethod?: PaymentMethod;
  memo?: string;
  frequency: RecurringFrequency;
  /** 매주 1~7(월~일), 매월 1~31, 매일은 없음 */
  repeatDay?: number;
  startDate: string;
  endDate?: string;
  active: boolean;
  status: RecurringRuleStatus;
  lastGeneratedDate?: string;
  /** 중지·종료된 규칙에는 없다 */
  nextOccurrenceDate?: string;
}

export interface RecurringRuleInput {
  type: TransactionType;
  amount: number;
  categoryId: number;
  paymentMethodId?: number | null;
  memo?: string | null;
  frequency: RecurringFrequency;
  repeatDay?: number | null;
  startDate: string;
  endDate?: string | null;
}

export const recurringApi = {
  /** 기본 목록은 활성 + 중지다. 종료된 규칙은 includeEnded 로만 딸려 온다 */
  list: (params: { type?: TransactionType; includeEnded?: boolean } = {}) => {
    const query = new URLSearchParams();
    if (params.type) {
      query.set('type', params.type);
    }
    if (params.includeEnded) {
      query.set('includeEnded', 'true');
    }
    const search = query.toString();
    return apiFetch<RecurringRule[]>(`/api/recurring-rules${search ? `?${search}` : ''}`);
  },

  create: (input: RecurringRuleInput) =>
    apiFetch<RecurringRule>('/api/recurring-rules', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  update: (id: number, input: RecurringRuleInput) =>
    apiFetch<RecurringRule>(`/api/recurring-rules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  /** 스위치 전용. 규칙 내용을 함께 보내지 않아 다른 창의 수정을 덮지 않는다 */
  changeActive: (id: number, active: boolean) =>
    apiFetch<RecurringRule>(`/api/recurring-rules/${id}/active`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),

  remove: (id: number) => apiFetch<void>(`/api/recurring-rules/${id}`, { method: 'DELETE' }),
};
