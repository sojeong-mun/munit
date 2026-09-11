import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import { Field } from './Field';
import styles from './Field.module.css';

export type TextareaProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'id' | 'aria-label'
> & Labelled & {
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, id, className, fieldClassName, rows = 3, ...rest },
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
        <textarea
          {...rest}
          {...aria}
          ref={ref}
          rows={rows}
          className={cx(styles.control, className)}
        />
      )}
    </Field>
  );
});
