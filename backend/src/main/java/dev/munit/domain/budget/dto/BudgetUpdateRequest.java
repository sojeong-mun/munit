package dev.munit.domain.budget.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record BudgetUpdateRequest(@NotNull @Positive @Max(999_999_999_999L) Long amount) {}
