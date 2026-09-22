package dev.munit.recurring;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.munit.support.IntegrationTestBase;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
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
 * 스케줄러가 읽는 규칙을 사람이 만드는 쪽의 계약. 날짜는 스케줄러와 같은 기준인
 * 서비스 표준시(Asia/Seoul)의 "오늘"에 맞춰 상대적으로 만든다.
 */
@AutoConfigureMockMvc
class RecurringRuleApiTest extends IntegrationTestBase {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final String PASSWORD = "munit-pass-1234";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String token;
    private long userId;
    private long foodId;
    private long salaryId;
    private long cardId;
    private LocalDate today;

    @BeforeEach
    void signUpAndResolveIds() throws Exception {
        token = signUp("recurring@munit.dev");
        userId = userIdOf("recurring@munit.dev");
        foodId = categoryId(userId, "EXPENSE", "식비");
        salaryId = categoryId(userId, "INCOME", "급여");
        cardId = firstPaymentMethodId(userId);
        today = LocalDate.now(SEOUL);
    }

    // --- 생성 -------------------------------------------------------------

    @Test
    @DisplayName("규칙을 만들면 201 과 함께 상태·다음 발생일이 계산돼 온다")
    void createsDailyRule() throws Exception {
        create(daily(9_900L, foodId, cardId))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.type").value("EXPENSE"))
                .andExpect(jsonPath("$.amount").value(9_900))
                .andExpect(jsonPath("$.frequency").value("DAILY"))
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.nextOccurrenceDate").value(today.toString()))
                .andExpect(jsonPath("$.category.name").value("식비"))
                .andExpect(jsonPath("$.paymentMethod.id").value((int) cardId));
    }

    @Test
    @DisplayName("매일 반복에 반복일을 붙이면 거절한다")
    void rejectsRepeatDayOnDailyRule() throws Exception {
        Map<String, Object> body = daily(1_000L, foodId, null);
        body.put("repeatDay", 3);

        create(body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("RECURRING_RULE_INVALID_REPEAT_DAY"));
    }

    @Test
    @DisplayName("매주 반복은 요일이 없으면 거절한다")
    void rejectsWeeklyRuleWithoutRepeatDay() throws Exception {
        Map<String, Object> body = daily(1_000L, foodId, null);
        body.put("frequency", "WEEKLY");

        create(body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("RECURRING_RULE_INVALID_REPEAT_DAY"));
    }

    @Test
    @DisplayName("종료일이 시작일보다 앞서면 거절한다")
    void rejectsInvertedPeriod() throws Exception {
        Map<String, Object> body = daily(1_000L, foodId, null);
        body.put("endDate", today.minusDays(1).toString());

        create(body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("RECURRING_RULE_INVALID_PERIOD"));
    }

    @Test
    @DisplayName("지출 규칙에 수입 카테고리를 붙이면 거절한다")
    void rejectsMismatchedCategoryType() throws Exception {
        create(daily(1_000L, salaryId, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("TRANSACTION_CATEGORY_TYPE_MISMATCH"));
    }

    @Test
    @DisplayName("남의 카테고리로는 규칙을 만들 수 없다")
    void rejectsForeignCategory() throws Exception {
        signUp("stranger@munit.dev");
        long strangerId = userIdOf("stranger@munit.dev");

        create(daily(1_000L, categoryId(strangerId, "EXPENSE", "식비"), null))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("CATEGORY_NOT_FOUND"));
    }

    @Test
    @DisplayName("매월 규칙의 다음 발생일은 반복일로 잡힌다")
    void computesNextOccurrenceForMonthlyRule() throws Exception {
        LocalDate start = today.withDayOfMonth(1);
        Map<String, Object> body = daily(300_000L, foodId, null);
        body.put("frequency", "MONTHLY");
        body.put("repeatDay", 28);
        body.put("startDate", start.toString());

        LocalDate expected = today.getDayOfMonth() <= 28
                ? today.withDayOfMonth(28)
                : today.plusMonths(1).withDayOfMonth(28);

        create(body)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nextOccurrenceDate").value(expected.toString()));
    }

    // --- 목록 -------------------------------------------------------------

    @Test
    @DisplayName("기본 목록은 활성과 중지를 보여 주고 종료된 규칙만 뺀다")
    void listsActiveAndPausedByDefault() throws Exception {
        long activeId = createAndGetId(daily(1_000L, foodId, null));
        long pausedId = createAndGetId(daily(2_000L, foodId, null));
        changeActive(pausedId, false).andExpect(status().isOk());
        long endedId = createAndGetId(endedRule(3_000L));

        list("")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value((int) activeId))
                .andExpect(jsonPath("$[0].status").value("ACTIVE"))
                .andExpect(jsonPath("$[1].id").value((int) pausedId))
                .andExpect(jsonPath("$[1].status").value("PAUSED"))
                .andExpect(jsonPath("$[?(@.id == %d)]".formatted(endedId)).isEmpty());
    }

    @Test
    @DisplayName("includeEnded 를 켜면 종료된 규칙이 맨 뒤에 붙는다")
    void includesEndedRulesOnDemand() throws Exception {
        createAndGetId(daily(1_000L, foodId, null));
        long endedId = createAndGetId(endedRule(3_000L));

        list("includeEnded=true")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1].id").value((int) endedId))
                .andExpect(jsonPath("$[1].status").value("ENDED"));
    }

    @Test
    @DisplayName("중지와 종료가 함께 성립하면 종료로 표시한다 — 켜도 되살아나지 않기 때문이다")
    void endedWinsOverPaused() throws Exception {
        long ruleId = createAndGetId(endedRule(3_000L));
        changeActive(ruleId, false).andExpect(status().isOk());

        list("includeEnded=true")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].active").value(false))
                .andExpect(jsonPath("$[0].status").value("ENDED"))
                .andExpect(jsonPath("$[0].nextOccurrenceDate").doesNotExist());
    }

    @Test
    @DisplayName("유형 필터는 그 유형의 규칙만 남긴다")
    void filtersByType() throws Exception {
        createAndGetId(daily(1_000L, foodId, null));
        Map<String, Object> incomeRule = daily(2_000_000L, salaryId, null);
        incomeRule.put("type", "INCOME");
        createAndGetId(incomeRule);

        list("type=INCOME")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].type").value("INCOME"));
    }

    /**
     * 결정(할 일 #7, 2026-09-22): 결제수단이 지워져도 규칙은 그대로 두고 표시만 "삭제됨"이다.
     * 카테고리와 달리 자동 중지하지 않는다 — 결제수단은 금액·주기의 근거가 아니라 부가 정보라서다.
     * 스케줄러도 같은 정책으로 참조를 그대로 두고 계속 생성한다(RecurringGenerationTest 참고).
     */
    @Test
    @DisplayName("결제수단이 삭제돼도 규칙은 남고 결제수단은 deleted=true 로 표시된다")
    void keepsRuleWhenPaymentMethodIsDeleted() throws Exception {
        long ruleId = createAndGetId(daily(9_900L, foodId, cardId));

        jdbcTemplate.update("UPDATE payment_methods SET deleted_at = now() WHERE id = ?", cardId);

        list("")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == %d)].paymentMethod.id".formatted(ruleId)).value((int) cardId))
                .andExpect(jsonPath("$[?(@.id == %d)].paymentMethod.deleted".formatted(ruleId)).value(true))
                .andExpect(jsonPath("$[?(@.id == %d)].active".formatted(ruleId)).value(true));
    }

    // --- 수정·중지·삭제 ----------------------------------------------------

    @Test
    @DisplayName("수정은 금액·주기·기간을 한 번에 바꾼다")
    void updatesRule() throws Exception {
        long ruleId = createAndGetId(daily(1_000L, foodId, cardId));

        Map<String, Object> body = daily(45_000L, foodId, null);
        body.put("frequency", "WEEKLY");
        body.put("repeatDay", 1);
        body.put("memo", "주간 정기 결제");

        mockMvc.perform(authed(patch("/api/recurring-rules/" + ruleId))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(45_000))
                .andExpect(jsonPath("$.frequency").value("WEEKLY"))
                .andExpect(jsonPath("$.repeatDay").value(1))
                .andExpect(jsonPath("$.memo").value("주간 정기 결제"))
                .andExpect(jsonPath("$.paymentMethod").doesNotExist());
    }

    @Test
    @DisplayName("중지하면 다음 발생일이 사라지고 규칙 자체는 남는다")
    void pausingKeepsTheRule() throws Exception {
        long ruleId = createAndGetId(daily(1_000L, foodId, null));

        changeActive(ruleId, false)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false))
                .andExpect(jsonPath("$.status").value("PAUSED"))
                .andExpect(jsonPath("$.nextOccurrenceDate").doesNotExist());

        changeActive(ruleId, true)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.nextOccurrenceDate").value(today.toString()));
    }

    @Test
    @DisplayName("규칙을 지워도 이미 만들어진 거래는 남는다")
    void deletingRuleKeepsGeneratedTransactions() throws Exception {
        long ruleId = createAndGetId(daily(1_000L, foodId, null));
        insertGeneratedTransaction(ruleId, today.minusDays(1));

        mockMvc.perform(authed(delete("/api/recurring-rules/" + ruleId)))
                .andExpect(status().isNoContent());

        list("includeEnded=true")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        mockMvc.perform(authed(get("/api/transactions")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].recurring").value(true))
                .andExpect(jsonPath("$.items[0].recurringRuleId").value((int) ruleId));
    }

    @Test
    @DisplayName("지운 규칙은 더 이상 조회되지 않는다")
    void deletedRuleIsGone() throws Exception {
        long ruleId = createAndGetId(daily(1_000L, foodId, null));
        mockMvc.perform(authed(delete("/api/recurring-rules/" + ruleId)))
                .andExpect(status().isNoContent());

        mockMvc.perform(authed(get("/api/recurring-rules/" + ruleId)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RECURRING_RULE_NOT_FOUND"));
    }

    @Test
    @DisplayName("남의 규칙은 보이지도 고쳐지지도 않는다")
    void isolatesUsers() throws Exception {
        long ruleId = createAndGetId(daily(1_000L, foodId, null));
        String otherToken = signUp("other@munit.dev");

        mockMvc.perform(get("/api/recurring-rules/" + ruleId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/recurring-rules/" + ruleId + "/active")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("active", false))))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("인증 없이는 규칙을 다루지 못한다")
    void requiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/recurring-rules")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/recurring-rules")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(daily(1_000L, foodId, null))))
                .andExpect(status().isUnauthorized());
    }

    // --- 도우미 -----------------------------------------------------------

    private Map<String, Object> daily(Long amount, Long categoryId, Long paymentMethodId) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", "EXPENSE");
        body.put("amount", amount);
        body.put("categoryId", categoryId);
        body.put("paymentMethodId", paymentMethodId);
        body.put("memo", null);
        body.put("frequency", "DAILY");
        body.put("repeatDay", null);
        body.put("startDate", today.toString());
        body.put("endDate", null);
        return body;
    }

    /** 종료일이 이미 지난 규칙. 만들 때는 유효한 기간이어야 하므로 과거 구간으로 잡는다 */
    private Map<String, Object> endedRule(Long amount) {
        Map<String, Object> body = daily(amount, foodId, null);
        body.put("startDate", today.minusDays(10).toString());
        body.put("endDate", today.minusDays(5).toString());
        return body;
    }

    private ResultActions create(Map<String, Object> body) throws Exception {
        return mockMvc.perform(authed(post("/api/recurring-rules"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(body)));
    }

    private long createAndGetId(Map<String, Object> body) throws Exception {
        String response = create(body).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("id").asLong();
    }

    private ResultActions changeActive(long ruleId, boolean active) throws Exception {
        return mockMvc.perform(authed(patch("/api/recurring-rules/" + ruleId + "/active"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("active", active))));
    }

    private ResultActions list(String query) throws Exception {
        String path = query.isEmpty() ? "/api/recurring-rules" : "/api/recurring-rules?" + query;
        return mockMvc.perform(authed(get(path)));
    }

    private void insertGeneratedTransaction(long ruleId, LocalDate occurrenceDate) {
        jdbcTemplate.update("""
                INSERT INTO transactions (user_id, type, amount, category_id, occurred_at,
                                          recurring_rule_id, recurring_occurrence_date)
                VALUES (?, 'EXPENSE', 1000, ?, ?, ?, ?)
                """, userId, foodId,
                OffsetDateTime.ofInstant(
                        occurrenceDate.atTime(LocalTime.NOON).atZone(SEOUL).toInstant(), ZoneOffset.UTC),
                ruleId, occurrenceDate);
    }

    private MockHttpServletRequestBuilder authed(MockHttpServletRequestBuilder builder) {
        return builder.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }

    private String signUp(String email) throws Exception {
        String response = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", email, "password", PASSWORD))))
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
}
