package dev.munit.domain.recurring;

import dev.munit.config.MunitProperties;
import dev.munit.domain.category.CategoryRepository;
import dev.munit.domain.transaction.Transaction;
import dev.munit.domain.transaction.TransactionRepository;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 규칙 한 건을 한 트랜잭션에서 처리한다.
 *
 * <p>규칙마다 트랜잭션을 끊는 이유는 <b>한 건의 실패가 그날 배치 전체를 되돌리지 않게</b> 하기 위함이다.
 * 1000건 중 1건이 제약에 걸렸다고 나머지 999건을 버리면 사용자는 그날 기록을 통째로 잃는다.
 * 오케스트레이터와 다른 빈으로 둔 것도 같은 이유다 — 자기 호출은 프록시를 타지 않아
 * {@code @Transactional} 이 걸리지 않는다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class RecurringOccurrenceWriter {

    private final RecurringRuleRepository recurringRuleRepository;
    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final MunitProperties properties;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public GenerationOutcome write(Long ruleId, LocalDate occurrenceDate) {
        RecurringRule rule = recurringRuleRepository.findById(ruleId).orElse(null);
        if (rule == null || rule.isDeleted() || !rule.isActive()) {
            return GenerationOutcome.SKIPPED;
        }
        if (!rule.occursOn(occurrenceDate)) {
            return GenerationOutcome.NOT_DUE;
        }
        if (transactionRepository.existsByRecurringRuleIdAndRecurringOccurrenceDate(ruleId, occurrenceDate)) {
            // 이미 만들어 둔 회차. lastGeneratedDate 만 맞춰 두고 끝낸다
            rule.markGenerated(occurrenceDate);
            return GenerationOutcome.ALREADY_EXISTS;
        }

        // 분류가 삭제된 규칙으로 계속 거래를 찍으면 통계의 분류 축이 망가진다(#3).
        // 규칙을 지우지는 않는다 — 사용자가 분류를 다시 지정할 수 있어야 한다
        boolean categoryAlive = categoryRepository
                .findByIdAndUserIdAndDeletedAtIsNull(rule.getCategoryId(), rule.getUserId())
                .isPresent();
        if (!categoryAlive) {
            log.warn("고정 거래 생성 건너뜀 — 삭제된 카테고리. ruleId={}, userId={}, categoryId={}, date={}",
                    ruleId, rule.getUserId(), rule.getCategoryId(), occurrenceDate);
            return GenerationOutcome.CATEGORY_DELETED;
        }

        Transaction transaction = Transaction.fromRecurringRule(
                rule.getUserId(),
                rule.getType(),
                rule.getAmount(),
                rule.getCategoryId(),
                // 삭제된 결제수단은 참조를 그대로 둔다. 응답이 원래 이름과 deleted 를 함께 실어
                // 과거 내역이 이름을 잃지 않게 하는 #3 과 같은 취지다
                rule.getPaymentMethodId(),
                occurredAt(occurrenceDate),
                rule.getMemo(),
                ruleId,
                occurrenceDate);

        try {
            transactionRepository.save(transaction);
        } catch (DataIntegrityViolationException e) {
            // ux_transactions_recurring_occurrence 가 막았다. 다중 인스턴스가 같은 자정에
            // 동시에 돌면 나는 정상 경로이므로 실패로 세지 않는다
            log.info("고정 거래 중복 생성 차단 — 유니크 인덱스. ruleId={}, date={}", ruleId, occurrenceDate);
            return GenerationOutcome.ALREADY_EXISTS;
        }

        rule.markGenerated(occurrenceDate);
        return GenerationOutcome.CREATED;
    }

    /**
     * 규칙에는 시각이 없다. 그날 자정(서비스 표준시)을 발생 시각으로 삼는다.
     * UTC 자정을 쓰면 한국에서 전날 09:00 로 보여 회차 날짜와 어긋난다.
     */
    private java.time.Instant occurredAt(LocalDate occurrenceDate) {
        return occurrenceDate.atStartOfDay(properties.timezone()).toInstant();
    }
}
