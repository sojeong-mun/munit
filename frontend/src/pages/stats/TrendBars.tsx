import type { StatsTrend } from '@/features/stats/api';
import { formatWon } from '../home/dateUtils';
import { bucketLabel } from './statsPeriod';
import styles from './TrendBars.module.css';

export interface TrendBarsProps {
  trend: StatsTrend;
  /** 지출·수입 중 어느 쪽을 그릴지. 조건 줄의 유형 필터를 따른다 */
  type: 'EXPENSE' | 'INCOME';
}

/**
 * 날짜별 추이 (분석 설계서 §4-14) — 막대. 2026-09-21 시안에서 라인을 제치고 확정했다.
 * 하루치 합계는 이산값이고, 라인은 기록이 없는 날과 0원을 쓴 날을 선으로 이어
 * "쓰다가 줄였다"처럼 읽히게 만든다.
 *
 * <p>값이 0 인 눈금은 막대를 그리지 않는다 — 서버가 빈 눈금을 0 으로 채워 보내므로
 * (`/api/stats/trend`) 0 을 1px 막대로 그리면 "조금 썼다"로 오독된다.
 */
export function TrendBars({ trend, type }: TrendBarsProps) {
  const values = trend.points.map((point) => (type === 'EXPENSE' ? point.expense : point.income));
  const max = values.reduce((peak, value) => Math.max(peak, value), 0);
  const label = type === 'EXPENSE' ? '지출' : '수입';

  if (max === 0) {
    return <p className={styles.empty}>이 기간에는 {label} 기록이 없어요</p>;
  }

  return (
    <div className={styles.chart} role="img" aria-label={`기간 내 ${label} 추이, 최대 ${formatWon(max)}원`}>
      <ol className={styles.bars}>
        {trend.points.map((point, index) => {
          const value = values[index];
          const tick = bucketLabel(point.bucketStart, trend.bucket);
          return (
            <li key={point.bucketStart} className={styles.slot}>
              <span
                className={styles.bar}
                data-type={type === 'EXPENSE' ? 'expense' : 'income'}
                style={{ height: value === 0 ? 0 : `${Math.max(2, (value / max) * 100)}%` }}
                title={`${tick} ${formatWon(value)}원`}
              />
            </li>
          );
        })}
      </ol>
      <div className={styles.axis}>
        <span>{bucketLabel(trend.points[0].bucketStart, trend.bucket)}</span>
        <span>{bucketLabel(trend.points[trend.points.length - 1].bucketStart, trend.bucket)}</span>
      </div>
      <table className="visually-hidden">
        <caption>{label} 추이 값</caption>
        <tbody>
          {trend.points.map((point, index) => (
            <tr key={point.bucketStart}>
              <th scope="row">{bucketLabel(point.bucketStart, trend.bucket)}</th>
              <td>{formatWon(values[index])}원</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
