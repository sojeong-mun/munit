import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { BreakdownItem } from '@/features/stats/api';
import { BreakdownTiles, tileSpan } from './BreakdownTiles';

const ITEMS: BreakdownItem[] = [
  { id: 1, key: 'CATEGORY:1', label: '주거·통신', deleted: false, amount: 550000, count: 4, ratio: 0.406 },
  { id: 2, key: 'CATEGORY:2', label: '식비', deleted: false, amount: 412000, count: 37, ratio: 0.304 },
  { id: 3, key: 'CATEGORY:3', label: '옛 카테고리', deleted: true, amount: 45000, count: 3, ratio: 0.033 },
];

function matchMediaStub(narrow: boolean) {
  return (query: string) =>
    ({
      matches: narrow,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList;
}

/** 타일은 aria-hidden 이라 역할 조회에 hidden 을 켜야 잡힌다 */
function tile(name: RegExp) {
  return screen.getByRole('button', { name, hidden: true });
}

function renderTiles(selectedKey: string | null = ITEMS[0].key) {
  const onSelect = vi.fn();
  render(
    <BreakdownTiles items={ITEMS} total={1355000} selectedKey={selectedKey} onSelect={onSelect} />,
  );
  return { onSelect };
}

describe('tileSpan', () => {
  it('비중에 비례해 칸을 나눈다', () => {
    expect(tileSpan(0.5, 12)).toBe(6);
    expect(tileSpan(1, 12)).toBe(12);
  });

  // 비중대로만 주면 3% 항목이 0칸이 돼 이름은커녕 타일 자체가 사라진다
  it('작은 항목도 이름이 들어갈 최소 칸을 받는다', () => {
    expect(tileSpan(0.033, 12)).toBe(3);
    expect(tileSpan(0, 12)).toBe(3);
    expect(tileSpan(0.033, 6)).toBe(2);
  });
});

describe('BreakdownTiles', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', matchMediaStub(false));
  });

  it('타일마다 이름과 비중이 보인다', () => {
    renderTiles();

    expect(tile(/주거·통신/)).toHaveTextContent('40.6%');
  });

  // 막대가 같은 항목·같은 선택을 버튼으로 이미 준다. 타일까지 열면 키보드는 같은 항목을
  // 두 번 지나고 스크린리더는 같은 이름을 두 번 읽는다
  it('보조 기술에서 숨고 Tab 순서에서 빠진다', () => {
    const { container } = render(
      <BreakdownTiles items={ITEMS} total={1355000} selectedKey={null} onSelect={vi.fn()} />,
    );

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    screen.getAllByRole('button', { hidden: true }).forEach((button) => {
      expect(button).toHaveAttribute('tabindex', '-1');
    });
  });

  it('선택한 타일만 aria-pressed 가 true 다', () => {
    renderTiles(ITEMS[1].key);

    expect(tile(/식비/)).toHaveAttribute('aria-pressed', 'true');
    expect(tile(/주거·통신/)).toHaveAttribute('aria-pressed', 'false');
  });

  it('타일을 누르면 그 항목을 고른다', async () => {
    const user = userEvent.setup();
    const { onSelect } = renderTiles();

    await user.click(tile(/식비/));

    expect(onSelect).toHaveBeenCalledWith('CATEGORY:2');
  });

  it('비중이 큰 항목이 더 넓은 칸을 차지한다', () => {
    renderTiles();

    const big = tile(/주거·통신/);
    const small = tile(/옛 카테고리/);
    expect(big.style.gridColumn).toBe('span 5');
    expect(small.style.gridColumn).toBe('span 3');
  });

  it('삭제된 항목도 빼지 않고 이름 옆에 표기한다', () => {
    renderTiles();

    expect(tile(/옛 카테고리/)).toHaveTextContent('(삭제됨)');
  });

  // 좁은 화면에서 12칸을 유지하면 작은 타일이 한 글자도 못 담는다
  it('좁은 화면에서는 칸을 6개로 줄인다', () => {
    vi.stubGlobal('matchMedia', matchMediaStub(true));
    const { container } = render(
      <BreakdownTiles items={ITEMS} total={1355000} selectedKey={null} onSelect={vi.fn()} />,
    );

    const grid = container.firstElementChild as HTMLElement;
    expect(grid?.style.gridTemplateColumns).toBe('repeat(6, 1fr)');
  });
});
