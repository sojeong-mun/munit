package dev.munit.domain.stats.dto;

import dev.munit.domain.stats.StatsPeriod;
import java.time.Instant;
import java.time.LocalDate;

/**
 * 기간 대비(설계서 §7-2).
 *
 * <p>{@code label} 은 생략할 수 없는 보조 문구다. 진행 중인 달을 지난달 <b>전체</b>와 비교하면
 * 월초에는 항상 감소가 나오므로 절단하는데, 문구가 없으면 전체 기간 대비로 오해한다.
 *
 * <p>증감률은 기준 기간 합계가 0 이면 {@code null} 이다. 화면은 이때 배지를 렌더하지 않는다(AC-6).
 */
public record StatsCompareResponse(
        StatsPeriod period,
        String label,
        boolean truncated,
        Side current,
        Side basis,
        Double expenseChangeRate,
        Double incomeChangeRate
) {

    public record Side(
            LocalDate startDate,
            LocalDate endDateExclusive,
            Instant from,
            Instant to,
            long expense,
            long income
    ) {}
}
