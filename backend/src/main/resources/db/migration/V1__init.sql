-- Munit Phase 1 초기 스키마
-- 금액은 원 단위 정수(BIGINT), 삭제는 soft delete(deleted_at), 모든 사용자 데이터는 user_id 보유

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------------
-- users
-- ---------------------------------------------------------------------------
CREATE TABLE users (
    id            BIGSERIAL   PRIMARY KEY,
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    mascot_name   VARCHAR(20)  NOT NULL DEFAULT '코이니',
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    deleted_at    TIMESTAMPTZ,
    CONSTRAINT ck_users_mascot_name_not_blank CHECK (btrim(mascot_name) <> '')
);

CREATE UNIQUE INDEX ux_users_email ON users (lower(email)) WHERE deleted_at IS NULL;

CREATE TRIGGER tg_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------
CREATE TABLE categories (
    id         BIGSERIAL   PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users (id),
    type       VARCHAR(10) NOT NULL,
    name       VARCHAR(30) NOT NULL,
    icon       VARCHAR(50),
    color      CHAR(7),
    sort_order INTEGER     NOT NULL DEFAULT 0,
    is_default BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT ck_categories_type  CHECK (type IN ('EXPENSE', 'INCOME')),
    CONSTRAINT ck_categories_name  CHECK (btrim(name) <> ''),
    CONSTRAINT ck_categories_color CHECK (color IS NULL OR color ~ '^#[0-9A-Fa-f]{6}$'),
    -- 하위 테이블의 복합 FK(user_id, category_id)가 참조 — 타 사용자 카테고리 참조를 DB에서 차단
    CONSTRAINT uq_categories_user_id UNIQUE (user_id, id)
);

CREATE UNIQUE INDEX ux_categories_user_type_name
    ON categories (user_id, type, name) WHERE deleted_at IS NULL;
CREATE INDEX ix_categories_user_type_sort
    ON categories (user_id, type, sort_order) WHERE deleted_at IS NULL;

CREATE TRIGGER tg_categories_updated_at BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- payment_methods
-- ---------------------------------------------------------------------------
CREATE TABLE payment_methods (
    id         BIGSERIAL   PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users (id),
    name       VARCHAR(30) NOT NULL,
    type       VARCHAR(10) NOT NULL,
    sort_order INTEGER     NOT NULL DEFAULT 0,
    is_default BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT ck_payment_methods_type CHECK (type IN ('CASH', 'CARD', 'ACCOUNT', 'ETC')),
    CONSTRAINT ck_payment_methods_name CHECK (btrim(name) <> ''),
    CONSTRAINT uq_payment_methods_user_id UNIQUE (user_id, id)
);

CREATE UNIQUE INDEX ux_payment_methods_user_name
    ON payment_methods (user_id, name) WHERE deleted_at IS NULL;
CREATE INDEX ix_payment_methods_user_sort
    ON payment_methods (user_id, sort_order) WHERE deleted_at IS NULL;

CREATE TRIGGER tg_payment_methods_updated_at BEFORE UPDATE ON payment_methods
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- recurring_rules
-- ---------------------------------------------------------------------------
CREATE TABLE recurring_rules (
    id                  BIGSERIAL   PRIMARY KEY,
    user_id             BIGINT      NOT NULL REFERENCES users (id),
    type                VARCHAR(10) NOT NULL,
    category_id         BIGINT      NOT NULL,
    payment_method_id   BIGINT,
    amount              BIGINT      NOT NULL,
    memo                VARCHAR(500),
    frequency           VARCHAR(10) NOT NULL,
    repeat_day          SMALLINT,
    start_date          DATE        NOT NULL,
    end_date            DATE,
    is_active           BOOLEAN     NOT NULL DEFAULT TRUE,
    last_generated_date DATE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ,
    CONSTRAINT fk_recurring_rules_category
        FOREIGN KEY (user_id, category_id) REFERENCES categories (user_id, id),
    CONSTRAINT fk_recurring_rules_payment_method
        FOREIGN KEY (user_id, payment_method_id) REFERENCES payment_methods (user_id, id),
    CONSTRAINT ck_recurring_rules_type      CHECK (type IN ('EXPENSE', 'INCOME')),
    CONSTRAINT ck_recurring_rules_amount    CHECK (amount > 0),
    CONSTRAINT ck_recurring_rules_frequency CHECK (frequency IN ('DAILY', 'WEEKLY', 'MONTHLY')),
    -- WEEKLY: ISO 요일(1=월 ~ 7=일), MONTHLY: 1~31(없는 달은 말일로 보정해 생성)
    CONSTRAINT ck_recurring_rules_repeat_day CHECK (
        (frequency = 'DAILY'   AND repeat_day IS NULL)
     OR (frequency = 'WEEKLY'  AND repeat_day BETWEEN 1 AND 7)
     OR (frequency = 'MONTHLY' AND repeat_day BETWEEN 1 AND 31)
    ),
    CONSTRAINT ck_recurring_rules_period CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE INDEX ix_recurring_rules_user_type
    ON recurring_rules (user_id, type) WHERE deleted_at IS NULL;
-- 스케줄러 대상 조회용(활성 규칙만)
CREATE INDEX ix_recurring_rules_scheduler
    ON recurring_rules (start_date, end_date)
    WHERE deleted_at IS NULL AND is_active;

CREATE TRIGGER tg_recurring_rules_updated_at BEFORE UPDATE ON recurring_rules
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- transactions
-- ---------------------------------------------------------------------------
CREATE TABLE transactions (
    id                        BIGSERIAL   PRIMARY KEY,
    user_id                   BIGINT      NOT NULL REFERENCES users (id),
    type                      VARCHAR(10) NOT NULL,
    amount                    BIGINT      NOT NULL,
    category_id               BIGINT      NOT NULL,
    payment_method_id         BIGINT,
    occurred_at               TIMESTAMPTZ NOT NULL,
    memo                      VARCHAR(500),
    recurring_rule_id         BIGINT      REFERENCES recurring_rules (id),
    recurring_occurrence_date DATE,
    is_recurring              BOOLEAN     GENERATED ALWAYS AS (recurring_rule_id IS NOT NULL) STORED,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at                TIMESTAMPTZ,
    CONSTRAINT fk_transactions_category
        FOREIGN KEY (user_id, category_id) REFERENCES categories (user_id, id),
    CONSTRAINT fk_transactions_payment_method
        FOREIGN KEY (user_id, payment_method_id) REFERENCES payment_methods (user_id, id),
    CONSTRAINT ck_transactions_type   CHECK (type IN ('EXPENSE', 'INCOME')),
    CONSTRAINT ck_transactions_amount CHECK (amount > 0),
    CONSTRAINT ck_transactions_recurring_pair CHECK (
        (recurring_rule_id IS NULL) = (recurring_occurrence_date IS NULL)
    )
);

-- 스케줄러 멱등성: 같은 규칙의 같은 회차는 단 1건. soft delete 건도 재생성되지 않도록 deleted_at 무조건 포함하지 않음
CREATE UNIQUE INDEX ux_transactions_recurring_occurrence
    ON transactions (recurring_rule_id, recurring_occurrence_date)
    WHERE recurring_rule_id IS NOT NULL;

CREATE INDEX ix_transactions_user_occurred
    ON transactions (user_id, occurred_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX ix_transactions_user_type_occurred
    ON transactions (user_id, type, occurred_at) WHERE deleted_at IS NULL;
CREATE INDEX ix_transactions_user_category_occurred
    ON transactions (user_id, category_id, occurred_at) WHERE deleted_at IS NULL;
CREATE INDEX ix_transactions_user_payment_method_occurred
    ON transactions (user_id, payment_method_id, occurred_at)
    WHERE deleted_at IS NULL AND payment_method_id IS NOT NULL;

CREATE TRIGGER tg_transactions_updated_at BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- attachments
-- ---------------------------------------------------------------------------
CREATE TABLE attachments (
    id             BIGSERIAL    PRIMARY KEY,
    user_id        BIGINT       NOT NULL REFERENCES users (id),
    transaction_id BIGINT       NOT NULL REFERENCES transactions (id) ON DELETE CASCADE,
    storage_key    VARCHAR(512) NOT NULL,
    mime           VARCHAR(100) NOT NULL,
    size_bytes     BIGINT       NOT NULL,
    width          INTEGER,
    height         INTEGER,
    sort_order     INTEGER      NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    deleted_at     TIMESTAMPTZ,
    CONSTRAINT ck_attachments_mime CHECK (mime IN ('image/jpeg', 'image/png')),
    -- 장당 10MB 상한(설계서 기준). 클라이언트 압축 후 값이 저장됨
    CONSTRAINT ck_attachments_size CHECK (size_bytes > 0 AND size_bytes <= 10485760)
);

CREATE UNIQUE INDEX ux_attachments_storage_key ON attachments (storage_key);
CREATE INDEX ix_attachments_transaction
    ON attachments (transaction_id, sort_order) WHERE deleted_at IS NULL;

-- ---------------------------------------------------------------------------
-- 가입 시 복제되는 기본값 템플릿(전역 공용, user_id 없음)
-- ---------------------------------------------------------------------------
CREATE TABLE category_templates (
    id         BIGSERIAL   PRIMARY KEY,
    type       VARCHAR(10) NOT NULL,
    name       VARCHAR(30) NOT NULL,
    icon       VARCHAR(50) NOT NULL,
    color      CHAR(7)     NOT NULL,
    sort_order INTEGER     NOT NULL,
    CONSTRAINT ck_category_templates_type CHECK (type IN ('EXPENSE', 'INCOME')),
    CONSTRAINT uq_category_templates_type_name UNIQUE (type, name)
);

CREATE TABLE payment_method_templates (
    id         BIGSERIAL   PRIMARY KEY,
    name       VARCHAR(30) NOT NULL,
    type       VARCHAR(10) NOT NULL,
    sort_order INTEGER     NOT NULL,
    CONSTRAINT ck_payment_method_templates_type CHECK (type IN ('CASH', 'CARD', 'ACCOUNT', 'ETC')),
    CONSTRAINT uq_payment_method_templates_name UNIQUE (name)
);
