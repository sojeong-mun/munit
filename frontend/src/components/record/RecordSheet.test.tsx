import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Category } from '@/features/category/api';
import { recurringApi, type RecurringRule } from '@/features/recurring/api';
import { transactionApi, type Transaction } from '@/features/transaction/api';
import { RecordSheet } from './RecordSheet';

const CATEGORY: Category = {
  id: 1,
  type: 'EXPENSE',
  name: '식비',
  icon: 'utensils',
  color: null,
  sortOrder: 0,
  isDefault: true,
  deleted: false,
};

vi.mock('@/features/category/api', () => ({
  categoryApi: { list: vi.fn(async () => [CATEGORY]) },
}));
vi.mock('@/features/paymentMethod/api', () => ({
  paymentMethodApi: { list: vi.fn(async () => []) },
}));
vi.mock('@/features/recurring/api', () => ({
  recurringApi: { create: vi.fn(), update: vi.fn() },
}));
vi.mock('@/features/transaction/api', () => ({
  transactionApi: { create: vi.fn(), update: vi.fn() },
}));

const RULE: RecurringRule = {
  id: 10,
  type: 'EXPENSE',
  amount: 50000,
  category: CATEGORY,
  frequency: 'MONTHLY',
  repeatDay: 25,
  startDate: '2026-09-01',
  active: true,
  status: 'ACTIVE',
};

const TRANSACTION: Transaction = {
  id: 20,
  type: 'EXPENSE',
  amount: 12000,
  category: CATEGORY,
  occurredAt: '2026-09-20T03:00:00Z',
  recurring: false,
};

function renderSheet(props: Partial<Parameters<typeof RecordSheet>[0]>) {
  const onClose = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  render(
    <QueryClientProvider client={client}>
      <RecordSheet open onClose={onClose} {...props} />
    </QueryClientProvider>,
  );
  const invalidatedKeys = () => invalidate.mock.calls.map(([filters]) => filters?.queryKey?.[0]);
  return { onClose, invalidatedKeys };
}

describe('RecordSheet 저장 후 쿼리 무효화', () => {
  beforeEach(() => {
    vi.mocked(recurringApi.update).mockResolvedValue(RULE);
    vi.mocked(transactionApi.update).mockResolvedValue(TRANSACTION);
  });

  it('반복 규칙 저장은 규칙 목록만 다시 불러온다', async () => {
    const user = userEvent.setup();
    const { onClose, invalidatedKeys } = renderSheet({ rule: RULE });

    await user.click(await screen.findByRole('button', { name: '저장' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(recurringApi.update).toHaveBeenCalledTimes(1);
    expect(invalidatedKeys()).toEqual(['recurringRules']);
  });

  it('거래 저장은 거래·통계도 다시 불러온다', async () => {
    const user = userEvent.setup();
    const { onClose, invalidatedKeys } = renderSheet({ transaction: TRANSACTION });

    await user.click(await screen.findByRole('button', { name: '저장' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(transactionApi.update).toHaveBeenCalledTimes(1);
    expect(invalidatedKeys()).toEqual(
      expect.arrayContaining(['transactions', 'stats', 'recurringRules']),
    );
  });
});
