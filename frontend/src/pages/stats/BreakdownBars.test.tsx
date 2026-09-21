import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { BreakdownItem } from '@/features/stats/api';
import { BreakdownBars } from './BreakdownBars';

const ITEMS: BreakdownItem[] = [
  { id: 1, key: 'CATEGORY:1', label: '주거·통신', deleted: false, amount: 550000, count: 4, ratio: 0.406 },
  { id: 2, key: 'CATEGORY:2', label: '식비', deleted: false, amount: 412000, count: 37, ratio: 0.304 },
  { id: 3, key: 'CATEGORY:3', label: '옛 카테고리', deleted: true, amount: 45000, count: 3, ratio: 0.033 },
];

function renderBars(selectedKey: string | null = ITEMS[0].key) {
  const onSelect = vi.fn();
  const view = render(
    <BreakdownBars
      items={ITEMS}
      total={1355000}
      type="EXPENSE"
      selectedKey={selectedKey}
      onSelect={onSelect}
    />,
  );
  return { onSelect, container: view.container };
}

describe('BreakdownBars', () => {
  it('비중·이름·금액이 눈에 보이고 건수는 낭독기에 읽힌다', () => {
    renderBars();

    const row = screen.getByRole('button', { name: /주거·통신/ });
    expect(row).toHaveTextContent('40.6%');
    expect(row).toHaveTextContent('−550,000');
    expect(row).toHaveAccessibleName(expect.stringContaining('4건'));
  });

  // 막대 길이는 1위 대비다. 전체 대비 비중은 왼쪽 수치가 말한다
  it('막대 길이는 1위 항목 대비로 잡는다', () => {
    const { container } = renderBars();
    const widths = [...container.querySelectorAll<HTMLElement>('li button > span:nth-child(2) span span')].map(
      (bar) => bar.style.width,
    );

    expect(widths[0]).toBe('100%');
    expect(widths[1]).toBe(`${(412000 / 550000) * 100}%`);
  });

  it('수입 보기는 금액 부호와 색이 수입이다', () => {
    const onSelect = vi.fn();
    render(
      <BreakdownBars items={ITEMS} total={1355000} type="INCOME" selectedKey={null} onSelect={onSelect} />,
    );

    expect(screen.getByRole('button', { name: /주거·통신/ })).toHaveTextContent('+550,000');
  });

  // 색만으로 구분되지 않는다(차트 5색 상호 대비 1.0). 선택은 aria-pressed 가 알린다
  it('선택한 항목만 aria-pressed 가 true 다', () => {
    renderBars(ITEMS[1].key);

    expect(screen.getByRole('button', { name: /식비/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /주거·통신/ })).toHaveAttribute('aria-pressed', 'false');
  });

  it('행 전체가 버튼이라 라벨을 눌러도 선택된다', async () => {
    const user = userEvent.setup();
    const { onSelect } = renderBars();

    await user.click(screen.getByText('식비'));

    expect(onSelect).toHaveBeenCalledWith('CATEGORY:2');
  });

  it('키보드로도 고를 수 있다', async () => {
    const user = userEvent.setup();
    const { onSelect } = renderBars();

    await user.tab();
    await user.tab();
    await user.keyboard('{Enter}');

    expect(onSelect).toHaveBeenCalledWith('CATEGORY:2');
  });

  it('삭제된 항목도 빼지 않고 이름 옆에 표기한다', () => {
    renderBars();

    expect(screen.getByRole('button', { name: /옛 카테고리/ })).toHaveTextContent('(삭제됨)');
  });
});
