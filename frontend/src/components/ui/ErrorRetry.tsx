import { Button } from './Button';
import { cx } from './cx';
import styles from './ErrorRetry.module.css';

export interface ErrorRetryProps {
  message: string;
  onRetry: () => void;
  retryLabel?: string;
  className?: string;
}

/** 영역마다 하나씩 쓴다. 요약과 목록은 독립적으로 재시도할 수 있어야 한다 (기록 설계서 §9) */
export function ErrorRetry({
  message,
  onRetry,
  retryLabel = '다시 시도',
  className,
}: ErrorRetryProps) {
  return (
    <div role="alert" className={cx(styles.root, className)}>
      <p className={styles.message}>{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  );
}
