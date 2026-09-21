import { useId } from 'react';
import type { BreakdownItem } from '@/features/stats/api';
import { formatWon } from '../home/dateUtils';
import styles from './BreakdownBars.module.css';

const PALETTE_SIZE = 5;

export interface BreakdownBarsProps {
  items: BreakdownItem[];
  total: number;
  /** 지출·수입 중 어느 쪽 금액인지 — 금액 색과 부호가 갈린다 */
  type: 'EXPENSE' | 'INCOME';
  selectedKey: string | null;
  onSelect: (key: string) => void;
}

/**
 * 분류 그래프 (분석 설계서 §4-12) — 비중 순위 막대. 2026-09-21 시안에서 확정했다.
 * 비중 %를 픽셀 서체로 앞세워 값 자체가 그래픽이 되게 하고, 길이 비교는 그 아래 막대가 맡는다.
 *
 * <p>recharts 로 그리지 않는다. 항목 선택이 `aria-pressed` 를 가진 버튼이어야 하는데
 * recharts 의 셀은 포커스를 받지 못해 키보드로 고를 수 없다(§9). 행 전체가 버튼이라
 * 터치 표적도 행 높이로 확보된다.
 */
export function BreakdownBars({ items, total, type, selectedKey, onSelect }: BreakdownBarsProps) {
  const headingId = useId();
  const max = items.reduce((peak, item) => Math.max(peak, item.amount), 0);

  return (
    <ol className={styles.list} aria-labelledby={headingId}>
      <li className="visually-hidden" id={headingId}>
        분류별 비중 순위. 항목을 고르면 옆의 수치 카드가 바뀐다
      </li>
      {items.map((item, index) => {
        const ratio = total > 0 ? item.amount / total : 0;
        // 막대 길이는 1위 대비다. 비중(전체 대비)은 왼쪽 수치가 이미 말한다
        const width = max > 0 ? (item.amount / max) * 100 : 0;
        return (
          <li key={item.key}>
            <button
              type="button"
              className={styles.row}
              aria-pressed={item.key === selectedKey}
              onClick={() => onSelect(item.key)}
            >
              <span className={styles.ratio}>
                {(ratio * 100).toFixed(1)}
                <small>%</small>
              </span>
              <span className={styles.body}>
                <span className={styles.label}>
                  {item.label}
                  {item.deleted && <span className={styles.deleted}>(삭제됨)</span>}
                </span>
                <span className={styles.track}>
                  <span
                    className={styles.bar}
                    style={{
                      width: `${width}%`,
                      // 5색이 순환한다. 순환 구간에서 색은 구분 수단이 아니고 라벨·수치가 맡는다
                      background: `var(--chart-${(index % PALETTE_SIZE) + 1})`,
                    }}
                  />
                </span>
              </span>
              <span className={styles.amount} data-type={type === 'EXPENSE' ? 'expense' : 'income'}>
                {type === 'EXPENSE' ? '−' : '+'}
                {formatWon(item.amount)}
              </span>
              <span className="visually-hidden">{item.count}건</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
