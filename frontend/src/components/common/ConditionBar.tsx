import { useId, useState, type ReactNode } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useMediaQuery } from '@/lib/useMediaQuery';
import styles from './ConditionBar.module.css';

/** 기록·분석 설계서 §5 의 모바일 구간(~760px) */
export const CONDITION_BAR_NARROW = '(max-width: 760px)';

export interface ConditionBarProps {
  /** 기간 이동. 좁은 화면에서도 첫 줄에 남는다 */
  period: (dense: boolean) => ReactNode;
  /** 좁은 화면에서 `필터 n` 아래로 접히는 조건들 */
  filters: (dense: boolean) => ReactNode;
  /** 보기 전환. 줄 맨 오른쪽에 붙는다 */
  view: (dense: boolean) => ReactNode;
  /** 걸린 조건 수. `필터 n` 의 n */
  filterCount: number;
}

/**
 * R1·A1 공통 조건 줄 (기록 설계서 §5-6, 분석 설계서 §5).
 * 넓은 화면은 모든 조건을 한 줄에 늘어놓고, 좁은 화면은 기간 이동 · `필터 n` · 보기 전환만 한 줄에 두고
 * 나머지를 그 아래로 펼친다. 바텀시트가 아니라 제자리 펼침이다 — 칩은 누르는 즉시 목록에 반영되므로
 * 결과를 가리지 않아야 바뀐 효과가 보인다(2026-09-22 결정).
 */
export function ConditionBar({ period, filters, view, filterCount }: ConditionBarProps) {
  const narrow = useMediaQuery(CONDITION_BAR_NARROW);
  const [open, setOpen] = useState(false);
  const panelId = useId();

  if (!narrow) {
    return (
      <div className={styles.bar}>
        {period(false)}
        {filters(false)}
        <div className={styles.view}>{view(false)}</div>
      </div>
    );
  }

  return (
    <div className={styles.stack}>
      <div className={styles.row}>
        {period(true)}
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
        >
          <SlidersHorizontal size={16} aria-hidden />
          필터 {filterCount}
        </button>
        <div className={styles.view}>{view(true)}</div>
      </div>
      {/* 닫혀 있을 때 칩이 Tab 순서에 남지 않도록 hidden 으로 숨긴다 */}
      <div id={panelId} className={styles.panel} role="group" aria-label="필터" hidden={!open}>
        {filters(true)}
      </div>
    </div>
  );
}
