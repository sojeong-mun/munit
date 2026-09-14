package dev.munit.domain.stats.dto;

import dev.munit.domain.stats.TrendBucket;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 날짜별 추이. {@code bucketStart} 는 서비스 표준시(Asia/Seoul) 기준 지역 시각이다 —
 * 사용자가 보는 날짜 경계와 차트 눈금을 맞춘다.
 *
 * <p>기록이 없는 눈금도 0 으로 채워 보낸다. 빠뜨리면 가로축 간격이 데이터에 따라 달라진다.
 */
public record StatsTrendResponse(
        TrendBucket bucket,
        Instant from,
        Instant to,
        List<Point> points
) {

    public record Point(LocalDateTime bucketStart, long expense, long income) {}
}
