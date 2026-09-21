import { useMemo, useState } from 'react';
import type { StatsPeriod, StatsTrend } from '@/features/stats/api';
import { formatWon } from '../home/dateUtils';
import { bucketLabel } from './statsPeriod';
import { cumulative, levelOf, quantileEdges, toCells } from './trendScale';
import styles from './TrendPanel.module.css';

const CHART = { width: 440, height: 170, padX: 26, padTop: 18, padBottom: 22 };
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];

export interface TrendPanelProps {
  trend: StatsTrend;
  /** 지난 기간 같은 눈금. 없으면 누적 곡선만 그리고 점선을 생략한다 */
  previous?: StatsTrend;
  type: 'EXPENSE' | 'INCOME';
  period: StatsPeriod;
  /** 기간 전체의 눈금 수. 서버가 오늘까지만 보내도 남은 칸을 그린다 */
  expectedTicks: number;
}

function toDate(bucketStart: string): Date {
  const [datePart, timePart = '00:00:00'] = bucketStart.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  return new Date(year, month - 1, day, hour, minute);
}

/**
 * 날짜별 추이 (분석 설계서 §4-14) — 누적 곡선과 농도 스트립을 세로로 이은 합본.
 * 2026-09-21 시안에서 확정했다.
 *
 * <p>위층은 "지난 기간보다 빨리 쓰고 있나", 아래층은 "언제 새고 언제 안 썼나"를 답한다.
 * 가로축이 같은 기간이라 곡선이 가팔라진 구간 아래에 진한 칸이 몰리는 식으로 서로를 설명한다.
 *
 * <p>선은 누적에만 쓴다. 일별 금액은 이산값이라 점 사이를 이으면 없는 값을 지어내고,
 * 기록이 없는 날과 0원 쓴 날이 같은 모양으로 바닥에 붙는다.
 */
export function TrendPanel({ trend, previous, type, period, expectedTicks }: TrendPanelProps) {
  const [selected, setSelected] = useState<number | null>(null);

  const cells = useMemo(() => toCells(trend, type, expectedTicks), [trend, type, expectedTicks]);
  const recorded = useMemo(() => cells.filter((cell) => !cell.future), [cells]);
  const edges = useMemo(() => quantileEdges(recorded.map((cell) => cell.value)), [recorded]);
  const label = type === 'EXPENSE' ? '지출' : '수입';

  const peakIndex = recorded.reduce(
    (peak, cell, index) => (cell.value > (recorded[peak]?.value ?? -1) ? index : peak),
    -1,
  );
  const hasRecord = peakIndex >= 0 && recorded[peakIndex].value > 0;

  const line = useMemo(() => {
    const now = cumulative(recorded.map((cell) => cell.value));
    const before = previous
      ? cumulative(toCells(previous, type, expectedTicks).map((cell) => cell.value))
      : [];
    const max = Math.max(now[now.length - 1] ?? 0, before[before.length - 1] ?? 0, 1);
    const plotH = CHART.height - CHART.padTop - CHART.padBottom;
    const span = Math.max(1, expectedTicks - 1);
    const step = (CHART.width - CHART.padX * 2) / span;
    const x = (index: number) => CHART.padX + index * step;
    const y = (value: number) => CHART.padTop + plotH - (value / max) * plotH;
    const points = (list: number[]) => list.map((value, index) => `${x(index)},${y(value)}`).join(' ');
    const lastIndex = now.length - 1;
    return {
      max,
      plotH,
      now,
      before,
      x,
      y,
      nowPoints: points(now),
      beforePoints: points(before),
      lastIndex,
      diff: lastIndex >= 0 ? now[lastIndex] - (before[lastIndex] ?? 0) : 0,
    };
  }, [recorded, previous, type, expectedTicks]);

  if (recorded.length === 0) {
    return <p className={styles.empty}>이 기간에는 눈금이 없어요</p>;
  }

  const baseY = CHART.padTop + line.plotH;
  const selectedCell = selected === null ? null : cells[selected];

  return (
    <div className={styles.panel}>
      <p className={styles.layerLabel}>
        누적 {label}
        {previous && <span className={styles.layerHint}>점선은 지난 기간 같은 시점</span>}
      </p>

      <svg
        className={styles.chart}
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={`누적 ${label} ${formatWon(line.now[line.lastIndex] ?? 0)}원${
          previous ? `, 지난 기간 같은 시점보다 ${line.diff >= 0 ? '많음' : '적음'}` : ''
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
        {line.lastIndex >= 0 && (
          <>
            <circle cx={line.x(line.lastIndex)} cy={line.y(line.now[line.lastIndex])} r={3.5} className={styles.head} />
            {previous && (
              <text
                x={line.x(line.lastIndex) - 6}
                y={line.y(line.now[line.lastIndex]) - 8}
                className={line.diff >= 0 ? styles.diffUp : styles.diffDown}
              >
                {line.diff >= 0 ? '+' : '−'}
                {formatWon(Math.abs(line.diff))}
              </text>
            )}
          </>
        )}
      </svg>

      <hr className={styles.divider} />

      <p className={styles.layerLabel}>
        날짜별 {label}
        <span className={styles.layerHint}>칸을 누르면 그 눈금의 기록</span>
      </p>

      <div className={styles.scroll}>
        <div className={styles.row}>
          {cells.map((cell, index) => {
            const date = toDate(cell.bucketStart);
            const weekend = period !== 'DAY' && [0, 6].includes(date.getDay());
            // 월요일 앞을 띄워 한 줄 안에서도 주 리듬이 보인다. 선을 그으면 칸이 더 잘게 보인다
            const weekGap = period === 'MONTH' && date.getDay() === 1 && index !== 0;
            const tick = bucketLabel(cell.bucketStart, trend.bucket);
            const text = cell.future
              ? '아직 오지 않은 눈금'
              : cell.value === 0
                ? '기록 없음'
                : `${formatWon(cell.value)}원`;
            return (
              <span key={cell.bucketStart} className={styles.slot} data-week-gap={weekGap || undefined}>
                <button
                  type="button"
                  className={styles.cell}
                  data-level={cell.future ? 0 : levelOf(cell.value, edges)}
                  data-weekend={weekend || undefined}
                  data-future={cell.future || undefined}
                  data-peak={(!cell.future && hasRecord && index === peakIndex) || undefined}
                  aria-pressed={selected === index}
                  aria-label={`${tick} ${text}`}
                  onClick={() => setSelected(index)}
                />
              </span>
            );
          })}
        </div>
      </div>

      <p className={styles.detail} role="status">
        {selectedCell ? (
          <>
            <span className={styles.detailLabel}>
              {bucketLabel(selectedCell.bucketStart, trend.bucket)}
              {period !== 'DAY' && ` (${WEEKDAY[toDate(selectedCell.bucketStart).getDay()]})`}
            </span>
            {selectedCell.future ? (
              <span className={styles.hint}>아직 오지 않은 눈금</span>
            ) : selectedCell.value === 0 ? (
              <span className={styles.hint}>기록 없음</span>
            ) : (
              <b className={styles.detailValue} data-type={type === 'EXPENSE' ? 'expense' : 'income'}>
                {type === 'EXPENSE' ? '−' : '+'}
                {formatWon(selectedCell.value)}원
              </b>
            )}
          </>
        ) : (
          <span className={styles.hint}>칸을 누르면 그 눈금의 기록이 여기 나와요</span>
        )}
      </p>

      <div className={styles.legend}>
        {[1, 2, 3, 4, 5].map((level) => (
          <span key={level} className={styles.legendItem}>
            <i data-level={level} />
            {level === 5 ? `${formatWon(edges[3])}원~` : `~${formatWon(edges[level - 1])}원`}
          </span>
        ))}
        <span className={styles.legendItem}>
          <i data-level={0} />
          기록 없음
        </span>
        {cells.some((cell) => cell.future) && (
          <span className={styles.legendItem}>
            <i data-future="true" />
            아직 오지 않은 눈금
          </span>
        )}
      </div>

      <table className="visually-hidden">
        <caption>{label} 눈금별 값</caption>
        <tbody>
          {cells.map((cell) => (
            <tr key={cell.bucketStart}>
              <th scope="row">{bucketLabel(cell.bucketStart, trend.bucket)}</th>
              <td>{cell.future ? '아직 오지 않은 눈금' : `${formatWon(cell.value)}원`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
