import type { TransactionType } from '@/features/category/api';
import { isoDate, parseIsoDate } from './dateUtils';

export type RecordView = 'month' | 'week';

/** 기록 화면(R1)을 여는 조건. 분석(A1)의 "같은 조건의 기록 보기"가 URL 로 넘긴다 */
export interface RecordConditions {
  view?: RecordView;
  /** 선택일 YYYY-MM-DD. 이 날이 든 달·주가 열린다 */
  date?: string;
  type?: TransactionType | 'ALL';
  categoryIds?: number[];
  paymentMethodIds?: number[];
}

/**
 * 조건을 URL 검색어로 만든다. 만드는 쪽(A1)과 읽는 쪽(R1)이 같은 모듈을 써야 이름이 어긋나지 않는다.
 * 다중 필터는 같은 이름을 되풀이한다 — 거래·집계 API 와 같은 방식이다.
 */
export function toRecordSearch(conditions: RecordConditions): string {
  const params = new URLSearchParams();
  if (conditions.view) params.set('view', conditions.view);
  if (conditions.date) params.set('date', conditions.date);
  if (conditions.type && conditions.type !== 'ALL') params.set('type', conditions.type);
  conditions.categoryIds?.forEach((id) => params.append('categoryId', String(id)));
  conditions.paymentMethodIds?.forEach((id) => params.append('paymentMethodId', String(id)));
  const search = params.toString();
  return search ? `?${search}` : '';
}

function validDate(value: string | null): string | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  // 2026-02-31 처럼 형식만 맞는 날짜는 Date 가 다음 달로 굴려 버린다 — 되돌려 같을 때만 받는다
  return isoDate(parseIsoDate(value)) === value ? value : undefined;
}

function ids(values: string[]): number[] {
  return values.map(Number).filter((id) => Number.isInteger(id) && id > 0);
}

/**
 * URL 검색어를 조건으로 읽는다. 사람이 손으로 고친 주소도 들어오므로 모르는 값은 버린다 —
 * 잘못된 값 하나 때문에 화면이 깨지거나 빈 목록이 뜨면 안 된다.
 */
export function readRecordConditions(params: URLSearchParams): RecordConditions {
  const view = params.get('view');
  const type = params.get('type');
  return {
    view: view === 'month' || view === 'week' ? view : undefined,
    date: validDate(params.get('date')),
    type: type === 'EXPENSE' || type === 'INCOME' ? type : undefined,
    categoryIds: ids(params.getAll('categoryId')),
    paymentMethodIds: ids(params.getAll('paymentMethodId')),
  };
}
