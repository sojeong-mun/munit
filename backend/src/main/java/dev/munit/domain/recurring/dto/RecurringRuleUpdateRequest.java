package dev.munit.domain.recurring.dto;

import dev.munit.common.RecurringFrequency;
import dev.munit.common.TransactionType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * 활성 여부는 여기서 바꾸지 않는다. 목록의 스위치는 다른 필드를 함께 보낼 이유가 없어
 * {@code PATCH /api/recurring-rules/{id}/active} 로 분리했다.
 *
 * <p>{@code repeatDay} 의 허용 범위는 주기마다 다르다(매주 1~7, 매월 1~31, 매일 없음).
 * 여기서는 최대 범위만 막고 주기와의 조합은 서비스가 검사한다.
 */
public record RecurringRuleUpdateRequest(
        @NotNull TransactionType type,
        @NotNull @Positive @Max(999_999_999_999L) Long amount,
        @NotNull Long categoryId,
        Long paymentMethodId,
        @Size(max = 500) String memo,
        @NotNull RecurringFrequency frequency,
        @Min(1) @Max(31) Short repeatDay,
        @NotNull LocalDate startDate,
        LocalDate endDate
) {}
