import type { ReactNode } from 'react';
import { cx } from './cx';
import styles from './EmptyState.module.css';

export interface EmptyStateProps {
  title: string;
  description?: string;
  /** 마스코트 등 삽화. 현재 테마를 아는 호출부가 넣는다 */
  illustration?: ReactNode;
  /** 같은 행동 버튼이 화면에 이미 있으면 넣지 않는다 (기록 설계서 §7) */
  action?: ReactNode;
  className?: string;
}

/**
 * 빈 상태. 삽화를 직접 그리지 않고 슬롯만 둔다 — 마스코트는 테마 스토어를 읽어야 하는데
 * 프리미티브가 스토어에 의존하면 "어떤 화면에도 연결하지 않는다"는 경계가 깨진다.
 */
export function EmptyState({
  title,
  description,
  illustration,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cx(styles.root, className)}>
      {illustration && <div className={styles.illustration}>{illustration}</div>}
      <p className={styles.title}>{title}</p>
      {description && <p className={styles.description}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
