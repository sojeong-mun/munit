import { apiFetch } from '@/lib/apiClient';
import type { TransactionType } from '@/features/category/api';

export type StatsPeriod = 'DAY' | 'WEEK' | 'MONTH';
export type BreakdownGroup = 'CATEGORY' | 'PAYMENT_METHOD' | 'RECURRING';
export type TrendBucket = 'HOUR' | 'DAY';

/** 네 엔드포인트가 같은 조건을 받는다. 조건 줄 하나가 네 요청에 그대로 실린다 */
export interface StatsQuery {
  period?: StatsPeriod;
  /** 기간의 기준일(YYYY-MM-DD). 없으면 서버가 오늘로 본다 */
  date?: string;
  /** 반개구간 [from, to). period·date 대신 쓴다 — 사용자가 직접 고른 비교 기간이 이걸 쓴다 */
  from?: string;
  to?: string;
  type?: TransactionType;
  categoryId?: number[];
  paymentMethodId?: number[];
}

export interface StatsSummary {
  period: StatsPeriod;
  from: string;
  /** 현재 시각으로 잘린 값이다 — 미래 거래가 빠져 기록 화면 합계와 다를 수 있다 */
  to: string;
  expense: number;
  income: number;
  net: number;
  count: number;
}

export interface StatsCompareSide {
  startDate: string;
  endDateExclusive: string;
  from: string;
  to: string;
  expense: number;
  income: number;
}

export interface StatsCompare {
  period: StatsPeriod;
  /** "지난달 같은 기간 대비" 등. 생략할 수 없는 보조 문구다 */
  label: string;
  truncated: boolean;
  current: StatsCompareSide;
  basis: StatsCompareSide;
  /** 기준 기간 합계가 0 이면 키가 없다. 그때는 배지를 렌더하지 않는다 */
  expenseChangeRate?: number;
  incomeChangeRate?: number;
}

export interface BreakdownItem {
  /** 카테고리·결제수단 식별자. 고정/변동·수단 없음 항목에는 없다 */
  id?: number;
  key: string;
  label: string;
  deleted: boolean;
  amount: number;
  count: number;
  ratio: number;
}

export interface StatsBreakdown {
  groupBy: BreakdownGroup;
  /** 비중을 내려면 축이 하나여야 한다 — 지출·수입 중 한쪽이다 */
  type: TransactionType;
  from: string;
  to: string;
  total: number;
  items: BreakdownItem[];
}

export interface TrendPoint {
  /** 서비스 표준시(Asia/Seoul) 기준 지역 시각 */
  bucketStart: string;
  expense: number;
  income: number;
}

export interface StatsTrend {
  bucket: TrendBucket;
  from: string;
  to: string;
  points: TrendPoint[];
}

function toSearch(query: StatsQuery, extra: Record<string, string> = {}): string {
  const params = new URLSearchParams();
  // from/to 를 주면 서버가 period·date 를 무시하므로 함께 싣지 않는다
  if (query.from || query.to) {
    if (query.from) params.set('from', query.from);
    if (query.to) params.set('to', query.to);
  } else {
    if (query.period) params.set('period', query.period);
    if (query.date) params.set('date', query.date);
  }
  if (query.type) params.set('type', query.type);
  query.categoryId?.forEach((id) => params.append('categoryId', String(id)));
  query.paymentMethodId?.forEach((id) => params.append('paymentMethodId', String(id)));
  Object.entries(extra).forEach(([key, value]) => params.set(key, value));
  const search = params.toString();
  return search ? `?${search}` : '';
}

export const statsApi = {
  summary: (query: StatsQuery) => apiFetch<StatsSummary>(`/api/stats/summary${toSearch(query)}`),

  /** 비교 기준은 직전 기간 하나뿐이다 — '지난해 같은 기간'은 API 에 없다(설계서 §11 미결 #6) */
  compare: (query: StatsQuery) => apiFetch<StatsCompare>(`/api/stats/compare${toSearch(query)}`),

  breakdown: (query: StatsQuery, groupBy: BreakdownGroup) =>
    apiFetch<StatsBreakdown>(`/api/stats/breakdown${toSearch(query, { groupBy })}`),

  trend: (query: StatsQuery) => apiFetch<StatsTrend>(`/api/stats/trend${toSearch(query)}`),
};
