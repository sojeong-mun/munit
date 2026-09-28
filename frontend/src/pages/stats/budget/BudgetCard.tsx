import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import type { BadgeTone } from '@/components/ui/Badge';
import type { BudgetStatus } from '@/features/budget/api';
import { budgetTitle, outcomeLabel, shortWon } from '@/features/budget/budgetText';
import { toRecordSearch } from '../../home/recordConditions';
import { BudgetMeter } from './BudgetMeter';
import styles from './BudgetCard.module.css';

export interface BudgetCardProps {
  status: BudgetStatus;
  anchorIso: string;
  onEdit: () => void;
  onShowResults: () => void;
}

/** 지난 기간은 결과, 진행 중은 사용 단계. 초과는 좋고 나쁨이 분명해 경고색을 쓴다(설계서 §7 #6) */
function badgeOf(status: BudgetStatus): { tone: BadgeTone; text: string } | null {
  const { result } = status;
  if (result) {
    const tone: BadgeTone = !result.confirmed
      ? 'neutral'
      : result.outcome === 'SUCCESS'
        ? 'success'
        : result.outcome === 'OVER'
          ? 'danger'
          : 'neutral';
    return { tone, text: outcomeLabel(result.outcome, result.confirmed) };
  }
  if (status.level === 'WARN') return { tone: 'warning', text: '주의' };
  if (status.level === 'OVER') return { tone: 'danger', text: '초과' };
  return null;
}

export function BudgetCard({ status, anchorIso, onEdit, onShowResults }: BudgetCardProps) {
  const title = budgetTitle(status);
  const recordSearch = toRecordSearch({
    view: status.periodUnit === 'WEEK' ? 'week' : 'month',
    date: anchorIso,
    type: 'EXPENSE',
    categoryIds: status.scope === 'CATEGORY' && status.target ? [status.target.id] : undefined,
    paymentMethodIds: status.scope === 'PAYMENT_METHOD' && status.target ? [status.target.id] : undefined,
  });

  if (!status.applicable) {
    return (
      <Card className={styles.card} data-muted="true">
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.note}>기록 대상 아님</p>
      </Card>
    );
  }

  const badge = badgeOf(status);
  const displayAmount = status.result ? status.result.judgedAmount : status.amount;
  const displaySpent = status.result ? status.result.spent : status.spent;
  const displayScheduled = status.result ? 0 : status.scheduled;
  const over = displaySpent - displayAmount;

  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <h3 className={styles.title}>
          <button type="button" className={styles.titleButton} onClick={onEdit}>
            {title}
            <span className="visually-hidden"> 예산 수정</span>
          </button>
        </h3>
        {badge && <Badge tone={badge.tone}>{badge.text}</Badge>}
      </div>

      <BudgetMeter amount={displayAmount} spent={displaySpent} scheduled={displayScheduled} />

      <p className={styles.numbers}>
        <span>{shortWon(displaySpent)} 사용</span>
        {displayScheduled > 0 && <span>예정 {shortWon(displayScheduled)}</span>}
        {over > 0 ? <span>{shortWon(over)} 초과</span> : <span>남음 {shortWon(displayAmount - displaySpent)}</span>}
      </p>

      {status.result ? (
        status.result.savedAmount > 0 && <p className={styles.note}>{shortWon(status.result.savedAmount)} 절약</p>
      ) : status.firstPeriod ? (
        <p className={styles.note}>이번 기간은 판정하지 않아요</p>
      ) : status.judgedAmount !== undefined && status.judgedAmount !== status.amount ? (
        <p className={styles.note}>이번 기간 판정 기준 {shortWon(status.judgedAmount)}</p>
      ) : null}

      <div className={styles.links}>
        <Link className={styles.link} to={{ pathname: '/', search: recordSearch }}>
          같은 조건의 기록 보기
          <ArrowRight size={16} aria-hidden />
        </Link>
        <button type="button" className={styles.link} onClick={onShowResults}>
          지난 결과
        </button>
      </div>
    </Card>
  );
}
