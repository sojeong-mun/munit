package dev.munit.domain.budget;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 같은 기간의 예산 여러 개를 쿼리 하나로 집계한다(설계서 §5) — 예산마다 따로 부르면 목록 화면이 N 번 돈다.
 * 열 이름은 인덱스로 만들고 값은 모두 바인딩 변수라 동적 SQL 이어도 주입 여지가 없다.
 */
@Repository
@RequiredArgsConstructor
public class BudgetUsageRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public record Usage(long spent, long scheduled) {}

    public Map<Long, Usage> usage(Long userId, List<Budget> budgets, Instant from, Instant to, Instant now) {
        if (budgets.isEmpty()) {
            return Map.of();
        }
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("from", utc(from))
                .addValue("to", utc(to))
                .addValue("now", utc(now));

        StringBuilder columns = new StringBuilder();
        for (int i = 0; i < budgets.size(); i++) {
            Budget budget = budgets.get(i);
            String target = switch (budget.getScope()) {
                case TOTAL -> "TRUE";
                case CATEGORY -> "t.category_id = :target" + i;
                case PAYMENT_METHOD -> "t.payment_method_id = :target" + i;
            };
            if (budget.getTargetId() != null) {
                params.addValue("target" + i, budget.getTargetId());
            }
            if (i > 0) {
                columns.append(",\n");
            }
            columns.append("COALESCE(SUM(t.amount) FILTER (WHERE ").append(target)
                    .append(" AND t.occurred_at <= :now), 0) AS s").append(i).append(",\n")
                    .append("COALESCE(SUM(t.amount) FILTER (WHERE ").append(target)
                    .append(" AND t.occurred_at > :now), 0) AS f").append(i);
        }

        String sql = "SELECT " + columns + """

                  FROM transactions t
                 WHERE t.user_id = :userId
                   AND t.deleted_at IS NULL
                   AND t.type = 'EXPENSE'
                   AND t.occurred_at >= :from
                   AND t.occurred_at < :to
                """;

        return jdbc.queryForObject(sql, params, (rs, rowNum) -> {
            Map<Long, Usage> result = new HashMap<>();
            for (int i = 0; i < budgets.size(); i++) {
                result.put(budgets.get(i).getId(), new Usage(rs.getLong("s" + i), rs.getLong("f" + i)));
            }
            return result;
        });
    }

    public boolean hasAnyRecord(Long userId, Instant from, Instant to) {
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("from", utc(from))
                .addValue("to", utc(to));
        Boolean exists = jdbc.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM transactions t
                     WHERE t.user_id = :userId
                       AND t.deleted_at IS NULL
                       AND t.occurred_at >= :from
                       AND t.occurred_at < :to)
                """, params, Boolean.class);
        return Boolean.TRUE.equals(exists);
    }

    private static OffsetDateTime utc(Instant instant) {
        return OffsetDateTime.ofInstant(instant, ZoneOffset.UTC);
    }
}
