package dev.munit.domain.recurring.dto;

import dev.munit.common.RecurringFrequency;
import dev.munit.common.TransactionType;
import dev.munit.domain.category.dto.CategoryResponse;
import dev.munit.domain.paymentmethod.dto.PaymentMethodResponse;
import dev.munit.domain.recurring.RecurringRule;
import dev.munit.domain.recurring.RecurringRuleStatus;
import java.time.LocalDate;

/**
 * 분류·수단을 객체로 실어 보낸다 — 거래 응답과 같은 방식이고, 삭제된 항목도 이름을 잃지 않는다(#3).
 *
 * <p>{@code status} 는 {@code active} 와 {@code endDate} 의 조합을 서버에서 한 번 해석한 값이다.
 * 화면마다 우선순위를 다시 판단하면 같은 규칙이 화면에 따라 "중지됨"과 "종료됨"으로 갈린다.
 */
public record RecurringRuleResponse(
        Long id,
        TransactionType type,
        Long amount,
        CategoryResponse category,
        PaymentMethodResponse paymentMethod,
        String memo,
        RecurringFrequency frequency,
        Short repeatDay,
        LocalDate startDate,
        LocalDate endDate,
        boolean active,
        RecurringRuleStatus status,
        LocalDate lastGeneratedDate,
        LocalDate nextOccurrenceDate
) {

    public static RecurringRuleResponse of(RecurringRule rule,
                                           CategoryResponse category,
                                           PaymentMethodResponse paymentMethod,
                                           LocalDate today) {
        return new RecurringRuleResponse(
                rule.getId(),
                rule.getType(),
                rule.getAmount(),
                category,
                paymentMethod,
                rule.getMemo(),
                rule.getFrequency(),
                rule.getRepeatDay(),
                rule.getStartDate(),
                rule.getEndDate(),
                rule.isActive(),
                RecurringRuleStatus.of(rule, today),
                rule.getLastGeneratedDate(),
                rule.nextOccurrenceFrom(today));
    }
}
