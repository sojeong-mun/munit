import { useId, type AriaAttributes, type ReactNode } from 'react';
import { cx } from './cx';
import styles from './Field.module.css';

export interface FieldAria {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': AriaAttributes['aria-invalid'];
}

export interface FieldProps {
  label?: string;
  hint?: string;
  error?: string;
  id?: string;
  /** 컨트롤에 추가로 연결할 설명 요소의 id. AmountInput 의 단위 표기('원')처럼
      Field 가 알 수 없는 설명이 있을 때 쓴다 */
  extraDescribedBy?: string;
  'aria-invalid'?: AriaAttributes['aria-invalid'];
  className?: string;
  children: (aria: FieldAria) => ReactNode;
}

/** 폼 6종의 label·hint·error 배선을 한곳에 모은다. 각 컴포넌트가 같은 useId·
    aria-describedby 조립을 반복하면 한 곳만 틀려도 알아채기 어렵다 */
export function Field({
  label,
  hint,
  error,
  id,
  extraDescribedBy,
  'aria-invalid': invalid,
  className,
  children,
}: FieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;

  const describedBy = cx(extraDescribedBy, hint && hintId, error && errorId);

  return (
    <div className={cx(styles.field, className)}>
      {label !== undefined && (
        <label className={styles.label} htmlFor={controlId}>
          {label}
        </label>
      )}

      {children({
        id: controlId,
        'aria-describedby': describedBy || undefined,
        'aria-invalid': error ? true : invalid,
      })}

      {hint && (
        <p className={styles.hint} id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className={styles.error} id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
