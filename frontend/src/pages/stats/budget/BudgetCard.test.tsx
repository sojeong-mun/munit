import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { BudgetStatus } from '@/features/budget/api';
import { BudgetCard } from './BudgetCard';

const base: BudgetStatus = {
  id: 7,
  scope: 'CATEGORY',
  target: { id: 3, name: '식비', icon: null, deleted: false },
  periodUnit: 'MONTH',
  period: { start: '2026-09-01', endExclusive: '2026-10-01' },
  amount: 400000,
  judgedAmount: 350000,
  spent: 340000,
  scheduled: 30000,
  usageRate: 0.85,
  level: 'WARN',
  firstPeriod: false,
  applicable: true,
};

function renderCard(status: BudgetStatus, handlers = { onEdit: vi.fn(), onShowResults: vi.fn() }) {
  render(
    <MemoryRouter>
      <BudgetCard status={status} anchorIso="2026-09-28" {...handlers} />
    </MemoryRouter>,
  );
  return handlers;
}

describe('BudgetCard', () => {
  it('진행 막대가 사용·예정을 글로 읽힌다', () => {
    renderCard(base);
    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-valuenow', '85');
    expect(meter).toHaveAttribute('aria-valuetext', '40만 원 중 34만 원 사용, 예정 3만 원');
  });

  it('주의 배지와 판정 기준 문구를 낸다', () => {
    renderCard(base);
    expect(screen.getByText('주의')).toBeInTheDocument();
    expect(screen.getByText('이번 기간 판정 기준 35만 원')).toBeInTheDocument();
  });

  it('초과면 초과액을 글로 적는다', () => {
    renderCard({ ...base, spent: 480000, usageRate: 1.2, level: 'OVER', judgedAmount: 400000 });
    expect(screen.getByText('초과')).toBeInTheDocument();
    expect(screen.getByText(/8만 원 초과/)).toBeInTheDocument();
    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-valuenow', '100');
    expect(meter).toHaveAttribute('aria-valuetext', '40만 원 중 48만 원 사용, 8만 원 초과');
  });

  it('만든 기간은 판정하지 않는다고 알린다', () => {
    renderCard({ ...base, firstPeriod: true, judgedAmount: undefined });
    expect(screen.getByText('이번 기간은 판정하지 않아요')).toBeInTheDocument();
  });

  it('지난 기간은 결과 배지를 낸다', () => {
    renderCard({ ...base, result: { outcome: 'SUCCESS', confirmed: true, judgedAmount: 350000, spent: 300000, savedAmount: 50000 } });
    expect(screen.getByText('성공')).toBeInTheDocument();
    expect(screen.getByText('5만 원 절약')).toBeInTheDocument();
  });

  it('지난 기간은 판정 금액·판정 시점 사용액 기준으로 막대와 초과를 그린다', () => {
    renderCard({
      ...base,
      amount: 400000,
      spent: 380000,
      scheduled: 0,
      result: { outcome: 'OVER', confirmed: true, judgedAmount: 350000, spent: 380000, savedAmount: 0 },
    });
    expect(screen.getByText('초과')).toBeInTheDocument();
    expect(screen.getByText(/3만 원 초과/)).toBeInTheDocument();
    expect(screen.queryByText(/남음/)).not.toBeInTheDocument();
    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-valuetext', '35만 원 중 38만 원 사용, 3만 원 초과');
  });

  it('만들기 전 기간은 기록 대상 아님', () => {
    renderCard({ ...base, applicable: false, judgedAmount: undefined });
    expect(screen.getByText('기록 대상 아님')).toBeInTheDocument();
  });

  it('카드를 누르면 수정, 지난 결과 버튼은 이력', async () => {
    const handlers = renderCard(base);
    await userEvent.click(screen.getByRole('button', { name: '식비 · 월 예산 수정' }));
    expect(handlers.onEdit).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: '지난 결과' }));
    expect(handlers.onShowResults).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: /같은 조건의 기록 보기/ })).toHaveAttribute(
      'href',
      '/?view=month&date=2026-09-28&type=EXPENSE&categoryId=3',
    );
  });
});
