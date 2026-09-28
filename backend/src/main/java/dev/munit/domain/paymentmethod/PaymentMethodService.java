package dev.munit.domain.paymentmethod;

import dev.munit.common.error.BusinessException;
import dev.munit.common.error.ErrorCode;
import dev.munit.config.MunitProperties;
import dev.munit.domain.budget.BudgetRepository;
import dev.munit.domain.budget.BudgetScope;
import dev.munit.domain.paymentmethod.dto.PaymentMethodCreateRequest;
import dev.munit.domain.paymentmethod.dto.PaymentMethodResponse;
import dev.munit.domain.paymentmethod.dto.PaymentMethodUpdateRequest;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PaymentMethodService {

    private final PaymentMethodRepository paymentMethodRepository;
    private final BudgetRepository budgetRepository;
    private final MunitProperties properties;

    @Transactional(readOnly = true)
    public List<PaymentMethodResponse> findAll(Long userId) {
        return paymentMethodRepository.findByUserIdAndDeletedAtIsNullOrderBySortOrderAscIdAsc(userId)
                .stream()
                .map(PaymentMethodResponse::from)
                .toList();
    }

    @Transactional
    public PaymentMethodResponse create(Long userId, PaymentMethodCreateRequest request) {
        String name = request.name().trim();
        long count = paymentMethodRepository.countByUserIdAndDeletedAtIsNull(userId);
        if (count >= properties.limits().paymentMethod()) {
            throw new BusinessException(ErrorCode.PAYMENT_METHOD_LIMIT_EXCEEDED,
                    "결제수단은 최대 %d개까지 만들 수 있어요".formatted(properties.limits().paymentMethod()));
        }
        if (paymentMethodRepository.existsByUserIdAndNameAndDeletedAtIsNull(userId, name)) {
            throw new BusinessException(ErrorCode.PAYMENT_METHOD_NAME_DUPLICATED);
        }

        int nextSortOrder = paymentMethodRepository
                .findByUserIdAndDeletedAtIsNullOrderBySortOrderAscIdAsc(userId).stream()
                .mapToInt(PaymentMethod::getSortOrder)
                .max()
                .orElse(0) + 1;

        return PaymentMethodResponse.from(paymentMethodRepository.save(
                PaymentMethod.create(userId, name, request.type(), nextSortOrder)));
    }

    @Transactional
    public PaymentMethodResponse update(Long userId, Long id, PaymentMethodUpdateRequest request) {
        PaymentMethod paymentMethod = findActive(userId, id);
        String name = request.name().trim();
        if (!paymentMethod.getName().equals(name)
                && paymentMethodRepository.existsByUserIdAndNameAndDeletedAtIsNull(userId, name)) {
            throw new BusinessException(ErrorCode.PAYMENT_METHOD_NAME_DUPLICATED);
        }
        paymentMethod.update(name, request.type());
        return PaymentMethodResponse.from(paymentMethod);
    }

    /**
     * 결제수단은 기록에서 선택 항목이라 0개가 되어도 막지 않는다(#4의 최소 1개 규칙은 카테고리 전용).
     * 이 결제수단을 쓰는 고정 규칙은 중지하지 않는다 — 스케줄러가 payment_method_id를 null로 두고 생성한다.
     */
    @Transactional
    public void delete(Long userId, Long id) {
        Instant now = Instant.now();
        findActive(userId, id).softDelete(now);
        budgetRepository.softDeleteByTarget(userId, BudgetScope.PAYMENT_METHOD, id, now);
    }

    private PaymentMethod findActive(Long userId, Long id) {
        return paymentMethodRepository.findByIdAndUserIdAndDeletedAtIsNull(id, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.PAYMENT_METHOD_NOT_FOUND));
    }
}
