import { forwardRef, type HTMLAttributes } from 'react';
import { cx } from './cx';
import styles from './Amount.module.css';

export type AmountType = 'expense' | 'income';

export interface AmountProps extends HTMLAttributes<HTMLSpanElement> {
  value: number;
  type?: AmountType;
  size?: 'sm' | 'md' | 'lg';
}

const SIGN: Record<AmountType, string> = { expense: '−', income: '+' };
const WORD: Record<AmountType, string> = { expense: '지출', income: '수입' };

const formatter = new Intl.NumberFormat('ko-KR');

export const Amount = forwardRef<HTMLSpanElement, AmountProps>(function Amount(
  { value, type, size = 'md', className, ...rest },
  ref,
) {
  // 부호는 type 이 결정한다. value 의 음수 여부까지 부호로 반영하면 이중 부호가 된다
  const formatted = `${formatter.format(type ? Math.abs(value) : value)}원`;
  const visible = type ? `${SIGN[type]}${formatted}` : formatted;
  const spoken = type ? `${WORD[type]} ${formatted}` : formatted;

  return (
    <span {...rest} ref={ref} className={cx(styles.amount, styles[size], type && styles[type], className)}>
      {type ? (
        <>
          <span className="visually-hidden">{spoken}</span>
          <span aria-hidden="true">{visible}</span>
        </>
      ) : (
        formatted
      )}
    </span>
  );
});
