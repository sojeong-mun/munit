package dev.munit.transaction;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import dev.munit.support.IntegrationTestBase;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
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
class TransactionApiTest extends IntegrationTestBase {

    private static final Instant T1 = Instant.parse("2026-09-10T03:00:00Z");
    private static final Instant T2 = Instant.parse("2026-09-11T03:00:00Z");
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

    @BeforeEach
    void signUpAndResolveIds() throws Exception {
        token = signUp("tester@munit.dev");
        userId = userIdOf("tester@munit.dev");
        foodId = categoryId(userId, "EXPENSE", "식비");
        salaryId = categoryId(userId, "INCOME", "급여");
        cardId = firstPaymentMethodId(userId);
    }

    // --- 생성 -------------------------------------------------------------

    @Test
    @DisplayName("지출을 기록하면 201 과 함께 카테고리·결제수단이 객체로 실려 온다")
    void createsExpense() throws Exception {
        create(expense(12000L, foodId, cardId, T1, "점심"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.type").value("EXPENSE"))
                .andExpect(jsonPath("$.amount").value(12000))
                .andExpect(jsonPath("$.memo").value("점심"))
                .andExpect(jsonPath("$.recurring").value(false))
                .andExpect(jsonPath("$.category.id").value((int) foodId))
                .andExpect(jsonPath("$.category.name").value("식비"))
                .andExpect(jsonPath("$.category.deleted").value(false))
                .andExpect(jsonPath("$.paymentMethod.id").value((int) cardId));
    }

    @Test
    @DisplayName("결제수단 없이도 기록할 수 있고 응답의 결제수단은 비어 있다")
    void createsWithoutPaymentMethod() throws Exception {
        create(expense(3000L, foodId, null, T1, null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentMethod").doesNotExist())
                .andExpect(jsonPath("$.memo").doesNotExist());
    }

    @Test
    @DisplayName("0원·음수는 저장되지 않는다 (AC-2)")
    void rejectsNonPositiveAmount() throws Exception {
        create(expense(0L, foodId, null, T1, null)).andExpect(status().isBadRequest());
        create(expense(-1L, foodId, null, T1, null)).andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("금액·발생일시가 빠지면 저장되지 않는다")
    void rejectsMissingRequiredFields() throws Exception {
        Map<String, Object> noAmount = expense(1000L, foodId, null, T1, null);
        noAmount.remove("amount");
        create(noAmount).andExpect(status().isBadRequest());

        Map<String, Object> noOccurredAt = expense(1000L, foodId, null, T1, null);
        noOccurredAt.remove("occurredAt");
        create(noOccurredAt).andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("지출 거래에 수입 카테고리를 붙이면 400 이다")
    void rejectsCategoryTypeMismatch() throws Exception {
        create(expense(1000L, salaryId, null, T1, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("TRANSACTION_CATEGORY_TYPE_MISMATCH"));
    }

    @Test
    @DisplayName("남의 카테고리로는 기록할 수 없다")
    void rejectsOtherUsersCategory() throws Exception {
        long otherUserId = createUser("other@munit.dev");
        long otherFoodId = categoryId(otherUserId, "EXPENSE", "식비");

        create(expense(1000L, otherFoodId, null, T1, null))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("CATEGORY_NOT_FOUND"));
    }

    @Test
    @DisplayName("남의 결제수단으로는 기록할 수 없다")
    void rejectsOtherUsersPaymentMethod() throws Exception {
        long otherUserId = createUser("other@munit.dev");
        long otherCardId = firstPaymentMethodId(otherUserId);

        create(expense(1000L, foodId, otherCardId, T1, null))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("PAYMENT_METHOD_NOT_FOUND"));
    }

    @Test
    @DisplayName("미래 날짜도 기록할 수 있다 (#2)")
    void allowsFutureDate() throws Exception {
        Instant future = Instant.now().plus(30, ChronoUnit.DAYS);
        create(expense(1000L, foodId, null, future, null)).andExpect(status().isCreated());
    }

    @Test
    @DisplayName("공백뿐인 메모는 비워서 저장한다")
    void normalizesBlankMemo() throws Exception {
        create(expense(1000L, foodId, null, T1, "   "))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.memo").doesNotExist());
    }

    // --- 단건 조회·수정·삭제 ------------------------------------------------

    @Test
    @DisplayName("단건 조회는 본인 기록만 보여 준다")
    void findsOwnTransactionOnly() throws Exception {
        long id = createAndGetId(expense(5000L, foodId, null, T1, null));

        mockMvc.perform(authed(get("/api/transactions/" + id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(5000));

        String otherToken = signUp("other@munit.dev");
        mockMvc.perform(get("/api/transactions/" + id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRANSACTION_NOT_FOUND"));
    }

    @Test
    @DisplayName("수정하면 금액·결제수단·발생일시가 함께 바뀐다")
    void updatesTransaction() throws Exception {
        long id = createAndGetId(expense(5000L, foodId, cardId, T1, "점심"));

        mockMvc.perform(authed(patch("/api/transactions/" + id))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(expense(7000L, foodId, null, T2, "저녁"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(7000))
                .andExpect(jsonPath("$.memo").value("저녁"))
                .andExpect(jsonPath("$.paymentMethod").doesNotExist())
                .andExpect(jsonPath("$.occurredAt").value(T2.toString()));
    }

    @Test
    @DisplayName("수정에서도 카테고리 유형 불일치는 막는다")
    void rejectsMismatchOnUpdate() throws Exception {
        long id = createAndGetId(expense(5000L, foodId, null, T1, null));

        mockMvc.perform(authed(patch("/api/transactions/" + id))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(expense(5000L, salaryId, null, T1, null))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("TRANSACTION_CATEGORY_TYPE_MISMATCH"));
    }

    @Test
    @DisplayName("삭제는 soft delete 이며 목록·단건에서 사라진다")
    void softDeletes() throws Exception {
        long id = createAndGetId(expense(5000L, foodId, null, T1, null));

        mockMvc.perform(authed(delete("/api/transactions/" + id))).andExpect(status().isNoContent());

        Integer deletedRows = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM transactions WHERE id = ? AND deleted_at IS NOT NULL",
                Integer.class, id);
        assertThat(deletedRows).isEqualTo(1);

        mockMvc.perform(authed(get("/api/transactions/" + id))).andExpect(status().isNotFound());
        mockMvc.perform(authed(get("/api/transactions"))).andExpect(jsonPath("$.items").isEmpty());
    }

    @Test
    @DisplayName("이미 지운 기록은 다시 지울 수 없다")
    void rejectsDoubleDelete() throws Exception {
        long id = createAndGetId(expense(5000L, foodId, null, T1, null));
        mockMvc.perform(authed(delete("/api/transactions/" + id))).andExpect(status().isNoContent());
        mockMvc.perform(authed(delete("/api/transactions/" + id))).andExpect(status().isNotFound());
    }

    // --- 목록 -------------------------------------------------------------

    @Test
    @DisplayName("목록은 발생일시 내림차순이고 남의 기록은 섞이지 않는다")
    void listsOwnTransactionsNewestFirst() throws Exception {
        createAndGetId(expense(1000L, foodId, null, T1, "먼저"));
        createAndGetId(expense(2000L, foodId, null, T2, "나중"));

        String otherToken = signUp("other@munit.dev");
        long otherUserId = userIdOf("other@munit.dev");
        mockMvc.perform(post("/api/transactions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(expense(9999L, categoryId(otherUserId, "EXPENSE", "식비"), null, T2, null))))
                .andExpect(status().isCreated());

        mockMvc.perform(authed(get("/api/transactions")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].memo").value("나중"))
                .andExpect(jsonPath("$.items[1].memo").value("먼저"))
                .andExpect(jsonPath("$.nextCursor").doesNotExist());
    }

    @Test
    @DisplayName("기간 필터는 반개구간이라 to 와 같은 시각은 빠진다")
    void filtersHalfOpenRange() throws Exception {
        createAndGetId(expense(1000L, foodId, null, T1, "경계 안"));
        createAndGetId(expense(2000L, foodId, null, T2, "경계 밖"));

        mockMvc.perform(authed(get("/api/transactions"))
                        .param("from", T1.toString())
                        .param("to", T2.toString()))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].memo").value("경계 안"));
    }

    @Test
    @DisplayName("유형·카테고리 다중 필터가 함께 걸린다")
    void filtersByTypeAndCategories() throws Exception {
        long cafeId = createCategory(userId, "EXPENSE", "카페");
        createAndGetId(expense(1000L, foodId, null, T1, "식비"));
        createAndGetId(expense(2000L, cafeId, null, T1, "카페"));
        createAndGetId(income(3000L, salaryId, T1, "급여"));

        mockMvc.perform(authed(get("/api/transactions")).param("type", "EXPENSE"))
                .andExpect(jsonPath("$.items.length()").value(2));

        mockMvc.perform(authed(get("/api/transactions"))
                        .param("categoryId", String.valueOf(foodId))
                        .param("categoryId", String.valueOf(cafeId)))
                .andExpect(jsonPath("$.items.length()").value(2));

        mockMvc.perform(authed(get("/api/transactions"))
                        .param("type", "INCOME")
                        .param("categoryId", String.valueOf(foodId)))
                .andExpect(jsonPath("$.items").isEmpty());
    }

    @Test
    @DisplayName("결제수단 필터가 걸린다")
    void filtersByPaymentMethod() throws Exception {
        createAndGetId(expense(1000L, foodId, cardId, T1, "카드로 결제"));
        createAndGetId(expense(2000L, foodId, null, T1, "결제수단 미지정"));

        mockMvc.perform(authed(get("/api/transactions"))
                        .param("paymentMethodId", String.valueOf(cardId)))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].memo").value("카드로 결제"));
    }

    @Test
    @DisplayName("발생일시가 모두 같아도 커서 페이지에서 누락·중복이 없다")
    void paginatesWithoutGapOrDuplicateOnTiedTimestamps() throws Exception {
        for (int i = 0; i < 7; i++) {
            createAndGetId(expense(1000L + i, foodId, null, T1, "기록 " + i));
        }

        List<Integer> collected = new ArrayList<>();
        String cursor = null;
        for (int page = 0; page < 5; page++) {
            MockHttpServletRequestBuilder request = authed(get("/api/transactions")).param("size", "3");
            if (cursor != null) {
                request = request.param("cursor", cursor);
            }

            JsonNode body = objectMapper.readTree(mockMvc.perform(request)
                    .andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString());
            body.get("items").forEach(item -> collected.add(item.get("id").asInt()));

            JsonNode next = body.get("nextCursor");
            if (next == null || next.isNull()) {
                break;
            }
            cursor = next.asText();
        }

        assertThat(collected).hasSize(7).doesNotHaveDuplicates();
    }

    @Test
    @DisplayName("size 는 1~100 으로 조인다")
    void clampsSize() throws Exception {
        for (int i = 0; i < 3; i++) {
            createAndGetId(expense(1000L + i, foodId, null, T1, "기록 " + i));
        }

        mockMvc.perform(authed(get("/api/transactions")).param("size", "0"))
                .andExpect(jsonPath("$.items.length()").value(1));
        mockMvc.perform(authed(get("/api/transactions")).param("size", "9999"))
                .andExpect(jsonPath("$.items.length()").value(3));
    }

    @Test
    @DisplayName("손상된 커서는 400 으로 막는다")
    void rejectsBrokenCursor() throws Exception {
        mockMvc.perform(authed(get("/api/transactions")).param("cursor", "not-a-cursor!!"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_CURSOR"));
    }

    @Test
    @DisplayName("카테고리를 지워도 과거 기록은 이름을 잃지 않고 deleted 로 표시된다 (#3)")
    void keepsCategoryNameAfterCategoryDeleted() throws Exception {
        long cafeId = createCategory(userId, "EXPENSE", "카페");
        createAndGetId(expense(4500L, cafeId, null, T1, "아메리카노"));

        mockMvc.perform(authed(delete("/api/categories/" + cafeId))).andExpect(status().isNoContent());

        mockMvc.perform(authed(get("/api/transactions")))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].category.name").value("카페"))
                .andExpect(jsonPath("$.items[0].category.deleted").value(true));
    }

    @Test
    @DisplayName("인증 없이는 어떤 기록도 다루지 못한다")
    void requiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/transactions")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/transactions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(expense(1000L, foodId, null, T1, null))))
                .andExpect(status().isUnauthorized());
    }

    // --- 도우미 -----------------------------------------------------------

    private Map<String, Object> expense(Long amount, Long categoryId, Long paymentMethodId,
                                        Instant occurredAt, String memo) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", "EXPENSE");
        body.put("amount", amount);
        body.put("categoryId", categoryId);
        body.put("paymentMethodId", paymentMethodId);
        body.put("occurredAt", occurredAt.toString());
        body.put("memo", memo);
        return body;
    }

    private Map<String, Object> income(Long amount, Long categoryId, Instant occurredAt, String memo) {
        Map<String, Object> body = expense(amount, categoryId, null, occurredAt, memo);
        body.put("type", "INCOME");
        return body;
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }

    private ResultActions create(Map<String, Object> body) throws Exception {
        return mockMvc.perform(authed(post("/api/transactions"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(body)));
    }

    private long createAndGetId(Map<String, Object> body) throws Exception {
        String response = create(body).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("id").asLong();
    }

    private MockHttpServletRequestBuilder authed(MockHttpServletRequestBuilder builder) {
        return builder.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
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

    private long createCategory(long ownerId, String type, String name) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO categories (user_id, type, name, icon, color, sort_order, is_default)
                VALUES (?, ?, ?, NULL, '#AABBCC', 99, FALSE) RETURNING id
                """, Long.class, ownerId, type, name);
    }
}
