import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import styles from './Fab.module.css';

export type FabProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> &
  Labelled & { children: ReactNode };

export const Fab = forwardRef<HTMLButtonElement, FabProps>(function Fab(props, ref) {
  const { label, type = 'button', className, children, ...rest } = props;

  return (
    <button {...rest} ref={ref} type={type} className={cx(styles.fab, className)}>
      {children}
      {label !== undefined && <span className="visually-hidden">{label}</span>}
    </button>
  );
});
