import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cx } from './cx';
import styles from './Chip.module.css';

export interface ChipProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'aria-pressed'> {
  selected: boolean;
  onSelectedChange: (selected: boolean) => void;
  /** 좁은 화면 필터 줄 40px. 44px 통일 규칙의 유일한 예외 (기록 설계서 §5-7) */
  dense?: boolean;
}

/** 다중 선택 필터. 보이는 글자가 곧 이름이라 Labelled 를 받지 않는다 */
export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  { selected, onSelectedChange, dense, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={cx(styles.chip, className)}
      aria-pressed={selected}
      data-dense={dense || undefined}
      onClick={() => onSelectedChange(!selected)}
    />
  );
});
