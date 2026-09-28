package dev.munit.domain.budget.dto;

/** threshold 80 = 80% 이상 진입, 100 = 100% 초과 진입 */
public record BudgetAlert(long budgetId, String label, int threshold, double usageRate) {}
