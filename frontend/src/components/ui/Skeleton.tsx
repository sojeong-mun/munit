import { cx } from './cx';
import styles from './Skeleton.module.css';

export interface SkeletonProps {
  /** 쌓을 블록 수. 목록 자리표시는 3~5 (기록 설계서 §9) */
  lines?: number;
  variant?: 'block' | 'text';
  /** 낭독기에 읽히는 문구. 영역마다 무엇을 기다리는지 밝힌다 */
  label?: string;
  height?: string;
  className?: string;
}

/** 셔머 블록은 장식이라 낭독기에서 숨기고, 알림은 감싸는 status 가 맡는다 */
export function Skeleton({
  lines = 1,
  variant = 'block',
  label = '불러오는 중',
  height,
  className,
}: SkeletonProps) {
  return (
    <div role="status" className={cx(styles.root, className)}>
      <span className="visually-hidden">{label}</span>
      {Array.from({ length: lines }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={styles.block}
          data-variant={variant}
          style={height ? { height } : undefined}
        />
      ))}
    </div>
  );
}
