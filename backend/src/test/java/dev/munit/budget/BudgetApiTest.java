package dev.munit.budget;

import static org.hamcrest.Matchers.closeTo;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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
import java.util.HashMap;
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

@AutoConfigureMockMvc
class BudgetApiTest extends IntegrationTestBase {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private String token;
    private long userId;
    private long foodId;
    private long salaryId;
    private LocalDate thisMonth;

    @BeforeEach
    void signUp() throws Exception {
        String response = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("email", "budget@munit.dev", "password", "munit-pass-1234"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        token = objectMapper.readTree(response).get("accessToken").asText();
        userId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, "budget@munit.dev");
        foodId = categoryId(userId, "EXPENSE", "식비");
        salaryId = categoryId(userId, "INCOME", "급여");
        thisMonth = LocalDate.now(SEOUL).withDayOfMonth(1);
    }

    @Test
    @DisplayName("만든 예산은 이번 기간을 판정하지 않고 진행률만 낸다")
    void createdBudgetShowsProgressWithoutJudgement() throws Exception {
        insertExpense(foodId, 85_000, recentInstant(thisMonth));

        create(Map.of("scope", "TOTAL", "periodUnit", "MONTH", "amount", 100_000))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.scope").value("TOTAL"))
                .andExpect(jsonPath("$.target").doesNotExist())
                .andExpect(jsonPath("$.amount").value(100_000))
                .andExpect(jsonPath("$.spent").value(85_000))
                .andExpect(jsonPath("$.level").value("WARN"))
                .andExpect(jsonPath("$.usageRate").value(closeTo(0.85, 1e-9)))
                .andExpect(jsonPath("$.firstPeriod").value(true))
                .andExpect(jsonPath("$.judgedAmount").doesNotExist());
    }

    @Test
    @DisplayName("기간 전에 있던 예산은 판정 금액이 기간 시작 시점 금액이다 — 기간 중 올린 금액은 진행률에만")
    void judgedAmountComesFromPeriodStart() throws Exception {
        long id = seedBudget("TOTAL", null, "MONTH", 350_000, thisMonth.minusMonths(2));
        addHistory(id, 400_000, recentInstant(thisMonth));
        jdbcTemplate.update("UPDATE budgets SET amount = 400000 WHERE id = ?", id);

        list("MONTH", LocalDate.now(SEOUL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.budgets[0].amount").value(400_000))
                .andExpect(jsonPath("$.budgets[0].judgedAmount").value(350_000))
                .andExpect(jsonPath("$.budgets[0].firstPeriod").value(false))
                .andExpect(jsonPath("$.totalCount").value(1))
                .andExpect(jsonPath("$.limit").value(30));
    }

    @Test
    @DisplayName("목록은 요청한 기간 단위만, 전체 → 카테고리 → 결제수단 순으로 낸다")
    void listsOnlyRequestedUnitInScopeOrder() throws Exception {
        create(Map.of("scope", "CATEGORY", "targetId", foodId, "periodUnit", "MONTH", "amount", 1000));
        create(Map.of("scope", "TOTAL", "periodUnit", "MONTH", "amount", 1000));
        create(Map.of("scope", "TOTAL", "periodUnit", "WEEK", "amount", 1000));

        list("MONTH", LocalDate.now(SEOUL))
                .andExpect(jsonPath("$.budgets.length()").value(2))
                .andExpect(jsonPath("$.budgets[0].scope").value("TOTAL"))
                .andExpect(jsonPath("$.budgets[1].scope").value("CATEGORY"))
                .andExpect(jsonPath("$.budgets[1].target.name").value("식비"))
                .andExpect(jsonPath("$.totalCount").value(3));
    }

    @Test
    @DisplayName("같은 대상·단위는 한 번만, 수입 카테고리는 대상이 될 수 없다")
    void rejectsDuplicateAndIncomeTarget() throws Exception {
        create(Map.of("scope", "TOTAL", "periodUnit", "MONTH", "amount", 1000)).andExpect(status().isCreated());
        create(Map.of("scope", "TOTAL", "periodUnit", "MONTH", "amount", 2000))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BUDGET_DUPLICATE"));
        create(Map.of("scope", "CATEGORY", "targetId", salaryId, "periodUnit", "MONTH", "amount", 1000))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BUDGET_TARGET_INVALID"));
        create(Map.of("scope", "TOTAL", "targetId", foodId, "periodUnit", "DAY", "amount", 1000))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BUDGET_TARGET_INVALID"));
    }

    @Test
    @DisplayName("30개를 넘기면 만들 수 없다")
    void enforcesLimit() throws Exception {
        for (int i = 0; i < 30; i++) {
            jdbcTemplate.update("""
                    INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                    VALUES (?, 'PAYMENT_METHOD', ?, 'MONTH', 1000)
                    """, userId, 10_000L + i);
        }
        create(Map.of("scope", "TOTAL", "periodUnit", "MONTH", "amount", 1000))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BUDGET_LIMIT_EXCEEDED"));
    }

    @Test
    @DisplayName("금액을 바꾸면 이력이 한 줄 늘고, 지워도 확정 결과는 남는다")
    void updateAddsHistoryAndDeleteKeepsResults() throws Exception {
        long id = seedBudget("TOTAL", null, "MONTH", 100_000, thisMonth.minusMonths(3));
        jdbcTemplate.update("""
                INSERT INTO budget_period_results
                    (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                VALUES (?, ?, ?, 100000, 40000, 'SUCCESS', 60000)
                """, id, thisMonth.minusMonths(2), thisMonth.minusMonths(1).minusDays(1));

        mockMvc.perform(authed(patch("/api/budgets/" + id))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("amount", 120_000))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(120_000));
        Integer historyRows = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM budget_amount_history WHERE budget_id = ?", Integer.class, id);
        org.assertj.core.api.Assertions.assertThat(historyRows).isEqualTo(2);

        mockMvc.perform(authed(delete("/api/budgets/" + id))).andExpect(status().isNoContent());
        mockMvc.perform(authed(get("/api/budgets/" + id + "/results"))).andExpect(status().isNotFound());
        Integer results = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM budget_period_results WHERE budget_id = ?", Integer.class, id);
        org.assertj.core.api.Assertions.assertThat(results).isEqualTo(1);
    }

    @Test
    @DisplayName("결과 이력은 확정분 최근순")
    void listsConfirmedResults() throws Exception {
        long id = seedBudget("TOTAL", null, "MONTH", 100_000, thisMonth.minusMonths(4));
        for (int back = 3; back >= 2; back--) {
            jdbcTemplate.update("""
                    INSERT INTO budget_period_results
                        (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                    VALUES (?, ?, ?, 100000, 40000, 'SUCCESS', 60000)
                    """, id, thisMonth.minusMonths(back), thisMonth.minusMonths(back - 1).minusDays(1));
        }
        // 매달 1~3일은 직전 달이 아직 유예 중이라 맨 앞에 확정 전(confirmed=false) 항목이 낀다 —
        // 확정분만 걸러 순서를 검증해 날짜에 관계없이 통과하게 한다.
        mockMvc.perform(authed(get("/api/budgets/" + id + "/results?limit=12")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.confirmed == true)].periodStart").value(contains(
                        thisMonth.minusMonths(2).toString(), thisMonth.minusMonths(3).toString())))
                .andExpect(jsonPath("$[?(@.confirmed == true)].outcome").value(contains("SUCCESS", "SUCCESS")))
                .andExpect(jsonPath("$[?(@.confirmed == true)].savedAmount").value(contains(60_000, 60_000)));
    }

    @Test
    @DisplayName("결과 이력은 유예 중인 최근 기간을 확정 전 상태로 먼저 낸다")
    void pendingResultsIncludeGracePeriods() throws Exception {
        LocalDate today = LocalDate.now(SEOUL);
        long id = seedDayBudget(100_000, today.minusDays(10), LocalTime.of(9, 0));
        insertExpense(foodId, 50_000, today.minusDays(1).atTime(12, 0).atZone(SEOUL).toInstant());
        // T-2 는 의도적으로 아무 기록도 넣지 않는다 — hasAnyRecord 가 사용자 단위라 다른 기록이 섞이면 안 된다.

        mockMvc.perform(authed(get("/api/budgets/" + id + "/results?limit=12")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].periodStart").value(today.minusDays(1).toString()))
                .andExpect(jsonPath("$[0].confirmed").value(false))
                .andExpect(jsonPath("$[0].outcome").value("SUCCESS"))
                .andExpect(jsonPath("$[1].periodStart").value(today.minusDays(2).toString()))
                .andExpect(jsonPath("$[1].confirmed").value(false))
                .andExpect(jsonPath("$[1].outcome").value("NO_RECORD"))
                .andExpect(jsonPath("$[2].periodStart").value(today.minusDays(3).toString()))
                .andExpect(jsonPath("$[2].confirmed").value(false));
    }

    @Test
    @DisplayName("지난 날짜(확정 전)를 목록으로 보면 실시간 계산한 확정 전 결과를 낸다")
    void pastDayNotYetConfirmedShowsLiveResult() throws Exception {
        LocalDate today = LocalDate.now(SEOUL);
        long id = seedDayBudget(100_000, today.minusDays(10), LocalTime.of(9, 0));
        insertExpense(foodId, 50_000, today.minusDays(1).atTime(12, 0).atZone(SEOUL).toInstant());

        list("DAY", today.minusDays(1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.budgets[0].applicable").value(true))
                .andExpect(jsonPath("$.budgets[0].result.confirmed").value(false))
                .andExpect(jsonPath("$.budgets[0].result.outcome").value("SUCCESS"));
    }

    @Test
    @DisplayName("예산을 만들기 전 날짜는 적용 대상이 아니다")
    void applicableFalseBeforeFirstHistory() throws Exception {
        LocalDate today = LocalDate.now(SEOUL);
        long id = seedDayBudget(100_000, today.minusDays(10), LocalTime.of(9, 0));

        list("DAY", today.minusDays(15))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.budgets[0].applicable").value(false))
                .andExpect(jsonPath("$.budgets[0].result").doesNotExist());
    }

    @Test
    @DisplayName("지난 기간 목록은 확정 결과를 담는다")
    void pastPeriodCarriesResult() throws Exception {
        long id = seedBudget("TOTAL", null, "MONTH", 100_000, thisMonth.minusMonths(4));
        LocalDate past = thisMonth.minusMonths(2);
        jdbcTemplate.update("""
                INSERT INTO budget_period_results
                    (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                VALUES (?, ?, ?, 100000, 130000, 'OVER', 0)
                """, id, past, past.plusMonths(1).minusDays(1));

        list("MONTH", past.plusDays(3))
                .andExpect(jsonPath("$.budgets[0].result.outcome").value("OVER"))
                .andExpect(jsonPath("$.budgets[0].result.confirmed").value(true))
                .andExpect(jsonPath("$.budgets[0].applicable").value(true));
    }

    @Test
    @DisplayName("지난 하루 기간에 예산이 둘이면 확정 결과를 한 번에 구해 둘 다 낸다")
    void pastDayListWithTwoBudgetsCarriesBothResults() throws Exception {
        LocalDate today = LocalDate.now(SEOUL);
        LocalDate past = today.minusDays(10);
        long totalId = seedDayBudget(100_000, today.minusDays(20), LocalTime.of(9, 0));
        long categoryId = jdbcTemplate.queryForObject("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, 'CATEGORY', ?, 'DAY', ?) RETURNING id
                """, Long.class, userId, foodId, 50_000);
        addHistory(categoryId, 50_000, today.minusDays(20).atStartOfDay(SEOUL).toInstant());

        jdbcTemplate.update("""
                INSERT INTO budget_period_results
                    (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                VALUES (?, ?, ?, 100000, 40000, 'SUCCESS', 60000)
                """, totalId, past, past);
        jdbcTemplate.update("""
                INSERT INTO budget_period_results
                    (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                VALUES (?, ?, ?, 50000, 60000, 'OVER', 0)
                """, categoryId, past, past);

        // DISPLAY_ORDER 로 TOTAL 이 먼저, CATEGORY 가 다음이다
        list("DAY", past)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.budgets.length()").value(2))
                .andExpect(jsonPath("$.budgets[0].id").value(totalId))
                .andExpect(jsonPath("$.budgets[0].result.outcome").value("SUCCESS"))
                .andExpect(jsonPath("$.budgets[0].result.confirmed").value(true))
                .andExpect(jsonPath("$.budgets[1].id").value(categoryId))
                .andExpect(jsonPath("$.budgets[1].result.outcome").value("OVER"))
                .andExpect(jsonPath("$.budgets[1].result.confirmed").value(true));
    }

    @Test
    @DisplayName("남의 예산은 수정·삭제·결과 조회 모두 못 찾음으로 막는다")
    void rejectsAccessToAnotherUsersBudget() throws Exception {
        long id = seedBudget("TOTAL", null, "MONTH", 100_000, thisMonth.minusMonths(1));
        String otherToken = signUp("budget-other@munit.dev");

        mockMvc.perform(patch("/api/budgets/" + id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("amount", 200_000))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("BUDGET_NOT_FOUND"));

        mockMvc.perform(delete("/api/budgets/" + id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("BUDGET_NOT_FOUND"));

        mockMvc.perform(get("/api/budgets/" + id + "/results")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("BUDGET_NOT_FOUND"));
    }

    @Test
    @DisplayName("지운 카테고리는 예산 대상이 될 수 없다")
    void rejectsDeletedCategoryTarget() throws Exception {
        jdbcTemplate.update("UPDATE categories SET deleted_at = now() WHERE id = ?", foodId);

        create(Map.of("scope", "CATEGORY", "targetId", foodId, "periodUnit", "MONTH", "amount", 1000))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BUDGET_TARGET_INVALID"));
    }

    private String signUp(String email) throws Exception {
        String response = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "munit-pass-1234"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("accessToken").asText();
    }

    // --- 도우미 -----------------------------------------------------------

    private ResultActions create(Map<String, Object> body) throws Exception {
        return mockMvc.perform(authed(post("/api/budgets"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new HashMap<>(body))));
    }

    private ResultActions list(String unit, LocalDate date) throws Exception {
        return mockMvc.perform(authed(get("/api/budgets?periodUnit=" + unit + "&date=" + date)));
    }

    private MockHttpServletRequestBuilder authed(MockHttpServletRequestBuilder builder) {
        return builder.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
    }

    private long seedBudget(String scope, Long targetId, String unit, long amount, LocalDate createdOn) {
        long id = jdbcTemplate.queryForObject("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, ?, ?, ?, ?) RETURNING id
                """, Long.class, userId, scope, targetId, unit, amount);
        addHistory(id, amount, createdOn.atStartOfDay(SEOUL).toInstant());
        return id;
    }

    private long seedDayBudget(long amount, LocalDate historyDate, LocalTime historyTime) {
        long id = jdbcTemplate.queryForObject("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, 'TOTAL', NULL, 'DAY', ?) RETURNING id
                """, Long.class, userId, amount);
        addHistory(id, amount, historyDate.atTime(historyTime).atZone(SEOUL).toInstant());
        return id;
    }

    // 월 첫 60초 안에 돌면 now - 60s 가 지난달로 넘어간다 — 기간 시작 1초 뒤를 바닥으로 둔다
    private Instant recentInstant(LocalDate periodStart) {
        Instant candidate = Instant.now().minusSeconds(60);
        Instant floor = periodStart.atStartOfDay(SEOUL).toInstant().plusSeconds(1);
        return candidate.isBefore(floor) ? floor : candidate;
    }

    private void addHistory(long budgetId, long amount, Instant at) {
        jdbcTemplate.update("INSERT INTO budget_amount_history (budget_id, amount, effective_at) VALUES (?, ?, ?)",
                budgetId, amount, OffsetDateTime.ofInstant(at, ZoneOffset.UTC));
    }

    private void insertExpense(long categoryId, long amount, Instant at) {
        jdbcTemplate.update("""
                INSERT INTO transactions (user_id, type, amount, category_id, occurred_at)
                VALUES (?, 'EXPENSE', ?, ?, ?)
                """, userId, amount, categoryId, OffsetDateTime.ofInstant(at, ZoneOffset.UTC));
    }
}
