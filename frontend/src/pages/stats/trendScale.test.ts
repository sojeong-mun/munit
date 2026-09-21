import { describe, expect, it } from 'vitest';
import type { StatsTrend } from '@/features/stats/api';
import { cumulative, levelOf, quantileEdges, tickCount, toCells } from './trendScale';

function trendOf(values: number[], bucket: 'HOUR' | 'DAY' = 'DAY'): StatsTrend {
  return {
    bucket,
    from: '2026-09-01T00:00:00Z',
    to: '2026-09-30T00:00:00Z',
    points: values.map((expense, index) => ({
      bucketStart:
        bucket === 'DAY'
          ? `2026-09-${String(index + 1).padStart(2, '0')}T00:00:00`
          : `2026-09-21T${String(index).padStart(2, '0')}:00:00`,
      expense,
      income: expense * 2,
    })),
  };
}

describe('tickCount', () => {
  it('기간 단위별 눈금 수를 낸다', () => {
    expect(tickCount('DAY', '2026-09-21')).toBe(24);
    expect(tickCount('WEEK', '2026-09-21')).toBe(7);
    expect(tickCount('MONTH', '2026-09-21')).toBe(30);
    expect(tickCount('MONTH', '2026-02-10')).toBe(28);
  });
});

describe('toCells', () => {
  // 서버는 to 를 현재 시각으로 자른다(#8). 그대로 그리면 남은 날이 "0원 쓴 날"과 뒤섞인다
  it('서버가 오늘까지만 보내면 남은 눈금을 아직 오지 않은 칸으로 채운다', () => {
    const cells = toCells(trendOf([12000, 0, 38000]), 'EXPENSE', 5);

    expect(cells).toHaveLength(5);
    expect(cells.slice(0, 3).every((cell) => !cell.future)).toBe(true);
    expect(cells.slice(3).every((cell) => cell.future && cell.value === 0)).toBe(true);
    expect(cells[3].bucketStart).toBe('2026-09-04T00:00:00');
    expect(cells[4].bucketStart).toBe('2026-09-05T00:00:00');
  });

  it('시간 눈금은 한 시간씩 채운다', () => {
    const cells = toCells(trendOf([1000, 2000], 'HOUR'), 'EXPENSE', 4);

    expect(cells[2].bucketStart).toBe('2026-09-21T02:00:00');
    expect(cells[3].bucketStart).toBe('2026-09-21T03:00:00');
  });

  it('수입 보기는 수입 값을 읽는다', () => {
    const cells = toCells(trendOf([12000]), 'INCOME', 1);

    expect(cells[0].value).toBe(24000);
  });

  it('눈금이 이미 기간을 채웠으면 그대로 둔다', () => {
    expect(toCells(trendOf([1, 2, 3]), 'EXPENSE', 3)).toHaveLength(3);
    expect(toCells(trendOf([]), 'EXPENSE', 30)).toHaveLength(0);
  });
});

describe('quantileEdges / levelOf', () => {
  // 최대값 5등분이면 큰 하루 하나가 나머지를 전부 1단계로 뭉갠다
  it('기록이 있는 눈금만으로 분위를 끊는다', () => {
    const values = [0, 1000, 2000, 3000, 4000, 5000, 0, 100000];

    expect(quantileEdges(values)).toEqual([2000, 3000, 4000, 5000]);
  });

  // 80 분위가 최대값이 되면 가장 진한 5단계를 아무도 못 쓴다
  it('최대값은 언제나 마지막 경계를 넘는다', () => {
    const values = [5500, 12000, 38000, 62000];
    const edges = quantileEdges(values);

    expect(levelOf(Math.max(...values), edges)).toBe(5);
  });

  it('0 은 단계가 없고, 경계 값은 아래 단계에 남는다', () => {
    const edges = [2000, 3000, 4000, 5000];

    expect(levelOf(0, edges)).toBe(0);
    expect(levelOf(2000, edges)).toBe(1);
    expect(levelOf(2001, edges)).toBe(2);
    expect(levelOf(100000, edges)).toBe(5);
  });

  it('기록이 하나도 없으면 경계가 전부 0 이다', () => {
    expect(quantileEdges([0, 0])).toEqual([0, 0, 0, 0]);
  });
});

describe('cumulative', () => {
  it('앞 값을 더해 간다', () => {
    expect(cumulative([10, 0, 5])).toEqual([10, 10, 15]);
    expect(cumulative([])).toEqual([]);
  });
});
