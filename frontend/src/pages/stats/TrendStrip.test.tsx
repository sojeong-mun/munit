import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { StatsTrend } from '@/features/stats/api';
import { TrendStrip } from './TrendStrip';

/** 2026-09-01 은 화요일이다. 주말(5·6일)·주의 첫날 일요일(6일) 판정이 이 사실에 기대고 있다 */
function trendOf(values: number[]): StatsTrend {
  return {
    bucket: 'DAY',
    from: '2026-09-01T00:00:00Z',
    to: '2026-09-30T00:00:00Z',
    points: values.map((expense, index) => ({
      bucketStart: `2026-09-${String(index + 1).padStart(2, '0')}T00:00:00`,
      expense,
      income: 0,
    })),
  };
}

const VALUES = [12000, 0, 38000, 5500, 0, 0, 62000];

function renderStrip(props: Partial<Parameters<typeof TrendStrip>[0]> = {}) {
  const { container } = render(
    <TrendStrip trend={trendOf(VALUES)} type="EXPENSE" period="MONTH" expectedTicks={10} {...props} />,
  );
  return { container, cells: () => [...container.querySelectorAll<HTMLElement>('button[data-level]')] };
}

describe('TrendStrip — 날짜별 농도 스트립', () => {
  it('기간 전체 칸을 그리고 오지 않은 눈금은 따로 표시한다', () => {
    const { cells } = renderStrip();

    expect(cells()).toHaveLength(10);
    expect(cells().filter((cell) => cell.dataset.future === 'true')).toHaveLength(3);
    expect(cells()[7]).toHaveAccessibleName('9/8 아직 오지 않은 눈금');
  });

  // 0 은 단계가 없다. "기록 없음"은 색이 아니라 빈 칸으로 낸다
  it('기록 없는 눈금과 가장 큰 눈금을 구분해 표시한다', () => {
    const { cells } = renderStrip();

    expect(cells()[1].dataset.level).toBe('0');
    expect(cells()[6].dataset.level).toBe('5');
    expect(cells()[6].dataset.peak).toBe('true');
  });

  it('주말과 주 경계를 표시한다', () => {
    const { cells, container } = renderStrip();

    // 5일(토)·6일(일)이 주말. 주는 일요일에 시작하므로 6일(일) 앞에 주 경계 여백
    expect(cells()[4].dataset.weekend).toBe('true');
    expect(cells()[5].dataset.weekend).toBe('true');
    expect(cells()[6].dataset.weekend).toBeUndefined();
    const gaps = container.querySelectorAll('[data-week-gap]');
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toContainElement(cells()[5]);
  });

  it('칸을 누르면 그 눈금의 금액이 상세 줄에 뜬다', async () => {
    const user = userEvent.setup();
    const { cells } = renderStrip();

    await user.click(cells()[2]);

    expect(screen.getByText('−38,000원')).toBeInTheDocument();
    expect(cells()[2]).toHaveAttribute('aria-pressed', 'true');
  });

  it('기록 없는 칸과 오지 않은 칸은 금액 대신 상태를 낸다', async () => {
    const user = userEvent.setup();
    const { cells } = renderStrip();

    const detail = () => screen.getByRole('status');

    await user.click(cells()[1]);
    expect(within(detail()).getByText('기록 없음')).toBeInTheDocument();

    await user.click(cells()[9]);
    expect(within(detail()).getByText('아직 오지 않은 눈금')).toBeInTheDocument();
  });

  it('차트를 못 읽어도 같은 값을 표로 제공한다', () => {
    renderStrip();

    expect(screen.getByRole('row', { name: /9\/3/ })).toHaveTextContent('38,000원');
  });
});

describe('TrendStrip — 빈 기간', () => {
  it('눈금이 하나도 없으면 안내만 낸다', () => {
    render(<TrendStrip trend={trendOf([])} type="EXPENSE" period="MONTH" expectedTicks={30} />);

    expect(screen.getByText('이 기간에는 눈금이 없어요')).toBeInTheDocument();
  });
});
