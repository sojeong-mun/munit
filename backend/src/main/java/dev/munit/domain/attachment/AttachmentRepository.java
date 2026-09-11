package dev.munit.domain.attachment;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttachmentRepository extends JpaRepository<Attachment, Long> {

    List<Attachment> findByTransactionIdAndDeletedAtIsNullOrderBySortOrderAscIdAsc(Long transactionId);

    List<Attachment> findByTransactionIdInAndDeletedAtIsNull(Collection<Long> transactionIds);

    long countByTransactionIdAndDeletedAtIsNull(Long transactionId);
}
