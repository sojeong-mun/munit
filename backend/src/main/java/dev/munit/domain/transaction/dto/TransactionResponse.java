package dev.munit.domain.transaction.dto;

import dev.munit.common.TransactionType;
import dev.munit.domain.attachment.dto.AttachmentResponse;
import dev.munit.domain.category.dto.CategoryResponse;
import dev.munit.domain.paymentmethod.dto.PaymentMethodResponse;
import dev.munit.domain.transaction.Transaction;
import java.time.Instant;
import java.util.List;

/**
 * 분류·수단을 id 가 아니라 객체로 실어 보낸다. 삭제된 항목을 참조하는 과거 내역도
 * 원래 이름을 표시해야 하므로(#3) 응답의 deleted 로 구분한다.
 */
public record TransactionResponse(
        Long id,
        TransactionType type,
        Long amount,
        CategoryResponse category,
        PaymentMethodResponse paymentMethod,
        Instant occurredAt,
        String memo,
        boolean recurring,
        Long recurringRuleId,
        List<AttachmentResponse> attachments
) {

    public static TransactionResponse of(Transaction transaction,
                                         CategoryResponse category,
                                         PaymentMethodResponse paymentMethod,
                                         List<AttachmentResponse> attachments) {
        return new TransactionResponse(
                transaction.getId(),
                transaction.getType(),
                transaction.getAmount(),
                category,
                paymentMethod,
                transaction.getOccurredAt(),
                transaction.getMemo(),
                transaction.isRecurring(),
                transaction.getRecurringRuleId(),
                attachments);
    }
}
