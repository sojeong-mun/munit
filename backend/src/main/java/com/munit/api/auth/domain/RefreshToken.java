package com.munit.api.auth.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.Generated;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.generator.EventType;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "refresh_tokens")
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    // 토큰 원문은 저장하지 않는다. SHA-256 hex 64자만 보관
    @JdbcTypeCode(SqlTypes.CHAR)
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

    // client_ip 컬럼은 PostgreSQL INET 타입이라 JPA 매핑에서 제외했다. 필요해지면 별도 타입 매핑 추가.
    @Column(name = "user_agent", length = 255)
    private String userAgent;

    private static final int USER_AGENT_MAX_LENGTH = 255;

    protected RefreshToken() {
    }

    private RefreshToken(Long userId, String tokenHash, UUID familyId, Long parentId, Instant expiresAt,
            String userAgent) {
        this.userId = userId;
        this.tokenHash = tokenHash;
        this.familyId = familyId;
        this.parentId = parentId;
        this.expiresAt = expiresAt;
        this.userAgent = truncate(userAgent);
    }

    /** UA 문자열은 255자를 넘길 수 있다. 감사 로그 용도라 잘라 저장한다. */
    private static String truncate(String userAgent) {
        if (userAgent == null || userAgent.length() <= USER_AGENT_MAX_LENGTH) {
            return userAgent;
        }
        return userAgent.substring(0, USER_AGENT_MAX_LENGTH);
    }

    /** 로그인 1회 = family 1개. 새 family 로 최초 발급 */
    public static RefreshToken issueNewFamily(Long userId, String tokenHash, Instant expiresAt, String userAgent) {
        return new RefreshToken(userId, tokenHash, UUID.randomUUID(), null, expiresAt, userAgent);
    }

    /** 회전: 같은 family 를 유지하고 parent 로 체인을 연결 */
    public RefreshToken rotate(String nextTokenHash, Instant expiresAt, String userAgent) {
        return new RefreshToken(this.userId, nextTokenHash, this.familyId, this.id, expiresAt, userAgent);
    }

    public void markUsed(Instant at) {
        this.usedAt = at;
    }

    public boolean isUsed() {
        return usedAt != null;
    }

    public boolean isRevoked() {
        return revokedAt != null;
    }

    public boolean isExpired(Instant now) {
        return !expiresAt.isAfter(now);
    }

    public boolean isUsable(Instant now) {
        return !isUsed() && !isRevoked() && !isExpired(now);
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public UUID getFamilyId() {
        return familyId;
    }

    public Long getParentId() {
        return parentId;
    }

    public Instant getIssuedAt() {
        return issuedAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getUsedAt() {
        return usedAt;
    }

    public Instant getRevokedAt() {
        return revokedAt;
    }

    public String getUserAgent() {
        return userAgent;
    }
}
