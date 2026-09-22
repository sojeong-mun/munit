package dev.munit.domain.attachment;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AttachmentRepository extends JpaRepository<Attachment, Long> {

    List<Attachment> findByTransactionIdAndDeletedAtIsNullOrderBySortOrderAscIdAsc(Long transactionId);

    List<Attachment> findByTransactionIdInAndDeletedAtIsNull(Collection<Long> transactionIds);

    long countByTransactionIdAndDeletedAtIsNull(Long transactionId);

    /** presign 만 받고 confirm 이 없던 고아 파일 정리용 — soft-delete 여부와 무관하게 행이 있었는지만 본다 */
    boolean existsByStorageKey(String storageKey);

    /**
     * 3장 제한을 카운트만으로 확인하면 같은 거래에 동시에 두 장을 올릴 때 둘 다 "2장 있음"을
     * 보고 통과할 수 있다 — 카테고리 유형별 최소 1개 검증과 같은 종류의 경쟁 상태다
     * (코드 리뷰 2026-09-22, {@code CategoryRepository.lockActiveByUserIdAndType} 참고).
     * presign·confirm 모두 카운트 전에 이 거래의 활성 첨부 행을 잠가 두 번째 요청이
     * 첫 번째가 커밋할 때까지 기다리게 한다.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Attachment a where a.transactionId = :transactionId and a.deletedAt is null")
    List<Attachment> lockActiveByTransactionId(@Param("transactionId") Long transactionId);
}
