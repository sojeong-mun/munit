package dev.munit.domain.budget;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 추가 전용. 판정 금액을 과거 시점 값으로 재현하는 근거라 고치거나 지우지 않는다 */
@Getter
@Entity
@Table(name = "budget_amount_history")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BudgetAmountChange {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "budget_id", nullable = false)
    private Long budgetId;

    @Column(nullable = false)
    private long amount;

    @Column(name = "effective_at", nullable = false)
    private Instant effectiveAt;

    public static BudgetAmountChange of(Long budgetId, long amount, Instant effectiveAt) {
        BudgetAmountChange change = new BudgetAmountChange();
        change.budgetId = budgetId;
        change.amount = amount;
        change.effectiveAt = effectiveAt;
        return change;
    }
}
