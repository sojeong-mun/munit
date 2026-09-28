package dev.munit.domain.budget;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/** 확정 결과. 스케줄러가 두 번 돌아도 한 줄만 남도록 ON CONFLICT 로 넣는다 */
@Repository
@RequiredArgsConstructor
public class BudgetResultRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public record Row(long id, long budgetId, LocalDate periodStart, LocalDate periodEnd, long judgedAmount,
                      long spent, BudgetOutcome outcome, long savedAmount, Instant confirmedAt) {}

    public Optional<Long> insertIfAbsent(long budgetId, LocalDate periodStart, LocalDate periodEnd,
                                         long judged, long spent, BudgetOutcome outcome, long saved) {
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("budgetId", budgetId)
                .addValue("start", periodStart)
                .addValue("end", periodEnd)
                .addValue("judged", judged)
                .addValue("spent", spent)
                .addValue("outcome", outcome.name())
                .addValue("saved", saved);
        List<Long> ids = jdbc.queryForList("""
                INSERT INTO budget_period_results
                    (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                VALUES (:budgetId, :start, :end, :judged, :spent, :outcome, :saved)
                ON CONFLICT (budget_id, period_start) DO NOTHING
                RETURNING id
                """, params, Long.class);
        return ids.stream().findFirst();
    }

    public Optional<Row> find(long budgetId, LocalDate periodStart) {
        return jdbc.query("""
                SELECT * FROM budget_period_results WHERE budget_id = :budgetId AND period_start = :start
                """, new MapSqlParameterSource().addValue("budgetId", budgetId).addValue("start", periodStart),
                BudgetResultRepository::map).stream().findFirst();
    }

    /** 목록 화면용 — 예산마다 따로 부르면 N+1 이 된다(설계서 §5) */
    public Map<Long, Row> findAll(Collection<Long> budgetIds, LocalDate periodStart) {
        if (budgetIds.isEmpty()) {
            return Map.of();
        }
        List<Row> rows = jdbc.query("""
                SELECT id, budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount,
                       confirmed_at
                  FROM budget_period_results
                 WHERE budget_id IN (:budgetIds) AND period_start = :start
                """,
                new MapSqlParameterSource().addValue("budgetIds", budgetIds).addValue("start", periodStart),
                BudgetResultRepository::map);
        return rows.stream().collect(Collectors.toMap(Row::budgetId, Function.identity()));
    }

    public List<Row> recent(long budgetId, int limit) {
        return jdbc.query("""
                SELECT * FROM budget_period_results WHERE budget_id = :budgetId
                 ORDER BY period_start DESC LIMIT :limit
                """, new MapSqlParameterSource().addValue("budgetId", budgetId).addValue("limit", limit),
                BudgetResultRepository::map);
    }

    public Optional<LocalDate> latestStart(long budgetId) {
        return Optional.ofNullable(jdbc.queryForObject(
                "SELECT MAX(period_start) FROM budget_period_results WHERE budget_id = :budgetId",
                new MapSqlParameterSource("budgetId", budgetId), LocalDate.class));
    }

    private static Row map(ResultSet rs, int rowNum) throws SQLException {
        return new Row(
                rs.getLong("id"),
                rs.getLong("budget_id"),
                rs.getObject("period_start", LocalDate.class),
                rs.getObject("period_end", LocalDate.class),
                rs.getLong("judged_amount"),
                rs.getLong("spent"),
                BudgetOutcome.valueOf(rs.getString("outcome")),
                rs.getLong("saved_amount"),
                rs.getObject("confirmed_at", OffsetDateTime.class).toInstant());
    }
}
