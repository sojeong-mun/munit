package dev.munit.recurring;

import static org.assertj.core.api.Assertions.assertThat;

import dev.munit.domain.recurring.GenerationOutcome;
import dev.munit.domain.recurring.RecurringGenerationService;
import dev.munit.domain.recurring.RecurringGenerationService.GenerationSummary;
import dev.munit.support.IntegrationTestBase;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;

class RecurringGenerationTest extends IntegrationTestBase {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired
    private RecurringGenerationService generationService;

    private long userId;
    private long foodId;
    private long salaryId;
    private long cardId;

    @BeforeEach
    void prepareUser() {
        userId = createUser("tester@munit.dev");
        foodId = categoryId(userId, "EXPENSE", "식비");
        salaryId = categoryId(userId, "INCOME", "급여");
        cardId = jdbcTemplate.queryForObject(
                "SELECT id FROM payment_methods WHERE user_id = ? ORDER BY sort_order LIMIT 1",
                Long.class, userId);
    }

    // --- 주기 판정 ---------------------------------------------------------

    @Test
    @DisplayName("DAILY 규칙은 매일 생성된다")
    void generatesDaily() {
        long ruleId = dailyRule(foodId, 5000L, LocalDate.parse("2026-09-01"), null);

        assertThat(generationService.generateFor(LocalDate.parse("2026-09-10")).count(GenerationOutcome.CREATED))
                .isEqualTo(1);
        assertThat(generationService.generateFor(LocalDate.parse("2026-09-11")).count(GenerationOutcome.CREATED))
                .isEqualTo(1);
        assertThat(transactionCount(ruleId)).isEqualTo(2);
    }

    @Test
    @DisplayName("WEEKLY 규칙은 지정 요일에만 생성된다")
    void generatesWeeklyOnMatchingDay() {
        // 2026-09-10 은 목요일(ISO 4)
        long ruleId = rule("EXPENSE", foodId, null, 3000L, "WEEKLY", (short) 4,
                LocalDate.parse("2026-09-01"), null);

        assertThat(outcomeOn(LocalDate.parse("2026-09-09"))).isEqualTo(GenerationOutcome.NOT_DUE);
        assertThat(outcomeOn(LocalDate.parse("2026-09-10"))).isEqualTo(GenerationOutcome.CREATED);
        assertThat(transactionCount(ruleId)).isEqualTo(1);
    }

    @Test
    @DisplayName("MONTHLY 규칙은 지정일에만 생성된다")
    void generatesMonthlyOnMatchingDay() {
        long ruleId = monthlyRule(foodId, (short) 15, LocalDate.parse("2026-01-01"), null);

        assertThat(outcomeOn(LocalDate.parse("2026-09-14"))).isEqualTo(GenerationOutcome.NOT_DUE);
        assertThat(outcomeOn(LocalDate.parse("2026-09-15"))).isEqualTo(GenerationOutcome.CREATED);
        assertThat(transactionCount(ruleId)).isEqualTo(1);
    }

    /** PRD 5-1 확정 — 반복일이 그 달에 없으면 말일에 생성한다 */
    @ParameterizedTest(name = "{0}일 규칙 → {1} 에 생성")
    @CsvSource({
            "31, 2026-02-28",
            "31, 2028-02-29",
            "31, 2026-04-30",
            "30, 2026-02-28",
            "29, 2026-02-28",
            "31, 2026-03-31",
    })
    @DisplayName("반복일이 없는 달은 말일에 생성한다")
    void clampsMonthlyRepeatDayToEndOfMonth(short repeatDay, String date) {
        long ruleId = monthlyRule(foodId, repeatDay, LocalDate.parse("2026-01-01"), null);

        assertThat(outcomeOn(LocalDate.parse(date))).isEqualTo(GenerationOutcome.CREATED);
        assertThat(transactionCount(ruleId)).isEqualTo(1);
    }

    @Test
    @DisplayName("31일 규칙은 말일에 한 번만 생성되고 그 달의 다른 날에는 생성되지 않는다")
    void clampedRuleDoesNotFireTwiceInSameMonth() {
        long ruleId = monthlyRule(foodId, (short) 31, LocalDate.parse("2026-01-01"), null);

        assertThat(outcomeOn(LocalDate.parse("2026-02-27"))).isEqualTo(GenerationOutcome.NOT_DUE);
        assertThat(outcomeOn(LocalDate.parse("2026-02-28"))).isEqualTo(GenerationOutcome.CREATED);
        assertThat(transactionCount(ruleId)).isEqualTo(1);
    }

    // --- 기간·상태 ---------------------------------------------------------

    @Test
    @DisplayName("시작일 전에는 생성하지 않는다")
    void skipsBeforeStartDate() {
        dailyRule(foodId, 1000L, LocalDate.parse("2026-09-10"), null);

        GenerationSummary summary = generationService.generateFor(LocalDate.parse("2026-09-09"));
        assertThat(summary.candidates()).isZero();
        assertThat(summary.count(GenerationOutcome.CREATED)).isZero();
    }

    @Test
    @DisplayName("종료일이 지난 규칙은 생성하지 않는다 (#6)")
    void skipsEndedRule() {
        dailyRule(foodId, 1000L, LocalDate.parse("2026-09-01"), LocalDate.parse("2026-09-10"));

        assertThat(outcomeOn(LocalDate.parse("2026-09-10"))).isEqualTo(GenerationOutcome.CREATED);

        GenerationSummary after = generationService.generateFor(LocalDate.parse("2026-09-11"));
        assertThat(after.candidates()).isZero();
    }

    @Test
    @DisplayName("중지한 규칙은 생성하지 않는다")
    void skipsInactiveRule() {
        long ruleId = dailyRule(foodId, 1000L, LocalDate.parse("2026-09-01"), null);
        jdbcTemplate.update("UPDATE recurring_rules SET is_active = FALSE WHERE id = ?", ruleId);

        assertThat(generationService.generateFor(LocalDate.parse("2026-09-10")).candidates()).isZero();
        assertThat(transactionCount(ruleId)).isZero();
    }

    @Test
    @DisplayName("삭제한 규칙은 생성하지 않는다")
    void skipsDeletedRule() {
        long ruleId = dailyRule(foodId, 1000L, LocalDate.parse("2026-09-01"), null);
        jdbcTemplate.update("UPDATE recurring_rules SET deleted_at = now() WHERE id = ?", ruleId);

        assertThat(generationService.generateFor(LocalDate.parse("2026-09-10")).candidates()).isZero();
    }

    // --- 멱등성 ------------------------------------------------------------

    @Test
    @DisplayName("같은 날 두 번 돌려도 거래는 한 건이다")
    void isIdempotentWithinSameDay() {
        long ruleId = dailyRule(foodId, 5000L, LocalDate.parse("2026-09-01"), null);
        LocalDate date = LocalDate.parse("2026-09-10");

        assertThat(generationService.generateFor(date).count(GenerationOutcome.CREATED)).isEqualTo(1);
        assertThat(generationService.generateFor(date).count(GenerationOutcome.ALREADY_EXISTS)).isEqualTo(1);
        assertThat(generationService.generateFor(date).count(GenerationOutcome.CREATED)).isZero();

        assertThat(transactionCount(ruleId)).isEqualTo(1);
    }

    @Test
    @DisplayName("지운 회차는 다시 만들지 않는다 — 유니크 인덱스가 deleted_at 을 보지 않는다")
    void doesNotRecreateSoftDeletedOccurrence() {
        long ruleId = dailyRule(foodId, 5000L, LocalDate.parse("2026-09-01"), null);
        LocalDate date = LocalDate.parse("2026-09-10");

        generationService.generateFor(date);
        jdbcTemplate.update("UPDATE transactions SET deleted_at = now() WHERE recurring_rule_id = ?", ruleId);

        assertThat(generationService.generateFor(date).count(GenerationOutcome.ALREADY_EXISTS)).isEqualTo(1);
        assertThat(transactionCount(ruleId)).isEqualTo(1);
    }

    @Test
    @DisplayName("생성하면 last_generated_date 를 회차 날짜로 남긴다")
    void recordsLastGeneratedDate() {
        long ruleId = dailyRule(foodId, 5000L, LocalDate.parse("2026-09-01"), null);
        generationService.generateFor(LocalDate.parse("2026-09-10"));

        LocalDate last = jdbcTemplate.queryForObject(
                "SELECT last_generated_date FROM recurring_rules WHERE id = ?", LocalDate.class, ruleId);
        assertThat(last).isEqualTo(LocalDate.parse("2026-09-10"));
    }

    // --- 분류·수단 ---------------------------------------------------------

    @Test
    @DisplayName("카테고리가 삭제된 규칙은 건너뛴다 (#3)")
    void skipsWhenCategoryDeleted() {
        long cafeId = createCategory(userId, "EXPENSE", "카페");
        long ruleId = dailyRule(cafeId, 4500L, LocalDate.parse("2026-09-01"), null);
        jdbcTemplate.update("UPDATE categories SET deleted_at = now() WHERE id = ?", cafeId);

        GenerationSummary summary = generationService.generateFor(LocalDate.parse("2026-09-10"));
        assertThat(summary.count(GenerationOutcome.CATEGORY_DELETED)).isEqualTo(1);
        assertThat(summary.count(GenerationOutcome.CREATED)).isZero();
        assertThat(transactionCount(ruleId)).isZero();
    }

    @Test
    @DisplayName("한 건이 건너뛰어져도 나머지는 생성된다")
    void oneSkipDoesNotStopTheBatch() {
        long cafeId = createCategory(userId, "EXPENSE", "카페");
        dailyRule(cafeId, 4500L, LocalDate.parse("2026-09-01"), null);
        jdbcTemplate.update("UPDATE categories SET deleted_at = now() WHERE id = ?", cafeId);

        long aliveRuleId = dailyRule(foodId, 5000L, LocalDate.parse("2026-09-01"), null);

        GenerationSummary summary = generationService.generateFor(LocalDate.parse("2026-09-10"));
        assertThat(summary.count(GenerationOutcome.CATEGORY_DELETED)).isEqualTo(1);
        assertThat(summary.count(GenerationOutcome.CREATED)).isEqualTo(1);
        assertThat(transactionCount(aliveRuleId)).isEqualTo(1);
    }

    @Test
    @DisplayName("삭제된 결제수단은 참조를 그대로 둔 채 생성한다")
    void keepsDeletedPaymentMethodReference() {
        long ruleId = rule("EXPENSE", foodId, cardId, 5000L, "DAILY", null,
                LocalDate.parse("2026-09-01"), null);
        jdbcTemplate.update("UPDATE payment_methods SET deleted_at = now() WHERE id = ?", cardId);

        assertThat(outcomeOn(LocalDate.parse("2026-09-10"))).isEqualTo(GenerationOutcome.CREATED);

        Long stored = jdbcTemplate.queryForObject(
                "SELECT payment_method_id FROM transactions WHERE recurring_rule_id = ?", Long.class, ruleId);
        assertThat(stored).isEqualTo(cardId);
    }

    // --- 생성된 거래의 내용 ---------------------------------------------------

    @Test
    @DisplayName("생성한 거래는 규칙의 값을 그대로 갖고 고정 거래로 표시된다")
    void copiesRuleFieldsAndMarksRecurring() {
        long ruleId = rule("INCOME", salaryId, cardId, 3_200_000L, "MONTHLY", (short) 25,
                LocalDate.parse("2026-01-01"), null);

        assertThat(outcomeOn(LocalDate.parse("2026-09-25"))).isEqualTo(GenerationOutcome.CREATED);

        var row = jdbcTemplate.queryForMap(
                "SELECT type, amount, category_id, payment_method_id, memo, is_recurring,"
                        + " recurring_occurrence_date, occurred_at"
                        + " FROM transactions WHERE recurring_rule_id = ?", ruleId);

        assertThat(row.get("type")).isEqualTo("INCOME");
        assertThat(row.get("amount")).isEqualTo(3_200_000L);
        assertThat(row.get("category_id")).isEqualTo(salaryId);
        assertThat(row.get("payment_method_id")).isEqualTo(cardId);
        assertThat(row.get("memo")).isEqualTo("자동 기록");
        assertThat(row.get("is_recurring")).isEqualTo(true);
        assertThat(((java.sql.Date) row.get("recurring_occurrence_date")).toLocalDate())
                .isEqualTo(LocalDate.parse("2026-09-25"));
    }

    @Test
    @DisplayName("발생 시각은 UTC 자정이 아니라 서비스 표준시 자정이다")
    void usesServiceTimezoneMidnight() {
        long ruleId = dailyRule(foodId, 1000L, LocalDate.parse("2026-09-01"), null);
        LocalDate date = LocalDate.parse("2026-09-10");
        generationService.generateFor(date);

        Instant occurredAt = jdbcTemplate.queryForObject(
                "SELECT occurred_at FROM transactions WHERE recurring_rule_id = ?", Instant.class, ruleId);

        assertThat(occurredAt).isEqualTo(date.atStartOfDay(SEOUL).toInstant());
        // KST 자정 = 전날 15:00 UTC. UTC 자정을 썼다면 이 값이 나오지 않는다
        assertThat(occurredAt).isEqualTo(Instant.parse("2026-09-09T15:00:00Z"));
    }

    @Test
    @DisplayName("다른 사용자의 규칙도 각자 생성된다")
    void generatesForEveryUser() {
        dailyRule(foodId, 1000L, LocalDate.parse("2026-09-01"), null);

        long otherUserId = createUser("other@munit.dev");
        long otherFoodId = categoryId(otherUserId, "EXPENSE", "식비");
        jdbcTemplate.update("""
                INSERT INTO recurring_rules
                    (user_id, type, category_id, amount, memo, frequency, start_date)
                VALUES (?, 'EXPENSE', ?, 2000, '자동 기록', 'DAILY', DATE '2026-09-01')
                """, otherUserId, otherFoodId);

        assertThat(generationService.generateFor(LocalDate.parse("2026-09-10"))
                .count(GenerationOutcome.CREATED)).isEqualTo(2);
    }

    @Test
    @DisplayName("대상이 없으면 아무것도 만들지 않는다")
    void doesNothingWithoutTargets() {
        GenerationSummary summary = generationService.generateFor(LocalDate.parse("2026-09-10"));
        assertThat(summary.candidates()).isZero();
        assertThat(summary.count(GenerationOutcome.CREATED)).isZero();
    }

    // --- 도우미 -----------------------------------------------------------

    private GenerationOutcome outcomeOn(LocalDate date) {
        GenerationSummary summary = generationService.generateFor(date);
        for (GenerationOutcome outcome : GenerationOutcome.values()) {
            if (summary.count(outcome) > 0) {
                return outcome;
            }
        }
        return GenerationOutcome.SKIPPED;
    }

    private long dailyRule(long categoryId, long amount, LocalDate start, LocalDate end) {
        return rule("EXPENSE", categoryId, null, amount, "DAILY", null, start, end);
    }

    private long monthlyRule(long categoryId, short repeatDay, LocalDate start, LocalDate end) {
        return rule("EXPENSE", categoryId, null, 10_000L, "MONTHLY", repeatDay, start, end);
    }

    private long rule(String type, long categoryId, Long paymentMethodId, long amount,
                      String frequency, Short repeatDay, LocalDate start, LocalDate end) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO recurring_rules
                    (user_id, type, category_id, payment_method_id, amount, memo,
                     frequency, repeat_day, start_date, end_date)
                VALUES (?, ?, ?, ?, ?, '자동 기록', ?, ?, ?, ?) RETURNING id
                """, Long.class, userId, type, categoryId, paymentMethodId, amount,
                frequency, repeatDay, start, end);
    }

    private int transactionCount(long ruleId) {
        return jdbcTemplate.queryForObject(
                "SELECT count(*) FROM transactions WHERE recurring_rule_id = ?", Integer.class, ruleId);
    }

    private long createCategory(long ownerId, String type, String name) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO categories (user_id, type, name, icon, color, sort_order, is_default)
                VALUES (?, ?, ?, NULL, '#AABBCC', 99, FALSE) RETURNING id
                """, Long.class, ownerId, type, name);
    }
}
