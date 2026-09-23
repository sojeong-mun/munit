import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import type { Transaction, TransactionPage } from '@/features/transaction/api';
import { HomePage } from './HomePage';
import { addDays, dayLabel, isoDate, monthLabel, startOfWeek, weekLabel } from './home/dateUtils';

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

function renderHomePage(path = '/') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <HomePage />
      </MemoryRouter>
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
    '주간 보기로 바꾸면 선택일이 든 주(일~토)를 따로 조회하고 그 주 합계를 머리글에 낸다',
    async () => {
      const today = new Date();
      vi.mocked(transactionApi.search).mockResolvedValue(page([makeTransaction({ amount: 12000 })]));
      renderHomePage();

      await screen.findByText('기록된 지출', undefined, FIND_TIMEOUT);
      await userEvent.click(screen.getByRole('button', { name: '주간' }));

      // 월을 걸친 주도 빠짐없이 받도록 주 범위로 조회한다
      const sunday = startOfWeek(today);
      await waitFor(() =>
        expect(transactionApi.search).toHaveBeenLastCalledWith(
          expect.objectContaining({
            from: sunday.toISOString(),
            to: addDays(sunday, 7).toISOString(),
          }),
        ),
      );
      expect(await screen.findByText('이 주 기록된 지출', undefined, FIND_TIMEOUT)).toBeInTheDocument();
      expect(screen.getByText(weekLabel(sunday))).toBeInTheDocument();
      expect(screen.getByRole('button', { name: dayLabel(isoDate(today)) })).toHaveAttribute('aria-pressed', 'true');
    },
    TEST_TIMEOUT,
  );

  it(
    '주간에서는 화살표가 한 주씩 옮기고, 월간으로 돌아오면 옮겨 간 날의 달이 열린다',
    async () => {
      vi.mocked(transactionApi.search).mockResolvedValue(page([]));
      renderHomePage();

      await screen.findByText('기록된 지출', undefined, FIND_TIMEOUT);
      await userEvent.click(screen.getByRole('button', { name: '주간' }));
      expect(screen.queryByRole('button', { name: '다음 달' })).not.toBeInTheDocument();

      // 다섯 주를 넘기면 어느 날에서 시작해도 반드시 다음 달이다
      for (let i = 0; i < 5; i += 1) {
        await userEvent.click(screen.getByRole('button', { name: '다음 주' }));
      }
      const moved = addDays(new Date(), 35);
      expect(screen.getByText(weekLabel(startOfWeek(moved)))).toBeInTheDocument();
      expect(await screen.findByText('이 주에 남긴 기록이 없어요', undefined, FIND_TIMEOUT)).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: '월간' }));

      expect(screen.getByText(monthLabel(moved))).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '다음 달' })).toBeInTheDocument();
    },
    TEST_TIMEOUT,
  );
  // 분석(A1)의 "같은 조건의 기록 보기"가 넘긴 조건으로 연다
  it(
    '링크로 넘어온 보기·날짜·유형·필터로 첫 화면을 연다',
    async () => {
      vi.mocked(transactionApi.search).mockResolvedValue(page([]));
      renderHomePage('/?view=week&date=2026-09-22&type=EXPENSE&categoryId=1&paymentMethodId=2');

      expect(await screen.findByText('09.20–09.26', undefined, FIND_TIMEOUT)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '주간' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('button', { name: '지출' })).toHaveAttribute('aria-pressed', 'true');
      await waitFor(() =>
        expect(transactionApi.search).toHaveBeenLastCalledWith(
          expect.objectContaining({
            from: new Date(2026, 8, 20).toISOString(),
            to: new Date(2026, 8, 27).toISOString(),
            type: 'EXPENSE',
            categoryId: [1],
            paymentMethodId: [2],
          }),
        ),
      );
    },
    TEST_TIMEOUT,
  );

  // 되돌릴 수 없는 작업이다. 관리 화면(카테고리·결제수단·고정 거래)과 같은 확인을 거친다(2026-09-23 결정).
  // 부하가 걸리면 한 테스트에 취소·확정을 다 넣었을 때 제한 시간에 닿아 둘로 나눴다
  async function openDeleteConfirm() {
    const user = userEvent.setup();
    vi.mocked(transactionApi.remove).mockReset().mockResolvedValue(undefined);
    vi.mocked(transactionApi.search).mockResolvedValue(page([makeTransaction({ id: 7 })]));
    renderHomePage();

    await user.click(await screen.findByRole('button', { name: /식비/, expanded: false }, FIND_TIMEOUT));
    await user.click(screen.getByRole('button', { name: '삭제' }));
    return { user, dialog: await screen.findByRole('dialog') };
  }

  it(
    '거래 삭제는 확인 창을 거치고, 취소하면 지우지 않는다',
    async () => {
      const { user, dialog } = await openDeleteConfirm();
      expect(dialog).toHaveTextContent('식비 24,500원 기록이 사라져요.');
      expect(dialog).not.toHaveTextContent('사진');

      await user.click(within(dialog).getByRole('button', { name: '취소' }));
      expect(transactionApi.remove).not.toHaveBeenCalled();
    },
    TEST_TIMEOUT,
  );

  // 지운 카드와 그 안의 [삭제] 가 사라지면 포커스가 body 로 떨어진다. 같은 패널의 제목으로 옮긴다
  it(
    '확인 창에서 삭제를 누르면 지우고 포커스를 일간 기록 제목으로 옮긴다',
    async () => {
      const { user, dialog } = await openDeleteConfirm();
      await user.click(within(dialog).getByRole('button', { name: '삭제' }));
      await waitFor(() => expect(transactionApi.remove).toHaveBeenCalledWith(7));
      await waitFor(() => expect(document.getElementById('dayHeading')).toHaveFocus());
    },
    TEST_TIMEOUT,
  );
});
