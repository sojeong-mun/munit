import { forwardRef, useId, type FieldsetHTMLAttributes } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import styles from './RadioGroup.module.css';

export interface RadioOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export type RadioGroupProps = Omit<
  FieldsetHTMLAttributes<HTMLFieldSetElement>,
  'onChange' | 'aria-label'
> & Labelled & {
  name: string;
  options: RadioOption[];
  value: string;
  onValueChange: (value: string) => void;
  error?: string;
  className?: string;
};

export const RadioGroup = forwardRef<HTMLFieldSetElement, RadioGroupProps>(function RadioGroup({
  label,
  name,
  options,
  value,
  onValueChange,
  error,
  className,
  ...rest
}, ref) {
  const generatedId = useId();
  const errorId = `${generatedId}-error`;

  return (
    <fieldset
      {...rest}
      ref={ref}
      className={cx(styles.group, className)}
      aria-describedby={cx(rest['aria-describedby'], error && errorId) || undefined}
      aria-invalid={error ? true : rest['aria-invalid']}
    >
      {label !== undefined && <legend className={styles.legend}>{label}</legend>}

      <div className={styles.options}>
        {options.map((option) => (
          <label key={option.value} className={styles.option}>
            <input
              className={styles.radio}
              type="radio"
              name={name}
              form={rest.form}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              onChange={() => onValueChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>

      {error && (
        <p className={styles.error} id={errorId} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
});
