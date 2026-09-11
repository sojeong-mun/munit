import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import { Field } from './Field';
import styles from './AmountInput.module.css';

/** 원 단위 정수. 12자리면 999,999,999,999 원까지 담는다 */
const MAX_DIGITS = 12;

const formatter = new Intl.NumberFormat('ko-KR');

export type AmountInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode' | 'id' | 'aria-label'
> & Labelled & {
  value: number;
  onValueChange: (value: number) => void;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
};

export const AmountInput = forwardRef<HTMLInputElement, AmountInputProps>(function AmountInput(
  { label, value, onValueChange, hint, error, id, className, fieldClassName, ...rest },
  ref,
) {
  const unitId = useId();

  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      id={id}
      extraDescribedBy={cx(rest['aria-describedby'], unitId)}
      aria-invalid={rest['aria-invalid']}
      className={fieldClassName}
    >
      {(aria) => (
        <div
          className={cx(styles.control, className)}
          data-invalid={aria['aria-invalid']}
          data-disabled={rest.disabled || undefined}
        >
          <input
            {...rest}
            {...aria}
            ref={ref}
            className={styles.input}
            type="text"
            inputMode="numeric"
            autoComplete={rest.autoComplete ?? 'off'}
            // 0 을 표시하면 사용자가 지우고 입력해야 한다
            value={value === 0 ? '' : formatter.format(value)}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, '').slice(0, MAX_DIGITS);
              onValueChange(digits === '' ? 0 : Number(digits));
            }}
          />
          <span className={styles.unit} id={unitId}>
            원
          </span>
        </div>
      )}
    </Field>
  );
});
