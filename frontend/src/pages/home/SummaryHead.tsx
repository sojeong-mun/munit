import { Amount } from '@/components/ui';
import { labCode } from './dateUtils';
import styles from './SummaryHead.module.css';

export interface SummaryHeadProps {
  month: Date;
  expenseTotal: number;
  incomeTotal: number;
  /** 합계가 무엇의 합인가. 주간 보기에서는 보이는 목록과 합이 맞도록 그 주 합계를 낸다 */
  scope?: 'month' | 'week';
}

/**
 * 머리글 — 달력과 같은 카드 안 맨 위 (기록 설계서 §4-②). 실험 번호 + 상태 표시,
 * 그 아래 "기록된 지출·기록된 수입"만 둔다. 전월 대비 비교 배지는 분석(A1) 몫이라
 * 두지 않는다 — 마크업 자체를 만들지 않는 것이 이번 구현의 선택이다(초안은 주석으로
 * 남겼지만 실 구현에서는 되살릴 계획이 없는 한 죽은 코드를 두지 않는다).
 */
export function SummaryHead({ month, expenseTotal, incomeTotal, scope = 'month' }: SummaryHeadProps) {
  const prefix = scope === 'week' ? '이 주 ' : '';
  return (
    <div className={styles.head}>
      <div className={styles.row}>
        <h2 className={styles.lab}>[ LAB {labCode(month)} ]</h2>
        <span className={styles.decor} aria-hidden="true" />
        <span className={styles.status}>
          <span aria-hidden="true">●</span>
          <span>ANALYZING</span>
        </span>
      </div>

      <div className={styles.totals}>
        <div className={styles.total}>
          <span className={styles.totalLabel}>{prefix}기록된 지출</span>
          <b className={styles.totalValue}>
            <Amount value={expenseTotal} type="expense" size="md" />
          </b>
        </div>
        <div className={styles.total}>
          <span className={styles.totalLabel}>{prefix}기록된 수입</span>
          <b className={styles.totalValue}>
            <Amount value={incomeTotal} type="income" size="md" />
          </b>
        </div>
      </div>
    </div>
  );
}
