package dev.munit.domain.stats;

import dev.munit.common.TransactionType;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * 집계 API 4종이 공유하는 조회 조건.
 *
 * <p>기간은 두 가지로 줄 수 있다. {@code period} + {@code date} 는 "그 날짜가 속한 달/주/일"을 뜻하고,
 * {@code from}/{@code to} 는 시각 반개구간을 직접 지정한다. 둘 다 오면 직접 지정이 이긴다.
 */
public record StatsQuery(
        StatsPeriod period,
        LocalDate date,
        Instant from,
        Instant to,
        TransactionType type,
        List<Long> categoryIds,
        List<Long> paymentMethodIds
) {

    public static final StatsPeriod DEFAULT_PERIOD = StatsPeriod.MONTH;

    public StatsQuery {
        categoryIds = categoryIds == null ? List.of() : List.copyOf(categoryIds);
        paymentMethodIds = paymentMethodIds == null ? List.of() : List.copyOf(paymentMethodIds);
    }

    public StatsPeriod periodOrDefault() {
        return period == null ? DEFAULT_PERIOD : period;
    }

    public boolean hasExplicitRange() {
        return from != null || to != null;
    }

    public StatsQuery withType(TransactionType newType) {
        return new StatsQuery(period, date, from, to, newType, categoryIds, paymentMethodIds);
    }
}
