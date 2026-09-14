package dev.munit.domain.recurring;

import dev.munit.common.TransactionType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RecurringRuleRepository extends JpaRepository<RecurringRule, Long> {

    List<RecurringRule> findByUserIdAndTypeAndDeletedAtIsNull(Long userId, TransactionType type);

    /**
     * 관리 목록용. 종료 여부는 기준일이 필요해 서비스가 거른다 — 쿼리에 오늘을 넣으면
     * 같은 규칙이 자정을 넘길 때 목록에서 소리 없이 사라진다.
     */
    List<RecurringRule> findByUserIdAndDeletedAtIsNullOrderByIdDesc(Long userId);

    List<RecurringRule> findByUserIdAndTypeAndDeletedAtIsNullOrderByIdDesc(Long userId, TransactionType type);

    Optional<RecurringRule> findByIdAndUserIdAndDeletedAtIsNull(Long id, Long userId);

    /**
     * 매일 자정 스케줄러 대상. 종료일이 지난 규칙은 제외한다(#6).
     * 대상 사용자를 좁히지 않으므로 전체 스캔이며, ix_recurring_rules_scheduler가 커버한다.
     */
    @Query("""
            select r from RecurringRule r
             where r.deletedAt is null
               and r.active = true
               and r.startDate <= :targetDate
               and (r.endDate is null or r.endDate >= :targetDate)
            """)
    List<RecurringRule> findGenerationTargets(@Param("targetDate") LocalDate targetDate);

    /** 카테고리 삭제 시 함께 중지할 활성 규칙(#3 회귀 위험) */
    @Query("""
            select r from RecurringRule r
             where r.userId = :userId
               and r.categoryId = :categoryId
               and r.deletedAt is null
               and r.active = true
            """)
    List<RecurringRule> findActiveByCategory(@Param("userId") Long userId,
                                             @Param("categoryId") Long categoryId);

    long countByUserIdAndCategoryIdAndDeletedAtIsNullAndActiveTrue(Long userId, Long categoryId);
}
