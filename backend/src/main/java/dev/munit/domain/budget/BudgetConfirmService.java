package dev.munit.domain.budget;

import dev.munit.config.MunitProperties;
import dev.munit.domain.stats.PeriodRange;
import dev.munit.domain.stats.StatsPeriod;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 유예(3일)가 끝난 기간의 결과를 확정한다. 마지막 확정 기간 다음부터 이어 가므로
 * 서버가 며칠 멈춰도 다음 실행이 빠진 기간을 모두 채운다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BudgetConfirmService {

    private final BudgetRepository budgetRepository;
    private final BudgetAmountChangeRepository historyRepository;
    private final BudgetUsageRepository usageRepository;
    private final BudgetResultRepository resultRepository;
    private final ApplicationEventPublisher events;
    private final MunitProperties properties;

    @Transactional
    public int confirmUpTo(LocalDate today) {
        ZoneId zone = properties.timezone();
        List<Budget> budgets = budgetRepository.findByDeletedAtIsNull();
        if (budgets.isEmpty()) {
            return 0;
        }
        Map<Long, List<BudgetAmountChange>> history = historyRepository
                .findByBudgetIdInOrderByEffectiveAtAsc(budgets.stream().map(Budget::getId).toList())
                .stream()
                .collect(Collectors.groupingBy(BudgetAmountChange::getBudgetId));

        int confirmed = 0;
        for (Budget budget : budgets) {
            List<BudgetAmountChange> changes = history.getOrDefault(budget.getId(), List.of());
            if (changes.isEmpty()) {
                continue;
            }
            confirmed += confirmBudget(budget, changes, today, zone);
        }
        log.info("budget periods confirmed. today={}, count={}", today, confirmed);
        return confirmed;
    }

    private int confirmBudget(Budget budget, List<BudgetAmountChange> changes, LocalDate today, ZoneId zone) {
        StatsPeriod unit = budget.getPeriodUnit();
        LocalDate createdOn = LocalDate.ofInstant(changes.get(0).getEffectiveAt(), zone);
        Optional<LocalDate> latest = resultRepository.latestStart(budget.getId());
        // 만든 기간은 건너뛴다 — 첫 판정 기간은 그 다음 기간이다
        PeriodRange range = latest
                .map(start -> unit.nextOf(unit.rangeOf(start)))
                .orElseGet(() -> unit.nextOf(unit.rangeOf(createdOn)));

        int count = 0;
        while (!range.endExclusive().plusDays(BudgetService.GRACE_DAYS).isAfter(today)) {
            Instant start = range.startInstant(zone);
            Instant end = range.endInstant(zone);
            Optional<Long> judged = BudgetRules.judgedAmount(changes, start);
            if (judged.isPresent()) {
                long spent = usageRepository.usage(budget.getUserId(), List.of(budget), start, end, end)
                        .get(budget.getId()).spent();
                boolean recorded = usageRepository.hasAnyRecord(budget.getUserId(), start, end);
                BudgetOutcome outcome = BudgetRules.judge(judged.get(), spent, recorded);
                long saved = BudgetRules.saved(judged.get(), spent);
                // 동시에 다른 실행이 먼저 넣었으면 비어 온다 — 그때는 세지도 알리지도 않는다
                Optional<Long> inserted = resultRepository.insertIfAbsent(budget.getId(), range.start(),
                        range.endExclusive().minusDays(1), judged.get(), spent, outcome, saved);
                if (inserted.isPresent()) {
                    events.publishEvent(new BudgetPeriodConfirmed(budget.getUserId(), budget.getId(),
                            inserted.get(), outcome, saved, unit, range.start()));
                    count++;
                }
            }
            range = unit.nextOf(range);
        }
        return count;
    }
}
