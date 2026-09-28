package dev.munit.domain.budget;

import dev.munit.common.BaseEntity;
import dev.munit.domain.stats.StatsPeriod;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 대상·기간 단위는 만든 뒤 바꾸지 않는다(설계서 §5) — 금액 이력과 결과가 한 기준으로 이어져야 한다.
 */
@Getter
@Entity
@Table(name = "budgets")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Budget extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BudgetScope scope;

    @Column(name = "target_id")
    private Long targetId;

    @Enumerated(EnumType.STRING)
    @Column(name = "period_unit", nullable = false, length = 10)
    private StatsPeriod periodUnit;

    @Column(nullable = false)
    private long amount;

    private Budget(Long userId, BudgetScope scope, Long targetId, StatsPeriod periodUnit, long amount) {
        this.userId = userId;
        this.scope = scope;
        this.targetId = targetId;
        this.periodUnit = periodUnit;
        this.amount = amount;
    }

    public static Budget create(Long userId, BudgetScope scope, Long targetId, StatsPeriod periodUnit, long amount) {
        return new Budget(userId, scope, targetId, periodUnit, amount);
    }

    public void changeAmount(long amount) {
        this.amount = amount;
    }
}
