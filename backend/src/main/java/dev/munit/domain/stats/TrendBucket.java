package dev.munit.domain.stats;

import java.time.LocalDateTime;

/** 추이 차트의 가로축 눈금. {@code sqlUnit} 은 PostgreSQL {@code date_trunc} 의 첫 인자다. */
public enum TrendBucket {

    HOUR("hour"),
    DAY("day");

    private final String sqlUnit;

    TrendBucket(String sqlUnit) {
        this.sqlUnit = sqlUnit;
    }

    public String sqlUnit() {
        return sqlUnit;
    }

    public LocalDateTime next(LocalDateTime bucketStart) {
        return this == HOUR ? bucketStart.plusHours(1) : bucketStart.plusDays(1);
    }
}
