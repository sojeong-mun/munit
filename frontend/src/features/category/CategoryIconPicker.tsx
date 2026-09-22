import { useId } from 'react';
import type { TransactionType } from './api';
import { CategoryIcon } from './CategoryIcon';
import { CATEGORY_ICON_SLUGS, CATEGORY_ICON_SLUG_LABELS } from './categoryIconMaps';
import styles from './CategoryIconPicker.module.css';

export interface CategoryIconPickerProps {
  /** fieldset legend */
  label: string;
  type: TransactionType;
  /** 슬러그(예: "food"). resolveCategoryIconSlug 가 만든 값이다 */
  value: string;
  onChange: (slug: string) => void;
}

/**
 * 카테고리 아이콘 고르기 (M1 설계서 §11 미결 2 해소, 2026-09-22).
 *
 * <p>`ThemePicker` 와 같은 네이티브 라디오 그룹이다 — 방향키 이동·선택·Tab 1회 진입을
 * 브라우저가 처리해 별도 ARIA 없이 키보드·낭독기를 만족한다. 그림은 장식(`CategoryIcon` 이
 * `aria-hidden`)이라 카드의 한글 이름이 접근성 이름을 겸한다.
 */
export function CategoryIconPicker({ label, type, value, onChange }: CategoryIconPickerProps) {
  const name = useId();
  const slugs = CATEGORY_ICON_SLUGS[type];

  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.grid}>
        {slugs.map((slug) => (
          <label key={slug} className={styles.option}>
            <input
              type="radio"
              name={name}
              value={slug}
              checked={value === slug}
              onChange={() => onChange(slug)}
              className={`visually-hidden ${styles.input}`}
            />
            <span className={styles.card}>
              <CategoryIcon icon={slug} type={type} className={styles.icon} />
              <span className={styles.name}>{CATEGORY_ICON_SLUG_LABELS[slug]}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
