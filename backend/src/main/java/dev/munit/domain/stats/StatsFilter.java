package dev.munit.domain.stats;

import dev.munit.common.TransactionType;
import java.time.Instant;
import java.util.List;

/**
 * 집계 한 번의 조회 조건. 기간은 시각 반개구간 {@code [from, to)} 로 고정한다 — 목록 API 와 같은 규약이다.
 *
 * <p>{@code to} 는 이미 현재 시각으로 잘려 있다. 미래 거래를 통계에서 제외하는 규칙(#8)을
 * 쿼리마다 다시 쓰지 않고 조건을 만드는 한 곳에서 끝낸다.
 */
public record StatsFilter(
        Long userId,
        Instant from,
        Instant to,
        TransactionType type,
        List<Long> categoryIds,
        List<Long> paymentMethodIds
) {

    public StatsFilter {
        categoryIds = categoryIds == null ? List.of() : List.copyOf(categoryIds);
        paymentMethodIds = paymentMethodIds == null ? List.of() : List.copyOf(paymentMethodIds);
    }

    /** 기간 전체가 미래면 조회할 것이 없다. 빈 구간으로 쿼리를 날리지 않는다. */
    public boolean isEmptyRange() {
        return !from.isBefore(to);
    }

    public StatsFilter withRange(Instant newFrom, Instant newTo) {
        return new StatsFilter(userId, newFrom, newTo, type, categoryIds, paymentMethodIds);
    }
}
