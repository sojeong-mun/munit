import type { StatsPeriod } from '@/features/stats/api';
import type { BudgetAlert, BudgetOutcome, BudgetStatus } from './api';

export function unitLabel(unit: StatsPeriod): string {
  return unit === 'DAY' ? '일' : unit === 'WEEK' ? '주' : '월';
}

export function budgetTitle(status: BudgetStatus): string {
  const name =
    status.scope === 'TOTAL'
      ? '전체'
      : `${status.target?.name ?? '삭제된 대상'}${status.target?.deleted ? '(삭제됨)' : ''}`;
  return `${name} · ${unitLabel(status.periodUnit)}`;
}

function messageOf(alert: BudgetAlert): string {
  return alert.threshold === 100
    ? `${alert.label}을 넘었어요`
    : `${alert.label} ${Math.floor(alert.usageRate * 100)}% 썼어요`;
}

/** 여러 개면 가장 심각한 것(100 우선, 같으면 사용률 높은 것) 하나 + "외 N개" */
export function alertToastMessage(alerts: BudgetAlert[]): string | null {
  if (alerts.length === 0) return null;
  const [top] = [...alerts].sort((a, b) => b.threshold - a.threshold || b.usageRate - a.usageRate);
  const rest = alerts.length - 1;
  return rest > 0 ? `${messageOf(top)} 외 ${rest}개` : messageOf(top);
}

/** 카드·토스트용 축약 금액. 1만 이상은 만 단위로 내림(소수 첫째 자리) — 정확한 값은 기록 화면이 맡는다 */
export function shortWon(n: number): string {
  if (n < 10000) return `${n.toLocaleString('ko-KR')}원`;
  const man = Math.floor(n / 1000) / 10;
  return `${Number.isInteger(man) ? man : man.toFixed(1)}만 원`;
}

export function outcomeLabel(outcome: BudgetOutcome, confirmed: boolean): string {
  if (!confirmed) return '확정 전';
  return outcome === 'SUCCESS' ? '성공' : outcome === 'OVER' ? '초과' : '기록 없음';
}
