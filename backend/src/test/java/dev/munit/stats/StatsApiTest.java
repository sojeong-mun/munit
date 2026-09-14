package dev.munit.stats;

import static org.hamcrest.Matchers.closeTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.munit.support.IntegrationTestBase;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * 기준 데이터는 <b>2개월 전</b> 달에 넣는다. 오늘이 언제든 그 달은 이미 끝나 있어
 * 미래 절단(#8)이 결과를 흔들지 않는다. 절단이 걸리는 상황은 따로 검증한다.
 */
@AutoConfigureMockMvc
class StatsApiTest extends IntegrationTestBase {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final String PASSWORD = "munit-pass-1234";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String token;
    private long userId;
    private long foodId;
    private long cafeId;
    private long salaryId;
    private long cardId;

    private LocalDate analysisMonth;
    private LocalDate basisMonth;

    @BeforeEach
    void seedClosedMonth() throws Exception {
        token = signUp("stats@munit.dev");
        userId = userIdOf("stats@munit.dev");
        foodId = categoryId(userId, "EXPENSE", "식비");
        salaryId = categoryId(userId, "INCOME", "급여");
        cardId = firstPaymentMethodId(userId);
        cafeId = createCategory(userId, "EXPENSE", "카페");

        LocalDate thisMonth = LocalDate.now(SEOUL).withDayOfMonth(1);
        analysisMonth = thisMonth.minusMonths(2);
        basisMonth = thisMonth.minusMonths(3);

        insert("EXPENSE", 10_000L, foodId, cardId, noon(analysisMonth));
        insert("EXPENSE", 20_000L, foodId, null, noon(analysisMonth.plusDays(1)));
        insert("EXPENSE", 70_000L, cafeId, cardId, noon(analysisMonth.plusDays(2)));
        insert("INCOME", 500_000L, salaryId, null, noon(analysisMonth.plusDays(2)));

        insert("EXPENSE", 50_000L, foodId, cardId, noon(basisMonth.plusDays(4)));
    }

    // --- 요약 -------------------------------------------------------------

    @Test
    @DisplayName("요약은 기간 안의 지출·수입 합계와 건수를 낸다")
    void summarizesClosedMonth() throws Exception {
        stats("/summary", "period=MONTH&date=" + analysisMonth)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.period").value("MONTH"))
                .andExpect(jsonPath("$.expense").value(100_000))
                .andExpect(jsonPath("$.income").value(500_000))
                .andExpect(jsonPath("$.net").value(400_000))
                .andExpect(jsonPath("$.count").value(4));
    }

    @Test
    @DisplayName("카테고리 필터는 그 분류만 남긴다")
    void summaryHonoursCategoryFilter() throws Exception {
        stats("/summary", "period=MONTH&date=" + analysisMonth + "&categoryId=" + foodId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expense").value(30_000))
                .andExpect(jsonPath("$.income").value(0))
                .andExpect(jsonPath("$.count").value(2));
    }

    @Test
    @DisplayName("미래 거래는 집계에서 빠진다 — 기록 목록과 건수가 달라지는 지점이다")
    void excludesFutureTransactions() throws Exception {
        Instant now = Instant.now();
        insert("EXPENSE", 7_000L, foodId, cardId, now.minusSeconds(3600));
        insert("EXPENSE", 999_000L, foodId, cardId, now.plusSeconds(2 * 86_400));

        stats("/summary", "from=" + now.minusSeconds(7200) + "&to=" + now.plusSeconds(10 * 86_400))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expense").value(7_000))
                .andExpect(jsonPath("$.count").value(1));
    }

    @Test
    @DisplayName("기간 전체가 미래면 0원을 낸다")
    void futureOnlyRangeIsZero() throws Exception {
        LocalDate nextMonth = LocalDate.now(SEOUL).withDayOfMonth(1).plusMonths(1);
        stats("/summary", "period=MONTH&date=" + nextMonth)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expense").value(0))
                .andExpect(jsonPath("$.income").value(0))
                .andExpect(jsonPath("$.count").value(0));
    }

    // --- 기간 대비 ---------------------------------------------------------

    @Test
    @DisplayName("끝난 달끼리는 절단 없이 통째로 비교하고 문구도 '지난달 대비'다")
    void comparesClosedMonthsWholly() throws Exception {
        stats("/compare", "period=MONTH&date=" + analysisMonth)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.truncated").value(false))
                .andExpect(jsonPath("$.label").value("지난달 대비"))
                .andExpect(jsonPath("$.current.startDate").value(analysisMonth.toString()))
                .andExpect(jsonPath("$.current.expense").value(100_000))
                .andExpect(jsonPath("$.basis.startDate").value(basisMonth.toString()))
                .andExpect(jsonPath("$.basis.expense").value(50_000))
                .andExpect(jsonPath("$.expenseChangeRate").value(closeTo(1.0, 1e-6)));
    }

    @Test
    @DisplayName("기준 기간 합계가 0 이면 증감률을 내지 않는다 — 화면은 배지를 숨긴다")
    void omitsChangeRateWhenBasisIsZero() throws Exception {
        stats("/compare", "period=MONTH&date=" + analysisMonth)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.basis.income").value(0))
                .andExpect(jsonPath("$.incomeChangeRate").doesNotExist());
    }

    @Test
    @DisplayName("진행 중인 달은 오늘까지로 잘라 비교하고 문구가 '같은 기간'으로 바뀐다")
    void truncatesOngoingMonth() throws Exception {
        LocalDate today = LocalDate.now(SEOUL);
        stats("/compare", "period=MONTH&date=" + today)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.truncated").value(true))
                .andExpect(jsonPath("$.label").value("지난달 같은 기간 대비"))
                .andExpect(jsonPath("$.current.endDateExclusive").value(today.plusDays(1).toString()));
    }

    @Test
    @DisplayName("일간은 어제 전체와 견준다 — 하루를 시각으로 또 자르지 않는다")
    void comparesDayAgainstWholeYesterday() throws Exception {
        LocalDate today = LocalDate.now(SEOUL);
        stats("/compare", "period=DAY&date=" + today)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.truncated").value(false))
                .andExpect(jsonPath("$.label").value("어제 대비"))
                .andExpect(jsonPath("$.basis.startDate").value(today.minusDays(1).toString()))
                .andExpect(jsonPath("$.basis.endDateExclusive").value(today.toString()));
    }

    // --- 항목 분석 ---------------------------------------------------------

    @Test
    @DisplayName("분류는 금액 큰 순이고 비중을 함께 낸다. 기본 유형은 지출이다")
    void breaksDownByCategory() throws Exception {
        stats("/breakdown", "period=MONTH&date=" + analysisMonth)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.groupBy").value("CATEGORY"))
                .andExpect(jsonPath("$.type").value("EXPENSE"))
                .andExpect(jsonPath("$.total").value(100_000))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].label").value("카페"))
                .andExpect(jsonPath("$.items[0].amount").value(70_000))
                .andExpect(jsonPath("$.items[0].ratio").value(closeTo(0.7, 1e-6)))
                .andExpect(jsonPath("$.items[1].label").value("식비"))
                .andExpect(jsonPath("$.items[1].count").value(2))
                .andExpect(jsonPath("$.items[1].ratio").value(closeTo(0.3, 1e-6)));
    }

    @Test
    @DisplayName("삭제된 카테고리도 제 이름으로 남는다 — '기타'로 뭉치면 그때의 소비 구조가 사라진다")
    void keepsDeletedCategoryAsItsOwnSlice() throws Exception {
        jdbcTemplate.update("UPDATE categories SET deleted_at = now() WHERE id = ?", cafeId);

        stats("/breakdown", "period=MONTH&date=" + analysisMonth)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].label").value("카페"))
                .andExpect(jsonPath("$.items[0].deleted").value(true))
                .andExpect(jsonPath("$.items[1].deleted").value(false));
    }

    @Test
    @DisplayName("결제수단 분류는 비워 둔 기록도 한 항목으로 보여 준다")
    void breaksDownByPaymentMethod() throws Exception {
        stats("/breakdown", "period=MONTH&date=" + analysisMonth + "&groupBy=PAYMENT_METHOD")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].amount").value(80_000))
                .andExpect(jsonPath("$.items[1].key").value("NONE"))
                .andExpect(jsonPath("$.items[1].label").value("결제수단 없음"))
                .andExpect(jsonPath("$.items[1].amount").value(20_000));
    }

    @Test
    @DisplayName("고정·변동 분류는 규칙이 만든 거래를 갈라 낸다")
    void breaksDownByRecurring() throws Exception {
        long ruleId = insertRule(foodId);
        insertFromRule("EXPENSE", 50_000L, foodId, noon(analysisMonth.plusDays(3)), ruleId,
                analysisMonth.plusDays(3));

        stats("/breakdown", "period=MONTH&date=" + analysisMonth + "&groupBy=RECURRING")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(150_000))
                .andExpect(jsonPath("$.items[0].key").value("ONE_TIME"))
                .andExpect(jsonPath("$.items[0].label").value("변동 거래"))
                .andExpect(jsonPath("$.items[0].ratio").value(closeTo(0.6667, 1e-6)))
                .andExpect(jsonPath("$.items[1].key").value("RECURRING"))
                .andExpect(jsonPath("$.items[1].amount").value(50_000));
    }

    @Test
    @DisplayName("수입으로 분류를 바꾸면 수입만 집계한다")
    void breaksDownIncome() throws Exception {
        stats("/breakdown", "period=MONTH&date=" + analysisMonth + "&type=INCOME")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(500_000))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].label").value("급여"));
    }

    // --- 추이 -------------------------------------------------------------

    @Test
    @DisplayName("월 추이는 그 달의 모든 날을 채운다 — 기록 없는 날도 0 으로 자리를 잡는다")
    void fillsEveryDayOfMonth() throws Exception {
        stats("/trend", "period=MONTH&date=" + analysisMonth)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bucket").value("DAY"))
                .andExpect(jsonPath("$.points.length()").value(analysisMonth.lengthOfMonth()))
                .andExpect(jsonPath("$.points[0].expense").value(10_000))
                .andExpect(jsonPath("$.points[1].expense").value(20_000))
                .andExpect(jsonPath("$.points[2].expense").value(70_000))
                .andExpect(jsonPath("$.points[2].income").value(500_000))
                .andExpect(jsonPath("$.points[3].expense").value(0))
                .andExpect(jsonPath("$.points[3].income").value(0));
    }

    @Test
    @DisplayName("일간 추이는 시간대로 쪼갠다. 눈금은 서울 기준이다")
    void splitsSingleDayIntoHours() throws Exception {
        stats("/trend", "period=DAY&date=" + analysisMonth.plusDays(2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bucket").value("HOUR"))
                .andExpect(jsonPath("$.points.length()").value(24))
                .andExpect(jsonPath("$.points[11].expense").value(0))
                .andExpect(jsonPath("$.points[12].expense").value(70_000))
                .andExpect(jsonPath("$.points[12].income").value(500_000));
    }

    @Test
    @DisplayName("눈금이 상한을 넘는 기간은 거절한다")
    void rejectsTooManyBuckets() throws Exception {
        Instant now = Instant.now();
        stats("/trend", "from=" + now.minusSeconds(500L * 86_400) + "&to=" + now + "&bucket=DAY")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("STATS_RANGE_TOO_LONG"));
    }

    @Test
    @DisplayName("다른 사용자의 기록은 섞이지 않는다")
    void isolatesUsers() throws Exception {
        String otherToken = signUp("other@munit.dev");
        long otherId = userIdOf("other@munit.dev");
        insert(otherId, "EXPENSE", 999_000L, categoryId(otherId, "EXPENSE", "식비"), null,
                noon(analysisMonth));

        mockMvc.perform(get("/api/stats/summary")
                        .param("period", "MONTH")
                        .param("date", analysisMonth.toString())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expense").value(999_000));
    }

    @Test
    @DisplayName("인증 없이는 집계를 볼 수 없다")
    void requiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/stats/summary")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/stats/compare")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/stats/breakdown")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/stats/trend")).andExpect(status().isUnauthorized());
    }

    // --- 도우미 -----------------------------------------------------------

    private ResultActions stats(String path, String query) throws Exception {
        return mockMvc.perform(authed(get("/api/stats" + path + "?" + query)));
    }

    private MockHttpServletRequestBuilder authed(MockHttpServletRequestBuilder builder) {
        return builder.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
    }

    private Instant noon(LocalDate date) {
        return date.atTime(LocalTime.NOON).atZone(SEOUL).toInstant();
    }

    private void insert(String type, Long amount, Long categoryId, Long paymentMethodId, Instant occurredAt) {
        insert(userId, type, amount, categoryId, paymentMethodId, occurredAt);
    }

    private void insert(long ownerId, String type, Long amount, Long categoryId,
                        Long paymentMethodId, Instant occurredAt) {
        jdbcTemplate.update("""
                INSERT INTO transactions (user_id, type, amount, category_id, payment_method_id, occurred_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """, ownerId, type, amount, categoryId, paymentMethodId, atUtc(occurredAt));
    }

    private void insertFromRule(String type, Long amount, Long categoryId, Instant occurredAt,
                                long ruleId, LocalDate occurrenceDate) {
        jdbcTemplate.update("""
                INSERT INTO transactions (user_id, type, amount, category_id, occurred_at,
                                          recurring_rule_id, recurring_occurrence_date)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, userId, type, amount, categoryId, atUtc(occurredAt), ruleId, occurrenceDate);
    }

    private long insertRule(long categoryIdValue) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO recurring_rules (user_id, type, category_id, amount, frequency, start_date)
                VALUES (?, 'EXPENSE', ?, 50000, 'MONTHLY', ?) RETURNING id
                """, Long.class, userId, categoryIdValue, analysisMonth);
    }

    private OffsetDateTime atUtc(Instant instant) {
        return OffsetDateTime.ofInstant(instant, ZoneOffset.UTC);
    }

    private String signUp(String email) throws Exception {
        String response = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", PASSWORD))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("accessToken").asText();
    }

    private long userIdOf(String email) {
        return jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
    }

    private long firstPaymentMethodId(long ownerId) {
        return jdbcTemplate.queryForObject(
                "SELECT id FROM payment_methods WHERE user_id = ? ORDER BY sort_order LIMIT 1",
                Long.class, ownerId);
    }

    private long createCategory(long ownerId, String type, String name) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO categories (user_id, type, name, icon, color, sort_order, is_default)
                VALUES (?, ?, ?, NULL, '#AABBCC', 99, FALSE) RETURNING id
                """, Long.class, ownerId, type, name);
    }
}
