package dev.munit.domain.budget;

import dev.munit.common.TransactionType;
import dev.munit.common.error.BusinessException;
import dev.munit.common.error.ErrorCode;
import dev.munit.config.MunitProperties;
import dev.munit.domain.budget.dto.BudgetCreateRequest;
import dev.munit.domain.budget.dto.BudgetListResponse;
import dev.munit.domain.budget.dto.BudgetResultResponse;
import dev.munit.domain.budget.dto.BudgetStatusResponse;
import dev.munit.domain.budget.dto.BudgetUpdateRequest;
import dev.munit.domain.category.Category;
import dev.munit.domain.category.CategoryRepository;
import dev.munit.domain.paymentmethod.PaymentMethod;
import dev.munit.domain.paymentmethod.PaymentMethodRepository;
import dev.munit.domain.stats.PeriodRange;
import dev.munit.domain.stats.StatsPeriod;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BudgetService {

    /** 확정 전 정정 기간(설계서 D5). 종료일 다음 날부터 이 일수 동안은 결과가 바뀔 수 있다 */
    public static final int GRACE_DAYS = 3;

    private static final Comparator<Budget> DISPLAY_ORDER = Comparator
            .comparing((Budget b) -> b.getScope().ordinal())
            .thenComparing(Budget::getId);

    private final BudgetRepository budgetRepository;
    private final BudgetAmountChangeRepository historyRepository;
    private final BudgetUsageRepository usageRepository;
    private final BudgetResultRepository resultRepository;
    private final CategoryRepository categoryRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final MunitProperties properties;

    @Transactional(readOnly = true)
    public BudgetListResponse list(Long userId, StatsPeriod unit, LocalDate date) {
        List<Budget> budgets = budgetRepository.findByUserIdAndPeriodUnitAndDeletedAtIsNull(userId, unit).stream()
                .sorted(DISPLAY_ORDER)
                .toList();
        List<BudgetStatusResponse> statuses = statuses(userId, budgets, unit.rangeOf(date));
        return new BudgetListResponse(statuses, budgetRepository.countByUserIdAndDeletedAtIsNull(userId),
                properties.limits().budget());
    }

    @Transactional
    public BudgetStatusResponse create(Long userId, BudgetCreateRequest request) {
        if (budgetRepository.countByUserIdAndDeletedAtIsNull(userId) >= properties.limits().budget()) {
            throw new BusinessException(ErrorCode.BUDGET_LIMIT_EXCEEDED,
                    "예산은 최대 %d개까지 만들 수 있어요".formatted(properties.limits().budget()));
        }
        requireValidTarget(userId, request.scope(), request.targetId());
        if (exists(userId, request.scope(), request.targetId(), request.periodUnit())) {
            throw new BusinessException(ErrorCode.BUDGET_DUPLICATE);
        }

        Budget budget;
        try {
            budget = budgetRepository.saveAndFlush(Budget.create(userId, request.scope(), request.targetId(),
                    request.periodUnit(), request.amount()));
        } catch (DataIntegrityViolationException e) {
            // 동시에 같은 예산을 만든 경우 — 부분 유일 인덱스가 막는다
            throw new BusinessException(ErrorCode.BUDGET_DUPLICATE);
        }
        historyRepository.save(BudgetAmountChange.of(budget.getId(), request.amount(), Instant.now()));
        return statusOf(userId, budget);
    }

    @Transactional
    public BudgetStatusResponse update(Long userId, Long budgetId, BudgetUpdateRequest request) {
        Budget budget = findActive(userId, budgetId);
        if (budget.getAmount() != request.amount()) {
            budget.changeAmount(request.amount());
            historyRepository.save(BudgetAmountChange.of(budget.getId(), request.amount(), Instant.now()));
        }
        return statusOf(userId, budget);
    }

    @Transactional
    public void delete(Long userId, Long budgetId) {
        findActive(userId, budgetId).softDelete(Instant.now());
    }

    @Transactional(readOnly = true)
    public List<BudgetResultResponse> results(Long userId, Long budgetId, int limit) {
        Budget budget = findActive(userId, budgetId);
        ZoneId zone = properties.timezone();
        LocalDate today = LocalDate.now(zone);
        List<BudgetAmountChange> history = historyRepository.findByBudgetIdInOrderByEffectiveAtAsc(
                List.of(budget.getId()));

        List<BudgetResultResponse> responses = new ArrayList<>();
        // 유예 중(확정 전) 기간을 먼저 — 최근순이다
        PeriodRange range = budget.getPeriodUnit().previousOf(budget.getPeriodUnit().rangeOf(today));
        while (!range.endExclusive().plusDays(GRACE_DAYS).isBefore(today.plusDays(1))
                && BudgetRules.isJudgedPeriod(history, range.startInstant(zone))) {
            BudgetStatusResponse.Result pending = liveResult(userId, budget, history, range);
            responses.add(new BudgetResultResponse(range.start(), range.endExclusive().minusDays(1),
                    pending.outcome(), false, pending.judgedAmount(), pending.spent(), pending.savedAmount()));
            range = budget.getPeriodUnit().previousOf(range);
        }
        resultRepository.recent(budget.getId(), limit).forEach(row -> responses.add(new BudgetResultResponse(
                row.periodStart(), row.periodEnd(), row.outcome(), true,
                row.judgedAmount(), row.spent(), row.savedAmount())));
        return responses.stream().limit(limit).toList();
    }

    // --- 내부 -------------------------------------------------------------

    private BudgetStatusResponse statusOf(Long userId, Budget budget) {
        LocalDate today = LocalDate.now(properties.timezone());
        return statuses(userId, List.of(budget), budget.getPeriodUnit().rangeOf(today)).get(0);
    }

    private List<BudgetStatusResponse> statuses(Long userId, List<Budget> budgets, PeriodRange range) {
        if (budgets.isEmpty()) {
            return List.of();
        }
        ZoneId zone = properties.timezone();
        Instant now = Instant.now();
        Instant start = range.startInstant(zone);
        Instant end = range.endInstant(zone);
        boolean past = !end.isAfter(now);

        Map<Long, List<BudgetAmountChange>> history = historyRepository
                .findByBudgetIdInOrderByEffectiveAtAsc(budgets.stream().map(Budget::getId).toList())
                .stream()
                .collect(Collectors.groupingBy(BudgetAmountChange::getBudgetId));
        Map<Long, BudgetUsageRepository.Usage> usage = usageRepository.usage(userId, budgets, start, end, now);
        Map<Long, Category> categories = loadCategories(userId, budgets);
        Map<Long, PaymentMethod> paymentMethods = loadPaymentMethods(userId, budgets);
        // 지난 기간이면 확정 결과·기록 여부를 예산마다 따로 묻지 않고 한 번에 구한다(설계서 §5)
        Map<Long, BudgetResultRepository.Row> confirmedResults = past
                ? resultRepository.findAll(budgets.stream().map(Budget::getId).toList(), range.start())
                : Map.of();
        boolean recorded = past && usageRepository.hasAnyRecord(userId, start, end);

        List<BudgetStatusResponse> responses = new ArrayList<>();
        for (Budget budget : budgets) {
            List<BudgetAmountChange> changes = history.getOrDefault(budget.getId(), List.of());
            Long judged = BudgetRules.judgedAmount(changes, start).orElse(null);
            // 첫 이력이 기간 끝 이후면 예산을 만들기 전 기간이다
            boolean applicable = !changes.isEmpty() && changes.get(0).getEffectiveAt().isBefore(end);
            BudgetUsageRepository.Usage used = usage.get(budget.getId());

            BudgetStatusResponse.Result result = null;
            if (past && applicable && judged != null) {
                BudgetResultRepository.Row row = confirmedResults.get(budget.getId());
                result = row != null
                        ? new BudgetStatusResponse.Result(row.outcome(), true,
                                row.judgedAmount(), row.spent(), row.savedAmount())
                        : liveResult(judged, used.spent(), recorded);
            }

            responses.add(new BudgetStatusResponse(
                    budget.getId(),
                    budget.getScope(),
                    target(budget, categories, paymentMethods),
                    budget.getPeriodUnit(),
                    new BudgetStatusResponse.Period(range.start(), range.endExclusive()),
                    budget.getAmount(),
                    judged,
                    used.spent(),
                    used.scheduled(),
                    BudgetRules.usageRate(budget.getAmount(), used.spent()),
                    BudgetRules.level(budget.getAmount(), used.spent()),
                    applicable && judged == null,
                    applicable,
                    result));
        }
        return responses;
    }

    /** 아직 확정하지 않은 지난 기간의 결과. 확정 서비스와 같은 규칙이라 확정 뒤 값과 같다 — results() 는 예산 하나에 여러
     * 기간을 훑어야 해서 기간별 헬퍼를 그대로 쓴다 */
    BudgetStatusResponse.Result liveResult(Long userId, Budget budget, List<BudgetAmountChange> history,
                                           PeriodRange range) {
        ZoneId zone = properties.timezone();
        Instant start = range.startInstant(zone);
        Instant end = range.endInstant(zone);
        long judged = BudgetRules.judgedAmount(history, start).orElseThrow();
        long spent = usageRepository.usage(userId, List.of(budget), start, end, end).get(budget.getId()).spent();
        boolean recorded = usageRepository.hasAnyRecord(userId, start, end);
        return liveResult(judged, spent, recorded);
    }

    /** 목록 화면용 — 같은 기간의 예산 여럿에 걸쳐 이미 구해 둔 사용액·기록 여부를 재사용한다 */
    private BudgetStatusResponse.Result liveResult(long judged, long spent, boolean recorded) {
        BudgetOutcome outcome = BudgetRules.judge(judged, spent, recorded);
        return new BudgetStatusResponse.Result(outcome, false, judged, spent, BudgetRules.saved(judged, spent));
    }

    private BudgetStatusResponse.Target target(Budget budget, Map<Long, Category> categories,
                                               Map<Long, PaymentMethod> paymentMethods) {
        return switch (budget.getScope()) {
            case TOTAL -> null;
            case CATEGORY -> {
                Category c = categories.get(budget.getTargetId());
                yield c == null ? null
                        : new BudgetStatusResponse.Target(c.getId(), c.getName(), c.getIcon(), c.isDeleted());
            }
            case PAYMENT_METHOD -> {
                PaymentMethod p = paymentMethods.get(budget.getTargetId());
                yield p == null ? null
                        : new BudgetStatusResponse.Target(p.getId(), p.getName(), null, p.isDeleted());
            }
        };
    }

    private Map<Long, Category> loadCategories(Long userId, List<Budget> budgets) {
        Set<Long> ids = targetIds(budgets, BudgetScope.CATEGORY);
        return ids.isEmpty() ? Map.of() : categoryRepository.findByUserIdAndIdIn(userId, ids).stream()
                .collect(Collectors.toMap(Category::getId, Function.identity()));
    }

    private Map<Long, PaymentMethod> loadPaymentMethods(Long userId, List<Budget> budgets) {
        Set<Long> ids = targetIds(budgets, BudgetScope.PAYMENT_METHOD);
        return ids.isEmpty() ? Map.of() : paymentMethodRepository.findByUserIdAndIdIn(userId, ids).stream()
                .collect(Collectors.toMap(PaymentMethod::getId, Function.identity()));
    }

    private static Set<Long> targetIds(List<Budget> budgets, BudgetScope scope) {
        return budgets.stream().filter(b -> b.getScope() == scope).map(Budget::getTargetId)
                .collect(Collectors.toSet());
    }

    private void requireValidTarget(Long userId, BudgetScope scope, Long targetId) {
        switch (scope) {
            case TOTAL -> {
                if (targetId != null) {
                    throw new BusinessException(ErrorCode.BUDGET_TARGET_INVALID);
                }
            }
            case CATEGORY -> {
                Category category = targetId == null ? null
                        : categoryRepository.findByIdAndUserIdAndDeletedAtIsNull(targetId, userId).orElse(null);
                if (category == null || category.getType() != TransactionType.EXPENSE) {
                    throw new BusinessException(ErrorCode.BUDGET_TARGET_INVALID);
                }
            }
            case PAYMENT_METHOD -> {
                if (targetId == null
                        || paymentMethodRepository.findByIdAndUserIdAndDeletedAtIsNull(targetId, userId).isEmpty()) {
                    throw new BusinessException(ErrorCode.BUDGET_TARGET_INVALID);
                }
            }
        }
    }

    private boolean exists(Long userId, BudgetScope scope, Long targetId, StatsPeriod unit) {
        return targetId == null
                ? budgetRepository.existsByUserIdAndScopeAndTargetIdIsNullAndPeriodUnitAndDeletedAtIsNull(
                        userId, scope, unit)
                : budgetRepository.existsByUserIdAndScopeAndTargetIdAndPeriodUnitAndDeletedAtIsNull(
                        userId, scope, targetId, unit);
    }

    private Budget findActive(Long userId, Long budgetId) {
        return budgetRepository.findByIdAndUserIdAndDeletedAtIsNull(budgetId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.BUDGET_NOT_FOUND));
    }
}
