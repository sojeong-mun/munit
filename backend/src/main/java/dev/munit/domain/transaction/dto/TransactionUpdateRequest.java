package dev.munit.domain.transaction.dto;

import dev.munit.common.TransactionType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.Instant;

/**
 * 고정 규칙으로 생성된 거래도 한 건 단위로 수정할 수 있다.
 * 규칙 자체는 바뀌지 않으며 recurringRuleId·recurringOccurrenceDate 는 보존된다.
 */
public record TransactionUpdateRequest(
        @NotNull TransactionType type,
        @NotNull @Positive @Max(999_999_999_999L) Long amount,
        @NotNull Long categoryId,
        Long paymentMethodId,
        @NotNull Instant occurredAt,
        @Size(max = 500) String memo
) {}
