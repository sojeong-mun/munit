package dev.munit.domain.budget;

import dev.munit.config.MunitProperties;
import dev.munit.domain.budget.dto.BudgetAlert;
import dev.munit.domain.category.Category;
import dev.munit.domain.category.CategoryRepository;
import dev.munit.domain.paymentmethod.PaymentMethod;
import dev.munit.domain.paymentmethod.PaymentMethodRepository;
import dev.munit.domain.stats.PeriodRange;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 저장 전후 사용액을 비교해 새로 넘은 기준만 알린다(설계서 §5-2). 저장해 두는 상태가 없어
 * 기록을 지워 내려갔다 다시 넘으면 다시 알린다 — 의도한 동작이다.
 * 전후 비교라 날짜·카테고리를 옮긴 수정도 따로 처리할 필요가 없다.
 */
@Service
@RequiredArgsConstructor
public class BudgetAlertService {

    private final BudgetRepository budgetRepository;
    private final BudgetUsageRepository usageRepository;
    private final CategoryRepository categoryRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final MunitProperties properties;

    public Map<Long, Long> snapshot(Long userId) {
        List<Budget> budgets = budgetRepository.findByUserIdAndDeletedAtIsNull(userId);
        if (budgets.isEmpty()) {
            return Map.of();
        }
        ZoneId zone = properties.timezone();
        LocalDate today = LocalDate.now(zone);
        Instant now = Instant.now();
        Map<Long, Long> spent = new HashMap<>();
        budgets.stream().collect(Collectors.groupingBy(Budget::getPeriodUnit)).forEach((unit, group) -> {
            PeriodRange range = unit.rangeOf(today);
            usageRepository.usage(userId, group, range.startInstant(zone), range.endInstant(zone), now)
                    .forEach((id, usage) -> spent.put(id, usage.spent()));
        });
        return spent;
    }

    public List<BudgetAlert> alerts(Long userId, Map<Long, Long> before) {
        if (before.isEmpty()) {
            return List.of();
        }
        Map<Long, Long> after = snapshot(userId);
        List<Budget> budgets = budgetRepository.findByUserIdAndDeletedAtIsNull(userId);
        Map<Long, String> categoryNames = loadNames(ids(budgets, BudgetScope.CATEGORY),
                idsToQuery -> categoryRepository.findByUserIdAndIdIn(userId, idsToQuery).stream()
                        .collect(Collectors.toMap(Category::getId, Category::getName)));
        Map<Long, String> paymentNames = loadNames(ids(budgets, BudgetScope.PAYMENT_METHOD),
                idsToQuery -> paymentMethodRepository.findByUserIdAndIdIn(userId, idsToQuery).stream()
                        .collect(Collectors.toMap(PaymentMethod::getId, PaymentMethod::getName)));

        List<BudgetAlert> alerts = new ArrayList<>();
        for (Budget budget : budgets) {
            long previous = before.getOrDefault(budget.getId(), 0L);
            long current = after.getOrDefault(budget.getId(), 0L);
            int threshold = BudgetRules.crossedThreshold(budget.getAmount(), previous, current);
            if (threshold > 0) {
                alerts.add(new BudgetAlert(budget.getId(),
                        BudgetTargets.label(budget, categoryNames, paymentNames),
                        threshold, BudgetRules.usageRate(budget.getAmount(), current)));
            }
        }
        return alerts;
    }

    private static List<Long> ids(List<Budget> budgets, BudgetScope scope) {
        return budgets.stream().filter(b -> b.getScope() == scope).map(Budget::getTargetId).toList();
    }

    // 빈 IN 절은 Hibernate 파생 쿼리에서 오류를 내므로 호출 전에 걸러낸다(브리프 대비 편차 — 본문 참고)
    private static Map<Long, String> loadNames(List<Long> ids, java.util.function.Function<List<Long>, Map<Long, String>> query) {
        return ids.isEmpty() ? Map.of() : query.apply(ids);
    }
}
