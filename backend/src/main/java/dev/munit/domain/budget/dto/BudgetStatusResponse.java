package dev.munit.domain.budget.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import dev.munit.domain.budget.BudgetLevel;
import dev.munit.domain.budget.BudgetOutcome;
import dev.munit.domain.budget.BudgetScope;
import dev.munit.domain.stats.StatsPeriod;
import java.time.LocalDate;

/**
 * 진행 중 기간이면 {@code result} 가 없고, 지난 기간이면 확정·유예 중 결과를 싣는다.
 * {@code applicable=false} 는 예산을 만들기 전 기간이다 — 화면은 "기록 대상 아님"으로 흐리게 둔다.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record BudgetStatusResponse(
        long id,
        BudgetScope scope,
        Target target,
        StatsPeriod periodUnit,
        Period period,
        long amount,
        Long judgedAmount,
        long spent,
        long scheduled,
        double usageRate,
        BudgetLevel level,
        boolean firstPeriod,
        boolean applicable,
        Result result
) {
    public record Target(long id, String name, String icon, boolean deleted) {}

    public record Period(LocalDate start, LocalDate endExclusive) {}

    public record Result(BudgetOutcome outcome, boolean confirmed, long judgedAmount, long spent, long savedAmount) {}
}
