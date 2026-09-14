package dev.munit.domain.stats.dto;

import dev.munit.domain.stats.StatsPeriod;
import java.time.Instant;

/**
 * {@code to} 는 현재 시각으로 잘린 값이다. 미래 거래를 제외하므로(#8) 기록 화면의 같은 기간 합계와
 * 값이 다를 수 있고, 그것이 의도다.
 */
public record StatsSummaryResponse(
        StatsPeriod period,
        Instant from,
        Instant to,
        long expense,
        long income,
        long net,
        long count
) {}
