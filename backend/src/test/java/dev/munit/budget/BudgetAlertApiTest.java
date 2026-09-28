package dev.munit.budget;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.munit.support.IntegrationTestBase;
import java.time.Instant;
import java.time.LocalDate;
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

@AutoConfigureMockMvc
class BudgetAlertApiTest extends IntegrationTestBase {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private String token;
    private long userId;
    private long foodId;
    private long cafeId;

    @BeforeEach
    void seed() throws Exception {
        String response = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("email", "alert@munit.dev", "password", "munit-pass-1234"))))
                .andReturn().getResponse().getContentAsString();
        token = objectMapper.readTree(response).get("accessToken").asText();
        userId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, "alert@munit.dev");
        foodId = categoryId(userId, "EXPENSE", "식비");
        cafeId = categoryId(userId, "EXPENSE", "카페·간식");
        jdbcTemplate.update("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, 'CATEGORY', ?, 'MONTH', 100000)
                """, userId, foodId);
    }

    @Test
    @DisplayName("80% 를 새로 넘는 저장에만 경고를 담는다. 기존 필드는 그대로 평평하게 나온다")
    void alertsOnCrossing80() throws Exception {
        save(Map.of("amount", 70_000)).andExpect(jsonPath("$.budgetAlerts.length()").value(0));
        save(Map.of("amount", 15_000))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.amount").value(15_000))
                .andExpect(jsonPath("$.budgetAlerts[0].threshold").value(80))
                .andExpect(jsonPath("$.budgetAlerts[0].label").value("식비 · 월 예산"));
        save(Map.of("amount", 1_000)).andExpect(jsonPath("$.budgetAlerts.length()").value(0));
    }

    @Test
    @DisplayName("100% 초과 진입은 80 보다 우선이고, 딱 100% 는 초과가 아니다")
    void alertsOnCrossing100() throws Exception {
        save(Map.of("amount", 90_000));
        save(Map.of("amount", 10_000)).andExpect(jsonPath("$.budgetAlerts.length()").value(0));
        save(Map.of("amount", 1)).andExpect(jsonPath("$.budgetAlerts[0].threshold").value(100));
    }

    @Test
    @DisplayName("미래 날짜 기록은 예정이라 경고하지 않는다")
    void futureDoesNotAlert() throws Exception {
        save(Map.of("amount", 99_000, "occurredAt", Instant.now().plusSeconds(86_400).toString()))
                .andExpect(jsonPath("$.budgetAlerts.length()").value(0));
    }

    @Test
    @DisplayName("다른 카테고리로 옮기면 늘어난 예산만 판단한다")
    void moveBetweenBudgets() throws Exception {
        jdbcTemplate.update("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, 'CATEGORY', ?, 'MONTH', 10000)
                """, userId, cafeId);
        String body = save(Map.of("amount", 90_000)).andReturn().getResponse().getContentAsString();
        long id = objectMapper.readTree(body).get("id").asLong();

        Map<String, Object> moved = new HashMap<>(base());
        moved.put("categoryId", cafeId);
        moved.put("amount", 9_000);
        mockMvc.perform(patch("/api/transactions/" + id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(moved)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.budgetAlerts.length()").value(1))
                .andExpect(jsonPath("$.budgetAlerts[0].label").value("카페·간식 · 월 예산"))
                .andExpect(jsonPath("$.budgetAlerts[0].threshold").value(80));
    }

    private Map<String, Object> base() {
        Map<String, Object> body = new HashMap<>();
        body.put("type", "EXPENSE");
        body.put("categoryId", foodId);
        body.put("occurredAt", recentInstant().toString());
        return body;
    }

    // 월 첫 60초 안에 돌면 now - 60s 가 지난달로 넘어간다 — 기간 시작 1초 뒤를 바닥으로 둔다
    private Instant recentInstant() {
        Instant candidate = Instant.now().minusSeconds(60);
        Instant floor = LocalDate.now(SEOUL).withDayOfMonth(1).atStartOfDay(SEOUL).toInstant().plusSeconds(1);
        return candidate.isBefore(floor) ? floor : candidate;
    }

    private ResultActions save(Map<String, Object> overrides) throws Exception {
        Map<String, Object> body = base();
        body.putAll(overrides);
        return mockMvc.perform(post("/api/transactions")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }
}
