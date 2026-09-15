import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Chip, SegmentedControl } from '@/components/ui';
import type { Category, TransactionType } from '@/features/category/api';
import type { PaymentMethod } from '@/features/paymentMethod/api';
import { monthLabel } from './dateUtils';
import styles from './FilterBar.module.css';

export type ViewMode = 'month' | 'week';
export type TypeFilter = TransactionType | 'ALL';

const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: 'ALL', label: '유형 전체' },
  { value: 'EXPENSE', label: '지출' },
  { value: 'INCOME', label: '수입' },
];

const VIEW_OPTIONS: { value: ViewMode; label: string }[] = [
  { value: 'month', label: '월간' },
  { value: 'week', label: '주간' },
];

export interface FilterBarProps {
  month: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  view: ViewMode;
  onViewChange: (view: ViewMode) => void;
  type: TypeFilter;
  onTypeChange: (type: TypeFilter) => void;
  categories: Category[];
  selectedCategoryIds: number[];
  onToggleCategory: (id: number) => void;
  paymentMethods: PaymentMethod[];
  selectedPaymentMethodIds: number[];
  onTogglePaymentMethod: (id: number) => void;
}

/**
 * 기간·필터 줄 (기록 설계서 §4-①). 보기 전환은 화면 전체를 재조회하는 필터라
 * `role="group"` + `aria-pressed` 인 SegmentedControl 을 쓴다 — tablist 가 아니다(§12).
 *
 * 좁은 화면의 `필터 n` 접기(§5-6)는 이번 착수분 범위 밖이라 칩이 그대로 줄바꿈된다.
 */
export function FilterBar({
  month,
  onPrevMonth,
  onNextMonth,
  view,
  onViewChange,
  type,
  onTypeChange,
  categories,
  selectedCategoryIds,
  onToggleCategory,
  paymentMethods,
  selectedPaymentMethodIds,
  onTogglePaymentMethod,
}: FilterBarProps) {
  return (
    <div className={styles.bar}>
      <div className={styles.periodNav}>
        <button type="button" className={styles.navButton} onClick={onPrevMonth} aria-label="이전 달">
          <ChevronLeft size={18} aria-hidden />
        </button>
        <span className={styles.periodLabel}>{monthLabel(month)}</span>
        <button type="button" className={styles.navButton} onClick={onNextMonth} aria-label="다음 달">
          <ChevronRight size={18} aria-hidden />
        </button>
      </div>

      <SegmentedControl label="유형" options={TYPE_OPTIONS} value={type} onValueChange={onTypeChange} />

      {categories.length > 0 && (
        <div className={styles.chips} role="group" aria-label="카테고리 필터">
          {categories.map((category) => (
            <Chip
              key={category.id}
              selected={selectedCategoryIds.includes(category.id)}
              onSelectedChange={() => onToggleCategory(category.id)}
            >
              {category.name}
            </Chip>
          ))}
        </div>
      )}

      {paymentMethods.length > 0 && (
        <div className={styles.chips} role="group" aria-label="결제수단 필터">
          {paymentMethods.map((method) => (
            <Chip
              key={method.id}
              selected={selectedPaymentMethodIds.includes(method.id)}
              onSelectedChange={() => onTogglePaymentMethod(method.id)}
            >
              {method.name}
            </Chip>
          ))}
        </div>
      )}

      <div className={styles.views}>
        <SegmentedControl label="보기 전환" options={VIEW_OPTIONS} value={view} onValueChange={onViewChange} />
      </div>
    </div>
  );
}
