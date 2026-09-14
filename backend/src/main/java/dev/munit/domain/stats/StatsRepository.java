package dev.munit.domain.stats;

import dev.munit.common.TransactionType;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 통계 집계 전용 네이티브 쿼리(#7). 목록의 동적 필터만 QueryDSL 이다.
 *
 * <p>{@code WHERE} 절에 {@code AT TIME ZONE} 을 쓰지 않는다 — {@code occurred_at} 인덱스를 타지 못한다.
 * 표준시 변환은 버킷을 만드는 {@code SELECT}/{@code GROUP BY} 에서만 한다.
 */
@Repository
@RequiredArgsConstructor
public class StatsRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public record TypeTotal(TransactionType type, long amount, long count) {}

    public record BreakdownRow(Long id, String key, String label, boolean deleted, long amount, long count) {}

    public record TrendRow(LocalDateTime bucketStart, TransactionType type, long amount) {}

    public List<TypeTotal> sumByType(StatsFilter filter) {
        MapSqlParameterSource params = new MapSqlParameterSource();
        String sql = """
                SELECT t.type AS type, SUM(t.amount) AS amount, COUNT(*) AS cnt
                  FROM transactions t
                """ + where(filter, params) + """
                 GROUP BY t.type
                """;
        return jdbc.query(sql, params, (rs, rowNum) -> new TypeTotal(
                TransactionType.valueOf(rs.getString("type")),
                rs.getLong("amount"),
                rs.getLong("cnt")));
    }

    public List<BreakdownRow> breakdown(StatsFilter filter, BreakdownGroup groupBy) {
        MapSqlParameterSource params = new MapSqlParameterSource();
        String where = where(filter, params);
        String sql = switch (groupBy) {
            // 삭제된 카테고리도 개별 항목으로 남긴다(#3). '기타'로 뭉치면 그 시점의 소비 구조가 왜곡된다
            case CATEGORY -> """
                    SELECT c.id AS id, CAST(c.id AS text) AS key, c.name AS label,
                           (c.deleted_at IS NOT NULL) AS deleted,
                           SUM(t.amount) AS amount, COUNT(*) AS cnt
                      FROM transactions t
                      JOIN categories c ON c.user_id = t.user_id AND c.id = t.category_id
                    """ + where + """
                     GROUP BY c.id, c.name, (c.deleted_at IS NOT NULL)
                     ORDER BY amount DESC, c.id
                    """;
            // 결제수단은 선택 항목이라 LEFT JOIN 이다. 비워 둔 기록도 한 항목으로 보여 준다
            case PAYMENT_METHOD -> """
                    SELECT p.id AS id,
                           COALESCE(CAST(p.id AS text), 'NONE') AS key,
                           COALESCE(p.name, '결제수단 없음') AS label,
                           (p.deleted_at IS NOT NULL) AS deleted,
                           SUM(t.amount) AS amount, COUNT(*) AS cnt
                      FROM transactions t
                      LEFT JOIN payment_methods p
                             ON p.user_id = t.user_id AND p.id = t.payment_method_id
                    """ + where + """
                     GROUP BY p.id, p.name, (p.deleted_at IS NOT NULL)
                     ORDER BY amount DESC, p.id
                    """;
            case RECURRING -> """
                    SELECT NULL AS id,
                           CASE WHEN t.is_recurring THEN 'RECURRING' ELSE 'ONE_TIME' END AS key,
                           CASE WHEN t.is_recurring THEN '고정 거래' ELSE '변동 거래' END AS label,
                           FALSE AS deleted,
                           SUM(t.amount) AS amount, COUNT(*) AS cnt
                      FROM transactions t
                    """ + where + """
                     GROUP BY t.is_recurring
                     ORDER BY amount DESC
                    """;
        };
        return jdbc.query(sql, params, (rs, rowNum) -> {
            long id = rs.getLong("id");
            return new BreakdownRow(
                    rs.wasNull() ? null : id,
                    rs.getString("key"),
                    rs.getString("label"),
                    rs.getBoolean("deleted"),
                    rs.getLong("amount"),
                    rs.getLong("cnt"));
        });
    }

    public List<TrendRow> trend(StatsFilter filter, TrendBucket bucket, ZoneId zone) {
        MapSqlParameterSource params = new MapSqlParameterSource();
        String where = where(filter, params);
        params.addValue("bucketUnit", bucket.sqlUnit());
        params.addValue("zone", zone.getId());

        String sql = """
                SELECT date_trunc(CAST(:bucketUnit AS text),
                                  t.occurred_at AT TIME ZONE CAST(:zone AS text)) AS bucket_start,
                       t.type AS type,
                       SUM(t.amount) AS amount
                  FROM transactions t
                """ + where + """
                 GROUP BY 1, 2
                 ORDER BY 1
                """;
        return jdbc.query(sql, params, (rs, rowNum) -> new TrendRow(
                rs.getObject("bucket_start", LocalDateTime.class),
                TransactionType.valueOf(rs.getString("type")),
                rs.getLong("amount")));
    }

    private String where(StatsFilter filter, MapSqlParameterSource params) {
        params.addValue("userId", filter.userId());
        params.addValue("from", OffsetDateTime.ofInstant(filter.from(), ZoneOffset.UTC));
        params.addValue("to", OffsetDateTime.ofInstant(filter.to(), ZoneOffset.UTC));

        StringBuilder sql = new StringBuilder("""
                 WHERE t.user_id = :userId
                   AND t.deleted_at IS NULL
                   AND t.occurred_at >= :from
                   AND t.occurred_at < :to
                """);

        if (filter.type() != null) {
            sql.append("   AND t.type = :type\n");
            params.addValue("type", filter.type().name());
        }
        if (!filter.categoryIds().isEmpty()) {
            sql.append("   AND t.category_id IN (:categoryIds)\n");
            params.addValue("categoryIds", filter.categoryIds());
        }
        if (!filter.paymentMethodIds().isEmpty()) {
            sql.append("   AND t.payment_method_id IN (:paymentMethodIds)\n");
            params.addValue("paymentMethodIds", filter.paymentMethodIds());
        }
        return sql.toString();
    }
}
