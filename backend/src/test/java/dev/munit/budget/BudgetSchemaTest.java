package dev.munit.budget;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.munit.support.IntegrationTestBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

class BudgetSchemaTest extends IntegrationTestBase {

    @Test
    @DisplayName("같은 사용자·대상·기간 단위의 활성 예산은 하나뿐이다")
    void rejectsDuplicateActiveBudget() {
        long userId = createUser("schema@munit.dev");
        insertBudget(userId, "TOTAL", null, "MONTH", 500_000);

        assertThatThrownBy(() -> insertBudget(userId, "TOTAL", null, "MONTH", 300_000))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("삭제된 예산과는 겹쳐도 된다 — 지우고 다시 만들 수 있어야 한다")
    void allowsRecreateAfterSoftDelete() {
        long userId = createUser("schema2@munit.dev");
        long id = insertBudget(userId, "TOTAL", null, "MONTH", 500_000);
        jdbcTemplate.update("UPDATE budgets SET deleted_at = now() WHERE id = ?", id);

        insertBudget(userId, "TOTAL", null, "MONTH", 300_000);
    }

    @Test
    @DisplayName("전체 예산은 대상이 없고, 카테고리 예산은 대상이 있어야 한다")
    void enforcesTargetPresenceByScope() {
        long userId = createUser("schema3@munit.dev");
        long foodId = categoryId(userId, "EXPENSE", "식비");

        assertThatThrownBy(() -> insertBudget(userId, "TOTAL", foodId, "MONTH", 1))
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(() -> insertBudget(userId, "CATEGORY", null, "MONTH", 1))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("금액은 1 이상 999,999,999,999 이하")
    void enforcesAmountRange() {
        long userId = createUser("schema4@munit.dev");
        assertThatThrownBy(() -> insertBudget(userId, "TOTAL", null, "DAY", 0))
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(() -> insertBudget(userId, "TOTAL", null, "WEEK", 1_000_000_000_000L))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("한 예산의 같은 기간 결과는 하나뿐이다")
    void rejectsDuplicatePeriodResult() {
        long userId = createUser("schema5@munit.dev");
        long budgetId = insertBudget(userId, "TOTAL", null, "MONTH", 500_000);
        String sql = """
                INSERT INTO budget_period_results
                    (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                VALUES (?, DATE '2026-08-01', DATE '2026-08-31', 500000, 1, 'SUCCESS', 499999)
                """;
        jdbcTemplate.update(sql, budgetId);
        assertThatThrownBy(() -> jdbcTemplate.update(sql, budgetId))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    private long insertBudget(long userId, String scope, Long targetId, String unit, long amount) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, ?, ?, ?, ?) RETURNING id
                """, Long.class, userId, scope, targetId, unit, amount);
    }
}
