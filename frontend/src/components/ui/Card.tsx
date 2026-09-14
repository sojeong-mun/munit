import { forwardRef, type HTMLAttributes } from 'react';
import { cx } from './cx';
import styles from './Card.module.css';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** 주요 행동·선택 강조. 2px 보더 + 하드 섀도 (기록 설계서 §8) */
  raised?: boolean;
  /** 기본 tight = --space-3. 달력처럼 자식이 여백을 직접 다루면 none */
  padding?: 'tight' | 'none';
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { raised, padding = 'tight', className, ...rest },
  ref,
) {
  return (
    <div
      {...rest}
      ref={ref}
      className={cx(styles.card, className)}
      data-raised={raised || undefined}
      data-padding={padding === 'none' ? 'none' : undefined}
    />
  );
});
