package dev.munit.stats;

import static org.assertj.core.api.Assertions.assertThat;

import dev.munit.domain.stats.PeriodRange;
import dev.munit.domain.stats.StatsPeriod;
import java.time.LocalDate;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * 주 경계는 기록 화면(R1)의 달력·주간 보기와 같아야 한다 — 일요일 시작(기록 설계서 §5-7).
 * 다르면 분석에서 본 주 합계와 기록에서 본 주 합계가 6일만 겹쳐 서로 다르게 나온다.
 */
class StatsPeriodTest {

    @Test
    @DisplayName("주는 일요일에 시작해 다음 일요일 전에 끝난다")
    void weekStartsOnSunday() {
        // 2026-09-21 은 월요일이다
        PeriodRange range = StatsPeriod.WEEK.rangeOf(LocalDate.of(2026, 9, 21));

        assertThat(range.start()).isEqualTo(LocalDate.of(2026, 9, 20));
        assertThat(range.endExclusive()).isEqualTo(LocalDate.of(2026, 9, 27));
    }

    @Test
    @DisplayName("일요일은 자기 주의 첫날이고 토요일은 마지막 날이다")
    void sundayAndSaturdayBoundaries() {
        assertThat(StatsPeriod.WEEK.rangeOf(LocalDate.of(2026, 9, 20)).start())
                .isEqualTo(LocalDate.of(2026, 9, 20));
        assertThat(StatsPeriod.WEEK.rangeOf(LocalDate.of(2026, 9, 26)).start())
                .isEqualTo(LocalDate.of(2026, 9, 20));
        assertThat(StatsPeriod.WEEK.rangeOf(LocalDate.of(2026, 9, 27)).start())
                .isEqualTo(LocalDate.of(2026, 9, 27));
    }

    @Test
    @DisplayName("직전 주도 일요일에 시작한다")
    void previousWeekStartsOnSunday() {
        PeriodRange current = StatsPeriod.WEEK.rangeOf(LocalDate.of(2026, 9, 21));

        PeriodRange previous = StatsPeriod.WEEK.previousOf(current);

        assertThat(previous.start()).isEqualTo(LocalDate.of(2026, 9, 13));
        assertThat(previous.endExclusive()).isEqualTo(LocalDate.of(2026, 9, 20));
    }

    @Test
    @DisplayName("nextOf 는 바로 다음 기간이다 — 월은 달력 월 경계를 따른다")
    void nextOf() {
        assertThat(StatsPeriod.MONTH.nextOf(StatsPeriod.MONTH.rangeOf(LocalDate.parse("2026-01-31"))))
                .isEqualTo(new PeriodRange(LocalDate.parse("2026-02-01"), LocalDate.parse("2026-03-01")));
        assertThat(StatsPeriod.WEEK.nextOf(StatsPeriod.WEEK.rangeOf(LocalDate.parse("2026-09-28"))).start())
                .isEqualTo(LocalDate.parse("2026-10-04"));
        assertThat(StatsPeriod.DAY.nextOf(StatsPeriod.DAY.rangeOf(LocalDate.parse("2026-09-30"))).start())
                .isEqualTo(LocalDate.parse("2026-10-01"));
    }
}
