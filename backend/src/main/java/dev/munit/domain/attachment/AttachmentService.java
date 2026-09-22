package dev.munit.domain.attachment;

import dev.munit.common.error.BusinessException;
import dev.munit.common.error.ErrorCode;
import dev.munit.config.MunitProperties;
import dev.munit.domain.attachment.dto.AttachmentResponse;
import dev.munit.domain.attachment.dto.ConfirmAttachmentRequest;
import dev.munit.domain.attachment.dto.PresignAttachmentRequest;
import dev.munit.domain.attachment.dto.PresignAttachmentResponse;
import dev.munit.domain.transaction.TransactionRepository;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AttachmentService {

    private static final Set<String> ALLOWED_MIME = Set.of("image/jpeg", "image/png");
    private static final Map<String, String> EXTENSION_BY_MIME = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png");

    private final AttachmentRepository attachmentRepository;
    private final TransactionRepository transactionRepository;
    private final AttachmentStorage storage;
    private final ImageDimensionReader dimensionReader;
    private final MunitProperties properties;

    // PESSIMISTIC_WRITE 잠금을 걸므로 readOnly 트랜잭션이면 안 된다(PostgreSQL이 SELECT FOR UPDATE를 거부한다)
    @Transactional
    public PresignAttachmentResponse presign(Long userId, PresignAttachmentRequest request) {
        requireOwnedActiveTransaction(userId, request.transactionId());
        requireAllowedMime(request.mime());
        requireUnderLimit(request.transactionId());

        String storageKey = generateKey(userId, request.transactionId(), request.mime());
        AttachmentStorage.PresignedUpload upload = storage.presignUpload(storageKey, request.mime());
        return new PresignAttachmentResponse(storageKey, upload.url(), upload.expiresAt());
    }

    /**
     * 업로드가 끝난 뒤 실제로 행을 만든다. 클라이언트가 보고한 크기를 믿지 않고 저장소에
     * 실제로 쓰인 바이트를 다시 잰다 — S3 라면 업로드가 우리 서버를 거치지 않으니 더더욱 그렇다.
     */
    @Transactional
    public AttachmentResponse confirm(Long userId, ConfirmAttachmentRequest request) {
        requireOwnedActiveTransaction(userId, request.transactionId());
        requireAllowedMime(request.mime());
        // presign 과 confirm 사이 다른 사진이 먼저 끝났을 수 있어 다시 센다
        requireUnderLimit(request.transactionId());

        if (!storage.exists(request.storageKey())) {
            throw new BusinessException(ErrorCode.ATTACHMENT_UPLOAD_NOT_FOUND);
        }

        long sizeBytes = storage.sizeOf(request.storageKey());
        if (sizeBytes > properties.limits().attachmentMaxBytes()) {
            storage.delete(request.storageKey());
            throw new BusinessException(ErrorCode.ATTACHMENT_TOO_LARGE);
        }

        ImageDimensionReader.Dimension dimension = readDimension(request.storageKey());
        int sortOrder = (int) attachmentRepository.lockActiveByTransactionId(request.transactionId()).size();

        Attachment attachment = attachmentRepository.save(Attachment.create(
                userId, request.transactionId(), request.storageKey(), request.mime(), sizeBytes,
                dimension == null ? null : dimension.width(),
                dimension == null ? null : dimension.height(),
                sortOrder));

        return AttachmentResponse.of(attachment, storage.presignView(attachment.getStorageKey()));
    }

    @Transactional
    public void delete(Long userId, Long attachmentId) {
        Attachment attachment = attachmentRepository.findById(attachmentId)
                .filter(a -> a.getUserId().equals(userId) && a.getDeletedAt() == null)
                .orElseThrow(() -> new BusinessException(ErrorCode.ATTACHMENT_NOT_FOUND));
        attachment.softDelete(Instant.now());
        storage.delete(attachment.getStorageKey());
    }

    /** 거래를 지울 때 함께 부른다(#3 삭제 연동) — 소유권은 호출부가 이미 확인했다 */
    @Transactional
    public void deleteAllForTransaction(Long transactionId) {
        List<Attachment> attachments =
                attachmentRepository.findByTransactionIdAndDeletedAtIsNullOrderBySortOrderAscIdAsc(transactionId);
        Instant now = Instant.now();
        for (Attachment attachment : attachments) {
            attachment.softDelete(now);
            storage.delete(attachment.getStorageKey());
        }
    }

    /**
     * 거래 목록·상세 응답에 실을 첨부 목록을 한 번에 읽는다. 건별로 조회하면 N+1이 된다
     * (거래의 카테고리·결제수단과 같은 방식, {@code TransactionService.toResponses}).
     */
    @Transactional(readOnly = true)
    public Map<Long, List<AttachmentResponse>> loadByTransactionIds(Collection<Long> transactionIds) {
        if (transactionIds.isEmpty()) {
            return Map.of();
        }
        List<Attachment> attachments = attachmentRepository.findByTransactionIdInAndDeletedAtIsNull(transactionIds);
        Map<Long, List<AttachmentResponse>> byTransaction = new HashMap<>();
        for (Attachment attachment : attachments) {
            byTransaction.computeIfAbsent(attachment.getTransactionId(), id -> new ArrayList<>())
                    .add(AttachmentResponse.of(attachment, storage.presignView(attachment.getStorageKey())));
        }
        for (List<AttachmentResponse> list : byTransaction.values()) {
            list.sort(Comparator.comparingInt(AttachmentResponse::sortOrder));
        }
        return byTransaction;
    }

    private ImageDimensionReader.Dimension readDimension(String storageKey) {
        try (InputStream in = storage.open(storageKey)) {
            Optional<ImageDimensionReader.Dimension> dimension = dimensionReader.read(in);
            return dimension.orElse(null);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private void requireOwnedActiveTransaction(Long userId, Long transactionId) {
        transactionRepository.findByIdAndUserIdAndDeletedAtIsNull(transactionId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.TRANSACTION_NOT_FOUND));
    }

    private void requireAllowedMime(String mime) {
        if (!ALLOWED_MIME.contains(mime)) {
            throw new BusinessException(ErrorCode.ATTACHMENT_INVALID_MIME);
        }
    }

    private void requireUnderLimit(Long transactionId) {
        long count = attachmentRepository.lockActiveByTransactionId(transactionId).size();
        if (count >= properties.limits().attachmentPerTransaction()) {
            throw new BusinessException(ErrorCode.ATTACHMENT_LIMIT_EXCEEDED);
        }
    }

    private String generateKey(Long userId, Long transactionId, String mime) {
        String ext = EXTENSION_BY_MIME.get(mime);
        return "attachments/%d/%d/%s.%s".formatted(userId, transactionId, UUID.randomUUID(), ext);
    }
}
