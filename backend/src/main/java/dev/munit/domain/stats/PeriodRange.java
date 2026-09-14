package dev.munit.domain.stats;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

/**
 * 통계 기간을 날짜 반개구간 {@code [start, endExclusive)} 로 다룬다.
 *
 * <p>기간 대비 절단(설계서 §7-2)이 "9/1~9/11 vs 8/1~8/11"처럼 <b>일 단위</b>로 정의돼 있어
 * 시각이 아니라 날짜로 계산한다. 시각 경계는 표준시를 적용하는 마지막 단계에서만 만든다.
 */
public record PeriodRange(LocalDate start, LocalDate endExclusive) {

    public PeriodRange {
        if (endExclusive.isBefore(start)) {
            throw new IllegalArgumentException("endExclusive must not precede start");
        }
    }

    public long days() {
        return ChronoUnit.DAYS.between(start, endExclusive);
    }

    public boolean contains(LocalDate date) {
        return !date.isBefore(start) && date.isBefore(endExclusive);
    }

    /** 앞에서부터 {@code days} 일만 남긴다. 원래 기간보다 길게 늘리지는 않는다. */
    public PeriodRange takeFirstDays(long days) {
        LocalDate capped = start.plusDays(days);
        return new PeriodRange(start, capped.isAfter(endExclusive) ? endExclusive : capped);
    }

    public Instant startInstant(ZoneId zone) {
        return start.atStartOfDay(zone).toInstant();
    }

    public Instant endInstant(ZoneId zone) {
        return endExclusive.atStartOfDay(zone).toInstant();
    }
}
