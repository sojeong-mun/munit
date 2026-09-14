import { forwardRef, type HTMLAttributes } from 'react';
import { cx } from './cx';
import styles from './Badge.module.css';

export type BadgeTone =
  | 'neutral'
  | 'expense'
  | 'income'
  | 'danger'
  | 'warning'
  | 'success'
  | 'info';

export type BadgeDirection = 'up' | 'down';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  /**
   * 증감 방향. 지출·수입 두 색의 상호 대비는 1.12 뿐이라 색만으로는 구분되지 않는다.
   * 기호와 텍스트를 함께 내는 것을 호출부가 기억하지 않아도 되게 여기서 붙인다.
   */
  direction?: BadgeDirection;
}

const MARK = { up: '▲', down: '▼' } as const;
const SPOKEN = { up: '증가', down: '감소' } as const;

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { tone = 'neutral', direction, className, children, ...rest },
  ref,
) {
  return (
    <span {...rest} ref={ref} className={cx(styles.badge, className)} data-tone={tone}>
      {direction && (
        <>
          <span aria-hidden="true" className={styles.mark}>
            {MARK[direction]}
          </span>
          <span className="visually-hidden">{SPOKEN[direction]}</span>
        </>
      )}
      {children}
    </span>
  );
});
