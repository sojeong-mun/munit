import { useId } from 'react';
import { ThemeMascot } from '../brand/ThemeMascot';
import { MASCOTS, THEME_MODES, type ThemeId } from '../brand/mascots';
import styles from './ThemePicker.module.css';

export interface ThemePickerProps {
  /** fieldset legend. 화면에 보이는 그룹 라벨 */
  label: string;
  value: ThemeId;
  onChange: (theme: ThemeId) => void;
  className?: string;
}

/**
 * 테마 모드 선택 (디자인 시스템 §8-3).
 * 네이티브 radio라 화살표 이동·선택·Tab 1회 진입을 브라우저가 처리한다.
 * 각 선택지는 자기 data-theme 안에서 그려져 실제 테마 색으로 미리보기 된다.
 */
export function ThemePicker({ label, value, onChange, className }: ThemePickerProps) {
  const name = useId();
  return (
    <fieldset className={[styles.group, className].filter(Boolean).join(' ')}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.list}>
        {THEME_MODES.map((mode) => (
          <label key={mode.theme} className={styles.option} data-theme={mode.theme}>
            <input
              type="radio"
              name={name}
              value={mode.theme}
              checked={value === mode.theme}
              onChange={() => onChange(mode.theme)}
              className={`visually-hidden ${styles.input}`}
            />
            <span className={styles.card}>
              <ThemeMascot theme={mode.theme} scale={3} />
              <span className={styles.name}>{MASCOTS[mode.mascot].name}</span>
              <span className={styles.theme}>{mode.label}</span>
              <span className={styles.selection} aria-hidden>{value === mode.theme ? "✓ 사용 중" : "선택하기"}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
