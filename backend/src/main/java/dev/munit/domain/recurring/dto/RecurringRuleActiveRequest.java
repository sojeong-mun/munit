package dev.munit.domain.recurring.dto;

import jakarta.validation.constraints.NotNull;

/** 목록의 활성 스위치 전용. 규칙 내용은 건드리지 않는다. */
public record RecurringRuleActiveRequest(@NotNull Boolean active) {}
