import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { budgetApi, type BudgetList } from '@/features/budget/api';
import { BudgetView } from './BudgetView';

vi.mock('@/features/budget/api', () => ({ budgetApi: { list: vi.fn(), results: vi.fn() } }));
vi.mock('@/features/category/api', () => ({ categoryApi: { list: vi.fn(async () => []) } }));
vi.mock('@/features/paymentMethod/api', () => ({ paymentMethodApi: { list: vi.fn(async () => []) } }));

function renderView() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <BudgetView periodUnit="MONTH" anchorIso="2026-09-28" />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const EMPTY: BudgetList = { budgets: [], totalCount: 0, limit: 30 };

describe('BudgetView', () => {
  beforeEach(() => vi.clearAllMocks());

  it('빈 상태에서 예산 추가를 권한다', async () => {
    vi.mocked(budgetApi.list).mockResolvedValue(EMPTY);
    renderView();
    expect(await screen.findByText('이 단위의 예산이 없어요')).toBeInTheDocument();
    expect(budgetApi.list).toHaveBeenCalledWith('MONTH', '2026-09-28');
  });

  it('에러면 다시 시도', async () => {
    vi.mocked(budgetApi.list).mockRejectedValue(new Error('x'));
    renderView();
    expect(await screen.findByText('예산을 불러오지 못했어요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '예산 추가' })).toBeDisabled();
  });

  it('목록을 불러오는 동안은 추가를 막는다', () => {
    vi.mocked(budgetApi.list).mockReturnValue(new Promise(() => {}));
    renderView();
    expect(screen.getByRole('button', { name: '예산 추가' })).toBeDisabled();
  });

  it('목록을 받으면 추가할 수 있다', async () => {
    vi.mocked(budgetApi.list).mockResolvedValue(EMPTY);
    renderView();
    await screen.findByText('이 단위의 예산이 없어요');
    expect(screen.getByRole('button', { name: '예산 추가' })).toBeEnabled();
  });

  it('상한에 닿으면 추가를 막고 이유를 보인다', async () => {
    vi.mocked(budgetApi.list).mockResolvedValue({ ...EMPTY, totalCount: 30 });
    renderView();
    // 버튼은 로딩 중에도 그려져 있어(findByRole 이 disabled 로 바뀌기 전에 잡을 수 있다)
    // 상한 문구가 뜨는 걸 먼저 기다린 뒤 버튼 상태를 본다
    expect(await screen.findByText('예산은 최대 30개까지 만들 수 있어요')).toBeInTheDocument();
    const button = screen.getByRole('button', { name: '예산 추가' });
    // disabled 가 아니라 aria-disabled — 포커스를 받아 이유가 읽혀야 한다
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAccessibleDescription('예산은 최대 30개까지 만들 수 있어요');
    await userEvent.click(button);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('카드를 순서대로 그린다', async () => {
    vi.mocked(budgetApi.list).mockResolvedValue({
      budgets: [
        { id: 1, scope: 'TOTAL', periodUnit: 'MONTH', period: { start: '2026-09-01', endExclusive: '2026-10-01' }, amount: 500000, judgedAmount: 500000, spent: 100000, scheduled: 0, usageRate: 0.2, level: 'NORMAL', firstPeriod: false, applicable: true },
      ],
      totalCount: 1,
      limit: 30,
    });
    renderView();
    // Controller Ruling 1: BudgetCard 제목은 <h3><button>{title}<span class="visually-hidden"> 예산 수정</span></button></h3>
    // 이라 heading 의 접근 이름은 버튼 접근 이름 전체("전체 · 월 예산 수정")다.
    expect(await screen.findByRole('heading', { name: '전체 · 월 예산 수정' })).toBeInTheDocument();
  });
});
