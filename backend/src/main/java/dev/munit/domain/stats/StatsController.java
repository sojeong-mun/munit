package dev.munit.domain.stats;

import dev.munit.common.TransactionType;
import dev.munit.domain.stats.dto.StatsBreakdownResponse;
import dev.munit.domain.stats.dto.StatsCompareResponse;
import dev.munit.domain.stats.dto.StatsSummaryResponse;
import dev.munit.domain.stats.dto.StatsTrendResponse;
import dev.munit.security.AuthPrincipal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 분석 화면(A1)의 집계 API.
 *
 * <p>네 엔드포인트가 같은 조회 조건을 받는다 — {@code period}+{@code date} 또는 {@code from}/{@code to},
 * 그리고 {@code type}·{@code categoryId}·{@code paymentMethodId} 필터다.
 * 화면의 조건 줄 하나가 네 요청에 그대로 실리므로 파라미터 이름을 엔드포인트마다 바꾸지 않는다.
 */
@RestController
@RequestMapping("/api/stats")
@RequiredArgsConstructor
public class StatsController {

    private final StatsService statsService;

    @GetMapping("/summary")
    public StatsSummaryResponse summary(@AuthenticationPrincipal AuthPrincipal principal,
                                        StatsQueryParams params) {
        return statsService.summary(principal.userId(), params.toQuery());
    }

    /**
     * 비교 기준은 지금 "직전 기간" 하나뿐이라 파라미터를 두지 않는다.
     * '지난해 같은 기간'은 Phase 1 포함 여부가 미결정이다(설계서 §11 미결정 #6).
     */
    @GetMapping("/compare")
    public StatsCompareResponse compare(@AuthenticationPrincipal AuthPrincipal principal,
                                        StatsQueryParams params) {
        return statsService.compare(principal.userId(), params.toQuery());
    }

    @GetMapping("/breakdown")
    public StatsBreakdownResponse breakdown(@AuthenticationPrincipal AuthPrincipal principal,
                                            StatsQueryParams params,
                                            @RequestParam(defaultValue = "CATEGORY") BreakdownGroup groupBy) {
        return statsService.breakdown(principal.userId(), params.toQuery(), groupBy);
    }

    @GetMapping("/trend")
    public StatsTrendResponse trend(@AuthenticationPrincipal AuthPrincipal principal,
                                    StatsQueryParams params,
                                    @RequestParam(required = false) TrendBucket bucket) {
        return statsService.trend(principal.userId(), params.toQuery(), bucket);
    }

    /**
     * 네 엔드포인트가 공유하는 쿼리 파라미터. 레코드가 아니라 클래스인 이유는
     * Spring 이 생성자 바인딩으로 값을 채우려면 모든 파라미터가 있어야 하는데
     * 여기서는 전부 선택이기 때문이다.
     */
    public static class StatsQueryParams {

        private StatsPeriod period;

        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        private LocalDate date;

        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
        private Instant from;

        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
        private Instant to;

        private TransactionType type;

        /** 다중 필터. 같은 이름을 여러 번 넘긴다 — 목록 API 와 같은 방식이다 */
        private List<Long> categoryId;

        private List<Long> paymentMethodId;

        public void setPeriod(StatsPeriod period) {
            this.period = period;
        }

        public void setDate(LocalDate date) {
            this.date = date;
        }

        public void setFrom(Instant from) {
            this.from = from;
        }

        public void setTo(Instant to) {
            this.to = to;
        }

        public void setType(TransactionType type) {
            this.type = type;
        }

        public void setCategoryId(List<Long> categoryId) {
            this.categoryId = categoryId;
        }

        public void setPaymentMethodId(List<Long> paymentMethodId) {
            this.paymentMethodId = paymentMethodId;
        }

        StatsQuery toQuery() {
            return new StatsQuery(period, date, from, to, type, categoryId, paymentMethodId);
        }
    }
}
