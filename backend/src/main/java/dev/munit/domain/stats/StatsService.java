package dev.munit.domain.stats;

import dev.munit.common.TransactionType;
import dev.munit.common.error.BusinessException;
import dev.munit.common.error.ErrorCode;
import dev.munit.config.MunitProperties;
import dev.munit.domain.stats.StatsRepository.BreakdownRow;
import dev.munit.domain.stats.StatsRepository.TrendRow;
import dev.munit.domain.stats.StatsRepository.TypeTotal;
import dev.munit.domain.stats.dto.StatsBreakdownResponse;
import dev.munit.domain.stats.dto.StatsCompareResponse;
import dev.munit.domain.stats.dto.StatsSummaryResponse;
import dev.munit.domain.stats.dto.StatsTrendResponse;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 분석 화면의 집계 4종. 모든 조회가 <b>현재 시각까지</b>만 본다 — 미래 거래는 통계에서 제외한다(#8).
 * 기록 목록은 반대로 미래 건을 그대로 보여 주므로 두 화면의 건수가 다를 수 있다.
 */
@Service
@RequiredArgsConstructor
public class StatsService {

    /**
     * 추이 눈금 상한. 기본 기간(일·주·월)은 최대 31개라 걸릴 일이 없고,
     * from/to 를 직접 준 경우에만 막힌다. 눈금이 수천 개면 차트가 못 그린다.
     */
    private static final int MAX_TREND_BUCKETS = 400;

    private static final int RATE_SCALE = 4;

    private final StatsRepository statsRepository;
    private final MunitProperties properties;

    @Transactional(readOnly = true)
    public StatsSummaryResponse summary(Long userId, StatsQuery query) {
        StatsFilter filter = toFilter(userId, query);
        Totals totals = sum(filter);
        return new StatsSummaryResponse(
                query.periodOrDefault(), filter.from(), filter.to(),
                totals.expense(), totals.income(), totals.income() - totals.expense(), totals.count());
    }

    /**
     * 진행 중인 기간은 오늘까지로 잘라 비교한다(설계서 §7-2).
     * 일간만 예외로, 오늘을 <b>어제 전체</b>와 견준다 — 하루를 시각으로 또 자르면 비교가 무의미해진다.
     */
    @Transactional(readOnly = true)
    public StatsCompareResponse compare(Long userId, StatsQuery query) {
        ZoneId zone = properties.timezone();
        StatsPeriod period = query.periodOrDefault();
        LocalDate today = LocalDate.now(zone);
        PeriodRange full = period.rangeOf(baseDate(query, zone));

        boolean truncated = period != StatsPeriod.DAY && full.contains(today);
        PeriodRange current = truncated
                ? full.takeFirstDays(ChronoUnit.DAYS.between(full.start(), today.plusDays(1)))
                : full;
        PeriodRange basisFull = period.previousOf(full);
        PeriodRange basis = truncated ? basisFull.takeFirstDays(current.days()) : basisFull;

        StatsCompareResponse.Side currentSide = side(userId, query, current, zone);
        StatsCompareResponse.Side basisSide = side(userId, query, basis, zone);

        return new StatsCompareResponse(
                period,
                period.compareLabel(truncated),
                truncated,
                currentSide,
                basisSide,
                changeRate(currentSide.expense(), basisSide.expense()),
                changeRate(currentSide.income(), basisSide.income()));
    }

    @Transactional(readOnly = true)
    public StatsBreakdownResponse breakdown(Long userId, StatsQuery query, BreakdownGroup groupBy) {
        TransactionType type = query.type() == null ? TransactionType.EXPENSE : query.type();
        StatsFilter filter = toFilter(userId, query.withType(type));

        List<BreakdownRow> rows = filter.isEmptyRange()
                ? List.of()
                : statsRepository.breakdown(filter, groupBy);
        long total = rows.stream().mapToLong(BreakdownRow::amount).sum();

        List<StatsBreakdownResponse.Item> items = rows.stream()
                .map(row -> new StatsBreakdownResponse.Item(
                        row.id(), row.key(), row.label(), row.deleted(),
                        row.amount(), row.count(), ratio(row.amount(), total)))
                .toList();

        return new StatsBreakdownResponse(groupBy, type, filter.from(), filter.to(), total, items);
    }

    @Transactional(readOnly = true)
    public StatsTrendResponse trend(Long userId, StatsQuery query, TrendBucket requestedBucket) {
        ZoneId zone = properties.timezone();
        StatsFilter filter = toFilter(userId, query);
        TrendBucket bucket = requestedBucket == null
                ? query.periodOrDefault().defaultBucket()
                : requestedBucket;

        if (filter.isEmptyRange()) {
            return new StatsTrendResponse(bucket, filter.from(), filter.to(), List.of());
        }

        Map<LocalDateTime, long[]> byBucket = new HashMap<>();
        for (TrendRow row : statsRepository.trend(filter, bucket, zone)) {
            long[] slot = byBucket.computeIfAbsent(row.bucketStart(), key -> new long[2]);
            slot[row.type() == TransactionType.EXPENSE ? 0 : 1] += row.amount();
        }

        return new StatsTrendResponse(bucket, filter.from(), filter.to(),
                fillBuckets(filter, bucket, zone, byBucket));
    }

    /**
     * 눈금 뼈대는 <b>잘린 기간</b>만 덮는다. 진행 중인 달의 남은 날까지 0 으로 채우면
     * 차트에서 소비가 갑자기 끊긴 것처럼 읽힌다.
     */
    private List<StatsTrendResponse.Point> fillBuckets(StatsFilter filter, TrendBucket bucket,
                                                       ZoneId zone,
                                                       Map<LocalDateTime, long[]> byBucket) {
        LocalDateTime cursor = truncate(LocalDateTime.ofInstant(filter.from(), zone), bucket);
        LocalDateTime endExclusive = LocalDateTime.ofInstant(filter.to(), zone);

        List<StatsTrendResponse.Point> points = new ArrayList<>();
        while (cursor.isBefore(endExclusive)) {
            if (points.size() >= MAX_TREND_BUCKETS) {
                throw new BusinessException(ErrorCode.STATS_RANGE_TOO_LONG,
                        "추이는 한 번에 %d개 구간까지 볼 수 있어요".formatted(MAX_TREND_BUCKETS));
            }
            long[] slot = byBucket.getOrDefault(cursor, new long[2]);
            points.add(new StatsTrendResponse.Point(cursor, slot[0], slot[1]));
            cursor = bucket.next(cursor);
        }
        return points;
    }

    private LocalDateTime truncate(LocalDateTime moment, TrendBucket bucket) {
        return bucket == TrendBucket.HOUR
                ? moment.truncatedTo(ChronoUnit.HOURS)
                : moment.toLocalDate().atStartOfDay();
    }

    private StatsCompareResponse.Side side(Long userId, StatsQuery query, PeriodRange range, ZoneId zone) {
        StatsFilter filter = clampToNow(new StatsFilter(userId,
                range.startInstant(zone), range.endInstant(zone),
                query.type(), query.categoryIds(), query.paymentMethodIds()));
        Totals totals = sum(filter);
        return new StatsCompareResponse.Side(range.start(), range.endExclusive(),
                filter.from(), filter.to(), totals.expense(), totals.income());
    }

    private Totals sum(StatsFilter filter) {
        if (filter.isEmptyRange()) {
            return new Totals(0, 0, 0);
        }
        long expense = 0;
        long income = 0;
        long count = 0;
        for (TypeTotal row : statsRepository.sumByType(filter)) {
            if (row.type() == TransactionType.EXPENSE) {
                expense += row.amount();
            } else {
                income += row.amount();
            }
            count += row.count();
        }
        return new Totals(expense, income, count);
    }

    private StatsFilter toFilter(Long userId, StatsQuery query) {
        ZoneId zone = properties.timezone();
        Instant from;
        Instant to;
        if (query.hasExplicitRange()) {
            // 한쪽만 주면 나머지는 열어 둔다. 목록 API 와 같은 반개구간 [from, to) 규약이다
            from = query.from() == null ? Instant.EPOCH : query.from();
            to = query.to() == null ? Instant.now() : query.to();
        } else {
            PeriodRange range = query.periodOrDefault().rangeOf(baseDate(query, zone));
            from = range.startInstant(zone);
            to = range.endInstant(zone);
        }
        return clampToNow(new StatsFilter(userId, from, to,
                query.type(), query.categoryIds(), query.paymentMethodIds()));
    }

    /** #8 을 쿼리마다 되풀이하지 않고 조건을 만드는 이 한 곳에서 끝낸다. */
    private StatsFilter clampToNow(StatsFilter filter) {
        Instant now = Instant.now();
        return filter.to().isAfter(now) ? filter.withRange(filter.from(), now) : filter;
    }

    private LocalDate baseDate(StatsQuery query, ZoneId zone) {
        return query.date() == null ? LocalDate.now(zone) : query.date();
    }

    /**
     * 기준 합계가 0 이면 증감률을 계산하지 않는다. 0 으로 나누기를 막는 게 아니라
     * 화면이 배지를 아예 렌더하지 않게 하기 위해서다(AC-6).
     */
    private Double changeRate(long current, long basis) {
        if (basis == 0) {
            return null;
        }
        return BigDecimal.valueOf(current - basis)
                .divide(BigDecimal.valueOf(basis), RATE_SCALE, RoundingMode.HALF_UP)
                .doubleValue();
    }

    private double ratio(long amount, long total) {
        if (total == 0) {
            return 0d;
        }
        return BigDecimal.valueOf(amount)
                .divide(BigDecimal.valueOf(total), RATE_SCALE, RoundingMode.HALF_UP)
                .doubleValue();
    }

    private record Totals(long expense, long income, long count) {}
}
