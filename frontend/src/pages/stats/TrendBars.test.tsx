import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { StatsTrend } from '@/features/stats/api';
import { TrendBars } from './TrendBars';

function trendOf(expenses: number[]): StatsTrend {
  return {
    bucket: 'DAY',
    from: '2026-09-01T00:00:00Z',
    to: '2026-09-04T00:00:00Z',
    points: expenses.map((expense, index) => ({
      bucketStart: `2026-09-0${index + 1}T00:00:00`,
      expense,
      income: 0,
    })),
  };
}

describe('TrendBars', () => {
  // 서버가 빈 눈금을 0 으로 채워 보낸다. 0 을 1px 막대로 그리면 "조금 썼다"로 읽힌다
  it('값이 0 인 눈금은 막대를 그리지 않는다', () => {
    const { container } = render(<TrendBars trend={trendOf([12000, 0, 48000])} type="EXPENSE" />);

    const heights = [...container.querySelectorAll<HTMLElement>('li > span')].map(
      (bar) => bar.style.height,
    );
    expect(heights).toEqual(['25%', '0px', '100%']);
  });

  it('값이 전부 0 이면 기록 없음으로 알린다', () => {
    render(<TrendBars trend={trendOf([0, 0, 0])} type="EXPENSE" />);

    expect(screen.getByText('이 기간에는 지출 기록이 없어요')).toBeInTheDocument();
  });

  it('수입 보기는 수입 값을 그린다', () => {
    const trend = trendOf([50000, 0, 0]);
    trend.points[1].income = 300000;
    render(<TrendBars trend={trend} type="INCOME" />);

    const bars = screen.getByRole('img', { name: /수입 추이/ }).querySelectorAll<HTMLElement>('li > span');
    expect(bars[0].style.height).toBe('0px');
    expect(bars[1].style.height).toBe('100%');
  });

  // 차트를 못 읽는 사용자를 위해 같은 값을 표로도 낸다 (§9)
  it('눈금별 값을 표로도 제공한다', () => {
    render(<TrendBars trend={trendOf([12000, 0, 48000])} type="EXPENSE" />);

    const row = screen.getByRole('row', { name: /9\/3/ });
    expect(row).toHaveTextContent('48,000원');
  });
});
