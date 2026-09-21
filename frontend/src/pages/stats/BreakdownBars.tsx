import { useId } from 'react';
import type { BreakdownItem } from '@/features/stats/api';
import { formatWon } from '../home/dateUtils';
import styles from './BreakdownBars.module.css';

const MAX_BARS = 5;

export interface BreakdownBarsProps {
  items: BreakdownItem[];
  total: number;
  selectedKey: string | null;
  onSelect: (key: string) => void;
}

/**
 * 분류 그래프 (분석 설계서 §4-12) — 가로 막대. 2026-09-21 시안에서 도넛·타일·버블을
 * 제치고 확정했다. 길이 비교가 정확하고 라벨이 항목 옆에 붙어 차트 5색의 상호 대비 1.0
 * 문제를 피한다.
 *
 * <p>막대를 recharts 로 그리지 않는다. 조각 선택이 `aria-pressed` 를 가진 버튼이어야 하는데
 * recharts 의 셀은 포커스를 받지 못해 키보드로 고를 수 없다(§9). 대신 행 전체가 버튼이고
 * 막대는 그 안의 장식이라 터치 표적 44px 도 행 높이로 확보된다.
 */
export function BreakdownBars({ items, total, selectedKey, onSelect }: BreakdownBarsProps) {
  const headingId = useId();
  const max = items.reduce((peak, item) => Math.max(peak, item.amount), 0);

  // 설명을 목록 안 <li> 로 두면 스크린리더가 항목 수를 하나 더 세고 설명을 첫 항목으로 읽는다
  return (
    <>
      <p className="visually-hidden" id={headingId}>
        분류별 합계 막대. 항목을 고르면 선택 항목 수치가 바뀐다
      </p>
      <ul className={styles.list} aria-labelledby={headingId}>
        {items.map((item, index) => {
          const ratio = total > 0 ? item.amount / total : 0;
          const width = max > 0 ? (item.amount / max) * 100 : 0;
          return (
            <li key={item.key}>
              <button
                type="button"
                className={styles.row}
                aria-pressed={item.key === selectedKey}
                onClick={() => onSelect(item.key)}
              >
                <span className={styles.label}>
                  {item.label}
                  {item.deleted && <span className={styles.deleted}>(삭제됨)</span>}
                </span>
                <span className={styles.track}>
                  <span
                    className={styles.bar}
                    style={{
                      width: `${width}%`,
                      // 5색이 순환한다. 순환 구간에서 색은 구분 수단이 아니고 라벨이 맡는다 (§4-12)
                      background: `var(--chart-${(index % MAX_BARS) + 1})`,
                    }}
                  />
                </span>
                <span className={styles.ratio}>{(ratio * 100).toFixed(1)}%</span>
                <span className="visually-hidden">
                  {formatWon(item.amount)}원, {item.count}건
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
