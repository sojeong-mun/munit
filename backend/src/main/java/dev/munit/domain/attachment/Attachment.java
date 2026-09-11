package dev.munit.domain.attachment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

/**
 * attachments에는 updated_at 트리거가 없어 BaseEntity를 상속하지 않는다.
 */
@Getter
@Entity
@Table(name = "attachments")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Attachment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "transaction_id", nullable = false)
    private Long transactionId;

    @Column(name = "storage_key", nullable = false, length = 512)
    private String storageKey;

    @Column(nullable = false, length = 100)
    private String mime;

    @Column(name = "size_bytes", nullable = false)
    private Long sizeBytes;

    private Integer width;

    private Integer height;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Generated(event = EventType.INSERT)
    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    private Attachment(Long userId, Long transactionId, String storageKey, String mime,
                       Long sizeBytes, Integer width, Integer height, int sortOrder) {
        this.userId = userId;
        this.transactionId = transactionId;
        this.storageKey = storageKey;
        this.mime = mime;
        this.sizeBytes = sizeBytes;
        this.width = width;
        this.height = height;
        this.sortOrder = sortOrder;
    }

    public static Attachment create(Long userId, Long transactionId, String storageKey, String mime,
                                    Long sizeBytes, Integer width, Integer height, int sortOrder) {
        return new Attachment(userId, transactionId, storageKey, mime, sizeBytes, width, height, sortOrder);
    }

    public void softDelete(Instant at) {
        this.deletedAt = at;
    }
}
