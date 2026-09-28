import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { budgetApi, type BudgetStatus } from '@/features/budget/api';
import { ApiError } from '@/lib/apiClient';
import { BudgetSheet } from './BudgetSheet';

vi.mock('@/features/budget/api', () => ({
  budgetApi: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}));
vi.mock('@/features/category/api', () => ({
  categoryApi: {
    list: vi.fn(async () => [
      { id: 3, type: 'EXPENSE', name: '식비', icon: null, color: null, sortOrder: 1, isDefault: true, deleted: false },
      { id: 4, type: 'EXPENSE', name: '교통', icon: null, color: null, sortOrder: 2, isDefault: true, deleted: false },
    ]),
  },
}));
vi.mock('@/features/paymentMethod/api', () => ({ paymentMethodApi: { list: vi.fn(async () => []) } }));

function renderSheet(props: Partial<Parameters<typeof BudgetSheet>[0]> = {}) {
  const onClose = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <BudgetSheet open onClose={onClose} periodUnit="MONTH" existing={null} takenKeys={new Set()} {...props} />
    </QueryClientProvider>,
  );
  const rerenderSheet = (nextProps: Partial<Parameters<typeof BudgetSheet>[0]>) =>
    view.rerender(
      <QueryClientProvider client={client}>
        <BudgetSheet open onClose={onClose} periodUnit="MONTH" existing={null} takenKeys={new Set()} {...props} {...nextProps} />
      </QueryClientProvider>,
    );
  return { onClose, rerenderSheet };
}

describe('BudgetSheet', () => {
  beforeEach(() => vi.clearAllMocks());

  it('카테고리 예산을 만든다', async () => {
    vi.mocked(budgetApi.create).mockResolvedValue({} as BudgetStatus);
    const { onClose } = renderSheet();
    await userEvent.click(screen.getByRole('button', { name: '카테고리' }));
    await userEvent.selectOptions(await screen.findByLabelText('대상'), '3');
    await userEvent.type(screen.getByLabelText('금액'), '400000');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    await waitFor(() =>
      expect(budgetApi.create).toHaveBeenCalledWith({ scope: 'CATEGORY', targetId: 3, periodUnit: 'MONTH', amount: 400000 }),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it('대상을 안 고르면 대상 선택에 오류를 붙인다(금액 칸이 아니라)', async () => {
    renderSheet();
    await userEvent.click(screen.getByRole('button', { name: '카테고리' }));
    await userEvent.type(screen.getByLabelText('금액'), '400000');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    const select = screen.getByLabelText('대상');
    expect(select).toHaveAccessibleDescription(/대상을 골라 주세요/);
    expect(screen.getByLabelText('금액')).not.toHaveAccessibleDescription(/대상을 골라 주세요/);
  });

  it('대상·금액 오류를 함께 보이고, 고친 칸의 오류는 다음 저장에서 지운다', async () => {
    renderSheet();
    await userEvent.click(screen.getByRole('button', { name: '카테고리' }));
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(screen.getByLabelText('대상')).toHaveAccessibleDescription(/대상을 골라 주세요/);
    expect(screen.getByLabelText('금액')).toHaveAccessibleDescription(/금액을 입력해 주세요/);

    await userEvent.type(screen.getByLabelText('금액'), '400000');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(screen.getByLabelText('대상')).toHaveAccessibleDescription(/대상을 골라 주세요/);
    expect(screen.getByLabelText('금액')).not.toHaveAccessibleDescription(/금액을 입력해 주세요/);
    expect(budgetApi.create).not.toHaveBeenCalled();
  });

  it('서버가 저장을 거절하면 금액 칸이 아니라 시트 알림으로 보인다', async () => {
    vi.mocked(budgetApi.create).mockRejectedValue(new ApiError(409, 'BUDGET_LIMIT', '예산은 최대 30개까지 만들 수 있어요'));
    const { onClose } = renderSheet();
    await userEvent.type(screen.getByLabelText('금액'), '400000');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('예산은 최대 30개까지 만들 수 있어요');
    expect(screen.getByLabelText('금액')).not.toHaveAccessibleDescription(/최대 30개/);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('같은 단위에 이미 있는 대상은 고를 수 없고 이유를 적는다', async () => {
    renderSheet({ takenKeys: new Set(['CATEGORY:3']) });
    await userEvent.click(screen.getByRole('button', { name: '카테고리' }));
    const option = await screen.findByRole('option', { name: '식비 (이미 있음)' });
    expect(option).toBeDisabled();
  });

  it('수정은 금액만 바꾸고 판정 안내를 보인다', async () => {
    vi.mocked(budgetApi.update).mockResolvedValue({} as BudgetStatus);
    const existing = {
      id: 7, scope: 'TOTAL', periodUnit: 'MONTH', amount: 300000,
      period: { start: '2026-09-01', endExclusive: '2026-10-01' },
      spent: 0, scheduled: 0, usageRate: 0, level: 'NORMAL', firstPeriod: false, applicable: true,
    } as BudgetStatus;
    renderSheet({ existing });
    expect(screen.queryByRole('button', { name: '카테고리' })).not.toBeInTheDocument();
    expect(screen.getByText('바꾼 금액은 진행률에 바로 반영되고, 이번 기간 판정은 기간 시작 금액으로 해요')).toBeInTheDocument();
    const amount = screen.getByLabelText('금액');
    await userEvent.clear(amount);
    await userEvent.type(amount, '350000');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    await waitFor(() => expect(budgetApi.update).toHaveBeenCalledWith(7, 350000));
  });

  it('삭제는 확인을 거친다', async () => {
    vi.mocked(budgetApi.remove).mockResolvedValue(undefined);
    const existing = { id: 7, scope: 'TOTAL', periodUnit: 'MONTH', amount: 300000 } as BudgetStatus;
    renderSheet({ existing });
    await userEvent.click(screen.getByRole('button', { name: '삭제' }));
    expect(screen.getByText('지난 결과는 남아요')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '삭제하기' }));
    await waitFor(() => expect(budgetApi.remove).toHaveBeenCalledWith(7));
  });

  it('삭제 실패는 확인 창 안에 알림으로 보인다', async () => {
    vi.mocked(budgetApi.remove).mockRejectedValue(new ApiError(409, 'BUDGET_IN_USE', '연결된 기록이 있어 삭제할 수 없어요'));
    const existing = { id: 7, scope: 'TOTAL', periodUnit: 'MONTH', amount: 300000 } as BudgetStatus;
    renderSheet({ existing });
    await userEvent.click(screen.getByRole('button', { name: '삭제' }));
    await userEvent.click(screen.getByRole('button', { name: '삭제하기' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('연결된 기록이 있어 삭제할 수 없어요');
  });

  it('시트가 다른 예산으로 다시 열리면 삭제 확인 창이 닫혀 있다', async () => {
    const existingA = { id: 7, scope: 'TOTAL', periodUnit: 'MONTH', amount: 300000 } as BudgetStatus;
    const existingB = { id: 8, scope: 'TOTAL', periodUnit: 'MONTH', amount: 100000 } as BudgetStatus;
    const { rerenderSheet } = renderSheet({ existing: existingA });
    await userEvent.click(screen.getByRole('button', { name: '삭제' }));
    expect(screen.getByText('지난 결과는 남아요')).toBeInTheDocument();

    rerenderSheet({ open: false, existing: existingA });
    rerenderSheet({ open: true, existing: existingB });

    expect(screen.queryByText('지난 결과는 남아요')).not.toBeInTheDocument();
  });
});
