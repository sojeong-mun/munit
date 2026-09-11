import { forwardRef, type InputHTMLAttributes } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import { Field } from './Field';
import styles from './Field.module.css';

const pad = (value: number) => String(value).padStart(2, '0');

/** datetime-local 은 로컬 시간 기준 문자열을 요구한다.
    toISOString 을 쓰면 UTC 로 변환돼 한국 시간에서 9시간 어긋난다 */
export function toLocalInputValue(date: Date): string {
  if (!Number.isFinite(date.getTime()) || date.getFullYear() < 1) return '';
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = date.getSeconds();
  const milliseconds = date.getMilliseconds();
  const fraction = milliseconds ? `.${String(milliseconds).padStart(3, '0')}` : '';
  const suffix = seconds || milliseconds ? `:${pad(seconds)}${fraction}` : '';
  return `${year}-${month}-${day}T${hours}:${minutes}${suffix}`;
}

/** 분·초·밀리초 정밀도의 입력을 로컬 시간 Date 로 만든다.
    new Date(문자열) 파싱은 브라우저 구현차가 있어 부분으로 직접 조립한다 */
function fromLocalInputValue(value: string, previous: Date | null): Date | null {
  const match = /^(\d{4,})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(value);
  if (!match) {
    return null;
  }
  const [year, month, day, hours, minutes] = match.slice(1, 6).map(Number);
  const seconds = Number(match[6] ?? 0);
  const milliseconds = Number((match[7] ?? '').padEnd(3, '0'));
  // 다중 인수 생성자의 0~99년 보정(1900년대)을 피한다.
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(hours, minutes, seconds, milliseconds);
  const matchesInput = (candidate: Date) =>
    candidate.getFullYear() === year && candidate.getMonth() + 1 === month &&
    candidate.getDate() === day && candidate.getHours() === hours &&
    candidate.getMinutes() === minutes && candidate.getSeconds() === seconds &&
    candidate.getMilliseconds() === milliseconds;
  // 잘못된 날짜나 DST로 존재하지 않는 시각이 다음 날짜·시간으로 바뀌지 않게 한다.
  if (year < 1 || !matchesInput(date)) return null;

  if (previous && Number.isFinite(previous.getTime())) {
    // DST 종료 때 같은 시각이 두 번 존재하면 편집 중인 값의 오프셋을 유지한다.
    const offset = previous.getTimezoneOffset() - date.getTimezoneOffset();
    const adjusted = new Date(date.getTime() + offset * 60_000);
    if (matchesInput(adjusted)) return adjusted;
  }
  return date;
}

export type DateTimeFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'defaultValue' | 'onChange' | 'id' | 'aria-label'
> & Labelled & {
  value: Date | null;
  onValueChange: (value: Date | null) => void;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
};

export const DateTimeField = forwardRef<HTMLInputElement, DateTimeFieldProps>(
  function DateTimeField(
    { label, value, onValueChange, hint, error, id, className, fieldClassName, ...rest },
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
            type="datetime-local"
            className={cx(styles.control, className)}
            value={value ? toLocalInputValue(value) : ''}
            onChange={(event) => onValueChange(fromLocalInputValue(event.target.value, value))}
          />
        )}
      </Field>
    );
  },
);
