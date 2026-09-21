import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { StatsTrend } from '@/features/stats/api';
import { TrendPace } from './TrendPace';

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

function renderPace(props: Partial<Parameters<typeof TrendPace>[0]> = {}) {
  const { container } = render(
    <TrendPace trend={trendOf(VALUES)} type="EXPENSE" expectedTicks={10} {...props} />,
  );
  return { container };
}

describe('TrendPace — 누적 지출 곡선', () => {
  it('지난 기간을 주면 점선과 격차를 함께 낸다', () => {
    const { container } = renderPace({ previous: trendOf([50000, 0, 0, 0, 0, 0, 0]) });

    expect(container.querySelectorAll('polyline')).toHaveLength(2);
    expect(screen.getByText(/\+67,500/)).toBeInTheDocument();
  });

  // 9월(30일) 화면에서 8월(31일)을 겹치면 31번째 점이 가로축 끝을 넘었다
  it('지난 기간이 더 길면 이번 기간 눈금 수에 맞춰 자른다', () => {
    const { container } = renderPace({
      trend: trendOf([12000, 0, 38000]),
      expectedTicks: 3,
      previous: trendOf([10000, 10000, 10000, 90000]),
    });

    const before = container.querySelectorAll('polyline')[0];
    expect(before.getAttribute('points')!.trim().split(' ')).toHaveLength(3);
    // 잘린 넷째 날(90,000)이 세로축 최대값을 정하지 않는다. 최대값은 이번 기간 누적(50,000)이다
    expect(screen.getByText('50,000원', { selector: 'text' })).toBeInTheDocument();
  });

  it('지난 기간이 없으면 실선만 그린다', () => {
    const { container } = renderPace();

    expect(container.querySelectorAll('polyline')).toHaveLength(1);
    expect(screen.queryByText(/[+−]\d/)).not.toBeInTheDocument();
  });

  // 누적은 단조증가한다. 마지막 값이 기간 합계다
  it('지금까지 쓴 누적 합계를 함께 낸다', () => {
    renderPace();

    // 세로축 최대 라벨에도 같은 값이 뜨므로 문구가 붙은 줄로 좁힌다
    expect(screen.getByText(/지금까지/)).toHaveTextContent('지금까지 117,500원');
  });

  it('눈금이 하나도 없으면 안내만 낸다', () => {
    render(<TrendPace trend={trendOf([])} type="EXPENSE" expectedTicks={30} />);

    expect(screen.getByText('이 기간에는 눈금이 없어요')).toBeInTheDocument();
  });
});
