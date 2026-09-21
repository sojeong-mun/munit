import { useMemo } from 'react';
import type { StatsTrend } from '@/features/stats/api';
import { formatWon } from '../home/dateUtils';
import { cumulative, toCells } from './trendScale';
import styles from './TrendPace.module.css';

const CHART = { width: 440, height: 170, padX: 26, padTop: 18, padBottom: 22 };

export interface TrendPaceProps {
  trend: StatsTrend;
  /** 지난 기간 같은 눈금. 없으면 실선만 그리고 점선·격차를 생략한다 */
  previous?: StatsTrend;
  type: 'EXPENSE' | 'INCOME';
  /** 기간 전체의 눈금 수. 가로축을 기간 길이에 고정해 진행 중에도 폭이 안 변한다 */
  expectedTicks: number;
}

/**
 * 누적 지출 곡선 (분석 설계서 §4-14) — "지난 기간보다 빨리 쓰고 있나"를 답한다.
 *
 * <p>선은 누적에만 쓴다. 누적은 단조증가하는 연속량이라 점 사이를 이어도 없는 값을
 * 지어내지 않는다. 일별 금액을 선으로 이으면 기록 없는 날과 0원 쓴 날이 같은 모양으로
 * 바닥에 붙고 그 사이를 선이 메운다 — 날짜별 세기는 농도 스트립이 맡는다.
 */
export function TrendPace({ trend, previous, type, expectedTicks }: TrendPaceProps) {
  const label = type === 'EXPENSE' ? '지출' : '수입';

  const line = useMemo(() => {
    const recorded = toCells(trend, type, expectedTicks).filter((cell) => !cell.future);
    const now = cumulative(recorded.map((cell) => cell.value));
    // 지난 기간이 더 길면(9월 30일 vs 8월 31일) 넘는 눈금을 자른다. 그대로 두면 점선이 가로축
    // 끝을 넘어 그려지고, 그려지지도 않는 날의 누적이 세로축 최대값을 정한다
    const before = previous
      ? cumulative(
          toCells(previous, type, expectedTicks)
            .slice(0, expectedTicks)
            .map((cell) => cell.value),
        )
      : [];
    const max = Math.max(now[now.length - 1] ?? 0, before[before.length - 1] ?? 0, 1);
    const plotH = CHART.height - CHART.padTop - CHART.padBottom;
    const step = (CHART.width - CHART.padX * 2) / Math.max(1, expectedTicks - 1);
    const x = (index: number) => CHART.padX + index * step;
    const y = (value: number) => CHART.padTop + plotH - (value / max) * plotH;
    const points = (list: number[]) => list.map((value, index) => `${x(index)},${y(value)}`).join(' ');
    const lastIndex = now.length - 1;
    return {
      max,
      plotH,
      now,
      x,
      y,
      nowPoints: points(now),
      beforePoints: points(before),
      lastIndex,
      diff: lastIndex >= 0 ? now[lastIndex] - (before[lastIndex] ?? 0) : 0,
      empty: recorded.length === 0,
    };
  }, [trend, previous, type, expectedTicks]);

  if (line.empty) {
    return <p className={styles.empty}>이 기간에는 눈금이 없어요</p>;
  }

  const baseY = CHART.padTop + line.plotH;
  const total = line.now[line.lastIndex] ?? 0;

  return (
    <div className={styles.block}>
      <p className={styles.label}>
        누적 {label}
        {previous && <span className={styles.hint}>점선은 지난 기간 같은 시점</span>}
      </p>

      <svg
        className={styles.chart}
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={`누적 ${label} ${formatWon(total)}원${
          previous
            ? `, 지난 기간 같은 시점보다 ${formatWon(Math.abs(line.diff))}원 ${line.diff >= 0 ? '많음' : '적음'}`
            : ''
        }`}
      >
        <line x1={CHART.padX} y1={baseY} x2={CHART.width - CHART.padX} y2={baseY} className={styles.axis} />
        <text x={CHART.padX} y={CHART.padTop - 5} className={styles.axisText}>
          {formatWon(line.max)}원
        </text>
        {previous && line.beforePoints && (
          <polyline points={line.beforePoints} className={styles.before} />
        )}
        <polyline points={line.nowPoints} className={styles.now} />
        <circle cx={line.x(line.lastIndex)} cy={line.y(total)} r={3.5} className={styles.head} />
        {previous && (
          <text
            x={line.x(line.lastIndex) - 6}
            y={line.y(total) - 8}
            className={line.diff >= 0 ? styles.diffUp : styles.diffDown}
          >
            {line.diff >= 0 ? '+' : '−'}
            {formatWon(Math.abs(line.diff))}
          </text>
        )}
      </svg>

      <p className={styles.total}>
        지금까지 <b>{formatWon(total)}원</b>
      </p>
    </div>
  );
}
