-- 리프레시 토큰 회전(rotation) + 재사용 탐지용
-- 토큰 원문은 저장하지 않는다. 클라이언트 토큰의 SHA-256 hex만 보관

CREATE TABLE refresh_tokens (
    id         BIGSERIAL   PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users (id),
    token_hash CHAR(64)    NOT NULL,
    -- 로그인 1회 = family 1개. 회전 시 같은 family_id로 새 행 발급
    family_id  UUID        NOT NULL,
    parent_id  BIGINT      REFERENCES refresh_tokens (id),
    issued_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    used_at    TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    user_agent VARCHAR(255),
    client_ip  INET,
    CONSTRAINT ck_refresh_tokens_hash   CHECK (token_hash ~ '^[0-9a-f]{64}$'),
    CONSTRAINT ck_refresh_tokens_period CHECK (expires_at > issued_at)
);

CREATE UNIQUE INDEX ux_refresh_tokens_hash ON refresh_tokens (token_hash);
CREATE INDEX ix_refresh_tokens_user_active
    ON refresh_tokens (user_id)
    WHERE used_at IS NULL AND revoked_at IS NULL;
-- 재사용 탐지 시 family 전체 일괄 폐기
CREATE INDEX ix_refresh_tokens_family ON refresh_tokens (family_id);
-- 만료 토큰 정리 배치용
CREATE INDEX ix_refresh_tokens_expires ON refresh_tokens (expires_at);
