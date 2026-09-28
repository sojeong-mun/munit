import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ConditionBar } from '@/components/common/ConditionBar';
import { Chip, SegmentedControl } from '@/components/ui';
import type { Category, TransactionType } from '@/features/category/api';
import type { PaymentMethod } from '@/features/paymentMethod/api';
import type { StatsPeriod } from '@/features/stats/api';
import { compactPeriodLabel, periodLabel } from './statsPeriod';
import styles from './StatsFilterBar.module.css';

export type StatsView = 'summary' | 'breakdown' | 'budget';

const PERIOD_OPTIONS: { value: StatsPeriod; label: string }[] = [
  { value: 'DAY', label: '일' },
  { value: 'WEEK', label: '주' },
  { value: 'MONTH', label: '월' },
];

const TYPE_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: 'EXPENSE', label: '지출' },
  { value: 'INCOME', label: '수입' },
];

const VIEW_OPTIONS: { value: StatsView; label: string }[] = [
  { value: 'summary', label: '요약' },
  { value: 'breakdown', label: '항목 분석' },
  { value: 'budget', label: '예산' },
];

export interface StatsFilterBarProps {
  anchorIso: string;
  period: StatsPeriod;
  onPeriodChange: (period: StatsPeriod) => void;
  onShift: (delta: number) => void;
  /** 진행 중인 기간이면 끈다 — 오지 않은 기간은 집계가 0이라 볼 것이 없다 */
  canGoNext?: boolean;
  type: TransactionType;
  onTypeChange: (type: TransactionType) => void;
  view: StatsView;
  onViewChange: (view: StatsView) => void;
  categories: Category[];
  selectedCategoryIds: number[];
  onToggleCategory: (id: number) => void;
  paymentMethods: PaymentMethod[];
  selectedPaymentMethodIds: number[];
  onTogglePaymentMethod: (id: number) => void;
  /** 예산 보기 — 예산마다 대상이 정해져 있어 유형·카테고리·결제수단 필터가 의미 없다 */
  dataFiltersHidden?: boolean;
}

/**
 * 조건 줄 (분석 설계서 §4-②). 기간 이동·기간 단위·유형·필터·보기 전환이 한 줄이고,
 * 이 줄 하나가 네 집계 요청에 그대로 실린다.
 *
 * <p>설계서 §4-6 의 <b>비교 기준</b>(이전 기간 / 지난해 같은 기간)은 두지 않았다.
 * `/api/stats/compare` 가 직전 기간만 계산하고 파라미터를 받지 않는다 — 설계서 §11 미결 #6 이
 * 아직 미해결이라 컨트롤만 먼저 두면 고를 수 없는 선택지가 생긴다.
 *
 * <p>유형은 R1 과 달리 '전체'가 없다. 항목 분석의 비중은 축이 하나여야 성립하고
 * (`/api/stats/breakdown` 이 type 을 안 주면 지출로 본다), 추이도 한쪽만 그린다.
 *
 * <p>좁은 화면에서는 기간 단위·유형·카테고리·결제수단을 `필터 n` 아래로 접는다(§5). 기간 이동과 보기 전환에
 * 둘이 더 붙으면 360px 한 줄에 들어가지 않는다. 유형은 '전체'가 없어 늘 하나가 걸려 있으므로 n 에 세지 않는다.
 */
export function StatsFilterBar({
  anchorIso,
  period,
  onPeriodChange,
  onShift,
  canGoNext = true,
  type,
  onTypeChange,
  view,
  onViewChange,
  categories,
  selectedCategoryIds,
  onToggleCategory,
  paymentMethods,
  selectedPaymentMethodIds,
  onTogglePaymentMethod,
  dataFiltersHidden = false,
}: StatsFilterBarProps) {
  const filterCount = dataFiltersHidden ? 0 : selectedCategoryIds.length + selectedPaymentMethodIds.length;

  return (
    <ConditionBar
      filterCount={filterCount}
      period={(dense) => (
        <div className={styles.periodNav} data-dense={dense || undefined}>
          <button type="button" className={styles.navButton} onClick={() => onShift(-1)} aria-label="이전 기간">
            <ChevronLeft size={18} aria-hidden />
          </button>
          <span className={styles.periodLabel}>
            {dense ? compactPeriodLabel(anchorIso, period) : periodLabel(anchorIso, period)}
          </span>
          {/* disabled 로 끄면 방금 누른 버튼에서 포커스가 body 로 떨어진다. aria-disabled 로 자리를 지킨다 */}
          <button
            type="button"
            className={styles.navButton}
            onClick={() => canGoNext && onShift(1)}
            aria-label="다음 기간"
            aria-disabled={!canGoNext || undefined}
          >
            <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      )}
      filters={(dense) => (
        <>
          <SegmentedControl
            label="기간 단위"
            options={PERIOD_OPTIONS}
            value={period}
            onValueChange={onPeriodChange}
            dense={dense}
          />
          {!dataFiltersHidden && (
            <>
              <SegmentedControl
                label="거래 유형"
                options={TYPE_OPTIONS}
                value={type}
                onValueChange={onTypeChange}
                dense={dense}
              />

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
        </>
      )}
      view={(dense) => (
        <SegmentedControl label="보기 전환" options={VIEW_OPTIONS} value={view} onValueChange={onViewChange} dense={dense} />
      )}
    />
  );
}
