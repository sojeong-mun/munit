package dev.munit.budget;

import static org.assertj.core.api.Assertions.assertThat;

import dev.munit.domain.budget.Budget;
import dev.munit.domain.budget.BudgetOutcome;
import dev.munit.domain.budget.BudgetRepository;
import dev.munit.domain.budget.BudgetResultRepository;
import dev.munit.domain.budget.BudgetScope;
import dev.munit.domain.budget.BudgetUsageRepository;
import dev.munit.domain.stats.StatsPeriod;
import dev.munit.support.IntegrationTestBase;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class BudgetUsageRepositoryTest extends IntegrationTestBase {

    private static final Instant FROM = Instant.parse("2026-08-31T15:00:00Z"); // 서울 9/1
    private static final Instant TO = Instant.parse("2026-09-30T15:00:00Z");   // 서울 10/1
    private static final Instant NOW = Instant.parse("2026-09-15T03:00:00Z");

    @Autowired private BudgetUsageRepository usageRepository;
    @Autowired private BudgetResultRepository resultRepository;
    @Autowired private BudgetRepository budgetRepository;

    private long userId;
    private long foodId;
    private long cafeId;
    private long salaryId;
    private long cardId;

    @BeforeEach
    void seed() {
        userId = createUser("usage@munit.dev");
        foodId = categoryId(userId, "EXPENSE", "식비");
        cafeId = categoryId(userId, "EXPENSE", "카페·간식");
        salaryId = categoryId(userId, "INCOME", "급여");
        cardId = jdbcTemplate.queryForObject(
                "SELECT id FROM payment_methods WHERE user_id = ? ORDER BY sort_order LIMIT 1", Long.class, userId);
    }

    @Test
    @DisplayName("여러 예산의 사용액·예정을 대상별로 한 번에 낸다 — 미래·수입·삭제·기간 밖은 사용액에서 빠진다")
    void sumsPerBudget() {
        insert("EXPENSE", 10_000, foodId, cardId, NOW.minusSeconds(3600));
        insert("EXPENSE", 20_000, cafeId, null, NOW.minusSeconds(7200));
        insert("EXPENSE", 30_000, foodId, null, NOW.plusSeconds(86_400));      // 예정
        insert("INCOME", 900_000, salaryId, null, NOW.minusSeconds(60));        // 수입 제외
        insert("EXPENSE", 40_000, foodId, cardId, FROM.minusSeconds(1));        // 기간 밖
        long deleted = insert("EXPENSE", 50_000, foodId, cardId, NOW.minusSeconds(60));
        jdbcTemplate.update("UPDATE transactions SET deleted_at = now() WHERE id = ?", deleted);

        Budget total = budgetRepository.save(Budget.create(userId, BudgetScope.TOTAL, null, StatsPeriod.MONTH, 1));
        Budget food = budgetRepository.save(Budget.create(userId, BudgetScope.CATEGORY, foodId, StatsPeriod.MONTH, 1));
        Budget card = budgetRepository.save(
                Budget.create(userId, BudgetScope.PAYMENT_METHOD, cardId, StatsPeriod.MONTH, 1));

        Map<Long, BudgetUsageRepository.Usage> usage =
                usageRepository.usage(userId, List.of(total, food, card), FROM, TO, NOW);

        assertThat(usage.get(total.getId())).isEqualTo(new BudgetUsageRepository.Usage(30_000, 30_000));
        assertThat(usage.get(food.getId())).isEqualTo(new BudgetUsageRepository.Usage(10_000, 30_000));
        assertThat(usage.get(card.getId())).isEqualTo(new BudgetUsageRepository.Usage(10_000, 0));
    }

    @Test
    @DisplayName("예산이 없으면 쿼리 없이 빈 결과")
    void emptyBudgets() {
        assertThat(usageRepository.usage(userId, List.of(), FROM, TO, NOW)).isEmpty();
    }

    @Test
    @DisplayName("기간 기록 유무는 유형·대상을 가리지 않는다")
    void anyRecord() {
        assertThat(usageRepository.hasAnyRecord(userId, FROM, TO)).isFalse();
        insert("INCOME", 1, salaryId, null, NOW);
        assertThat(usageRepository.hasAnyRecord(userId, FROM, TO)).isTrue();
    }

    @Test
    @DisplayName("결과는 같은 기간에 한 번만 들어간다")
    void insertsResultOnce() {
        Budget budget = budgetRepository.save(Budget.create(userId, BudgetScope.TOTAL, null, StatsPeriod.MONTH, 1));
        LocalDate start = LocalDate.parse("2026-08-01");
        LocalDate end = LocalDate.parse("2026-08-31");

        assertThat(resultRepository.insertIfAbsent(budget.getId(), start, end, 100, 40, BudgetOutcome.SUCCESS, 60))
                .isPresent();
        assertThat(resultRepository.insertIfAbsent(budget.getId(), start, end, 100, 40, BudgetOutcome.SUCCESS, 60))
                .isEmpty();
        assertThat(resultRepository.find(budget.getId(), start)).get()
                .extracting(BudgetResultRepository.Row::outcome).isEqualTo(BudgetOutcome.SUCCESS);
        assertThat(resultRepository.latestStart(budget.getId())).contains(start);
        assertThat(resultRepository.recent(budget.getId(), 12)).hasSize(1);
    }

    private long insert(String type, long amount, long categoryId, Long paymentMethodId, Instant at) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO transactions (user_id, type, amount, category_id, payment_method_id, occurred_at)
                VALUES (?, ?, ?, ?, ?, ?) RETURNING id
                """, Long.class, userId, type, amount, categoryId, paymentMethodId,
                OffsetDateTime.ofInstant(at, ZoneOffset.UTC));
    }
}
