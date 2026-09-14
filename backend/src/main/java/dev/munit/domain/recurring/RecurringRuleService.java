package dev.munit.domain.recurring;

import dev.munit.common.RecurringFrequency;
import dev.munit.common.TransactionType;
import dev.munit.common.error.BusinessException;
import dev.munit.common.error.ErrorCode;
import dev.munit.config.MunitProperties;
import dev.munit.domain.category.Category;
import dev.munit.domain.category.CategoryRepository;
import dev.munit.domain.category.dto.CategoryResponse;
import dev.munit.domain.paymentmethod.PaymentMethod;
import dev.munit.domain.paymentmethod.PaymentMethodRepository;
import dev.munit.domain.paymentmethod.dto.PaymentMethodResponse;
import dev.munit.domain.recurring.dto.RecurringRuleCreateRequest;
import dev.munit.domain.recurring.dto.RecurringRuleResponse;
import dev.munit.domain.recurring.dto.RecurringRuleUpdateRequest;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 고정 거래 규칙 CRUD. 스케줄러({@link RecurringGenerationService})가 읽는 규칙을 만드는 쪽이다.
 *
 * <p>규칙을 고치거나 지워도 <b>이미 생성된 거래는 건드리지 않는다</b>(#3 과 같은 이유 — 과거 집계를 보존한다).
 * 바뀌는 것은 앞으로의 생성뿐이다.
 */
@Service
@RequiredArgsConstructor
public class RecurringRuleService {

    private final RecurringRuleRepository recurringRuleRepository;
    private final CategoryRepository categoryRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final MunitProperties properties;

    /**
     * 목록(#6). 기본은 <b>활성 + 중지</b>이고 종료된 규칙은 {@code includeEnded} 로만 보인다.
     *
     * <p>중지를 기본에서 빼지 않는 이유는, 스위치를 끈 규칙이 목록에서 사라지면 다시 켤 방법이
     * 사라지기 때문이다. 반대로 종료는 사용자가 정한 끝이라 기본 목록에 쌓이면 관리를 방해한다.
     */
    @Transactional(readOnly = true)
    public List<RecurringRuleResponse> findAll(Long userId, TransactionType type, boolean includeEnded) {
        LocalDate today = today();
        List<RecurringRule> rules = type == null
                ? recurringRuleRepository.findByUserIdAndDeletedAtIsNullOrderByIdDesc(userId)
                : recurringRuleRepository.findByUserIdAndTypeAndDeletedAtIsNullOrderByIdDesc(userId, type);

        List<RecurringRule> visible = rules.stream()
                .filter(rule -> includeEnded || !rule.isEnded(today))
                .sorted(Comparator
                        .comparing((RecurringRule rule) -> RecurringRuleStatus.of(rule, today))
                        .thenComparing(RecurringRule::getId, Comparator.reverseOrder()))
                .toList();

        return toResponses(userId, visible, today);
    }

    @Transactional(readOnly = true)
    public RecurringRuleResponse findOne(Long userId, Long ruleId) {
        return toResponses(userId, List.of(findActive(userId, ruleId)), today()).get(0);
    }

    @Transactional
    public RecurringRuleResponse create(Long userId, RecurringRuleCreateRequest request) {
        validateSchedule(request.frequency(), request.repeatDay(), request.startDate(), request.endDate());
        Category category = requireMatchingCategory(userId, request.categoryId(), request.type());
        PaymentMethod paymentMethod = requireOwnedPaymentMethod(userId, request.paymentMethodId());

        RecurringRule rule = RecurringRule.create(userId, request.type(), request.categoryId(),
                request.paymentMethodId(), request.amount(), normalizeMemo(request.memo()),
                request.frequency(), request.repeatDay(), request.startDate(), request.endDate());

        return toResponse(recurringRuleRepository.save(rule), category, paymentMethod, today());
    }

    /**
     * 내용 전체를 바꾼다. 활성 여부는 {@link #changeActive} 가 맡는다.
     *
     * <p>시작일을 앞당겨도 지나간 회차를 소급 생성하지 않는다 — 스케줄러가 그날을 따라잡지 않는다.
     */
    @Transactional
    public RecurringRuleResponse update(Long userId, Long ruleId, RecurringRuleUpdateRequest request) {
        RecurringRule rule = findActive(userId, ruleId);
        validateSchedule(request.frequency(), request.repeatDay(), request.startDate(), request.endDate());
        Category category = requireMatchingCategory(userId, request.categoryId(), request.type());
        PaymentMethod paymentMethod = requireOwnedPaymentMethod(userId, request.paymentMethodId());

        rule.update(request.type(), request.categoryId(), request.paymentMethodId(), request.amount(),
                normalizeMemo(request.memo()), request.frequency(), request.repeatDay(),
                request.startDate(), request.endDate());

        return toResponse(rule, category, paymentMethod, today());
    }

    /** 중지는 삭제와 다르다 — 규칙은 남고 앞으로의 자동 생성만 멈춘다. */
    @Transactional
    public RecurringRuleResponse changeActive(Long userId, Long ruleId, boolean active) {
        RecurringRule rule = findActive(userId, ruleId);
        rule.changeActive(active);
        return toResponses(userId, List.of(rule), today()).get(0);
    }

    @Transactional
    public void delete(Long userId, Long ruleId) {
        findActive(userId, ruleId).softDelete(Instant.now());
    }

    private RecurringRule findActive(Long userId, Long ruleId) {
        return recurringRuleRepository.findByIdAndUserIdAndDeletedAtIsNull(ruleId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RECURRING_RULE_NOT_FOUND));
    }

    /**
     * 주기와 반복일의 조합은 DB 체크 제약과 같은 규칙이다. 여기서 먼저 막아
     * 제약 위반 대신 읽을 수 있는 메시지를 돌려준다.
     */
    private void validateSchedule(RecurringFrequency frequency, Short repeatDay,
                                  LocalDate startDate, LocalDate endDate) {
        boolean valid = switch (frequency) {
            case DAILY -> repeatDay == null;
            case WEEKLY -> repeatDay != null && repeatDay >= 1 && repeatDay <= 7;
            case MONTHLY -> repeatDay != null && repeatDay >= 1 && repeatDay <= 31;
        };
        if (!valid) {
            throw new BusinessException(ErrorCode.RECURRING_RULE_INVALID_REPEAT_DAY,
                    switch (frequency) {
                        case DAILY -> "매일 반복에는 반복일을 지정하지 않아요";
                        case WEEKLY -> "매주 반복은 요일(월~일)을 골라야 해요";
                        case MONTHLY -> "매월 반복은 1일부터 31일 사이를 골라야 해요";
                    });
        }
        if (endDate != null && endDate.isBefore(startDate)) {
            throw new BusinessException(ErrorCode.RECURRING_RULE_INVALID_PERIOD);
        }
    }

    /**
     * 복합 FK 가 소유자까지 막아 주지만 유형 일치와 삭제 여부는 DB 가 모른다.
     * 지출 규칙에 수입 카테고리를 붙이면 그 규칙이 만드는 거래마다 분류 축이 어긋난다.
     */
    private Category requireMatchingCategory(Long userId, Long categoryId, TransactionType type) {
        Category category = categoryRepository.findByIdAndUserIdAndDeletedAtIsNull(categoryId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.CATEGORY_NOT_FOUND));
        if (category.getType() != type) {
            throw new BusinessException(ErrorCode.TRANSACTION_CATEGORY_TYPE_MISMATCH);
        }
        return category;
    }

    private PaymentMethod requireOwnedPaymentMethod(Long userId, Long paymentMethodId) {
        if (paymentMethodId == null) {
            return null;
        }
        return paymentMethodRepository.findByIdAndUserIdAndDeletedAtIsNull(paymentMethodId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.PAYMENT_METHOD_NOT_FOUND));
    }

    /**
     * 분류·수단을 건별로 조회하면 목록에서 N+1 이 된다. 등장하는 id 만 모아 한 번에 읽는다.
     * 삭제된 항목도 포함해 읽어야 규칙이 이름을 잃지 않는다(#3).
     */
    private List<RecurringRuleResponse> toResponses(Long userId, List<RecurringRule> rules, LocalDate today) {
        if (rules.isEmpty()) {
            return List.of();
        }

        Set<Long> categoryIds = rules.stream()
                .map(RecurringRule::getCategoryId)
                .collect(Collectors.toCollection(HashSet::new));
        Set<Long> paymentMethodIds = rules.stream()
                .map(RecurringRule::getPaymentMethodId)
                .filter(Objects::nonNull)
                .collect(Collectors.toCollection(HashSet::new));

        Map<Long, Category> categories = categoryRepository.findByUserIdAndIdIn(userId, categoryIds).stream()
                .collect(Collectors.toMap(Category::getId, Function.identity()));
        Map<Long, PaymentMethod> paymentMethods = paymentMethodIds.isEmpty()
                ? Map.of()
                : paymentMethodRepository.findByUserIdAndIdIn(userId, paymentMethodIds).stream()
                        .collect(Collectors.toMap(PaymentMethod::getId, Function.identity()));

        return rules.stream()
                .map(rule -> toResponse(rule,
                        categories.get(rule.getCategoryId()),
                        rule.getPaymentMethodId() == null
                                ? null
                                : paymentMethods.get(rule.getPaymentMethodId()),
                        today))
                .toList();
    }

    private RecurringRuleResponse toResponse(RecurringRule rule, Category category,
                                             PaymentMethod paymentMethod, LocalDate today) {
        return RecurringRuleResponse.of(rule,
                category == null ? null : CategoryResponse.from(category),
                paymentMethod == null ? null : PaymentMethodResponse.from(paymentMethod),
                today);
    }

    private String normalizeMemo(String memo) {
        if (memo == null) {
            return null;
        }
        String trimmed = memo.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    /** 종료 판정과 다음 발생일은 서비스 표준시의 "오늘"을 기준으로 한다. 스케줄러와 같은 기준이다. */
    private LocalDate today() {
        return LocalDate.now(properties.timezone());
    }
}
