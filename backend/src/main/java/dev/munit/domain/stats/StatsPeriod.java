package dev.munit.domain.stats;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

/** 분석 화면의 기간 단위(설계서 §4-2). 주는 ISO 기준으로 월요일에 시작한다. */
public enum StatsPeriod {

    DAY,
    WEEK,
    MONTH;

    public PeriodRange rangeOf(LocalDate date) {
        return switch (this) {
            case DAY -> new PeriodRange(date, date.plusDays(1));
            case WEEK -> {
                LocalDate start = date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
                yield new PeriodRange(start, start.plusWeeks(1));
            }
            case MONTH -> {
                LocalDate start = date.withDayOfMonth(1);
                yield new PeriodRange(start, start.plusMonths(1));
            }
        };
    }

    public PeriodRange previousOf(PeriodRange range) {
        return switch (this) {
            case DAY -> new PeriodRange(range.start().minusDays(1), range.start());
            case WEEK -> new PeriodRange(range.start().minusWeeks(1), range.start());
            case MONTH -> new PeriodRange(range.start().minusMonths(1), range.start());
        };
    }

    /**
     * 추이 차트의 가로축 단위. 하루를 일 단위로 쪼개면 점이 하나뿐이라 시간대로 내린다.
     */
    public TrendBucket defaultBucket() {
        return this == DAY ? TrendBucket.HOUR : TrendBucket.DAY;
    }

    /** 기간 대비 보조 문구(설계서 §7-2). 생략할 수 없는 문구라 서버가 함께 내려 준다. */
    public String compareLabel(boolean truncated) {
        return switch (this) {
            case DAY -> "어제 대비";
            case WEEK -> truncated ? "지난주 같은 기간 대비" : "지난주 대비";
            case MONTH -> truncated ? "지난달 같은 기간 대비" : "지난달 대비";
        };
    }
}
