import { forwardRef, type InputHTMLAttributes } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import { Field } from './Field';
import styles from './Field.module.css';

export type InputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'aria-label'
> & Labelled & {
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, id, className, fieldClassName, ...rest },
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
      {(aria) => <input {...rest} {...aria} ref={ref} className={cx(styles.control, className)} />}
    </Field>
  );
});
