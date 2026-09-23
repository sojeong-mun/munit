import { forwardRef, type HTMLAttributes, type ReactElement, type Ref } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import styles from './SegmentedControl.module.css';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export type SegmentedControlProps<T extends string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  'onChange' | 'role' | 'aria-label'
> &
  Labelled & {
    options: readonly SegmentedOption<T>[];
    /**
     * NoInfer 로 T 를 options 에서만 추론시킨다. 없으면 value 도 추론에 참여해
     * options 에 없는 값을 줘도 T 가 넓어지며 통과한다
     */
    value: NoInfer<T>;
    onValueChange: (value: NoInfer<T>) => void;
    /** 좁은 화면 필터 줄 40px (기록 설계서 §5-7) */
    dense?: boolean;
    disabled?: boolean;
  };

/**
 * 보기 전환처럼 화면을 재조회하는 필터. tablist 가 아니라 group + aria-pressed 를 쓴다
 * (기록 설계서 §12). 같은 자리의 패널을 바꾸는 것은 Tabs 다.
 */
function SegmentedControlInner<T extends string>(
  { label, options, value, onValueChange, dense, disabled, className, ...rest }: SegmentedControlProps<T>,
  ref: Ref<HTMLDivElement>,
) {
  return (
    <div
      {...rest}
      ref={ref}
      role="group"
      aria-label={label ?? rest['aria-label']}
      className={cx(styles.group, className)}
      data-dense={dense || undefined}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.segment}
          aria-pressed={option.value === value}
          disabled={disabled}
          onClick={() => onValueChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export const SegmentedControl = forwardRef(SegmentedControlInner) as <T extends string>(
  props: SegmentedControlProps<T> & { ref?: Ref<HTMLDivElement> },
) => ReactElement;
