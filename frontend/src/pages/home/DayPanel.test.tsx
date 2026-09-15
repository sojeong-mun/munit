import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Transaction } from '@/features/transaction/api';
import { DayPanel } from './DayPanel';

function makeTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 1,
    type: 'EXPENSE',
    amount: 10000,
    category: { id: 1, type: 'EXPENSE', name: '식비', icon: 'utensils', color: null, sortOrder: 1, isDefault: true, deleted: false },
    occurredAt: '2026-09-12T10:00:00.000Z',
    recurring: false,
    ...overrides,
  };
}

const baseProps = {
  date: '2026-09-12',
  theme: 'original' as const,
  expandedId: null,
  onToggleExpand: vi.fn(),
  onAdd: vi.fn(),
  onEdit: vi.fn(),
  onDelete: vi.fn(),
  deletingId: null,
};

describe('DayPanel', () => {
  it('로딩 중에는 스켈레톤을 보여 준다', () => {
    render(<DayPanel {...baseProps} transactions={[]} isLoading isError={false} onRetry={vi.fn()} />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('에러면 재시도 버튼을 보여 주고 누르면 onRetry 를 부른다', async () => {
    const onRetry = vi.fn();
    render(<DayPanel {...baseProps} transactions={[]} isLoading={false} isError onRetry={onRetry} />);
    await userEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('기록이 없으면 빈 상태 문구를 보여 준다', () => {
    render(<DayPanel {...baseProps} transactions={[]} isLoading={false} isError={false} onRetry={vi.fn()} />);
    expect(screen.getByText('이 날의 기록이 없어요')).toBeInTheDocument();
  });

  it('지출·수입 합계 줄은 각자의 건수만 센다', () => {
    render(
      <DayPanel
        {...baseProps}
        transactions={[
          makeTransaction({ id: 1, type: 'EXPENSE', amount: 24500 }),
          makeTransaction({ id: 2, type: 'EXPENSE', amount: 4800 }),
          makeTransaction({ id: 3, type: 'INCOME', amount: 3120000 }),
        ]}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByText(/이날 기록된 지출/)).toHaveTextContent('· 2건');
    expect(screen.getByText(/이날 기록된 수입/)).toHaveTextContent('· 1건');
  });

  it('수입만 있는 날은 지출 줄을 만들지 않는다', () => {
    render(
      <DayPanel
        {...baseProps}
        transactions={[makeTransaction({ id: 3, type: 'INCOME', amount: 3120000 })]}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.queryByText(/이날 기록된 지출/)).not.toBeInTheDocument();
    expect(screen.getByText(/이날 기록된 수입/)).toBeInTheDocument();
  });

  it('"이날 기록 추가" 버튼을 누르면 onAdd 를 부른다', async () => {
    const onAdd = vi.fn();
    render(<DayPanel {...baseProps} transactions={[]} isLoading={false} isError={false} onRetry={vi.fn()} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole('button', { name: /이날 기록 추가/ }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });
});
