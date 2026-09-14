package dev.munit.domain.transaction.dto;

import dev.munit.common.TransactionType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.Instant;

/**
 * 미래 날짜를 제한하지 않는다(#2). 통계에서 제외하는 것은 집계 쿼리의 몫이다(#8).
 * 상한 999,999,999,999 는 프론트 AmountInput 의 12자리 제한과 맞춘 값이다.
 */
public record TransactionCreateRequest(
        @NotNull TransactionType type,
        @NotNull @Positive @Max(999_999_999_999L) Long amount,
        @NotNull Long categoryId,
        Long paymentMethodId,
        @NotNull Instant occurredAt,
        @Size(max = 500) String memo
) {}
