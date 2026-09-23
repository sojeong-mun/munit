import type { Ref } from 'react';
import { Plus } from 'lucide-react';
import { Amount, EmptyState, ErrorRetry, Skeleton } from '@/components/ui';
import { ThemeMascot } from '@/components/brand/ThemeMascot';
import type { ThemeId } from '@/components/brand/mascots';
import type { Transaction } from '@/features/transaction/api';
import { Receipt } from './Receipt';
import { dayLabel } from './dateUtils';
import styles from './DayPanel.module.css';

export interface DayPanelProps {
  date: string;
  transactions: Transaction[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  theme: ThemeId;
  expandedId: number | null;
  onToggleExpand: (id: number) => void;
  onAdd: () => void;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
  deletingId: number | null;
  /** 삭제로 포커스가 있던 카드가 사라질 때 돌아올 자리 */
  headingRef?: Ref<HTMLHeadingElement>;
}

/**
 * 선택한 날의 일간 기록 (기록 설계서 §4-④, §7). 달력 옆 폭 340px 고정 칼럼이다.
 * 요약(달력)·목록을 하나의 fetch 로 함께 받는 이번 구현에서는 실패 원인이 같아
 * 재시도도 같은 `onRetry` 를 쓴다 — 별도 stats API 가 생기면 분리할 수 있다.
 */
export function DayPanel({
  date,
  transactions,
  isLoading,
  isError,
  onRetry,
  theme,
  expandedId,
  onToggleExpand,
  onAdd,
  onEdit,
  onDelete,
  deletingId,
  headingRef,
}: DayPanelProps) {
  const expense = transactions.filter((t) => t.type === 'EXPENSE');
  const income = transactions.filter((t) => t.type === 'INCOME');
  const expenseTotal = expense.reduce((sum, t) => sum + t.amount, 0);
  const incomeTotal = income.reduce((sum, t) => sum + t.amount, 0);
  const sorted = [...transactions].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));

  return (
    <aside className={styles.aside} aria-labelledby="dayHeading">
      <div className={styles.head}>
        <span className={styles.tag}>[ DAILY RECORD ]</span>
        <span className={styles.tag}>{date.replace(/-/g, '.')}</span>
      </div>

      <h2 id="dayHeading" ref={headingRef} tabIndex={-1} className={styles.heading}>
        {dayLabel(date)}
      </h2>

      {isLoading && <Skeleton lines={3} label="일간 기록을 불러오는 중" />}

      {!isLoading && isError && <ErrorRetry message="기록을 불러오지 못했어요" onRetry={onRetry} />}

      {!isLoading && !isError && (
        <>
          {/* 없는 줄은 만들지 않는다. 건수는 그 줄이 세는 것과 같아야 한다 (§7) */}
          {expense.length > 0 && (
            <div className={styles.sum}>
              <span className={styles.sumLabel}>
                이날 기록된 지출<span className={styles.sumCount}> · {expense.length}건</span>
              </span>
              <Amount value={expenseTotal} type="expense" size="md" />
            </div>
          )}
          {income.length > 0 && (
            <div className={styles.sum} data-size={expense.length > 0 ? 'sm' : undefined}>
              <span className={styles.sumLabel}>
                이날 기록된 수입<span className={styles.sumCount}> · {income.length}건</span>
              </span>
              <Amount value={incomeTotal} type="income" size={expense.length > 0 ? 'sm' : 'md'} />
            </div>
          )}

          {sorted.length === 0 ? (
            <EmptyState
              title="이 날의 기록이 없어요"
              description="지출이나 수입을 남겨 관측을 이어가 볼까요?"
              illustration={<ThemeMascot theme={theme} scale={4} />}
            />
          ) : (
            <div className={styles.list}>
              {sorted.map((tx) => (
                <Receipt
                  key={tx.id}
                  transaction={tx}
                  expanded={expandedId === tx.id}
                  onToggle={() => onToggleExpand(tx.id)}
                  onEdit={() => onEdit(tx)}
                  onDelete={() => onDelete(tx)}
                  deleting={deletingId === tx.id}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* 좁은 화면에서는 FAB 가 같은 행동을 맡으므로 숨긴다 (§7) */}
      <button type="button" className={styles.addButton} onClick={onAdd}>
        <Plus size={16} aria-hidden />
        이날 기록 추가
      </button>
    </aside>
  );
}
