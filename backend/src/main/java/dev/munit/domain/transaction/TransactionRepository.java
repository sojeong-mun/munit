package dev.munit.domain.transaction;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * 목록 조회(기간·유형·카테고리 다중·커서)는 QueryDSL 커스텀 구현으로,
 * 통계 집계는 네이티브 쿼리로 분리한다(#7).
 */
public interface TransactionRepository
        extends JpaRepository<Transaction, Long>, TransactionRepositoryCustom {

    Optional<Transaction> findByIdAndUserIdAndDeletedAtIsNull(Long id, Long userId);

    boolean existsByRecurringRuleIdAndRecurringOccurrenceDate(
            Long recurringRuleId, java.time.LocalDate occurrenceDate);
}
