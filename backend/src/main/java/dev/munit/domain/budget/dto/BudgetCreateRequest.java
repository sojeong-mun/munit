package dev.munit.domain.budget.dto;

import dev.munit.domain.budget.BudgetScope;
import dev.munit.domain.stats.StatsPeriod;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record BudgetCreateRequest(
        @NotNull BudgetScope scope,
        Long targetId,
        @NotNull StatsPeriod periodUnit,
        @NotNull @Positive @Max(999_999_999_999L) Long amount
) {}
