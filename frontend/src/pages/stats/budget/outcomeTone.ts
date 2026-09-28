import type { BadgeTone } from '@/components/ui/Badge';
import type { BudgetOutcome } from '@/features/budget/api';

/** 확정 전은 결과가 바뀔 수 있어 중립. 초과는 좋고 나쁨이 분명해 경고색을 쓴다(설계서 §7 #6) */
export function outcomeTone(outcome: BudgetOutcome, confirmed: boolean): BadgeTone {
  if (!confirmed) return 'neutral';
  return outcome === 'SUCCESS' ? 'success' : outcome === 'OVER' ? 'danger' : 'neutral';
}
