import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ConditionBar } from '@/components/common/ConditionBar';
import { Chip, SegmentedControl } from '@/components/ui';
import type { Category, TransactionType } from '@/features/category/api';
import type { PaymentMethod } from '@/features/paymentMethod/api';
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
  /** 기간 이동 라벨. 월간은 "2026.09", 주간은 "09.20–09.26" */
  periodText: string;
  /** 월간은 한 달씩, 주간은 한 주씩 옮긴다 — 화살표 이름도 그에 맞춘다 */
  periodUnit: '달' | '주';
  onPrev: () => void;
  onNext: () => void;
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
 * 좁은 화면에서는 유형·카테고리·결제수단을 `필터 n` 아래로 접는다(§5-6).
 */
export function FilterBar({
  periodText,
  periodUnit,
  onPrev,
  onNext,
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
  const filterCount = (type === 'ALL' ? 0 : 1) + selectedCategoryIds.length + selectedPaymentMethodIds.length;

  return (
    <ConditionBar
      filterCount={filterCount}
      period={(dense) => (
        <div className={styles.periodNav} data-dense={dense || undefined}>
          <button type="button" className={styles.navButton} onClick={onPrev} aria-label={`이전 ${periodUnit}`}>
            <ChevronLeft size={18} aria-hidden />
          </button>
          <span className={styles.periodLabel}>{periodText}</span>
          <button type="button" className={styles.navButton} onClick={onNext} aria-label={`다음 ${periodUnit}`}>
            <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      )}
      filters={(dense) => (
        <>
          <SegmentedControl label="유형" options={TYPE_OPTIONS} value={type} onValueChange={onTypeChange} dense={dense} />

          {categories.length > 0 && (
            <div className={styles.chips} role="group" aria-label="카테고리 필터">
              {categories.map((category) => (
                <Chip
                  key={category.id}
                  dense={dense}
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
                  dense={dense}
                  selected={selectedPaymentMethodIds.includes(method.id)}
                  onSelectedChange={() => onTogglePaymentMethod(method.id)}
                >
                  {method.name}
                </Chip>
              ))}
            </div>
          )}
        </>
      )}
      view={(dense) => (
        <SegmentedControl label="보기 전환" options={VIEW_OPTIONS} value={view} onValueChange={onViewChange} dense={dense} />
      )}
    />
  );
}
