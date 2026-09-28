package dev.munit.domain.budget;

import dev.munit.domain.stats.StatsPeriod;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    List<Budget> findByUserIdAndPeriodUnitAndDeletedAtIsNull(Long userId, StatsPeriod periodUnit);

    List<Budget> findByUserIdAndDeletedAtIsNull(Long userId);

    List<Budget> findByDeletedAtIsNull();

    long countByUserIdAndDeletedAtIsNull(Long userId);

    boolean existsByUserIdAndScopeAndTargetIdAndPeriodUnitAndDeletedAtIsNull(
            Long userId, BudgetScope scope, Long targetId, StatsPeriod periodUnit);

    boolean existsByUserIdAndScopeAndTargetIdIsNullAndPeriodUnitAndDeletedAtIsNull(
            Long userId, BudgetScope scope, StatsPeriod periodUnit);

    Optional<Budget> findByIdAndUserIdAndDeletedAtIsNull(Long id, Long userId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update Budget b set b.deletedAt = :at
             where b.userId = :userId and b.scope = :scope and b.targetId = :targetId and b.deletedAt is null
            """)
    int softDeleteByTarget(@Param("userId") Long userId, @Param("scope") BudgetScope scope,
                           @Param("targetId") Long targetId, @Param("at") Instant at);
}
