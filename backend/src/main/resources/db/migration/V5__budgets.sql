-- Phase 2 예산 (docs/spec/spec-munit-예산-20260928.md §4)
-- 판정 금액을 기간 시작 시점 값으로 재현하려고 금액 이력을 추가 전용으로 둔다(D3·D11)

CREATE TABLE budgets (
    id          BIGSERIAL   PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users (id),
    scope       VARCHAR(20) NOT NULL,
    target_id   BIGINT,
    period_unit VARCHAR(10) NOT NULL,
    amount      BIGINT      NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at  TIMESTAMPTZ,
    CONSTRAINT ck_budgets_scope       CHECK (scope IN ('TOTAL', 'CATEGORY', 'PAYMENT_METHOD')),
    CONSTRAINT ck_budgets_period_unit CHECK (period_unit IN ('DAY', 'WEEK', 'MONTH')),
    CONSTRAINT ck_budgets_target      CHECK ((scope = 'TOTAL') = (target_id IS NULL)),
    CONSTRAINT ck_budgets_amount      CHECK (amount BETWEEN 1 AND 999999999999)
);

CREATE UNIQUE INDEX ux_budgets_user_scope_target_unit
    ON budgets (user_id, scope, COALESCE(target_id, 0), period_unit) WHERE deleted_at IS NULL;
CREATE INDEX ix_budgets_user_unit
    ON budgets (user_id, period_unit) WHERE deleted_at IS NULL;

CREATE TRIGGER tg_budgets_updated_at BEFORE UPDATE ON budgets
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE budget_amount_history (
    id           BIGSERIAL   PRIMARY KEY,
    budget_id    BIGINT      NOT NULL REFERENCES budgets (id),
    amount       BIGINT      NOT NULL,
    effective_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT ck_budget_amount_history_amount CHECK (amount BETWEEN 1 AND 999999999999)
);

CREATE INDEX ix_budget_amount_history_budget
    ON budget_amount_history (budget_id, effective_at DESC);

CREATE TABLE budget_period_results (
    id            BIGSERIAL   PRIMARY KEY,
    budget_id     BIGINT      NOT NULL REFERENCES budgets (id),
    period_start  DATE        NOT NULL,
    period_end    DATE        NOT NULL,
    judged_amount BIGINT      NOT NULL,
    spent         BIGINT      NOT NULL,
    outcome       VARCHAR(20) NOT NULL,
    saved_amount  BIGINT      NOT NULL,
    confirmed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_budget_period_results_outcome CHECK (outcome IN ('SUCCESS', 'OVER', 'NO_RECORD')),
    CONSTRAINT uq_budget_period_results UNIQUE (budget_id, period_start)
);

CREATE INDEX ix_budget_period_results_budget
    ON budget_period_results (budget_id, period_start DESC);
