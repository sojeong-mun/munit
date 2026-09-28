package dev.munit.domain.budget;

import dev.munit.domain.stats.StatsPeriod;
import java.time.LocalDate;

/** 기간 결과를 새로 확정했을 때만 발행한다(중복 실행 시 발행 안 함). 뱃지 설계서 §5-1 이 구독한다 */
public record BudgetPeriodConfirmed(
        long userId,
        long budgetId,
        long resultId,
        BudgetOutcome outcome,
        long savedAmount,
        StatsPeriod periodUnit,
        LocalDate periodStart
) {}
