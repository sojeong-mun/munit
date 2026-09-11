import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import { Field } from './Field';
import styles from './Field.module.css';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export type SelectProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'id' | 'aria-label'
> & Labelled & {
  options: SelectOption[];
  placeholder?: string;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
};

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, options, placeholder, hint, error, id, className, fieldClassName, ...rest },
  ref,
) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      id={id}
      className={fieldClassName}
      extraDescribedBy={rest['aria-describedby']}
      aria-invalid={rest['aria-invalid']}
    >
      {(aria) => (
        <select {...rest} {...aria} ref={ref} className={cx(styles.control, className)}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
});
