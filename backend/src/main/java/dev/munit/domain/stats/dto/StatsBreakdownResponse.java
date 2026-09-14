package dev.munit.domain.stats.dto;

import dev.munit.common.TransactionType;
import dev.munit.domain.stats.BreakdownGroup;
import java.time.Instant;
import java.util.List;

/**
 * 항목 분석. 비중을 계산하려면 축이 하나여야 하므로 지출·수입 중 한쪽만 집계한다.
 * {@code type} 을 주지 않으면 지출이다.
 */
public record StatsBreakdownResponse(
        BreakdownGroup groupBy,
        TransactionType type,
        Instant from,
        Instant to,
        long total,
        List<Item> items
) {

    /**
     * {@code id} 는 카테고리·결제수단 식별자이며 분류 축이 고정/변동이거나 결제수단을 비워 둔 항목에서는
     * 비어 있다. 차트 조각의 키로는 항상 있는 {@code key} 를 쓴다.
     *
     * <p>{@code deleted} 인 항목도 목록에서 빼지 않는다(#3) — 원래 이름을 유지한 채 표기만 구분한다.
     */
    public record Item(
            Long id,
            String key,
            String label,
            boolean deleted,
            long amount,
            long count,
            double ratio
    ) {}
}
