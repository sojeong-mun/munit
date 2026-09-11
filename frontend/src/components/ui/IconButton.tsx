import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import type { ButtonSize, ButtonVariant } from './Button';
import styles from './Button.module.css';

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> &
  Labelled & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    children: ReactNode;
  };

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  props,
  ref,
) {
  const {
    label,
    variant = 'ghost',
    size = 'md',
    type = 'button',
    className,
    children,
    ...rest
  } = props;

  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={cx(styles.button, styles[variant], styles[size], styles.iconOnly, className)}
    >
      {children}
      {label !== undefined && <span className="visually-hidden">{label}</span>}
    </button>
  );
});
