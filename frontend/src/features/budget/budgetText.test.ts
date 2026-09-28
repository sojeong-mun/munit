import { describe, expect, it } from 'vitest';
import { alertToastMessage, budgetTitle, outcomeLabel, shortWon } from './budgetText';
import type { BudgetAlert, BudgetStatus } from './api';

const status = (over: Partial<BudgetStatus>): BudgetStatus => ({
  id: 1,
  scope: 'TOTAL',
  periodUnit: 'MONTH',
  period: { start: '2026-09-01', endExclusive: '2026-10-01' },
  amount: 400000,
  spent: 0,
  scheduled: 0,
  usageRate: 0,
  level: 'NORMAL',
  firstPeriod: false,
  applicable: true,
  ...over,
});

describe('budgetTitle', () => {
  it('전체·카테고리·삭제된 대상을 구분한다', () => {
    expect(budgetTitle(status({}))).toBe('전체 · 월');
    expect(budgetTitle(status({ scope: 'CATEGORY', periodUnit: 'WEEK', target: { id: 3, name: '식비', icon: null, deleted: false } }))).toBe('식비 · 주');
    expect(budgetTitle(status({ scope: 'CATEGORY', target: { id: 3, name: '식비', icon: null, deleted: true } }))).toBe('식비(삭제됨) · 월');
  });
});

describe('alertToastMessage', () => {
  const a80: BudgetAlert = { budgetId: 1, label: '식비 · 주 예산', threshold: 80, usageRate: 0.826 };
  const a100: BudgetAlert = { budgetId: 2, label: '전체 · 월 예산', threshold: 100, usageRate: 1.02 };

  it('없으면 null', () => {
    expect(alertToastMessage([])).toBeNull();
  });
  it('80 은 쓴 비율을 내림해 알린다', () => {
    expect(alertToastMessage([a80])).toBe('식비 · 주 예산 82% 썼어요');
  });
  it('100 이 80 보다 우선이고 나머지는 "외 N개"', () => {
    expect(alertToastMessage([a80, a100])).toBe('전체 · 월 예산을 넘었어요 외 1개');
  });
});

describe('shortWon', () => {
  it('1만 이상은 만 단위(소수 첫째 자리까지 내림), 미만은 원 단위', () => {
    expect(shortWon(340000)).toBe('34만 원');
    expect(shortWon(32000)).toBe('3.2만 원');
    expect(shortWon(10000)).toBe('1만 원');
    expect(shortWon(5000)).toBe('5,000원');
    expect(shortWon(0)).toBe('0원');
    expect(shortWon(1234567)).toBe('123.4만 원');
  });
});

describe('outcomeLabel', () => {
  it('확정 전이면 결과와 무관하게 확정 전', () => {
    expect(outcomeLabel('SUCCESS', false)).toBe('확정 전');
    expect(outcomeLabel('SUCCESS', true)).toBe('성공');
    expect(outcomeLabel('OVER', true)).toBe('초과');
    expect(outcomeLabel('NO_RECORD', true)).toBe('기록 없음');
  });
});
