package dev.munit.common;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import java.time.Instant;
import lombok.Getter;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

/**
 * created_at·updated_at은 DB의 DEFAULT와 set_updated_at 트리거가 채운다.
 * 애플리케이션이 쓰면 트리거 값과 어긋나므로 읽기 전용으로 매핑한다.
 */
@Getter
@MappedSuperclass
public abstract class BaseEntity {

    @Generated(event = EventType.INSERT)
    @Column(name = "created_at", insertable = false, updatable = false)
    private Instant createdAt;

    @Generated(event = {EventType.INSERT, EventType.UPDATE})
    @Column(name = "updated_at", insertable = false, updatable = false)
    private Instant updatedAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    public boolean isDeleted() {
        return deletedAt != null;
    }

    public void softDelete(Instant at) {
        this.deletedAt = at;
    }
}
