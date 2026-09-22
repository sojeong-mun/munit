package dev.munit.domain.category;

import dev.munit.common.TransactionType;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    List<Category> findByUserIdAndTypeAndDeletedAtIsNullOrderBySortOrderAscIdAsc(
            Long userId, TransactionType type);

    Optional<Category> findByIdAndUserIdAndDeletedAtIsNull(Long id, Long userId);

    /** 삭제된 카테고리도 조회 대상. 내역·통계 응답에서 원래 이름을 표시하기 위함 */
    List<Category> findByUserIdAndIdIn(Long userId, Collection<Long> ids);

    boolean existsByUserIdAndTypeAndNameAndDeletedAtIsNull(
            Long userId, TransactionType type, String name);

    /** 개수 상한(#5)과 유형별 최소 1개 유지(#4) 검증에 함께 쓰인다 */
    long countByUserIdAndTypeAndDeletedAtIsNull(Long userId, TransactionType type);

    /**
     * 유형별 마지막 1개 검증을 카운트만으로 하면 동시에 삭제된 두 요청이 서로의 삭제를
     * 못 보고 둘 다 통과한다(할 일 #6). 삭제 전 이 유형의 활성 행을 잠가 두 번째 요청이
     * 첫 번째가 커밋할 때까지 기다리게 만든다 — 그제서야 줄어든 개수를 보게 된다.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Category c where c.userId = :userId and c.type = :type and c.deletedAt is null")
    List<Category> lockActiveByUserIdAndType(@Param("userId") Long userId, @Param("type") TransactionType type);
}
