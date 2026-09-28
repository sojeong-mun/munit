import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, EmptyState, ErrorRetry, Skeleton } from '@/components/ui';
import { budgetApi, type BudgetStatus } from '@/features/budget/api';
import type { StatsPeriod } from '@/features/stats/api';
import { BudgetCard } from './BudgetCard';
import { BudgetResultsSheet } from './BudgetResultsSheet';
import { BudgetSheet } from './BudgetSheet';
import styles from './BudgetView.module.css';

export interface BudgetViewProps {
  periodUnit: StatsPeriod;
  anchorIso: string;
}

export function BudgetView({ periodUnit, anchorIso }: BudgetViewProps) {
  const query = useQuery({
    queryKey: ['budgets', periodUnit, anchorIso],
    queryFn: () => budgetApi.list(periodUnit, anchorIso),
  });
  const [editing, setEditing] = useState<BudgetStatus | null>(null);
  const [creating, setCreating] = useState(false);
  const [resultsOf, setResultsOf] = useState<BudgetStatus | null>(null);

  const data = query.data;
  const atLimit = data ? data.totalCount >= data.limit : false;
  const takenKeys = new Set((data?.budgets ?? []).map((b) => `${b.scope}:${b.target?.id ?? ''}`));

  return (
    <section className={styles.view} aria-label="예산">
      <div className={styles.toolbar}>
        {/* 목록이 없으면 중복 대상·상한을 미리 막을 근거가 없어 로딩·에러 중에는 막는다.
            상한은 aria-disabled 로 포커스를 남겨 이유(aria-describedby)가 읽히게 한다 */}
        <Button
          onClick={() => !atLimit && setCreating(true)}
          disabled={!data}
          aria-disabled={atLimit || undefined}
          aria-describedby={atLimit ? 'budget-limit' : undefined}
        >
          예산 추가
        </Button>
        {atLimit && data && (
          <p id="budget-limit" className={styles.note}>
            예산은 최대 {data.limit}개까지 만들 수 있어요
          </p>
        )}
      </div>

      {query.isPending ? (
        <Skeleton lines={3} label="예산을 불러오는 중" />
      ) : query.isError ? (
        <ErrorRetry message="예산을 불러오지 못했어요" onRetry={() => query.refetch()} />
      ) : data!.budgets.length === 0 ? (
        <EmptyState title="이 단위의 예산이 없어요" description="예산을 추가하면 진행률과 기간 결과를 볼 수 있어요" />
      ) : (
        <div className={styles.grid}>
          {data!.budgets.map((status) => (
            <BudgetCard
              key={status.id}
              status={status}
              anchorIso={anchorIso}
              onEdit={() => setEditing(status)}
              onShowResults={() => setResultsOf(status)}
            />
          ))}
        </div>
      )}

      <BudgetSheet
        open={creating || editing != null}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        periodUnit={periodUnit}
        existing={editing}
        takenKeys={takenKeys}
      />
      <BudgetResultsSheet open={resultsOf != null} onClose={() => setResultsOf(null)} status={resultsOf} />
    </section>
  );
}
