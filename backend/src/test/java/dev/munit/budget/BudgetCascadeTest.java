package dev.munit.budget;

import static org.assertj.core.api.Assertions.assertThat;

import dev.munit.domain.category.CategoryService;
import dev.munit.domain.paymentmethod.PaymentMethodService;
import dev.munit.support.IntegrationTestBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class BudgetCascadeTest extends IntegrationTestBase {

    @Autowired private CategoryService categoryService;
    @Autowired private PaymentMethodService paymentMethodService;

    @Test
    @DisplayName("카테고리를 지우면 그 카테고리 예산도 지워지고 확정 결과는 남는다")
    void categoryDeleteCascades() {
        long userId = createUser("cascade@munit.dev");
        long foodId = categoryId(userId, "EXPENSE", "식비");
        long budgetId = budget(userId, "CATEGORY", foodId);
        long totalId = budget(userId, "TOTAL", null);
        jdbcTemplate.update("""
                INSERT INTO budget_period_results
                    (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                VALUES (?, DATE '2026-08-01', DATE '2026-08-31', 100, 10, 'SUCCESS', 90)
                """, budgetId);

        categoryService.delete(userId, foodId);

        assertThat(deleted(budgetId)).isTrue();
        assertThat(deleted(totalId)).isFalse();
        assertThat(jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM budget_period_results WHERE budget_id = ?", Integer.class, budgetId))
                .isEqualTo(1);
    }

    @Test
    @DisplayName("결제수단을 지우면 그 결제수단 예산도 지워진다")
    void paymentMethodDeleteCascades() {
        long userId = createUser("cascade2@munit.dev");
        long cardId = jdbcTemplate.queryForObject(
                "SELECT id FROM payment_methods WHERE user_id = ? ORDER BY sort_order LIMIT 1", Long.class, userId);
        long budgetId = budget(userId, "PAYMENT_METHOD", cardId);

        paymentMethodService.delete(userId, cardId);

        assertThat(deleted(budgetId)).isTrue();
    }

    private long budget(long userId, String scope, Long targetId) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, ?, ?, 'MONTH', 1000) RETURNING id
                """, Long.class, userId, scope, targetId);
    }

    private boolean deleted(long budgetId) {
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                "SELECT deleted_at IS NOT NULL FROM budgets WHERE id = ?", Boolean.class, budgetId));
    }
}
