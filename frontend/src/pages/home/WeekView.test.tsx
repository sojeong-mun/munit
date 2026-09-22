import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Transaction } from '@/features/transaction/api';
import { WeekView, groupByDate } from './WeekView';

/** 로컬 시각으로 만든다 — 날짜 그룹은 로컬 날짜 기준이다 */
function tx(id: number, local: [number, number, number, number], overrides: Partial<Transaction> = {}): Transaction {
  const [month, day, hour, minute] = local;
  return {
    id,
    type: 'EXPENSE',
    amount: 10000,
    category: { id: 1, type: 'EXPENSE', name: '식비', icon: 'utensils', color: null, sortOrder: 1, isDefault: true, deleted: false },
    paymentMethod: { id: 1, name: '신한카드', type: 'CARD', sortOrder: 1, isDefault: true, deleted: false } as Transaction['paymentMethod'],
    occurredAt: new Date(2026, month - 1, day, hour, minute).toISOString(),
    recurring: false,
    ...overrides,
  };
}

const WEEK = [
  tx(1, [9, 20, 9, 0], { amount: 4800 }),
  tx(2, [9, 22, 12, 30], { amount: 24500 }),
  tx(3, [9, 22, 19, 5], { amount: 6000 }),
  tx(4, [9, 22, 8, 0], { type: 'INCOME', amount: 2400000, category: null, paymentMethod: undefined }),
];

function renderWeek(props: Partial<Parameters<typeof WeekView>[0]> = {}) {
  const onSelectDate = vi.fn();
  render(
    <WeekView
      transactions={WEEK}
      isLoading={false}
      isError={false}
      onRetry={vi.fn()}
      selectedDate="2026-09-22"
      onSelectDate={onSelectDate}
      theme="original"
      {...props}
    />,
  );
  return { onSelectDate };
}

describe('groupByDate', () => {
  // 최근 날이 위, 같은 날 안에서는 늦은 시각이 위 (§6)
  it('날짜는 최근이 위, 같은 날은 늦은 시각이 위로 묶는다', () => {
    const groups = groupByDate(WEEK);

    expect(groups.map((g) => g.date)).toEqual(['2026-09-22', '2026-09-20']);
    expect(groups[0].items.map((t) => t.id)).toEqual([3, 2, 4]);
  });

  it('날마다 지출·수입 합계를 따로 센다', () => {
    const [day22] = groupByDate(WEEK);

    expect(day22.expense).toBe(30500);
    expect(day22.income).toBe(2400000);
  });
});

describe('WeekView', () => {
  it('날짜 머리글에 건수와 지출 합계, 수입이 있으면 수입까지 적는다', () => {
    renderWeek();

    const day22 = screen.getByRole('region', { name: /9월 22일/ });
    expect(within(day22).getByText(/3건 · 지출 30,500원 · 수입 2,400,000원/)).toBeInTheDocument();

    const day20 = screen.getByRole('region', { name: /9월 20일/ });
    expect(within(day20).getByText('1건 · 지출 4,800원')).toBeInTheDocument();
  });

  // 기록 한 줄은 눌러도 이 보기에서 달라지는 것이 없다. 누를 수 있는 것은 날짜뿐
  it('누를 수 있는 것은 날짜 머리글뿐이다', () => {
    renderWeek();

    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      '9월 22일 (화)',
      '9월 20일 (일)',
    ]);
  });

  it('선택일 머리글만 눌림 상태고, 다른 날을 누르면 그 날을 고른다', async () => {
    const user = userEvent.setup();
    const { onSelectDate } = renderWeek();

    expect(screen.getByRole('button', { name: '9월 22일 (화)' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '9월 20일 (일)' })).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: '9월 20일 (일)' }));

    expect(onSelectDate).toHaveBeenCalledWith('2026-09-20');
  });

  // 보조 줄은 언제나 결제수단이다. 메모로 바꿔 끼우지 않는다
  it('보조 줄은 결제수단이고, 없으면 자리표시 문구를 쓴다', () => {
    renderWeek({ transactions: [tx(5, [9, 21, 10, 0], { memo: '팀 회식' }), WEEK[3]] });

    expect(screen.getByText('신한카드')).toBeInTheDocument();
    expect(screen.queryByText('팀 회식')).not.toBeInTheDocument();
    expect(screen.getByText('결제수단 없음')).toBeInTheDocument();
    expect(screen.getByText('카테고리 없음')).toBeInTheDocument();
  });

  it('사진이 붙은 기록에만 사진 칩을 단다', () => {
    renderWeek({
      transactions: [
        tx(1, [9, 22, 9, 0], {
          attachments: [{ id: 1, viewUrl: '/v/1', mime: 'image/jpeg', width: 1, height: 1, sortOrder: 0 }],
        }),
        tx(2, [9, 22, 10, 0], { attachments: [] }),
      ],
    });

    expect(screen.getByText('사진')).toBeInTheDocument();
    // 사진 없는 기록까지 칩이 하나만 있어야 한다
    expect(screen.getAllByText('사진')).toHaveLength(1);
  });

  it('기록이 없는 주는 빈 상태를 낸다', () => {
    renderWeek({ transactions: [] });

    expect(screen.getByText('이 주에 남긴 기록이 없어요')).toBeInTheDocument();
  });

  it('불러오는 중·실패 상태를 낸다', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(
      <WeekView transactions={[]} isLoading isError={false} onRetry={onRetry} selectedDate="2026-09-22" onSelectDate={vi.fn()} theme="original" />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('주간 기록을 불러오는 중');

    rerender(
      <WeekView transactions={[]} isLoading={false} isError onRetry={onRetry} selectedDate="2026-09-22" onSelectDate={vi.fn()} theme="original" />,
    );
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(onRetry).toHaveBeenCalled();
  });
});
