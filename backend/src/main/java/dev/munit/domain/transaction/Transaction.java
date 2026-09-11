package dev.munit.domain.transaction;

import dev.munit.common.BaseEntity;
import dev.munit.common.TransactionType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

@Getter
@Entity
@Table(name = "transactions")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Transaction extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private TransactionType type;

    @Column(nullable = false)
    private Long amount;

    @Column(name = "category_id", nullable = false)
    private Long categoryId;

    @Column(name = "payment_method_id")
    private Long paymentMethodId;

    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt;

    @Column(length = 500)
    private String memo;

    @Column(name = "recurring_rule_id")
    private Long recurringRuleId;

    @Column(name = "recurring_occurrence_date")
    private LocalDate recurringOccurrenceDate;

    /** DB 생성 컬럼(recurring_rule_id IS NOT NULL). 애플리케이션은 읽기만 한다. */
    @Generated(event = {EventType.INSERT, EventType.UPDATE})
    @Column(name = "is_recurring", insertable = false, updatable = false)
    private boolean recurring;

    private Transaction(Long userId, TransactionType type, Long amount, Long categoryId,
                        Long paymentMethodId, Instant occurredAt, String memo,
                        Long recurringRuleId, LocalDate recurringOccurrenceDate) {
        this.userId = userId;
        this.type = type;
        this.amount = amount;
        this.categoryId = categoryId;
        this.paymentMethodId = paymentMethodId;
        this.occurredAt = occurredAt;
        this.memo = memo;
        this.recurringRuleId = recurringRuleId;
        this.recurringOccurrenceDate = recurringOccurrenceDate;
    }

    public static Transaction create(Long userId, TransactionType type, Long amount, Long categoryId,
                                     Long paymentMethodId, Instant occurredAt, String memo) {
        return new Transaction(userId, type, amount, categoryId, paymentMethodId, occurredAt, memo, null, null);
    }

    public static Transaction fromRecurringRule(Long userId, TransactionType type, Long amount,
                                                Long categoryId, Long paymentMethodId, Instant occurredAt,
                                                String memo, Long recurringRuleId, LocalDate occurrenceDate) {
        return new Transaction(userId, type, amount, categoryId, paymentMethodId, occurredAt, memo,
                recurringRuleId, occurrenceDate);
    }

    public void update(TransactionType type, Long amount, Long categoryId, Long paymentMethodId,
                       Instant occurredAt, String memo) {
        this.type = type;
        this.amount = amount;
        this.categoryId = categoryId;
        this.paymentMethodId = paymentMethodId;
        this.occurredAt = occurredAt;
        this.memo = memo;
    }
}
