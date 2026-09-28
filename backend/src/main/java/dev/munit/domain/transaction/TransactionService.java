package dev.munit.domain.transaction;

import dev.munit.common.TransactionType;
import dev.munit.common.error.BusinessException;
import dev.munit.domain.attachment.AttachmentService;
import dev.munit.domain.attachment.dto.AttachmentResponse;
import dev.munit.common.error.ErrorCode;
import dev.munit.domain.budget.BudgetAlertService;
import dev.munit.domain.category.Category;
import dev.munit.domain.category.CategoryRepository;
import dev.munit.domain.category.dto.CategoryResponse;
import dev.munit.domain.paymentmethod.PaymentMethod;
import dev.munit.domain.paymentmethod.PaymentMethodRepository;
import dev.munit.domain.paymentmethod.dto.PaymentMethodResponse;
import dev.munit.domain.transaction.dto.TransactionCreateRequest;
import dev.munit.domain.transaction.dto.TransactionPageResponse;
import dev.munit.domain.transaction.dto.TransactionResponse;
import dev.munit.domain.transaction.dto.TransactionSaveResponse;
import dev.munit.domain.transaction.dto.TransactionUpdateRequest;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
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

@Service
@RequiredArgsConstructor
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final AttachmentService attachmentService;
    private final BudgetAlertService budgetAlertService;

    @Transactional(readOnly = true)
    public TransactionPageResponse search(Long userId, TransactionSearchCondition condition) {
        List<Transaction> found = transactionRepository.search(userId, condition);

        boolean hasNext = found.size() > condition.size();
        List<Transaction> page = hasNext ? found.subList(0, condition.size()) : found;

        String nextCursor = null;
        if (hasNext) {
            Transaction last = page.get(page.size() - 1);
            nextCursor = new TransactionCursor(last.getOccurredAt(), last.getId()).encode();
        }
        return new TransactionPageResponse(toResponses(userId, page), nextCursor);
    }

    @Transactional(readOnly = true)
    public TransactionResponse findOne(Long userId, Long transactionId) {
        Transaction transaction = findActive(userId, transactionId);
        return toResponses(userId, List.of(transaction)).get(0);
    }

    @Transactional
    public TransactionSaveResponse create(Long userId, TransactionCreateRequest request) {
        requireMatchingCategory(userId, request.categoryId(), request.type());
        requireOwnedPaymentMethod(userId, request.paymentMethodId());
        Map<Long, Long> before = budgetAlertService.snapshot(userId);

        Transaction transaction = Transaction.create(userId, request.type(), request.amount(),
                request.categoryId(), request.paymentMethodId(), request.occurredAt(),
                normalizeMemo(request.memo()));
        Transaction saved = transactionRepository.saveAndFlush(transaction);

        return new TransactionSaveResponse(toResponses(userId, List.of(saved)).get(0),
                budgetAlertService.alerts(userId, before));
    }

    /**
     * 고정 규칙으로 생성된 거래도 한 건 단위로 고칠 수 있다.
     * Transaction.update 가 recurringRuleId·recurringOccurrenceDate 를 건드리지 않으므로
     * 규칙과의 연결과 스케줄러 멱등성은 그대로 유지된다.
     */
    @Transactional
    public TransactionSaveResponse update(Long userId, Long transactionId, TransactionUpdateRequest request) {
        Transaction transaction = findActive(userId, transactionId);
        requireMatchingCategory(userId, request.categoryId(), request.type());
        requireOwnedPaymentMethod(userId, request.paymentMethodId());
        Map<Long, Long> before = budgetAlertService.snapshot(userId);

        transaction.update(request.type(), request.amount(), request.categoryId(),
                request.paymentMethodId(), request.occurredAt(), normalizeMemo(request.memo()));
        // 경고 집계는 JDBC 라 변경을 먼저 DB 에 내려야 보인다
        transactionRepository.flush();

        return new TransactionSaveResponse(toResponses(userId, List.of(transaction)).get(0),
                budgetAlertService.alerts(userId, before));
    }

    /**
     * soft delete 만 한다(#3 과 같은 이유 — 과거 집계를 보존한다).
     * 고정 회차의 유니크 인덱스는 deleted_at 을 조건에 넣지 않으므로
     * 지운 회차를 스케줄러가 다시 만들지 않는다.
     */
    @Transactional
    public void delete(Long userId, Long transactionId) {
        Transaction transaction = findActive(userId, transactionId);
        transaction.softDelete(Instant.now());
        attachmentService.deleteAllForTransaction(transactionId);
    }

    private Transaction findActive(Long userId, Long transactionId) {
        return transactionRepository.findByIdAndUserIdAndDeletedAtIsNull(transactionId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.TRANSACTION_NOT_FOUND));
    }

    /**
     * 복합 FK 가 카테고리의 소유자까지 막아 주지만 유형 일치와 삭제 여부는 DB 가 모른다.
     * 지출 거래에 수입 카테고리를 붙이면 통계의 분류 축이 통째로 어긋난다.
     */
    private void requireMatchingCategory(Long userId, Long categoryId, TransactionType type) {
        Category category = categoryRepository.findByIdAndUserIdAndDeletedAtIsNull(categoryId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.CATEGORY_NOT_FOUND));
        if (category.getType() != type) {
            throw new BusinessException(ErrorCode.TRANSACTION_CATEGORY_TYPE_MISMATCH);
        }
    }

    private void requireOwnedPaymentMethod(Long userId, Long paymentMethodId) {
        if (paymentMethodId == null) {
            return;
        }
        paymentMethodRepository.findByIdAndUserIdAndDeletedAtIsNull(paymentMethodId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.PAYMENT_METHOD_NOT_FOUND));
    }

    private String normalizeMemo(String memo) {
        if (memo == null) {
            return null;
        }
        String trimmed = memo.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    /**
     * 분류·수단을 건별로 조회하면 목록에서 N+1 이 된다. 페이지에 등장하는 id 만 모아 한 번에 읽는다.
     * 삭제된 항목도 포함해 읽어야 과거 내역이 이름을 잃지 않는다(#3).
     */
    private List<TransactionResponse> toResponses(Long userId, List<Transaction> transactions) {
        if (transactions.isEmpty()) {
            return List.of();
        }

        Map<Long, CategoryResponse> categories = loadCategories(userId, collectIds(transactions,
                Transaction::getCategoryId));
        Map<Long, PaymentMethodResponse> paymentMethods = loadPaymentMethods(userId, collectIds(transactions,
                Transaction::getPaymentMethodId));
        Map<Long, List<AttachmentResponse>> attachments = attachmentService.loadByTransactionIds(
                transactions.stream().map(Transaction::getId).collect(Collectors.toCollection(HashSet::new)));

        List<TransactionResponse> responses = new ArrayList<>(transactions.size());
        for (Transaction transaction : transactions) {
            responses.add(TransactionResponse.of(
                    transaction,
                    categories.get(transaction.getCategoryId()),
                    transaction.getPaymentMethodId() == null
                            ? null
                            : paymentMethods.get(transaction.getPaymentMethodId()),
                    attachments.getOrDefault(transaction.getId(), List.of())));
        }
        return responses;
    }

    private Set<Long> collectIds(List<Transaction> transactions, Function<Transaction, Long> extractor) {
        return transactions.stream()
                .map(extractor)
                .filter(Objects::nonNull)
                .collect(Collectors.toCollection(HashSet::new));
    }

    private Map<Long, CategoryResponse> loadCategories(Long userId, Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return categoryRepository.findByUserIdAndIdIn(userId, ids).stream()
                .collect(Collectors.toMap(Category::getId, CategoryResponse::from));
    }

    private Map<Long, PaymentMethodResponse> loadPaymentMethods(Long userId, Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return paymentMethodRepository.findByUserIdAndIdIn(userId, ids).stream()
                .collect(Collectors.toMap(PaymentMethod::getId, PaymentMethodResponse::from));
    }
}
