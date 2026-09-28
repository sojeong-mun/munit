import { apiFetch } from '@/lib/apiClient';
import type { StatsPeriod } from '@/features/stats/api';

export type BudgetScope = 'TOTAL' | 'CATEGORY' | 'PAYMENT_METHOD';
export type BudgetLevel = 'NORMAL' | 'WARN' | 'OVER';
export type BudgetOutcome = 'SUCCESS' | 'OVER' | 'NO_RECORD';

export interface BudgetTarget {
  id: number;
  name: string;
  icon: string | null;
  deleted: boolean;
}

export interface BudgetPeriodResult {
  outcome: BudgetOutcome;
  confirmed: boolean;
  judgedAmount: number;
  spent: number;
  savedAmount: number;
}

/** 진행 중 기간이면 result 가 없다. applicable=false 는 예산을 만들기 전 기간이다 */
export interface BudgetStatus {
  id: number;
  scope: BudgetScope;
  target?: BudgetTarget;
  periodUnit: StatsPeriod;
  period: { start: string; endExclusive: string };
  amount: number;
  /** 만든 기간이면 없다 — 그 기간은 판정하지 않는다 */
  judgedAmount?: number;
  spent: number;
  scheduled: number;
  usageRate: number;
  level: BudgetLevel;
  firstPeriod: boolean;
  applicable: boolean;
  result?: BudgetPeriodResult;
}

export interface BudgetList {
  budgets: BudgetStatus[];
  /** 모든 기간 단위 합계. limit 에 닿으면 추가를 막는다 */
  totalCount: number;
  limit: number;
}

export interface BudgetResult {
  periodStart: string;
  periodEnd: string;
  outcome: BudgetOutcome;
  confirmed: boolean;
  judgedAmount: number;
  spent: number;
  savedAmount: number;
}

export interface BudgetInput {
  scope: BudgetScope;
  targetId?: number;
  periodUnit: StatsPeriod;
  amount: number;
}

export interface BudgetAlert {
  budgetId: number;
  label: string;
  /** 80 = 80% 이상 진입, 100 = 100% 초과 진입 */
  threshold: 80 | 100;
  usageRate: number;
}

export const budgetApi = {
  list: (periodUnit: StatsPeriod, date: string) =>
    apiFetch<BudgetList>(`/api/budgets?periodUnit=${periodUnit}&date=${date}`),

  create: (input: BudgetInput) =>
    apiFetch<BudgetStatus>('/api/budgets', { method: 'POST', body: JSON.stringify(input) }),

  update: (id: number, amount: number) =>
    apiFetch<BudgetStatus>(`/api/budgets/${id}`, { method: 'PATCH', body: JSON.stringify({ amount }) }),

  remove: (id: number) => apiFetch<void>(`/api/budgets/${id}`, { method: 'DELETE' }),

  results: (id: number, limit = 12) => apiFetch<BudgetResult[]>(`/api/budgets/${id}/results?limit=${limit}`),
};
