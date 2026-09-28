import { useQuery } from '@tanstack/react-query';
import { Badge, EmptyState, ErrorRetry, ResponsiveSheet, Skeleton } from '@/components/ui';
import { budgetApi, type BudgetStatus } from '@/features/budget/api';
import { budgetTitle, outcomeLabel, shortWon } from '@/features/budget/budgetText';

export interface BudgetResultsSheetProps {
  open: boolean;
  onClose: () => void;
  status: BudgetStatus | null;
}

export function BudgetResultsSheet({ open, onClose, status }: BudgetResultsSheetProps) {
  const query = useQuery({
    queryKey: ['budgets', 'results', status?.id],
    queryFn: () => budgetApi.results(status!.id),
    enabled: open && status != null,
  });

  return (
    <ResponsiveSheet open={open} onClose={onClose} title={status ? `${budgetTitle(status)} 지난 결과` : '지난 결과'}>
      {query.isPending ? (
        <Skeleton lines={3} label="지난 결과를 불러오는 중" />
      ) : query.isError ? (
        <ErrorRetry message="지난 결과를 불러오지 못했어요" onRetry={() => query.refetch()} />
      ) : query.data.length === 0 ? (
        <EmptyState title="아직 확정된 결과가 없어요" />
      ) : (
        <ul>
          {query.data.map((row) => (
            <li key={row.periodStart}>
              <span>
                {row.periodStart} ~ {row.periodEnd}
              </span>{' '}
              <Badge tone={row.confirmed && row.outcome === 'SUCCESS' ? 'success' : row.confirmed && row.outcome === 'OVER' ? 'danger' : 'neutral'}>
                {outcomeLabel(row.outcome, row.confirmed)}
              </Badge>{' '}
              <span>
                {shortWon(row.spent)} / {shortWon(row.judgedAmount)}
                {row.savedAmount > 0 && ` · ${shortWon(row.savedAmount)} 절약`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </ResponsiveSheet>
  );
}
