import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Transaction, TransactionPage } from '@/features/transaction/api';
import { HomePage } from './HomePage';

// 월간 달력(최대 42칸 우표 SVG)까지 함께 렌더하는 통합 테스트라 다른 테스트보다 무겁다.
// 병렬 실행 중 CPU 를 나눠 쓰면 기본 타임아웃을 넘기기 쉬워 넉넉히 잡는다
const TEST_TIMEOUT = 20000;
const FIND_TIMEOUT = { timeout: 15000 };

vi.mock('@/features/category/api', () => ({
  categoryApi: { list: vi.fn().mockResolvedValue([]) },
}));
vi.mock('@/features/paymentMethod/api', () => ({
  paymentMethodApi: { list: vi.fn().mockResolvedValue([]) },
}));
vi.mock('@/features/transaction/api', () => ({
  transactionApi: { search: vi.fn(), remove: vi.fn() },
}));

const { categoryApi } = await import('@/features/category/api');
const { transactionApi } = await import('@/features/transaction/api');

function makeTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 1,
    type: 'EXPENSE',
    amount: 24500,
    category: { id: 1, type: 'EXPENSE', name: '식비', icon: 'utensils', color: null, sortOrder: 1, isDefault: true, deleted: false },
    occurredAt: new Date().toISOString(),
    recurring: false,
    ...overrides,
  };
}

function page(items: Transaction[]): TransactionPage {
  return { items };
}

function renderHomePage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <HomePage />
    </QueryClientProvider>,
  );
}

describe('HomePage', () => {
  beforeEach(() => {
    vi.mocked(categoryApi.list).mockResolvedValue([]);
  });

  it(
    '로딩 중에는 달력·일간 기록 모두 스켈레톤이다',
    async () => {
      vi.mocked(transactionApi.search).mockReturnValue(new Promise(() => {}));
      renderHomePage();
      expect(await screen.findAllByRole('status', undefined, FIND_TIMEOUT)).not.toHaveLength(0);
    },
    TEST_TIMEOUT,
  );

  it(
    '오늘 기록된 거래로 머리글 합계와 일간 기록을 채운다',
    async () => {
      const today = new Date();
      vi.mocked(transactionApi.search).mockResolvedValue(
        page([makeTransaction({ occurredAt: today.toISOString(), amount: 24500, type: 'EXPENSE' })]),
      );

      renderHomePage();

      expect(await screen.findByText('식비', undefined, FIND_TIMEOUT)).toBeInTheDocument();
      expect(screen.getByText('기록된 지출')).toBeInTheDocument();
    },
    TEST_TIMEOUT,
  );

  it(
    '실패하면 재시도 버튼을 보여 주고 누르면 다시 조회한다',
    async () => {
      vi.mocked(transactionApi.search).mockRejectedValueOnce(new Error('network'));
      renderHomePage();

      const retryButtons = await screen.findAllByRole('button', { name: '다시 시도' }, FIND_TIMEOUT);
      expect(retryButtons.length).toBeGreaterThan(0);

      vi.mocked(transactionApi.search).mockResolvedValue(page([]));
      await userEvent.click(retryButtons[0]);

      await waitFor(() => expect(screen.queryAllByRole('button', { name: '다시 시도' })).toHaveLength(0), FIND_TIMEOUT);
    },
    TEST_TIMEOUT,
  );

  it(
    '다른 날짜 칸을 고르면 옆의 일간 기록이 그 날로 바뀐다',
    async () => {
      const today = new Date();
      const other = new Date(today);
      other.setDate(today.getDate() === 1 ? 2 : 1);
      vi.mocked(transactionApi.search).mockResolvedValue(
        page([makeTransaction({ occurredAt: other.toISOString(), amount: 5000 })]),
      );
      renderHomePage();

      const label = new RegExp(`${other.getMonth() + 1}월 ${other.getDate()}일`);
      const dayButton = await screen.findByRole('button', { name: label }, FIND_TIMEOUT);
      await userEvent.click(dayButton);

      await waitFor(() => expect(screen.getByText('식비')).toBeInTheDocument(), FIND_TIMEOUT);
    },
    TEST_TIMEOUT,
  );

  it(
    '주간 보기로 전환하면 안내 문구가 나온다',
    async () => {
      vi.mocked(transactionApi.search).mockResolvedValue(page([]));
      renderHomePage();

      await screen.findByText('기록된 지출', undefined, FIND_TIMEOUT);
      await userEvent.click(screen.getByRole('button', { name: '주간' }));
      expect(screen.getByText('주간 보기는 곧 지원돼요')).toBeInTheDocument();
    },
    TEST_TIMEOUT,
  );
});
