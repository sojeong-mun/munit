package dev.munit.domain.recurring;

import dev.munit.config.MunitProperties;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 매일 자정 배치 (PRD 5-1 확정).
 *
 * <p>이 클래스는 "언제 부를지"만 안다. 무엇을 만들지는
 * {@link RecurringGenerationService} 가 정한다 — 스케줄 없이도 테스트할 수 있어야 한다.
 */
@Component
@RequiredArgsConstructor
public class RecurringScheduler {

    private final RecurringGenerationService generationService;
    private final MunitProperties properties;

    /**
     * cron 의 zone 과 {@code LocalDate.now(zone)} 을 같은 표준시로 맞춘다.
     * 서버가 UTC 로 떠 있으면 둘이 어긋나 자정 직후 배치가 <b>전날</b> 회차를 만든다.
     */
    @Scheduled(cron = "0 0 0 * * *", zone = "${munit.timezone}")
    public void generateToday() {
        generationService.generateFor(LocalDate.now(properties.timezone()));
    }
}
