import styles from './BudgetMeter.module.css';
import { shortWon } from '@/features/budget/budgetText';

export interface BudgetMeterProps {
  amount: number;
  spent: number;
  scheduled: number;
}

/** 사용은 채움, 예정은 빗금으로 이어 붙인다. 100% 를 넘으면 가득 채우고 초과는 글로 알린다(카드가 맡음) */
export function BudgetMeter({ amount, spent, scheduled }: BudgetMeterProps) {
  const usedPct = Math.min(100, (spent / amount) * 100);
  const scheduledPct = Math.max(0, Math.min(100 - usedPct, (scheduled / amount) * 100));
  const over = spent - amount;
  const valueText =
    over > 0
      ? `${shortWon(amount)} 중 ${shortWon(spent)} 사용, ${shortWon(over)} 초과`
      : `${shortWon(amount)} 중 ${shortWon(spent)} 사용${scheduled > 0 ? `, 예정 ${shortWon(scheduled)}` : ''}`;

  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, Math.round((spent / amount) * 100))}
      aria-valuetext={valueText}
      className={styles.track}
    >
      <span className={styles.used} style={{ width: `${usedPct}%` }} />
      <span className={styles.scheduled} style={{ width: `${scheduledPct}%` }} />
    </div>
  );
}
