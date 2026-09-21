import { useId } from 'react';
import { useMediaQuery } from '@/lib/useMediaQuery';
import type { BreakdownItem } from '@/features/stats/api';
import { formatWon } from '../home/dateUtils';
import styles from './BreakdownTiles.module.css';

const PALETTE_SIZE = 5;
/** 좁은 화면에서 12칸을 유지하면 작은 타일이 한 글자도 못 담는다 */
const COLUMNS = { wide: 12, narrow: 6 } as const;

/**
 * 비중을 그리드 칸 수로 바꾼다. 작은 항목도 이름이 들어갈 만큼(전체의 1/4)은 준다 —
 * 면적이 값에 정확히 비례하지 않는 구간이 생기지만, 이름을 못 읽는 타일보다는 낫다.
 * 정확한 비교는 막대 표현이 맡는다.
 */
export function tileSpan(ratio: number, columns: number): number {
  const minimum = Math.max(2, Math.round(columns / 4));
  return Math.min(columns, Math.max(minimum, Math.round(ratio * columns)));
}

export interface BreakdownTilesProps {
  items: BreakdownItem[];
  total: number;
  selectedKey: string | null;
  onSelect: (key: string) => void;
}

/**
 * 분류 그래프 — 카테고리 타일 (분석 설계서 §4-12). 막대와 함께 확정된 두 표현 중
 * "전체 그림" 쪽이다. 면적이 비중이라 무엇이 이 기간을 채웠는지가 한 덩어리로 읽힌다.
 *
 * <p>글자는 `--content-on-fill`(테마 배경색) 고정이다. 차트 5색 위에서 5테마 전부 AA 를
 * 넘는 것을 `tokens.test.ts` 가 지킨다 — 면 위 글자라 색을 바꾸면 그 보장이 깨진다.
 */
export function BreakdownTiles({ items, total, selectedKey, onSelect }: BreakdownTilesProps) {
  const headingId = useId();
  const narrow = useMediaQuery('(max-width: 520px)');
  const columns = narrow ? COLUMNS.narrow : COLUMNS.wide;

  return (
    <div
      className={styles.grid}
      role="group"
      aria-labelledby={headingId}
      style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
    >
      <p className="visually-hidden" id={headingId}>
        분류별 비중 타일. 넓을수록 비중이 크다. 항목을 고르면 옆의 수치 카드가 바뀐다
      </p>
      {items.map((item, index) => {
        const ratio = total > 0 ? item.amount / total : 0;
        return (
          <button
            key={item.key}
            type="button"
            className={styles.tile}
            aria-pressed={item.key === selectedKey}
            style={{
              gridColumn: `span ${tileSpan(ratio, columns)}`,
              // 5색이 순환한다. 순환 구간에서 색은 구분 수단이 아니고 타일 안 이름이 맡는다
              background: `var(--chart-${(index % PALETTE_SIZE) + 1})`,
            }}
            onClick={() => onSelect(item.key)}
          >
            <span className={styles.name}>
              {item.label}
              {item.deleted && <span className={styles.deleted}>(삭제됨)</span>}
            </span>
            <span className={styles.ratio}>{(ratio * 100).toFixed(1)}%</span>
            <span className="visually-hidden">
              {formatWon(item.amount)}원, {item.count}건
            </span>
          </button>
        );
      })}
    </div>
  );
}
