package dev.munit.domain.budget.dto;

import dev.munit.domain.budget.BudgetOutcome;
import java.time.LocalDate;

public record BudgetResultResponse(
        LocalDate periodStart,
        LocalDate periodEnd,
        BudgetOutcome outcome,
        boolean confirmed,
        long judgedAmount,
        long spent,
        long savedAmount
) {}
