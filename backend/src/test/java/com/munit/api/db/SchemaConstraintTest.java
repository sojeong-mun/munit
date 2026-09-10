package com.munit.api.db;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.munit.api.support.IntegrationTestBase;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

/**
 * V1~V3 마이그레이션이 보장해야 하는 DB 제약을 회귀 테스트로 고정한다.
 * 수기 검증(src/test/sql/schema_smoke.sql)과 동일한 항목이며 번호도 맞춘다.
 */
class SchemaConstraintTest extends IntegrationTestBase {

    @Test
    @DisplayName("1. 가입 시 템플릿이 사용자 카테고리 16건·결제수단 3건으로 복제된다")
    void copiesDefaultTemplatesOnSignUp() {
        long userId = createUser("a@munit.dev");

        Integer categories = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM categories WHERE user_id = ?", Integer.class, userId);
        Integer paymentMethods = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM payment_methods WHERE user_id = ?", Integer.class, userId);

        assertThat(categories).isEqualTo(16);
        assertThat(paymentMethods).isEqualTo(3);
    }

    @Test
    @DisplayName("2. 이메일은 대소문자를 구분하지 않고 중복을 차단한다")
    void rejectsDuplicateEmailIgnoringCase() {
        createUser("a@munit.dev");

        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO users (email, password_hash) VALUES ('A@MUNIT.DEV', 'x')"))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("3. 같은 유형 안에서 카테고리 이름 중복을 차단한다")
    void rejectsDuplicateCategoryNameWithinType() {
        long userId = createUser("a@munit.dev");

        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO categories (user_id, type, name) VALUES (?, 'EXPENSE', '식비')", userId))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("4. soft delete 후에는 같은 카테고리 이름을 다시 쓸 수 있다")
    void allowsReusingNameAfterSoftDelete() {
        long userId = createUser("a@munit.dev");
        jdbcTemplate.update(
                "UPDATE categories SET deleted_at = now() WHERE user_id = ? AND type = 'EXPENSE' AND name = '교육'",
                userId);

        int inserted = jdbcTemplate.update(
                "INSERT INTO categories (user_id, type, name) VALUES (?, 'EXPENSE', '교육')", userId);

        assertThat(inserted).isEqualTo(1);
    }

    @Test
    @DisplayName("5. 타 사용자의 카테고리를 참조하는 거래는 복합 FK 로 차단한다")
    void rejectsCrossTenantCategoryReference() {
        long owner = createUser("a@munit.dev");
        long other = createUser("b@munit.dev");
        long ownerCategoryId = categoryId(owner, "EXPENSE", "식비");

        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO transactions (user_id, type, amount, category_id, occurred_at) "
                        + "VALUES (?, 'EXPENSE', 1000, ?, now())",
                other, ownerCategoryId))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("6. 0원 거래를 차단한다")
    void rejectsZeroAmount() {
        long userId = createUser("a@munit.dev");
        long category = categoryId(userId, "EXPENSE", "식비");

        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO transactions (user_id, type, amount, category_id, occurred_at) "
                        + "VALUES (?, 'EXPENSE', 0, ?, now())",
                userId, category))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("7. 일반 거래의 is_recurring 은 자동으로 false 가 된다")
    void generatesIsRecurringColumn() {
        long userId = createUser("a@munit.dev");
        long category = categoryId(userId, "EXPENSE", "식비");

        Long transactionId = jdbcTemplate.queryForObject(
                "INSERT INTO transactions (user_id, type, amount, category_id, occurred_at, memo) "
                        + "VALUES (?, 'EXPENSE', 12500, ?, TIMESTAMPTZ '2026-09-10 12:30+09', '점심') RETURNING id",
                Long.class, userId, category);

        Boolean isRecurring = jdbcTemplate.queryForObject(
                "SELECT is_recurring FROM transactions WHERE id = ?", Boolean.class, transactionId);
        assertThat(isRecurring).isFalse();
    }

    @Test
    @DisplayName("8. 스케줄러가 같은 회차를 두 번 넣어도 1건만 생성된다")
    void keepsRecurringOccurrenceIdempotent() {
        long userId = createUser("a@munit.dev");
        long ruleId = createMonthlyRule(userId);

        insertRecurringOccurrence(ruleId);
        insertRecurringOccurrence(ruleId);

        Integer count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM transactions WHERE recurring_rule_id = ?", Integer.class, ruleId);
        assertThat(count).isEqualTo(1);
    }

    @Test
    @DisplayName("9. 사용자가 지운 회차를 스케줄러가 되살리지 않는다")
    void doesNotRegenerateDeletedOccurrence() {
        long userId = createUser("a@munit.dev");
        long ruleId = createMonthlyRule(userId);
        insertRecurringOccurrence(ruleId);
        jdbcTemplate.update("UPDATE transactions SET deleted_at = now() WHERE recurring_rule_id = ?", ruleId);

        insertRecurringOccurrence(ruleId);

        Integer count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM transactions WHERE recurring_rule_id = ?", Integer.class, ruleId);
        assertThat(count).isEqualTo(1);
    }

    @Test
    @DisplayName("10. WEEKLY 규칙에 repeat_day=31 을 차단한다")
    void rejectsInvalidRepeatDayForWeekly() {
        long userId = createUser("a@munit.dev");
        long category = categoryId(userId, "EXPENSE", "식비");

        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO recurring_rules (user_id, type, category_id, amount, frequency, repeat_day, start_date) "
                        + "VALUES (?, 'EXPENSE', ?, 1000, 'WEEKLY', 31, DATE '2026-01-01')",
                userId, category))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("11. 첨부 파일 10MB 초과를 차단한다")
    void rejectsOversizedAttachment() {
        long userId = createUser("a@munit.dev");
        long transactionId = createTransaction(userId);

        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO attachments (user_id, transaction_id, storage_key, mime, size_bytes) "
                        + "VALUES (?, ?, 'u/1/tx/1/big.jpg', 'image/jpeg', 11534336)",
                userId, transactionId))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("12. 거래를 hard delete 하면 첨부도 CASCADE 로 지워진다")
    void cascadesAttachmentsOnHardDelete() {
        long userId = createUser("a@munit.dev");
        long transactionId = createTransaction(userId);
        jdbcTemplate.update(
                "INSERT INTO attachments (user_id, transaction_id, storage_key, mime, size_bytes) "
                        + "VALUES (?, ?, 'u/1/tx/1/a.jpg', 'image/jpeg', 524288)",
                userId, transactionId);

        jdbcTemplate.update("DELETE FROM transactions WHERE id = ?", transactionId);

        Integer remaining = jdbcTemplate.queryForObject("SELECT count(*) FROM attachments", Integer.class);
        assertThat(remaining).isZero();
    }

    @Test
    @DisplayName("13. updated_at 트리거가 수정 시각을 갱신한다")
    void touchesUpdatedAtOnUpdate() {
        long userId = createUser("a@munit.dev");
        jdbcTemplate.update(
                "UPDATE categories SET deleted_at = now() WHERE user_id = ? AND type = 'EXPENSE' AND name = '교육'",
                userId);

        Boolean touched = jdbcTemplate.queryForObject(
                "SELECT updated_at > created_at FROM categories "
                        + "WHERE user_id = ? AND name = '교육' AND deleted_at IS NOT NULL",
                Boolean.class, userId);
        assertThat(touched).isTrue();
    }

    @Test
    @DisplayName("14. 23:30 KST 거래는 KST 기준 당일로 집계된다")
    void aggregatesByKoreanDate() {
        long userId = createUser("a@munit.dev");
        long category = categoryId(userId, "EXPENSE", "카페·간식");
        jdbcTemplate.update(
                "INSERT INTO transactions (user_id, type, amount, category_id, occurred_at) "
                        + "VALUES (?, 'EXPENSE', 3000, ?, TIMESTAMPTZ '2026-09-10 23:30+09')",
                userId, category);

        Map<String, Object> row = jdbcTemplate.queryForMap(
                "SELECT (occurred_at AT TIME ZONE 'Asia/Seoul')::date AS day, sum(amount) AS total "
                        + "FROM transactions WHERE user_id = ? AND deleted_at IS NULL GROUP BY 1",
                userId);

        assertThat(row.get("day")).hasToString("2026-09-10");
        assertThat(row.get("total")).hasToString("3000");
    }

    @Test
    @DisplayName("15. 리프레시 토큰 해시 형식(소문자 hex 64자) 위반을 차단한다")
    void rejectsMalformedTokenHash() {
        long userId = createUser("a@munit.dev");

        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at) "
                        + "VALUES (?, repeat('Z', 64), gen_random_uuid(), now() + interval '14 days')",
                userId))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("16. 동일한 리프레시 토큰 해시 중복 저장을 차단한다")
    void rejectsDuplicateTokenHash() {
        long userId = createUser("a@munit.dev");
        insertToken(userId, "a");

        assertThatThrownBy(() -> insertToken(userId, "a"))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("17. 토큰 회전 시 parent 체인이 연결되고 family 를 일괄 폐기할 수 있다")
    void rotatesTokenAndRevokesWholeFamily() {
        long userId = createUser("a@munit.dev");
        insertToken(userId, "a");
        jdbcTemplate.update("UPDATE refresh_tokens SET used_at = now() WHERE token_hash = repeat('a', 64)");
        jdbcTemplate.update(
                "INSERT INTO refresh_tokens (user_id, token_hash, family_id, parent_id, expires_at) "
                        + "SELECT user_id, repeat('b', 64), family_id, id, now() + interval '14 days' "
                        + "FROM refresh_tokens WHERE token_hash = repeat('a', 64)");

        int revoked = jdbcTemplate.update(
                "UPDATE refresh_tokens SET revoked_at = now() "
                        + "WHERE family_id = (SELECT family_id FROM refresh_tokens WHERE token_hash = repeat('a', 64))");

        assertThat(revoked).isEqualTo(2);
        Long parentId = jdbcTemplate.queryForObject(
                "SELECT parent_id FROM refresh_tokens WHERE token_hash = repeat('b', 64)", Long.class);
        assertThat(parentId).isNotNull();
    }

    private long createMonthlyRule(long userId) {
        long category = categoryId(userId, "EXPENSE", "주거·통신");
        return jdbcTemplate.queryForObject(
                "INSERT INTO recurring_rules (user_id, type, category_id, amount, frequency, repeat_day, start_date) "
                        + "VALUES (?, 'EXPENSE', ?, 55000, 'MONTHLY', 31, DATE '2026-01-01') RETURNING id",
                Long.class, userId, category);
    }

    private void insertRecurringOccurrence(long ruleId) {
        jdbcTemplate.update(
                "INSERT INTO transactions (user_id, type, amount, category_id, occurred_at, "
                        + "recurring_rule_id, recurring_occurrence_date) "
                        + "SELECT r.user_id, r.type, r.amount, r.category_id, TIMESTAMPTZ '2026-02-28 00:00+09', "
                        + "r.id, DATE '2026-02-28' FROM recurring_rules r WHERE r.id = ? "
                        + "ON CONFLICT DO NOTHING",
                ruleId);
    }

    private long createTransaction(long userId) {
        return jdbcTemplate.queryForObject(
                "INSERT INTO transactions (user_id, type, amount, category_id, occurred_at) "
                        + "VALUES (?, 'EXPENSE', 12500, ?, now()) RETURNING id",
                Long.class, userId, categoryId(userId, "EXPENSE", "식비"));
    }

    private void insertToken(long userId, String hashChar) {
        jdbcTemplate.update(
                "INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at) "
                        + "VALUES (?, repeat(?, 64), gen_random_uuid(), now() + interval '14 days')",
                userId, hashChar);
    }
}
