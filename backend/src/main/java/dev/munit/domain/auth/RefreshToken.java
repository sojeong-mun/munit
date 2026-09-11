package dev.munit.domain.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

/**
 * 토큰 원문은 저장하지 않는다. 클라이언트 토큰의 SHA-256 hex만 보관한다.
 * 로그인 1회 = family 1개. 회전 시 같은 familyId로 새 행을 발급하고 parentId로 체인을 잇는다.
 */
@Getter
@Entity
@Table(name = "refresh_tokens")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "token_hash", nullable = false, length = 64)
    private String tokenHash;

    @Column(name = "family_id", nullable = false)
    private UUID familyId;

    @Column(name = "parent_id")
    private Long parentId;

    @Generated(event = EventType.INSERT)
    @Column(name = "issued_at", insertable = false, updatable = false)
    private Instant issuedAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "used_at")
    private Instant usedAt;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Column(name = "user_agent", length = 255)
    private String userAgent;

    @Column(name = "client_ip", length = 45)
    private String clientIp;

    private RefreshToken(Long userId, String tokenHash, UUID familyId, Long parentId,
                         Instant expiresAt, String userAgent, String clientIp) {
        this.userId = userId;
        this.tokenHash = tokenHash;
        this.familyId = familyId;
        this.parentId = parentId;
        this.expiresAt = expiresAt;
        this.userAgent = userAgent;
        this.clientIp = clientIp;
    }

    public static RefreshToken issue(Long userId, String tokenHash, Instant expiresAt,
                                     String userAgent, String clientIp) {
        return new RefreshToken(userId, tokenHash, UUID.randomUUID(), null, expiresAt, userAgent, clientIp);
    }

    public RefreshToken rotate(String nextTokenHash, Instant expiresAt, String userAgent, String clientIp) {
        return new RefreshToken(this.userId, nextTokenHash, this.familyId, this.id,
                expiresAt, userAgent, clientIp);
    }

    public void markUsed(Instant at) {
        this.usedAt = at;
    }

    public void revoke(Instant at) {
        if (this.revokedAt == null) {
            this.revokedAt = at;
        }
    }

    public boolean isUsable(Instant now) {
        return usedAt == null && revokedAt == null && expiresAt.isAfter(now);
    }
}
