import { forwardRef, type InputHTMLAttributes } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import { Field } from './Field';
import styles from './Field.module.css';

export type FileInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'id' | 'aria-label'
> & Labelled & {
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
};

export const FileInput = forwardRef<HTMLInputElement, FileInputProps>(function FileInput(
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
      {(aria) => (
        <input
          {...rest}
          {...aria}
          ref={ref}
          type="file"
          className={cx(styles.control, className)}
        />
      )}
    </Field>
  );
});
