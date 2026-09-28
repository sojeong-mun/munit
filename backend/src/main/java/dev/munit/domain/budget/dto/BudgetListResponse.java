package dev.munit.domain.budget.dto;

import java.util.List;

/** totalCount 는 모든 기간 단위 합계다 — 상한(limit) 도달 여부를 화면이 판단한다 */
public record BudgetListResponse(List<BudgetStatusResponse> budgets, long totalCount, int limit) {}
