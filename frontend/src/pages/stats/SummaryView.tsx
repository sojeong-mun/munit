import { Amount, Badge, ErrorRetry, Input, SegmentedControl } from '@/components/ui';
import type { StatsCompare, StatsSummary } from '@/features/stats/api';
import { formatWon } from '../home/dateUtils';
import styles from './SummaryView.module.css';

/** 비교 기준. '직전 기간'은 서버가 계산해 주고(`/api/stats/compare`), '직접 지정'은 화면이 만든다 */
export type BasisMode = 'previous' | 'custom';

const BASIS_OPTIONS: { value: BasisMode; label: string }[] = [
  { value: 'previous', label: '직전 기간' },
  { value: 'custom', label: '직접 지정' },
];

export interface SummaryViewProps {
  summary: StatsSummary;
  compare?: StatsCompare;
  basisMode: BasisMode;
  onBasisModeChange: (mode: BasisMode) => void;
  /** 직접 지정 기간(YYYY-MM-DD, 양끝 포함) */
  customFrom: string;
  customTo: string;
  onCustomFromChange: (value: string) => void;
  onCustomToChange: (value: string) => void;
  /** 직접 지정 기간의 집계. 아직 못 받았으면 없다 */
  customBasis?: StatsSummary;
  customBasisPending?: boolean;
  /**
   * 비교 조회 실패. 따로 받지 않으면 배지가 조용히 사라져 "변화 없음"으로 읽히고,
   * 직접 지정은 날짜를 다 고른 뒤에도 "기간을 고르라"는 안내가 뜬다
   */
  /** 기준 기간에 오늘이 들어 있다. 오늘 이후 날짜로 적은 기록은 집계에서 빠진다 */
  inProgress?: boolean;
  compareError?: boolean;
  onRetryCompare?: () => void;
  customBasisError?: boolean;
  onRetryCustomBasis?: () => void;
}

function changeRate(current: number, basis: number): number | null {
  // 기준이 0 이면 증감률이 성립하지 않는다. 배지를 아예 렌더하지 않는 건 이 화면 몫이다(제품 결정 #8)
  return basis === 0 ? null : (current - basis) / basis;
}

function ChangeBadge({ rate }: { rate: number }) {
  return (
    <Badge tone={rate >= 0 ? 'expense' : 'income'} direction={rate >= 0 ? 'up' : 'down'}>
      {Math.abs(rate * 100).toFixed(1)}%
    </Badge>
  );
}

/**
 * 요약 보기 (분석 설계서 §3 ③) — 기록된 지출·수입과 기간 대비를 낸다.
 *
 * <p>비교 기준(§4-6)을 이 카드가 함께 맡는다. 기준을 고르는 컨트롤을 따로 떼면 배지와
 * 멀어져 "무엇 대비인지"를 두 번 읽어야 한다. 기준이 바뀌면 배지·차액이 같이 바뀐다.
 *
 * <p>보조 문구는 생략하지 않는다 — 진행 중인 기간은 잘라서 비교하는데(§7-2) 문구가 없으면
 * 전체 기간 대비로 오해한다. 직접 지정은 고른 기간을 그대로 쓰므로 날짜를 그대로 적는다.
 */
export function SummaryView({
  summary,
  compare,
  basisMode,
  onBasisModeChange,
  customFrom,
  customTo,
  onCustomFromChange,
  onCustomToChange,
  customBasis,
  customBasisPending,
  inProgress,
  compareError,
  onRetryCompare,
  customBasisError,
  onRetryCustomBasis,
}: SummaryViewProps) {
  const customRate = customBasis ? changeRate(summary.expense, customBasis.expense) : null;
  const customDiff = customBasis ? summary.expense - customBasis.expense : 0;

  const rows = [
    {
      key: 'expense',
      label: '기록된 지출',
      value: summary.expense,
      type: 'expense' as const,
      rate: basisMode === 'previous' ? compare?.expenseChangeRate : (customRate ?? undefined),
      hideBasis: false,
    },
    {
      key: 'income',
      label: '기록된 수입',
      value: summary.income,
      type: 'income' as const,
      // 직접 지정은 지출 비교만 낸다. 수입까지 얹으면 "무엇을 비교 중인지"가 흐려진다
      rate: basisMode === 'previous' ? compare?.incomeChangeRate : undefined,
      hideBasis: basisMode === 'custom',
    },
  ];

  const basisLabel =
    basisMode === 'previous'
      ? compare?.label
      : customBasis
        ? `${customFrom} ~ ${customTo} 대비`
        : undefined;

  return (
    <div className={styles.root}>
      <div className={styles.grid}>
        {rows.map((row) => (
          <div key={row.key} className={styles.item}>
            <p className={styles.label}>{row.label}</p>
            <p className={styles.value}>
              <Amount value={row.value} type={row.type} size="md" />
              {row.rate !== undefined && <ChangeBadge rate={row.rate} />}
            </p>
            {basisLabel && !row.hideBasis && <p className={styles.hint}>{basisLabel}</p>}
          </div>
        ))}
        <p className={styles.count}>기간 내 기록 {summary.count}건</p>
        {/* 미래 거래가 있든 없든 같은 문구를 단다. 건수를 세려면 요청이 하나 더 필요하다(§11 #7) */}
        {inProgress && (
          <p className={styles.count}>
            진행 중인 기간이에요 — 오늘 이후 날짜로 적은 기록은 아직 집계에 들어가지 않아요
          </p>
        )}
      </div>

      {basisMode === 'previous' && compareError && onRetryCompare && (
        <ErrorRetry message="비교 기준을 불러오지 못했어요" onRetry={onRetryCompare} />
      )}

      <hr className={styles.split} />

      <div className={styles.basis}>
        <SegmentedControl
          label="비교 기준"
          options={BASIS_OPTIONS}
          value={basisMode}
          onValueChange={onBasisModeChange}
          dense
        />

        {basisMode === 'custom' && (
          <div className={styles.range}>
            <Input
              label="비교 시작"
              type="date"
              value={customFrom}
              max={customTo || undefined}
              onChange={(event) => onCustomFromChange(event.target.value)}
            />
            <Input
              label="비교 끝"
              type="date"
              value={customTo}
              min={customFrom || undefined}
              onChange={(event) => onCustomToChange(event.target.value)}
            />
          </div>
        )}
      </div>

      {basisMode === 'custom' &&
        (customBasisError && onRetryCustomBasis ? (
          <ErrorRetry message="비교 기간을 불러오지 못했어요" onRetry={onRetryCustomBasis} />
        ) : (
          <p className={styles.basisResult}>
            {customBasisPending ? (
              <span className={styles.hint}>비교 기간을 불러오는 중</span>
            ) : !customBasis ? (
              <span className={styles.hint}>비교할 기간을 고르면 지출 차이를 계산해요</span>
            ) : (
              <>
                <span className={styles.hint}>그 기간 지출</span>
                <Amount value={customBasis.expense} type="expense" size="sm" />
                <span className={styles.hint}>
                  이번 기간이 {formatWon(Math.abs(customDiff))}원 {customDiff >= 0 ? '더' : '덜'}{' '}
                  썼어요
                </span>
                {customRate === null && (
                  <span className={styles.hint}>기준 기간 지출이 0 이라 증감률은 없어요</span>
                )}
              </>
            )}
          </p>
        ))}
    </div>
  );
}
