import { useMemo, useState } from 'react';
import type { StatsPeriod, StatsTrend } from '@/features/stats/api';
import { formatWon } from '../home/dateUtils';
import { bucketLabel } from './statsPeriod';
import { levelOf, quantileEdges, toCells } from './trendScale';
import styles from './TrendStrip.module.css';

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];

export interface TrendStripProps {
  trend: StatsTrend;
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
 * 날짜별 농도 스트립 (분석 설계서 §4-14) — "언제 새고 언제 안 썼나"를 답한다.
 *
 * <p>높이를 버리고 한 줄에 눕힌 대신 농도가 값이다. 단계는 기록이 있는 눈금의
 * 분위(20·40·60·80)로 끊는다 — 기준이 기간마다 달라져 <b>기간 간 농도 비교는 성립하지
 * 않으므로</b> 범례가 각 단계의 금액 구간을 항상 함께 낸다(§11 #10). 기간 간 비교는
 * 누적 곡선(`TrendPace`)이 맡는다.
 */
export function TrendStrip({ trend, type, period, expectedTicks }: TrendStripProps) {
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

  if (recorded.length === 0) {
    return <p className={styles.empty}>이 기간에는 눈금이 없어요</p>;
  }

  const selectedCell = selected === null ? null : cells[selected];

  return (
    <div className={styles.block}>
      <p className={styles.label}>
        날짜별 {label}
        <span className={styles.hint}>칸을 누르면 그 눈금의 기록</span>
      </p>

      <div className={styles.scroll}>
        <div className={styles.row}>
          {cells.map((cell, index) => {
            const date = toDate(cell.bucketStart);
            const weekend = period !== 'DAY' && [0, 6].includes(date.getDay());
            // 일요일(주의 첫날) 앞을 띄워 한 줄 안에서도 주 리듬이 보인다. 선을 그으면 칸이 더 잘게 보인다
            const weekGap = period === 'MONTH' && date.getDay() === 0 && index !== 0;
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
