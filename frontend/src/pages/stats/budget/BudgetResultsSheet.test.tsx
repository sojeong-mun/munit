import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { budgetApi, type BudgetStatus } from '@/features/budget/api';
import { BudgetResultsSheet } from './BudgetResultsSheet';

vi.mock('@/features/budget/api', () => ({ budgetApi: { results: vi.fn() } }));

const STATUS = { id: 7, scope: 'TOTAL', periodUnit: 'DAY', amount: 30000 } as BudgetStatus;

describe('BudgetResultsSheet', () => {
  it('기간·결과·금액을 줄마다 보이고 하루짜리 기간은 날짜 하나만 쓴다', async () => {
    vi.mocked(budgetApi.results).mockResolvedValue([
      { periodStart: '2026-09-27', periodEnd: '2026-09-27', outcome: 'SUCCESS', confirmed: true, judgedAmount: 30000, spent: 20000, savedAmount: 10000 },
      { periodStart: '2026-09-26', periodEnd: '2026-09-26', outcome: 'OVER', confirmed: false, judgedAmount: 30000, spent: 40000, savedAmount: 0 },
    ]);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <BudgetResultsSheet open onClose={() => {}} status={STATUS} />
      </QueryClientProvider>,
    );

    const rows = await screen.findAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('2026-09-27');
    expect(rows[0]).not.toHaveTextContent('~');
    expect(rows[0]).toHaveTextContent('성공');
    expect(rows[0]).toHaveTextContent('2만 원 / 3만 원 · 1만 원 절약');
    expect(rows[1]).toHaveTextContent('확정 전');
  });
});
