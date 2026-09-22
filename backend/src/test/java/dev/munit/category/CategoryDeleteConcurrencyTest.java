package dev.munit.category;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import dev.munit.support.IntegrationTestBase;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * 카테고리 유형별 최소 1개 검증의 동시성 (할 일 #6). 마지막 2개를 동시에 지우면
 * 카운트만으로는 둘 다 통과해 0개가 남을 수 있었다 — 행 잠금으로 막는다(CategoryRepository 참고).
 *
 * <p>이 테스트는 실제 스레드 두 개가 실제 HTTP 요청을 거의 동시에 보낸다. `IntegrationTestBase`
 * 가 테스트 메서드에 트랜잭션을 씌우지 않기 때문에 두 요청이 각자 독립된 트랜잭션·커넥션으로
 * 실행돼 진짜 경쟁 상태를 재현한다.
 */
@AutoConfigureMockMvc
class CategoryDeleteConcurrencyTest extends IntegrationTestBase {

    private static final String PASSWORD = "munit-pass-1234";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("마지막 두 개를 동시에 지우면 하나만 성공하고 하나는 남는다")
    void onlyOneOfTwoConcurrentDeletesSucceedsOnTheLastTwo() throws Exception {
        String token = signUp("tester@munit.dev");
        long userId = userIdOf("tester@munit.dev");

        List<Long> expenseIds = jdbcTemplate.queryForList(
                "SELECT id FROM categories WHERE user_id = ? AND type = 'EXPENSE' AND deleted_at IS NULL ORDER BY id",
                Long.class, userId);
        assertThat(expenseIds.size()).isGreaterThan(2);

        // 마지막 둘만 남기고 나머지는 미리 지운다 — 이 부분은 경쟁 상태와 무관하다
        List<Long> toPreDelete = expenseIds.subList(0, expenseIds.size() - 2);
        jdbcTemplate.batchUpdate(
                "UPDATE categories SET deleted_at = now() WHERE id = ?",
                toPreDelete.stream().map(id -> new Object[]{id}).toList());

        long idA = expenseIds.get(expenseIds.size() - 2);
        long idB = expenseIds.get(expenseIds.size() - 1);

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch gate = new CountDownLatch(1);
        try {
            Callable<MvcResult> taskA = deleteTask(token, idA, gate);
            Callable<MvcResult> taskB = deleteTask(token, idB, gate);
            Future<MvcResult> futureA = pool.submit(taskA);
            Future<MvcResult> futureB = pool.submit(taskB);

            // 큐잉이 끝난 뒤 한 번에 풀어 두 요청이 최대한 겹치게 한다
            Thread.sleep(50);
            gate.countDown();

            int statusA = futureA.get().getResponse().getStatus();
            int statusB = futureB.get().getResponse().getStatus();

            List<Integer> statuses = List.of(statusA, statusB);
            assertThat(statuses).containsExactlyInAnyOrder(204, 400);

            MvcResult failed = statusA == 400 ? futureA.get() : futureB.get();
            JsonNode body = objectMapper.readTree(failed.getResponse().getContentAsString());
            assertThat(body.get("code").asText()).isEqualTo("CATEGORY_LAST_ONE");
        } finally {
            pool.shutdown();
        }

        long remaining = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM categories WHERE user_id = ? AND type = 'EXPENSE' AND deleted_at IS NULL",
                Long.class, userId);
        assertThat(remaining).isEqualTo(1);
    }

    private Callable<MvcResult> deleteTask(String token, long categoryId, CountDownLatch gate) {
        return () -> {
            gate.await();
            return mockMvc.perform(delete("/api/categories/" + categoryId)
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                    .andReturn();
        };
    }

    private String signUp(String email) throws Exception {
        String response = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email, "password", PASSWORD))))
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("accessToken").asText();
    }

    private long userIdOf(String email) {
        return jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
    }
}
