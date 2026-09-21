import { Amount, Badge } from '@/components/ui';
import type { StatsCompare, StatsSummary } from '@/features/stats/api';
import styles from './SummaryView.module.css';

export interface SummaryViewProps {
  summary: StatsSummary;
  compare?: StatsCompare;
}

function ChangeBadge({ rate }: { rate: number }) {
  const direction = rate >= 0 ? 'up' : 'down';
  return (
    <Badge tone={rate >= 0 ? 'expense' : 'income'} direction={direction}>
      {Math.abs(rate * 100).toFixed(1)}%
    </Badge>
  );
}

/**
 * 요약 보기 (분석 설계서 §3 ③). 기록된 지출·수입과 기간 대비 배지를 낸다.
 *
 * <p>배지는 기준 기간 합계가 0 이면 렌더하지 않는다 — 서버가 증감률 키를 아예 빼고 보내므로
 * (`expenseChangeRate` 없음) 이 판단을 화면이 한다(제품 결정 #8).
 *
 * <p>비교 기준 보조 문구(`compare.label`)는 생략하지 않는다. 진행 중인 기간은 잘라서 비교하는데
 * 문구가 없으면 전체 기간 대비로 오해한다(§7-2).
 */
export function SummaryView({ summary, compare }: SummaryViewProps) {
  const rows = [
    { key: 'expense', label: '기록된 지출', value: summary.expense, type: 'expense' as const, rate: compare?.expenseChangeRate },
    { key: 'income', label: '기록된 수입', value: summary.income, type: 'income' as const, rate: compare?.incomeChangeRate },
  ];

  return (
    <div className={styles.grid}>
      {rows.map((row) => (
        <div key={row.key} className={styles.item}>
          <p className={styles.label}>{row.label}</p>
          <p className={styles.value}>
            <Amount value={row.value} type={row.type} size="md" />
            {row.rate !== undefined && <ChangeBadge rate={row.rate} />}
          </p>
          {compare && <p className={styles.hint}>{compare.label}</p>}
        </div>
      ))}
      <p className={styles.count}>기간 내 기록 {summary.count}건</p>
    </div>
  );
}
