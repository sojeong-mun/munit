package dev.munit.budget;

import static org.assertj.core.api.Assertions.assertThat;

import dev.munit.domain.budget.BudgetConfirmService;
import dev.munit.domain.budget.BudgetOutcome;
import dev.munit.domain.budget.BudgetPeriodConfirmed;
import dev.munit.support.IntegrationTestBase;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;

@RecordApplicationEvents
class BudgetConfirmServiceTest extends IntegrationTestBase {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired private BudgetConfirmService confirmService;
    @Autowired private ApplicationEvents events;

    private long userId;
    private long foodId;

    @BeforeEach
    void seed() {
        userId = createUser("confirm@munit.dev");
        foodId = categoryId(userId, "EXPENSE", "식비");
    }

    @Test
    @DisplayName("종료 +3일까지는 확정하지 않고, +4일째 확정한다")
    void confirmsAfterGrace() {
        long id = budget("MONTH", 100_000, LocalDate.parse("2026-07-15"));
        expense(40_000, LocalDate.parse("2026-08-10"));

        assertThat(confirmService.confirmUpTo(LocalDate.parse("2026-09-03"))).isZero(); // 8/31 + 3
        assertThat(confirmService.confirmUpTo(LocalDate.parse("2026-09-04"))).isEqualTo(1);

        assertThat(outcome(id, "2026-08-01")).isEqualTo("SUCCESS");
        assertThat(events.stream(BudgetPeriodConfirmed.class))
                .singleElement()
                .satisfies(e -> {
                    assertThat(e.outcome()).isEqualTo(BudgetOutcome.SUCCESS);
                    assertThat(e.savedAmount()).isEqualTo(60_000);
                    assertThat(e.periodStart()).isEqualTo(LocalDate.parse("2026-08-01"));
                });
    }

    @Test
    @DisplayName("만든 기간(7월)은 판정하지 않는다")
    void skipsCreationPeriod() {
        long id = budget("MONTH", 100_000, LocalDate.parse("2026-07-15"));
        confirmService.confirmUpTo(LocalDate.parse("2026-09-04"));
        assertThat(outcome(id, "2026-07-01")).isNull();
    }

    @Test
    @DisplayName("두 번 돌려도 결과는 하나, 이벤트도 한 번")
    void idempotent() {
        budget("MONTH", 100_000, LocalDate.parse("2026-07-15"));
        expense(1, LocalDate.parse("2026-08-10"));
        confirmService.confirmUpTo(LocalDate.parse("2026-09-04"));
        assertThat(confirmService.confirmUpTo(LocalDate.parse("2026-09-04"))).isZero();
        assertThat(events.stream(BudgetPeriodConfirmed.class)).hasSize(1);
    }

    @Test
    @DisplayName("빠진 기간은 다음 실행 때 한꺼번에 확정한다")
    void backfillsMissedPeriods() {
        long id = budget("DAY", 10_000, LocalDate.parse("2026-08-01"));
        expense(5_000, LocalDate.parse("2026-08-02"));
        expense(15_000, LocalDate.parse("2026-08-03"));

        // 8/2~8/4 판정 대상. 8/4 는 8/8 에 확정 가능
        assertThat(confirmService.confirmUpTo(LocalDate.parse("2026-08-08"))).isEqualTo(3);
        assertThat(outcome(id, "2026-08-02")).isEqualTo("SUCCESS");
        assertThat(outcome(id, "2026-08-03")).isEqualTo("OVER");
        assertThat(outcome(id, "2026-08-04")).isEqualTo("NO_RECORD");
    }

    @Test
    @DisplayName("기간 시작 전 금액으로 판정한다 — 기간 중 올린 금액은 무시")
    void judgesWithStartAmount() {
        long id = budget("MONTH", 30_000, LocalDate.parse("2026-07-15"));
        jdbcTemplate.update("INSERT INTO budget_amount_history (budget_id, amount, effective_at) VALUES (?, ?, ?)",
                id, 100_000, at(LocalDate.parse("2026-08-20")));
        expense(40_000, LocalDate.parse("2026-08-10"));

        confirmService.confirmUpTo(LocalDate.parse("2026-09-04"));
        assertThat(outcome(id, "2026-08-01")).isEqualTo("OVER");
    }

    @Test
    @DisplayName("삭제된 예산은 확정하지 않는다")
    void skipsDeleted() {
        long id = budget("MONTH", 100_000, LocalDate.parse("2026-07-15"));
        jdbcTemplate.update("UPDATE budgets SET deleted_at = now() WHERE id = ?", id);
        assertThat(confirmService.confirmUpTo(LocalDate.parse("2026-09-04"))).isZero();
    }

    private long budget(String unit, long amount, LocalDate createdOn) {
        long id = jdbcTemplate.queryForObject("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, 'TOTAL', NULL, ?, ?) RETURNING id
                """, Long.class, userId, unit, amount);
        jdbcTemplate.update("INSERT INTO budget_amount_history (budget_id, amount, effective_at) VALUES (?, ?, ?)",
                id, amount, at(createdOn));
        return id;
    }

    private void expense(long amount, LocalDate date) {
        jdbcTemplate.update("""
                INSERT INTO transactions (user_id, type, amount, category_id, occurred_at)
                VALUES (?, 'EXPENSE', ?, ?, ?)
                """, userId, amount, foodId,
                OffsetDateTime.ofInstant(date.atTime(LocalTime.NOON).atZone(SEOUL).toInstant(), ZoneOffset.UTC));
    }

    private OffsetDateTime at(LocalDate date) {
        return OffsetDateTime.ofInstant(date.atTime(LocalTime.of(9, 0)).atZone(SEOUL).toInstant(), ZoneOffset.UTC);
    }

    private String outcome(long budgetId, String start) {
        return jdbcTemplate.query(
                "SELECT outcome FROM budget_period_results WHERE budget_id = ? AND period_start = ?::date",
                rs -> rs.next() ? rs.getString(1) : null, budgetId, start);
    }
}
