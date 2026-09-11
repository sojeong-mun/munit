import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import styles from './Switch.module.css';

export type SwitchProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'checked' | 'defaultChecked' | 'onChange' | 'id' | 'aria-label'
> & Labelled & {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  description?: string;
  id?: string;
};

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { label, checked, onCheckedChange, description, id, className, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const labelId = `${inputId}-label`;
  const descriptionId = `${inputId}-description`;

  return (
    <label className={cx(styles.row, className)} htmlFor={inputId} data-disabled={rest.disabled || undefined}>
      <span className={styles.text}>
        {label !== undefined && <span className={styles.label} id={labelId}>{label}</span>}
        {description && (
          <span className={styles.description} id={descriptionId}>
            {description}
          </span>
        )}
      </span>

      <input
        {...rest}
        ref={ref}
        id={inputId}
        className={styles.track}
        type="checkbox"
        role="switch"
        checked={checked}
        aria-labelledby={rest['aria-labelledby'] ?? (label ? labelId : undefined)}
        aria-describedby={cx(rest['aria-describedby'], description && descriptionId) || undefined}
        onChange={(event) => onCheckedChange(event.target.checked)}
      />
    </label>
  );
});
