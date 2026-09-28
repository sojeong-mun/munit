package dev.munit.domain.budget;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * 예산 판정 규칙(설계서 §4-1). 저장소·시계에 기대지 않아 경계값을 단위 테스트로 고정한다.
 * 비율은 부동소수 대신 정수 곱셈으로 비교한다 — 80% 경계에서 반올림 오차로 단계가 흔들리지 않게.
 */
public final class BudgetRules {

    private BudgetRules() {
    }

    /** @param ascending effectiveAt 오름차순 이력 */
    public static Optional<Long> judgedAmount(List<BudgetAmountChange> ascending, Instant periodStart) {
        Long found = null;
        for (BudgetAmountChange change : ascending) {
            if (change.getEffectiveAt().isAfter(periodStart)) {
                break;
            }
            found = change.getAmount();
        }
        return Optional.ofNullable(found);
    }

    public static boolean isJudgedPeriod(List<BudgetAmountChange> ascending, Instant periodStart) {
        return judgedAmount(ascending, periodStart).isPresent();
    }

    public static BudgetOutcome judge(long judged, long spent, boolean recorded) {
        if (!recorded) {
            return BudgetOutcome.NO_RECORD;
        }
        return spent <= judged ? BudgetOutcome.SUCCESS : BudgetOutcome.OVER;
    }

    public static long saved(long judged, long spent) {
        return Math.max(0, judged - spent);
    }

    public static BudgetLevel level(long amount, long spent) {
        if (spent > amount) {
            return BudgetLevel.OVER;
        }
        return reachesWarn(amount, spent) ? BudgetLevel.WARN : BudgetLevel.NORMAL;
    }

    public static double usageRate(long amount, long spent) {
        return (double) spent / amount;
    }

    /** 저장 전후로 새로 넘은 기준. 100 초과 진입이 80 진입보다 우선한다 */
    public static int crossedThreshold(long amount, long before, long after) {
        if (before <= amount && after > amount) {
            return 100;
        }
        if (!reachesWarn(amount, before) && reachesWarn(amount, after) && after <= amount) {
            return 80;
        }
        return 0;
    }

    private static boolean reachesWarn(long amount, long spent) {
        return spent * 5 >= amount * 4;
    }
}
