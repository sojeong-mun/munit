package dev.munit.domain.category;

import dev.munit.common.TransactionType;
import dev.munit.common.error.BusinessException;
import dev.munit.common.error.ErrorCode;
import dev.munit.config.MunitProperties;
import dev.munit.domain.budget.BudgetRepository;
import dev.munit.domain.budget.BudgetScope;
import dev.munit.domain.category.dto.CategoryCreateRequest;
import dev.munit.domain.category.dto.CategoryReorderRequest;
import dev.munit.domain.category.dto.CategoryResponse;
import dev.munit.domain.category.dto.CategoryUpdateRequest;
import dev.munit.domain.recurring.RecurringRule;
import dev.munit.domain.recurring.RecurringRuleRepository;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final RecurringRuleRepository recurringRuleRepository;
    private final BudgetRepository budgetRepository;
    private final MunitProperties properties;

    @Transactional(readOnly = true)
    public List<CategoryResponse> findAll(Long userId, TransactionType type) {
        if (type != null) {
            return toResponses(findActiveByType(userId, type));
        }
        return java.util.stream.Stream.of(TransactionType.values())
                .flatMap(t -> findActiveByType(userId, t).stream())
                .map(CategoryResponse::from)
                .toList();
    }

    @Transactional
    public CategoryResponse create(Long userId, CategoryCreateRequest request) {
        String name = request.name().trim();
        long count = categoryRepository.countByUserIdAndTypeAndDeletedAtIsNull(userId, request.type());
        if (count >= properties.limits().categoryPerType()) {
            throw new BusinessException(ErrorCode.CATEGORY_LIMIT_EXCEEDED,
                    "카테고리는 유형별로 최대 %d개까지 만들 수 있어요".formatted(properties.limits().categoryPerType()));
        }
        if (categoryRepository.existsByUserIdAndTypeAndNameAndDeletedAtIsNull(userId, request.type(), name)) {
            throw new BusinessException(ErrorCode.CATEGORY_NAME_DUPLICATED);
        }

        int nextSortOrder = findActiveByType(userId, request.type()).stream()
                .mapToInt(Category::getSortOrder)
                .max()
                .orElse(0) + 1;

        Category category = Category.create(userId, request.type(), name,
                request.icon(), request.color(), nextSortOrder);
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    public CategoryResponse update(Long userId, Long categoryId, CategoryUpdateRequest request) {
        Category category = findActive(userId, categoryId);
        String name = request.name().trim();
        if (!category.getName().equals(name)
                && categoryRepository.existsByUserIdAndTypeAndNameAndDeletedAtIsNull(
                        userId, category.getType(), name)) {
            throw new BusinessException(ErrorCode.CATEGORY_NAME_DUPLICATED);
        }
        category.update(name, request.icon(), request.color());
        return CategoryResponse.from(category);
    }

    /**
     * 삭제 정책(#3·#4): 과거 내역은 유지한 채 soft delete 한다. 유형별 마지막 1개는 남긴다.
     * 이 카테고리를 쓰는 활성 고정 규칙은 같은 트랜잭션에서 중지시킨다 —
     * 그대로 두면 스케줄러가 삭제된 카테고리로 거래를 계속 생성한다.
     */
    @Transactional
    public void delete(Long userId, Long categoryId) {
        Category category = findActive(userId, categoryId);

        // 카운트 전에 이 유형의 활성 행을 잠근다 — 동시에 들어온 삭제 요청은 여기서 줄을 선다(#6)
        long remaining = categoryRepository.lockActiveByUserIdAndType(userId, category.getType()).size();
        if (remaining <= 1) {
            throw new BusinessException(ErrorCode.CATEGORY_LAST_ONE);
        }

        Instant now = Instant.now();
        List<RecurringRule> affected = recurringRuleRepository.findActiveByCategory(userId, categoryId);
        affected.forEach(rule -> rule.changeActive(false));
        if (!affected.isEmpty()) {
            log.info("category deleted. deactivated recurring rules. userId={}, categoryId={}, rules={}",
                    userId, categoryId, affected.size());
        }

        category.softDelete(now);
        // 대상이 사라진 예산은 판정할 수 없다. 확정 결과는 남긴다(예산 설계서 D9)
        budgetRepository.softDeleteByTarget(userId, BudgetScope.CATEGORY, categoryId, now);
    }

    @Transactional
    public List<CategoryResponse> reorder(Long userId, CategoryReorderRequest request) {
        List<Category> categories = findActiveByType(userId, request.type());
        Set<Long> currentIds = new HashSet<>(categories.stream().map(Category::getId).toList());
        Set<Long> requestIds = new HashSet<>(request.categoryIds());

        if (requestIds.size() != request.categoryIds().size() || !currentIds.equals(requestIds)) {
            throw new BusinessException(ErrorCode.CATEGORY_REORDER_MISMATCH);
        }

        for (int i = 0; i < request.categoryIds().size(); i++) {
            Long id = request.categoryIds().get(i);
            int order = i + 1;
            categories.stream()
                    .filter(c -> c.getId().equals(id))
                    .findFirst()
                    .ifPresent(c -> c.changeSortOrder(order));
        }
        return toResponses(findActiveByType(userId, request.type()));
    }

    private Category findActive(Long userId, Long categoryId) {
        return categoryRepository.findByIdAndUserIdAndDeletedAtIsNull(categoryId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.CATEGORY_NOT_FOUND));
    }

    private List<Category> findActiveByType(Long userId, TransactionType type) {
        return categoryRepository
                .findByUserIdAndTypeAndDeletedAtIsNullOrderBySortOrderAscIdAsc(userId, type);
    }

    private List<CategoryResponse> toResponses(List<Category> categories) {
        return categories.stream().map(CategoryResponse::from).toList();
    }
}
