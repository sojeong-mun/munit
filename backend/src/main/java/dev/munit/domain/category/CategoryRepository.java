package dev.munit.domain.category;

import dev.munit.common.TransactionType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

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
}
