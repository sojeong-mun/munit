package dev.munit.domain.budget;

import dev.munit.config.MunitProperties;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 예산(이후 소비 실험도) 기간 결과 확정. 자정 고정 거래 생성 뒤라 그날 자동 기록이 반영된다.
 */
@Component
@RequiredArgsConstructor
public class PeriodConfirmScheduler {

    private final BudgetConfirmService budgetConfirmService;
    private final MunitProperties properties;

    @Scheduled(cron = "0 10 0 * * *", zone = "${munit.timezone}")
    public void confirm() {
        budgetConfirmService.confirmUpTo(LocalDate.now(properties.timezone()));
    }
}
