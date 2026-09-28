# Phase 2 예산 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A1 분석 화면에 '예산' 보기를 추가하고, 예산 CRUD·진행 현황·기간 결과 확정·기록 저장 직후 경고까지 백엔드와 프론트를 함께 구현한다.

**Architecture:** 예산 규칙(`budgets`) + 추가 전용 금액 이력(`budget_amount_history`) + 확정 결과(`budget_period_results`) 세 테이블. 진행 중 사용액은 조회 때 네이티브 쿼리 한 번으로 집계하고, 매일 00:10 스케줄러가 유예(3일)가 끝난 기간을 확정해 이벤트를 발행한다. 프론트는 기존 A1 조건 줄의 기간 단위만 재사용하는 `BudgetView` 와 설정 시트, 앱 공용 토스트를 새로 둔다.

**Tech Stack:** Spring Boot 3.5.4 · Java 21 · JPA + `NamedParameterJdbcTemplate` · Flyway · PostgreSQL 16(테스트는 zonky 임베디드) / React 19 · TanStack Query 5 · zustand 5 · Vitest 4 + Testing Library.

**Spec:** `docs/spec/spec-munit-예산-20260928.md` (결정 D1~D11). 이 계획은 설계서를 근거로 하며 실행자는 둘 다 읽는다.

## Global Constraints

- 기간 계산은 `munit.timezone`(Asia/Seoul). 주는 **일~토**(기존 `StatsPeriod` 재사용), 구간은 `[시작 00:00, 종료+1일 00:00)`.
- 대상은 **지출만**. `CATEGORY` 예산은 지출 카테고리만.
- 금액 범위 1 이상 999,999,999,999 이하.
- `level`: 사용률 80% 미만 `NORMAL`, 80% 이상 100% 이하 `WARN`, 100% 초과 `OVER`. 경고 기준 80 은 80% 이상 **진입**, 100 은 100% **초과 진입**.
- 확정: 종료일 E 의 다음 날부터 3일 유예, `E+4`(= `endExclusive + 3일`) 이후 첫 00:10 실행에서 확정.
- 예산을 만든 기간은 판정하지 않는다(판정 금액 = 기간 시작 시각 이전 마지막 이력 금액, 없으면 판정 없음).
- 결과: 그 기간 기록 0건(유형·대상 무관) → `NO_RECORD`, `spent ≤ judged` → `SUCCESS`, 초과 → `OVER`. `saved = max(0, judged − spent)`.
- 사용자당 예산 상한 **30**(`munit.limits.budget`).
- 코드 주석은 한국어, 최소한(왜 그런지만). 기존 파일의 주석 밀도를 따른다.
- 문서 변경 시 저장소 `docs/` 와 `C:\Users\munso\Desktop\munit\docs\` 두 사본을 함께 갱신한다.
- 커밋 메시지 끝: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`

## 설계서와 다른 점 (계획 단계에서 확인)

1. **토스트가 앱에 없다.** 설계서 §11 #5 는 "저장 토스트 뒤 경고 토스트", §12 는 "기존 `aria-live` 영역"을 전제했으나 코드에는 공용 토스트가 없다(`aria-live` 는 `CategoriesPanel` 지역용 하나). → Task 9 에서 최소 토스트(`toastStore` + `Toaster`)를 새로 만든다. 저장 성공 토스트는 만들지 않고 **경고 토스트만** 띄운다(기존 동작을 바꾸지 않는다).
2. **대상 선택 UI**: 설계서 §9 "기존 선택 패널 재사용" — 기록 작성의 카테고리 선택은 `RecordSheet` 내부 구현이라 떼어 쓰기 어렵다. → 기존 `Select` 컴포넌트로 고른다. 비활성 옵션(`disabled`)과 사유 문구로 중복 대상을 막는다.
3. **목록 응답 래핑**: 상한 30 비활성 판단에 "전체 예산 수"가 필요해 `GET /api/budgets` 응답을 `{ budgets, totalCount, limit }` 로 감싼다(설계서 §5 는 목록만 적음).
4. **기간 단위 타입**: 별도 enum 을 만들지 않고 기존 `StatsPeriod`(DAY·WEEK·MONTH)를 `period_unit` 으로 재사용한다.
5. **이력 기준 생성 시각**: "예산을 만든 기간" 판단은 `created_at` 대신 **첫 이력의 `effective_at`** 으로 한다 — 같은 트랜잭션에서 넣은 값이라 JPA `@Generated` 재조회가 필요 없다.
6. **같은 범위 안 순서**: 설계서 §7 은 "카테고리(정렬 순)"이지만, 목록 쿼리에서 카테고리 정렬값을 함께 읽지 않으려고 같은 범위 안에서는 **만든 순서(id)** 로 둔다. 필요하면 후속으로 바꾼다.
7. **금액 축약 표기**: 앱에 "34만 원" 식 축약 함수가 없어 `shortWon` 을 새로 둔다(Task 8).

---

## 파일 구조

**백엔드 (`backend/src/main/java/dev/munit/`)**

| 파일 | 책임 |
|---|---|
| `resources/db/migration/V5__budgets.sql` (신규) | 세 테이블·제약·인덱스·트리거 |
| `domain/budget/BudgetScope.java` (신규) | `TOTAL`/`CATEGORY`/`PAYMENT_METHOD` |
| `domain/budget/BudgetOutcome.java` (신규) | `SUCCESS`/`OVER`/`NO_RECORD` |
| `domain/budget/BudgetLevel.java` (신규) | `NORMAL`/`WARN`/`OVER` |
| `domain/budget/Budget.java` (신규) | JPA 엔티티(`BaseEntity` 상속) |
| `domain/budget/BudgetAmountChange.java` (신규) | 이력 JPA 엔티티(추가 전용) |
| `domain/budget/BudgetRepository.java`, `BudgetAmountChangeRepository.java` (신규) | JPA 저장소 |
| `domain/budget/BudgetRules.java` (신규) | 순수 규칙: 판정 금액·결과·단계·경고 진입 |
| `domain/budget/BudgetUsageRepository.java` (신규) | 네이티브 집계(여러 예산 사용액·예정, 기간 기록 유무) |
| `domain/budget/BudgetResultRepository.java` (신규) | 결과 테이블 JDBC(ON CONFLICT 삽입·조회) |
| `domain/budget/BudgetService.java`, `BudgetController.java` (신규) | CRUD·현황·결과 이력 |
| `domain/budget/dto/*` (신규) | 요청·응답 record |
| `domain/budget/BudgetConfirmService.java` (신규) | 유예 끝난 기간 확정 + 이벤트 |
| `domain/budget/BudgetPeriodConfirmed.java` (신규) | 이벤트 record |
| `domain/budget/BudgetAlertService.java` (신규) | 저장 전후 사용액 비교 → 경고 |
| `domain/budget/PeriodConfirmScheduler.java` (신규) | 00:10 cron |
| `domain/stats/StatsPeriod.java` (수정) | `nextOf` 추가 |
| `common/error/ErrorCode.java` (수정) | `BUDGET_*` 4종 |
| `config/MunitProperties.java` (수정), `resources/application.yml` (수정) | `limits.budget`, 스케줄러 풀 |
| `domain/category/CategoryService.java`, `domain/paymentmethod/PaymentMethodService.java` (수정) | 대상 삭제 시 예산 삭제 |
| `domain/transaction/TransactionService.java`, `TransactionController.java`, `dto/TransactionSaveResponse.java` (수정·신규) | 저장 응답에 `budgetAlerts` |

**백엔드 테스트 (`backend/src/test/java/dev/munit/`)**: `support/IntegrationTestBase.java`(수정), `attachment/LocalFileAttachmentStorageTest.java`(수정 — `Limits` 생성자), `budget/BudgetRulesTest.java`, `budget/BudgetSchemaTest.java`, `budget/BudgetUsageRepositoryTest.java`, `budget/BudgetApiTest.java`, `budget/BudgetCascadeTest.java`, `budget/BudgetConfirmServiceTest.java`, `budget/BudgetAlertApiTest.java`(모두 신규).

**프론트 (`frontend/src/`)**

| 파일 | 책임 |
|---|---|
| `features/budget/api.ts` (신규) | 타입 + `budgetApi` |
| `features/budget/budgetText.ts` (신규) | 라벨·경고 문구·가장 심각한 경고 고르기(순수 함수) |
| `features/transaction/api.ts` (수정) | 저장 반환 타입 `TransactionSaveResult` |
| `stores/toastStore.ts`, `components/ui/Toaster.tsx`·`.module.css` (신규), `components/ui/index.ts` (수정) | 앱 공용 토스트 |
| `components/layout/AppLayout.tsx` (수정) | `<Toaster />` 마운트 |
| `pages/stats/budget/BudgetMeter.tsx`·`.module.css` (신규) | 사용·예정 막대(`role="meter"`) |
| `pages/stats/budget/BudgetCard.tsx`·`.module.css` (신규) | 현재·지난 기간 카드 |
| `pages/stats/budget/BudgetSheet.tsx`·`.module.css` (신규) | 생성·수정·삭제 |
| `pages/stats/budget/BudgetResultsSheet.tsx` (신규) | 결과 이력 |
| `pages/stats/budget/BudgetView.tsx`·`.module.css` (신규) | 보기 본체 |
| `pages/stats/StatsFilterBar.tsx` (수정) | `'budget'` 보기, 데이터 필터 숨김 |
| `pages/StatsPage.tsx` (수정) | 예산 보기 연결 |
| `components/record/RecordSheet.tsx` (수정) | 저장 후 경고 토스트, 예산 캐시 무효화 |

---

### Task 1: 스키마·엔티티·설정

**Files:**
- Create: `backend/src/main/resources/db/migration/V5__budgets.sql`
- Create: `backend/src/main/java/dev/munit/domain/budget/{BudgetScope,BudgetOutcome,BudgetLevel,Budget,BudgetAmountChange,BudgetRepository,BudgetAmountChangeRepository}.java`
- Modify: `backend/src/main/java/dev/munit/config/MunitProperties.java` (`Limits`)
- Modify: `backend/src/main/resources/application.yml` (`munit.limits.budget`, `spring.task.scheduling.pool.size`)
- Modify: `backend/src/test/java/dev/munit/support/IntegrationTestBase.java` (`TABLES_TO_CLEAR`)
- Modify: `backend/src/test/java/dev/munit/attachment/LocalFileAttachmentStorageTest.java:31`
- Test: `backend/src/test/java/dev/munit/budget/BudgetSchemaTest.java`

**Interfaces:**
- Produces: `Budget.create(Long userId, BudgetScope scope, Long targetId, StatsPeriod periodUnit, long amount)`, `budget.changeAmount(long)`, getters `getId() getUserId() getScope() getTargetId() getPeriodUnit() getAmount()`; `BudgetAmountChange.of(Long budgetId, long amount, Instant effectiveAt)`; `BudgetRepository.findByUserIdAndPeriodUnitAndDeletedAtIsNull(Long, StatsPeriod)`, `countByUserIdAndDeletedAtIsNull(Long)`, `findByIdAndUserIdAndDeletedAtIsNull(Long, Long)`, `findByDeletedAtIsNull()`, `softDeleteByTarget(Long userId, BudgetScope scope, Long targetId, Instant at)`; `BudgetAmountChangeRepository.findByBudgetIdInOrderByEffectiveAtAsc(Collection<Long>)`; `MunitProperties.Limits#budget()`.

- [ ] **Step 1: 스키마 제약 테스트 작성**

```java
package dev.munit.budget;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.munit.support.IntegrationTestBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

class BudgetSchemaTest extends IntegrationTestBase {

    @Test
    @DisplayName("같은 사용자·대상·기간 단위의 활성 예산은 하나뿐이다")
    void rejectsDuplicateActiveBudget() {
        long userId = createUser("schema@munit.dev");
        insertBudget(userId, "TOTAL", null, "MONTH", 500_000);

        assertThatThrownBy(() -> insertBudget(userId, "TOTAL", null, "MONTH", 300_000))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("삭제된 예산과는 겹쳐도 된다 — 지우고 다시 만들 수 있어야 한다")
    void allowsRecreateAfterSoftDelete() {
        long userId = createUser("schema2@munit.dev");
        long id = insertBudget(userId, "TOTAL", null, "MONTH", 500_000);
        jdbcTemplate.update("UPDATE budgets SET deleted_at = now() WHERE id = ?", id);

        insertBudget(userId, "TOTAL", null, "MONTH", 300_000);
    }

    @Test
    @DisplayName("전체 예산은 대상이 없고, 카테고리 예산은 대상이 있어야 한다")
    void enforcesTargetPresenceByScope() {
        long userId = createUser("schema3@munit.dev");
        long foodId = categoryId(userId, "EXPENSE", "식비");

        assertThatThrownBy(() -> insertBudget(userId, "TOTAL", foodId, "MONTH", 1))
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(() -> insertBudget(userId, "CATEGORY", null, "MONTH", 1))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("금액은 1 이상 999,999,999,999 이하")
    void enforcesAmountRange() {
        long userId = createUser("schema4@munit.dev");
        assertThatThrownBy(() -> insertBudget(userId, "TOTAL", null, "DAY", 0))
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(() -> insertBudget(userId, "TOTAL", null, "WEEK", 1_000_000_000_000L))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @DisplayName("한 예산의 같은 기간 결과는 하나뿐이다")
    void rejectsDuplicatePeriodResult() {
        long userId = createUser("schema5@munit.dev");
        long budgetId = insertBudget(userId, "TOTAL", null, "MONTH", 500_000);
        String sql = """
                INSERT INTO budget_period_results
                    (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                VALUES (?, DATE '2026-08-01', DATE '2026-08-31', 500000, 1, 'SUCCESS', 499999)
                """;
        jdbcTemplate.update(sql, budgetId);
        assertThatThrownBy(() -> jdbcTemplate.update(sql, budgetId))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    private long insertBudget(long userId, String scope, Long targetId, String unit, long amount) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, ?, ?, ?, ?) RETURNING id
                """, Long.class, userId, scope, targetId, unit, amount);
    }
}
```

- [ ] **Step 2: 실패 확인**

Run: `cd backend && ./gradlew test --tests "dev.munit.budget.BudgetSchemaTest"`
Expected: FAIL — `relation "budgets" does not exist`

- [ ] **Step 3: 마이그레이션 작성** — `V5__budgets.sql`

```sql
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
```

- [ ] **Step 4: enum·엔티티·저장소 작성**

`BudgetScope.java`
```java
package dev.munit.domain.budget;

public enum BudgetScope {
    TOTAL,
    CATEGORY,
    PAYMENT_METHOD
}
```

`BudgetOutcome.java`
```java
package dev.munit.domain.budget;

public enum BudgetOutcome {
    SUCCESS,
    OVER,
    NO_RECORD
}
```

`BudgetLevel.java`
```java
package dev.munit.domain.budget;

public enum BudgetLevel {
    NORMAL,
    WARN,
    OVER
}
```

`Budget.java`
```java
package dev.munit.domain.budget;

import dev.munit.common.BaseEntity;
import dev.munit.domain.stats.StatsPeriod;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 대상·기간 단위는 만든 뒤 바꾸지 않는다(설계서 §5) — 금액 이력과 결과가 한 기준으로 이어져야 한다.
 */
@Getter
@Entity
@Table(name = "budgets")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Budget extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BudgetScope scope;

    @Column(name = "target_id")
    private Long targetId;

    @Enumerated(EnumType.STRING)
    @Column(name = "period_unit", nullable = false, length = 10)
    private StatsPeriod periodUnit;

    @Column(nullable = false)
    private long amount;

    private Budget(Long userId, BudgetScope scope, Long targetId, StatsPeriod periodUnit, long amount) {
        this.userId = userId;
        this.scope = scope;
        this.targetId = targetId;
        this.periodUnit = periodUnit;
        this.amount = amount;
    }

    public static Budget create(Long userId, BudgetScope scope, Long targetId, StatsPeriod periodUnit, long amount) {
        return new Budget(userId, scope, targetId, periodUnit, amount);
    }

    public void changeAmount(long amount) {
        this.amount = amount;
    }
}
```

`BudgetAmountChange.java`
```java
package dev.munit.domain.budget;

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

/** 추가 전용. 판정 금액을 과거 시점 값으로 재현하는 근거라 고치거나 지우지 않는다 */
@Getter
@Entity
@Table(name = "budget_amount_history")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BudgetAmountChange {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "budget_id", nullable = false)
    private Long budgetId;

    @Column(nullable = false)
    private long amount;

    @Column(name = "effective_at", nullable = false)
    private Instant effectiveAt;

    public static BudgetAmountChange of(Long budgetId, long amount, Instant effectiveAt) {
        BudgetAmountChange change = new BudgetAmountChange();
        change.budgetId = budgetId;
        change.amount = amount;
        change.effectiveAt = effectiveAt;
        return change;
    }
}
```

`BudgetRepository.java`
```java
package dev.munit.domain.budget;

import dev.munit.domain.stats.StatsPeriod;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    List<Budget> findByUserIdAndPeriodUnitAndDeletedAtIsNull(Long userId, StatsPeriod periodUnit);

    List<Budget> findByUserIdAndDeletedAtIsNull(Long userId);

    List<Budget> findByDeletedAtIsNull();

    long countByUserIdAndDeletedAtIsNull(Long userId);

    boolean existsByUserIdAndScopeAndTargetIdAndPeriodUnitAndDeletedAtIsNull(
            Long userId, BudgetScope scope, Long targetId, StatsPeriod periodUnit);

    boolean existsByUserIdAndScopeAndTargetIdIsNullAndPeriodUnitAndDeletedAtIsNull(
            Long userId, BudgetScope scope, StatsPeriod periodUnit);

    Optional<Budget> findByIdAndUserIdAndDeletedAtIsNull(Long id, Long userId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update Budget b set b.deletedAt = :at
             where b.userId = :userId and b.scope = :scope and b.targetId = :targetId and b.deletedAt is null
            """)
    int softDeleteByTarget(@Param("userId") Long userId, @Param("scope") BudgetScope scope,
                           @Param("targetId") Long targetId, @Param("at") Instant at);
}
```

`BaseEntity.deletedAt` 은 `private` 이지만 JPQL 은 필드명으로 접근하므로 문제없다.

`BudgetAmountChangeRepository.java`
```java
package dev.munit.domain.budget;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BudgetAmountChangeRepository extends JpaRepository<BudgetAmountChange, Long> {

    List<BudgetAmountChange> findByBudgetIdInOrderByEffectiveAtAsc(Collection<Long> budgetIds);
}
```

- [ ] **Step 5: 설정·테스트 기반 수정**

`MunitProperties.Limits` 에 마지막 필드 추가:
```java
    public record Limits(
            int categoryPerType,
            int paymentMethod,
            int attachmentPerTransaction,
            long attachmentMaxBytes,
            int budget
    ) {}
```

`application.yml` 의 `munit.limits` 아래와 `spring` 아래:
```yaml
munit:
  limits:
    # (기존 키 유지)
    budget: 30

spring:
  task:
    scheduling:
      pool:
        # 자정 고정 거래 · 00:10 확정 · 03:00 첨부 정리 — 스레드 1개면 앞 작업이 길 때 뒤가 밀린다
        size: 2
```

`SchedulingConfig` 의 주석 "배치가 하나뿐이라 그대로 쓴다"를 "풀 크기는 application.yml `spring.task.scheduling.pool.size`" 로 고친다.

`LocalFileAttachmentStorageTest.java:31`:
```java
                new MunitProperties.Limits(0, 0, 0, 10 * 1024 * 1024, 0),
```

`IntegrationTestBase.TABLES_TO_CLEAR` 맨 앞에 추가:
```java
    private static final String[] TABLES_TO_CLEAR = {
            "budget_period_results", "budget_amount_history", "budgets",
            "attachments", "transactions", "recurring_rules",
            "refresh_tokens", "categories", "payment_methods", "users"
    };
```

- [ ] **Step 6: 통과 확인** — 스키마 테스트와 전체(JPA `validate` 가 새 엔티티를 검사한다)

Run: `cd backend && ./gradlew test`
Expected: PASS (기존 테스트 포함)

- [ ] **Step 7: Commit**

```bash
git add backend/src
git commit -m "feat(api): 예산 스키마·엔티티 (V5)"
```

---

### Task 2: 순수 규칙 `BudgetRules` + `StatsPeriod.nextOf`

**Files:**
- Create: `backend/src/main/java/dev/munit/domain/budget/BudgetRules.java`
- Modify: `backend/src/main/java/dev/munit/domain/stats/StatsPeriod.java`
- Test: `backend/src/test/java/dev/munit/budget/BudgetRulesTest.java`, `backend/src/test/java/dev/munit/stats/StatsPeriodTest.java`(추가)

**Interfaces:**
- Consumes: `BudgetAmountChange`, `BudgetOutcome`, `BudgetLevel` (Task 1)
- Produces:
  - `static Optional<Long> BudgetRules.judgedAmount(List<BudgetAmountChange> ascending, Instant periodStart)`
  - `static boolean BudgetRules.isJudgedPeriod(List<BudgetAmountChange> ascending, Instant periodStart)` — 첫 이력이 기간 시작 이하
  - `static BudgetOutcome BudgetRules.judge(long judged, long spent, boolean recorded)`
  - `static long BudgetRules.saved(long judged, long spent)`
  - `static BudgetLevel BudgetRules.level(long amount, long spent)`
  - `static double BudgetRules.usageRate(long amount, long spent)` (소수, 1.0 = 100%)
  - `static int BudgetRules.crossedThreshold(long amount, long before, long after)` → `0`/`80`/`100`
  - `PeriodRange StatsPeriod#nextOf(PeriodRange)`

- [ ] **Step 1: 실패 테스트 작성**

```java
package dev.munit.budget;

import static org.assertj.core.api.Assertions.assertThat;

import dev.munit.domain.budget.BudgetAmountChange;
import dev.munit.domain.budget.BudgetLevel;
import dev.munit.domain.budget.BudgetOutcome;
import dev.munit.domain.budget.BudgetRules;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class BudgetRulesTest {

    private static final Instant T0 = Instant.parse("2026-08-31T15:00:00Z"); // 서울 9/1 00:00

    @Test
    @DisplayName("판정 금액은 기간 시작 이전 마지막 이력이다 — 기간 중 변경은 판정에 안 들어간다")
    void judgedAmountIsLastChangeBeforeStart() {
        List<BudgetAmountChange> history = List.of(
                BudgetAmountChange.of(1L, 300_000, T0.minusSeconds(86_400 * 10)),
                BudgetAmountChange.of(1L, 350_000, T0.minusSeconds(60)),
                BudgetAmountChange.of(1L, 400_000, T0.plusSeconds(86_400 * 5)));

        assertThat(BudgetRules.judgedAmount(history, T0)).contains(350_000L);
    }

    @Test
    @DisplayName("기간 시작과 같은 시각의 변경은 판정 금액으로 인정한다")
    void changeAtExactStartCounts() {
        List<BudgetAmountChange> history = List.of(BudgetAmountChange.of(1L, 500_000, T0));
        assertThat(BudgetRules.judgedAmount(history, T0)).contains(500_000L);
        assertThat(BudgetRules.isJudgedPeriod(history, T0)).isTrue();
    }

    @Test
    @DisplayName("기간 중에 만든 예산은 그 기간을 판정하지 않는다")
    void creationPeriodIsNotJudged() {
        List<BudgetAmountChange> history = List.of(BudgetAmountChange.of(1L, 500_000, T0.plusSeconds(1)));
        assertThat(BudgetRules.judgedAmount(history, T0)).isEmpty();
        assertThat(BudgetRules.isJudgedPeriod(history, T0)).isFalse();
    }

    @ParameterizedTest(name = "judged={0}, spent={1}, recorded={2} → {3}")
    @CsvSource({
            "100000, 0, false, NO_RECORD",
            "100000, 0, true, SUCCESS",
            "100000, 100000, true, SUCCESS",
            "100000, 100001, true, OVER",
            "100000, 999999, false, NO_RECORD"
    })
    void judges(long judged, long spent, boolean recorded, BudgetOutcome expected) {
        assertThat(BudgetRules.judge(judged, spent, recorded)).isEqualTo(expected);
    }

    @Test
    @DisplayName("절약액은 음수가 되지 않는다")
    void savedIsNeverNegative() {
        assertThat(BudgetRules.saved(100_000, 30_000)).isEqualTo(70_000);
        assertThat(BudgetRules.saved(100_000, 130_000)).isZero();
    }

    @ParameterizedTest(name = "{1}/{0} → {2}")
    @CsvSource({
            "1000, 799, NORMAL",
            "1000, 800, WARN",
            "1000, 1000, WARN",
            "1000, 1001, OVER"
    })
    void levels(long amount, long spent, BudgetLevel expected) {
        assertThat(BudgetRules.level(amount, spent)).isEqualTo(expected);
    }

    @ParameterizedTest(name = "{1}→{2} of {0} → {3}")
    @CsvSource({
            "1000, 700, 799, 0",
            "1000, 700, 800, 80",
            "1000, 800, 900, 0",
            "1000, 900, 1000, 0",
            "1000, 900, 1001, 100",
            "1000, 700, 1200, 100",
            "1000, 1200, 1300, 0",
            "1000, 1200, 700, 0"
    })
    void crossedThreshold(long amount, long before, long after, int expected) {
        assertThat(BudgetRules.crossedThreshold(amount, before, after)).isEqualTo(expected);
    }
}
```

`StatsPeriodTest` 에 추가:
```java
    @Test
    @DisplayName("nextOf 는 바로 다음 기간이다 — 월은 달력 월 경계를 따른다")
    void nextOf() {
        assertThat(StatsPeriod.MONTH.nextOf(StatsPeriod.MONTH.rangeOf(LocalDate.parse("2026-01-31"))))
                .isEqualTo(new PeriodRange(LocalDate.parse("2026-02-01"), LocalDate.parse("2026-03-01")));
        assertThat(StatsPeriod.WEEK.nextOf(StatsPeriod.WEEK.rangeOf(LocalDate.parse("2026-09-28"))).start())
                .isEqualTo(LocalDate.parse("2026-10-04"));
        assertThat(StatsPeriod.DAY.nextOf(StatsPeriod.DAY.rangeOf(LocalDate.parse("2026-09-30"))).start())
                .isEqualTo(LocalDate.parse("2026-10-01"));
    }
```
(`StatsPeriodTest` 의 기존 import 에 `LocalDate`·`PeriodRange` 가 없으면 추가한다.)

- [ ] **Step 2: 실패 확인**

Run: `cd backend && ./gradlew test --tests "dev.munit.budget.BudgetRulesTest" --tests "dev.munit.stats.StatsPeriodTest"`
Expected: FAIL — 컴파일 오류(`BudgetRules`, `nextOf` 없음)

- [ ] **Step 3: 구현**

`StatsPeriod` 에 메서드 추가(`previousOf` 아래):
```java
    public PeriodRange nextOf(PeriodRange range) {
        return rangeOf(range.endExclusive());
    }
```

`BudgetRules.java`
```java
package dev.munit.domain.budget;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * 예산 판정 규칙(설계서 §4-1). 저장소·시계에 기대지 않아 경계값을 단위 테스트로 고정한다.
 * 비율은 부동소수 대신 정수 곱셈으로 비교한다 — 80% 경계에서 반올림 오차로 단계가 흔들리지 않게.
 */
public final class BudgetRules {

    private BudgetRules() {
    }

    /** @param ascending effectiveAt 오름차순 이력 */
    public static Optional<Long> judgedAmount(List<BudgetAmountChange> ascending, Instant periodStart) {
        Long found = null;
        for (BudgetAmountChange change : ascending) {
            if (change.getEffectiveAt().isAfter(periodStart)) {
                break;
            }
            found = change.getAmount();
        }
        return Optional.ofNullable(found);
    }

    public static boolean isJudgedPeriod(List<BudgetAmountChange> ascending, Instant periodStart) {
        return judgedAmount(ascending, periodStart).isPresent();
    }

    public static BudgetOutcome judge(long judged, long spent, boolean recorded) {
        if (!recorded) {
            return BudgetOutcome.NO_RECORD;
        }
        return spent <= judged ? BudgetOutcome.SUCCESS : BudgetOutcome.OVER;
    }

    public static long saved(long judged, long spent) {
        return Math.max(0, judged - spent);
    }

    public static BudgetLevel level(long amount, long spent) {
        if (spent > amount) {
            return BudgetLevel.OVER;
        }
        return reachesWarn(amount, spent) ? BudgetLevel.WARN : BudgetLevel.NORMAL;
    }

    public static double usageRate(long amount, long spent) {
        return (double) spent / amount;
    }

    /** 저장 전후로 새로 넘은 기준. 100 초과 진입이 80 진입보다 우선한다 */
    public static int crossedThreshold(long amount, long before, long after) {
        if (before <= amount && after > amount) {
            return 100;
        }
        if (!reachesWarn(amount, before) && reachesWarn(amount, after) && after <= amount) {
            return 80;
        }
        return 0;
    }

    private static boolean reachesWarn(long amount, long spent) {
        return spent * 5 >= amount * 4;
    }
}
```

- [ ] **Step 4: 통과 확인**

Run: `cd backend && ./gradlew test --tests "dev.munit.budget.BudgetRulesTest" --tests "dev.munit.stats.StatsPeriodTest"`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add backend/src
git commit -m "feat(api): 예산 판정 규칙과 다음 기간 계산"
```

---

### Task 3: 집계·결과 저장소

**Files:**
- Create: `backend/src/main/java/dev/munit/domain/budget/BudgetUsageRepository.java`
- Create: `backend/src/main/java/dev/munit/domain/budget/BudgetResultRepository.java`
- Test: `backend/src/test/java/dev/munit/budget/BudgetUsageRepositoryTest.java`

**Interfaces:**
- Consumes: `Budget`, `BudgetScope`, `BudgetOutcome` (Task 1)
- Produces:
  - `record BudgetUsageRepository.Usage(long spent, long scheduled)`
  - `Map<Long, Usage> BudgetUsageRepository.usage(Long userId, List<Budget> budgets, Instant from, Instant to, Instant now)` — 키는 `budget.getId()`, 모든 예산에 값이 있다(0 포함)
  - `boolean BudgetUsageRepository.hasAnyRecord(Long userId, Instant from, Instant to)`
  - `record BudgetResultRepository.Row(long id, long budgetId, LocalDate periodStart, LocalDate periodEnd, long judgedAmount, long spent, BudgetOutcome outcome, long savedAmount, Instant confirmedAt)`
  - `Optional<Long> BudgetResultRepository.insertIfAbsent(long budgetId, LocalDate periodStart, LocalDate periodEnd, long judged, long spent, BudgetOutcome outcome, long saved)` — 새로 넣었을 때만 id
  - `Optional<Row> BudgetResultRepository.find(long budgetId, LocalDate periodStart)`
  - `List<Row> BudgetResultRepository.recent(long budgetId, int limit)`
  - `Optional<LocalDate> BudgetResultRepository.latestStart(long budgetId)`

- [ ] **Step 1: 실패 테스트 작성**

```java
package dev.munit.budget;

import static org.assertj.core.api.Assertions.assertThat;

import dev.munit.domain.budget.Budget;
import dev.munit.domain.budget.BudgetOutcome;
import dev.munit.domain.budget.BudgetRepository;
import dev.munit.domain.budget.BudgetResultRepository;
import dev.munit.domain.budget.BudgetScope;
import dev.munit.domain.budget.BudgetUsageRepository;
import dev.munit.domain.stats.StatsPeriod;
import dev.munit.support.IntegrationTestBase;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class BudgetUsageRepositoryTest extends IntegrationTestBase {

    private static final Instant FROM = Instant.parse("2026-08-31T15:00:00Z"); // 서울 9/1
    private static final Instant TO = Instant.parse("2026-09-30T15:00:00Z");   // 서울 10/1
    private static final Instant NOW = Instant.parse("2026-09-15T03:00:00Z");

    @Autowired private BudgetUsageRepository usageRepository;
    @Autowired private BudgetResultRepository resultRepository;
    @Autowired private BudgetRepository budgetRepository;

    private long userId;
    private long foodId;
    private long cafeId;
    private long salaryId;
    private long cardId;

    @BeforeEach
    void seed() {
        userId = createUser("usage@munit.dev");
        foodId = categoryId(userId, "EXPENSE", "식비");
        cafeId = categoryId(userId, "EXPENSE", "카페·간식");
        salaryId = categoryId(userId, "INCOME", "급여");
        cardId = jdbcTemplate.queryForObject(
                "SELECT id FROM payment_methods WHERE user_id = ? ORDER BY sort_order LIMIT 1", Long.class, userId);
    }

    @Test
    @DisplayName("여러 예산의 사용액·예정을 대상별로 한 번에 낸다 — 미래·수입·삭제·기간 밖은 사용액에서 빠진다")
    void sumsPerBudget() {
        insert("EXPENSE", 10_000, foodId, cardId, NOW.minusSeconds(3600));
        insert("EXPENSE", 20_000, cafeId, null, NOW.minusSeconds(7200));
        insert("EXPENSE", 30_000, foodId, null, NOW.plusSeconds(86_400));      // 예정
        insert("INCOME", 900_000, salaryId, null, NOW.minusSeconds(60));        // 수입 제외
        insert("EXPENSE", 40_000, foodId, cardId, FROM.minusSeconds(1));        // 기간 밖
        long deleted = insert("EXPENSE", 50_000, foodId, cardId, NOW.minusSeconds(60));
        jdbcTemplate.update("UPDATE transactions SET deleted_at = now() WHERE id = ?", deleted);

        Budget total = budgetRepository.save(Budget.create(userId, BudgetScope.TOTAL, null, StatsPeriod.MONTH, 1));
        Budget food = budgetRepository.save(Budget.create(userId, BudgetScope.CATEGORY, foodId, StatsPeriod.MONTH, 1));
        Budget card = budgetRepository.save(
                Budget.create(userId, BudgetScope.PAYMENT_METHOD, cardId, StatsPeriod.MONTH, 1));

        Map<Long, BudgetUsageRepository.Usage> usage =
                usageRepository.usage(userId, List.of(total, food, card), FROM, TO, NOW);

        assertThat(usage.get(total.getId())).isEqualTo(new BudgetUsageRepository.Usage(30_000, 30_000));
        assertThat(usage.get(food.getId())).isEqualTo(new BudgetUsageRepository.Usage(10_000, 30_000));
        assertThat(usage.get(card.getId())).isEqualTo(new BudgetUsageRepository.Usage(10_000, 0));
    }

    @Test
    @DisplayName("예산이 없으면 쿼리 없이 빈 결과")
    void emptyBudgets() {
        assertThat(usageRepository.usage(userId, List.of(), FROM, TO, NOW)).isEmpty();
    }

    @Test
    @DisplayName("기간 기록 유무는 유형·대상을 가리지 않는다")
    void anyRecord() {
        assertThat(usageRepository.hasAnyRecord(userId, FROM, TO)).isFalse();
        insert("INCOME", 1, salaryId, null, NOW);
        assertThat(usageRepository.hasAnyRecord(userId, FROM, TO)).isTrue();
    }

    @Test
    @DisplayName("결과는 같은 기간에 한 번만 들어간다")
    void insertsResultOnce() {
        Budget budget = budgetRepository.save(Budget.create(userId, BudgetScope.TOTAL, null, StatsPeriod.MONTH, 1));
        LocalDate start = LocalDate.parse("2026-08-01");
        LocalDate end = LocalDate.parse("2026-08-31");

        assertThat(resultRepository.insertIfAbsent(budget.getId(), start, end, 100, 40, BudgetOutcome.SUCCESS, 60))
                .isPresent();
        assertThat(resultRepository.insertIfAbsent(budget.getId(), start, end, 100, 40, BudgetOutcome.SUCCESS, 60))
                .isEmpty();
        assertThat(resultRepository.find(budget.getId(), start)).get()
                .extracting(BudgetResultRepository.Row::outcome).isEqualTo(BudgetOutcome.SUCCESS);
        assertThat(resultRepository.latestStart(budget.getId())).contains(start);
        assertThat(resultRepository.recent(budget.getId(), 12)).hasSize(1);
    }

    private long insert(String type, long amount, long categoryId, Long paymentMethodId, Instant at) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO transactions (user_id, type, amount, category_id, payment_method_id, occurred_at)
                VALUES (?, ?, ?, ?, ?, ?) RETURNING id
                """, Long.class, userId, type, amount, categoryId, paymentMethodId,
                OffsetDateTime.ofInstant(at, ZoneOffset.UTC));
    }
}
```

- [ ] **Step 2: 실패 확인**

Run: `cd backend && ./gradlew test --tests "dev.munit.budget.BudgetUsageRepositoryTest"`
Expected: FAIL — 컴파일 오류(저장소 없음)

- [ ] **Step 3: 구현**

`BudgetUsageRepository.java`
```java
package dev.munit.domain.budget;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * 같은 기간의 예산 여러 개를 쿼리 하나로 집계한다(설계서 §5) — 예산마다 따로 부르면 목록 화면이 N 번 돈다.
 * 열 이름은 인덱스로 만들고 값은 모두 바인딩 변수라 동적 SQL 이어도 주입 여지가 없다.
 */
@Repository
@RequiredArgsConstructor
public class BudgetUsageRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public record Usage(long spent, long scheduled) {}

    public Map<Long, Usage> usage(Long userId, List<Budget> budgets, Instant from, Instant to, Instant now) {
        if (budgets.isEmpty()) {
            return Map.of();
        }
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("from", utc(from))
                .addValue("to", utc(to))
                .addValue("now", utc(now));

        StringBuilder columns = new StringBuilder();
        for (int i = 0; i < budgets.size(); i++) {
            Budget budget = budgets.get(i);
            String target = switch (budget.getScope()) {
                case TOTAL -> "TRUE";
                case CATEGORY -> "t.category_id = :target" + i;
                case PAYMENT_METHOD -> "t.payment_method_id = :target" + i;
            };
            if (budget.getTargetId() != null) {
                params.addValue("target" + i, budget.getTargetId());
            }
            if (i > 0) {
                columns.append(",\n");
            }
            columns.append("COALESCE(SUM(t.amount) FILTER (WHERE ").append(target)
                    .append(" AND t.occurred_at <= :now), 0) AS s").append(i).append(",\n")
                    .append("COALESCE(SUM(t.amount) FILTER (WHERE ").append(target)
                    .append(" AND t.occurred_at > :now), 0) AS f").append(i);
        }

        String sql = "SELECT " + columns + """

                  FROM transactions t
                 WHERE t.user_id = :userId
                   AND t.deleted_at IS NULL
                   AND t.type = 'EXPENSE'
                   AND t.occurred_at >= :from
                   AND t.occurred_at < :to
                """;

        return jdbc.queryForObject(sql, params, (rs, rowNum) -> {
            Map<Long, Usage> result = new HashMap<>();
            for (int i = 0; i < budgets.size(); i++) {
                result.put(budgets.get(i).getId(), new Usage(rs.getLong("s" + i), rs.getLong("f" + i)));
            }
            return result;
        });
    }

    public boolean hasAnyRecord(Long userId, Instant from, Instant to) {
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("from", utc(from))
                .addValue("to", utc(to));
        Boolean exists = jdbc.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM transactions t
                     WHERE t.user_id = :userId
                       AND t.deleted_at IS NULL
                       AND t.occurred_at >= :from
                       AND t.occurred_at < :to)
                """, params, Boolean.class);
        return Boolean.TRUE.equals(exists);
    }

    private static OffsetDateTime utc(Instant instant) {
        return OffsetDateTime.ofInstant(instant, ZoneOffset.UTC);
    }
}
```

`BudgetResultRepository.java`
```java
package dev.munit.domain.budget;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/** 확정 결과. 스케줄러가 두 번 돌아도 한 줄만 남도록 ON CONFLICT 로 넣는다 */
@Repository
@RequiredArgsConstructor
public class BudgetResultRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public record Row(long id, long budgetId, LocalDate periodStart, LocalDate periodEnd, long judgedAmount,
                      long spent, BudgetOutcome outcome, long savedAmount, Instant confirmedAt) {}

    public Optional<Long> insertIfAbsent(long budgetId, LocalDate periodStart, LocalDate periodEnd,
                                         long judged, long spent, BudgetOutcome outcome, long saved) {
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("budgetId", budgetId)
                .addValue("start", periodStart)
                .addValue("end", periodEnd)
                .addValue("judged", judged)
                .addValue("spent", spent)
                .addValue("outcome", outcome.name())
                .addValue("saved", saved);
        List<Long> ids = jdbc.queryForList("""
                INSERT INTO budget_period_results
                    (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                VALUES (:budgetId, :start, :end, :judged, :spent, :outcome, :saved)
                ON CONFLICT (budget_id, period_start) DO NOTHING
                RETURNING id
                """, params, Long.class);
        return ids.stream().findFirst();
    }

    public Optional<Row> find(long budgetId, LocalDate periodStart) {
        return jdbc.query("""
                SELECT * FROM budget_period_results WHERE budget_id = :budgetId AND period_start = :start
                """, new MapSqlParameterSource().addValue("budgetId", budgetId).addValue("start", periodStart),
                BudgetResultRepository::map).stream().findFirst();
    }

    public List<Row> recent(long budgetId, int limit) {
        return jdbc.query("""
                SELECT * FROM budget_period_results WHERE budget_id = :budgetId
                 ORDER BY period_start DESC LIMIT :limit
                """, new MapSqlParameterSource().addValue("budgetId", budgetId).addValue("limit", limit),
                BudgetResultRepository::map);
    }

    public Optional<LocalDate> latestStart(long budgetId) {
        return Optional.ofNullable(jdbc.queryForObject(
                "SELECT MAX(period_start) FROM budget_period_results WHERE budget_id = :budgetId",
                new MapSqlParameterSource("budgetId", budgetId), LocalDate.class));
    }

    private static Row map(ResultSet rs, int rowNum) throws SQLException {
        return new Row(
                rs.getLong("id"),
                rs.getLong("budget_id"),
                rs.getObject("period_start", LocalDate.class),
                rs.getObject("period_end", LocalDate.class),
                rs.getLong("judged_amount"),
                rs.getLong("spent"),
                BudgetOutcome.valueOf(rs.getString("outcome")),
                rs.getLong("saved_amount"),
                rs.getObject("confirmed_at", OffsetDateTime.class).toInstant());
    }
}
```

- [ ] **Step 4: 통과 확인**

Run: `cd backend && ./gradlew test --tests "dev.munit.budget.BudgetUsageRepositoryTest"`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add backend/src
git commit -m "feat(api): 예산 사용액 단일 쿼리 집계와 결과 저장소"
```

---

### Task 4: 예산 API (CRUD·현황·결과 이력)

**Files:**
- Create: `backend/src/main/java/dev/munit/domain/budget/dto/{BudgetCreateRequest,BudgetUpdateRequest,BudgetStatusResponse,BudgetListResponse,BudgetResultResponse}.java`
- Create: `backend/src/main/java/dev/munit/domain/budget/{BudgetService,BudgetController,BudgetTargets}.java`
- Modify: `backend/src/main/java/dev/munit/common/error/ErrorCode.java`
- Test: `backend/src/test/java/dev/munit/budget/BudgetApiTest.java`

**Interfaces:**
- Consumes: Task 1~3 전부, `CategoryRepository.findByIdAndUserIdAndDeletedAtIsNull`·`findByUserIdAndIdIn`, `PaymentMethodRepository.findByIdAndUserIdAndDeletedAtIsNull`·`findByUserIdAndIdIn`, `MunitProperties#timezone()`·`limits().budget()`
- Produces:
  - `GET /api/budgets?periodUnit=&date=` → `BudgetListResponse(List<BudgetStatusResponse> budgets, long totalCount, int limit)`
  - `POST /api/budgets` (201) → `BudgetStatusResponse`
  - `PATCH /api/budgets/{id}` → `BudgetStatusResponse`
  - `DELETE /api/budgets/{id}` → 204
  - `GET /api/budgets/{id}/results?limit=12` → `List<BudgetResultResponse>`
  - `BudgetTargets.label(Budget, Map<Long,String> categoryNames, Map<Long,String> paymentNames)` → 예: `"식비 · 주 예산"` (Task 7 이 재사용)
  - `ErrorCode.BUDGET_NOT_FOUND`, `BUDGET_DUPLICATE`, `BUDGET_LIMIT_EXCEEDED`, `BUDGET_TARGET_INVALID`

- [ ] **Step 1: 실패 테스트 작성** — 테스트는 **과거 날짜**로 이력을 직접 넣어 "만든 기간" 규칙을 시계와 무관하게 검증한다.

```java
package dev.munit.budget;

import static org.hamcrest.Matchers.closeTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.munit.support.IntegrationTestBase;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@AutoConfigureMockMvc
class BudgetApiTest extends IntegrationTestBase {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private String token;
    private long userId;
    private long foodId;
    private long salaryId;
    private LocalDate thisMonth;

    @BeforeEach
    void signUp() throws Exception {
        String response = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("email", "budget@munit.dev", "password", "munit-pass-1234"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        token = objectMapper.readTree(response).get("accessToken").asText();
        userId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, "budget@munit.dev");
        foodId = categoryId(userId, "EXPENSE", "식비");
        salaryId = categoryId(userId, "INCOME", "급여");
        thisMonth = LocalDate.now(SEOUL).withDayOfMonth(1);
    }

    @Test
    @DisplayName("만든 예산은 이번 기간을 판정하지 않고 진행률만 낸다")
    void createdBudgetShowsProgressWithoutJudgement() throws Exception {
        insertExpense(foodId, 85_000, Instant.now().minusSeconds(60));

        create(Map.of("scope", "TOTAL", "periodUnit", "MONTH", "amount", 100_000))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.scope").value("TOTAL"))
                .andExpect(jsonPath("$.target").doesNotExist())
                .andExpect(jsonPath("$.amount").value(100_000))
                .andExpect(jsonPath("$.spent").value(85_000))
                .andExpect(jsonPath("$.level").value("WARN"))
                .andExpect(jsonPath("$.usageRate").value(closeTo(0.85, 1e-9)))
                .andExpect(jsonPath("$.firstPeriod").value(true))
                .andExpect(jsonPath("$.judgedAmount").doesNotExist());
    }

    @Test
    @DisplayName("기간 전에 있던 예산은 판정 금액이 기간 시작 시점 금액이다 — 기간 중 올린 금액은 진행률에만")
    void judgedAmountComesFromPeriodStart() throws Exception {
        long id = seedBudget("TOTAL", null, "MONTH", 350_000, thisMonth.minusMonths(2));
        addHistory(id, 400_000, Instant.now().minusSeconds(60));
        jdbcTemplate.update("UPDATE budgets SET amount = 400000 WHERE id = ?", id);

        list("MONTH", LocalDate.now(SEOUL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.budgets[0].amount").value(400_000))
                .andExpect(jsonPath("$.budgets[0].judgedAmount").value(350_000))
                .andExpect(jsonPath("$.budgets[0].firstPeriod").value(false))
                .andExpect(jsonPath("$.totalCount").value(1))
                .andExpect(jsonPath("$.limit").value(30));
    }

    @Test
    @DisplayName("목록은 요청한 기간 단위만, 전체 → 카테고리 → 결제수단 순으로 낸다")
    void listsOnlyRequestedUnitInScopeOrder() throws Exception {
        create(Map.of("scope", "CATEGORY", "targetId", foodId, "periodUnit", "MONTH", "amount", 1000));
        create(Map.of("scope", "TOTAL", "periodUnit", "MONTH", "amount", 1000));
        create(Map.of("scope", "TOTAL", "periodUnit", "WEEK", "amount", 1000));

        list("MONTH", LocalDate.now(SEOUL))
                .andExpect(jsonPath("$.budgets.length()").value(2))
                .andExpect(jsonPath("$.budgets[0].scope").value("TOTAL"))
                .andExpect(jsonPath("$.budgets[1].scope").value("CATEGORY"))
                .andExpect(jsonPath("$.budgets[1].target.name").value("식비"))
                .andExpect(jsonPath("$.totalCount").value(3));
    }

    @Test
    @DisplayName("같은 대상·단위는 한 번만, 수입 카테고리는 대상이 될 수 없다")
    void rejectsDuplicateAndIncomeTarget() throws Exception {
        create(Map.of("scope", "TOTAL", "periodUnit", "MONTH", "amount", 1000)).andExpect(status().isCreated());
        create(Map.of("scope", "TOTAL", "periodUnit", "MONTH", "amount", 2000))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BUDGET_DUPLICATE"));
        create(Map.of("scope", "CATEGORY", "targetId", salaryId, "periodUnit", "MONTH", "amount", 1000))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BUDGET_TARGET_INVALID"));
        create(Map.of("scope", "TOTAL", "targetId", foodId, "periodUnit", "DAY", "amount", 1000))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BUDGET_TARGET_INVALID"));
    }

    @Test
    @DisplayName("30개를 넘기면 만들 수 없다")
    void enforcesLimit() throws Exception {
        for (int i = 0; i < 30; i++) {
            jdbcTemplate.update("""
                    INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                    VALUES (?, 'PAYMENT_METHOD', ?, 'MONTH', 1000)
                    """, userId, 10_000L + i);
        }
        create(Map.of("scope", "TOTAL", "periodUnit", "MONTH", "amount", 1000))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BUDGET_LIMIT_EXCEEDED"));
    }

    @Test
    @DisplayName("금액을 바꾸면 이력이 한 줄 늘고, 지워도 확정 결과는 남는다")
    void updateAddsHistoryAndDeleteKeepsResults() throws Exception {
        long id = seedBudget("TOTAL", null, "MONTH", 100_000, thisMonth.minusMonths(3));
        jdbcTemplate.update("""
                INSERT INTO budget_period_results
                    (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                VALUES (?, ?, ?, 100000, 40000, 'SUCCESS', 60000)
                """, id, thisMonth.minusMonths(2), thisMonth.minusMonths(1).minusDays(1));

        mockMvc.perform(authed(patch("/api/budgets/" + id))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("amount", 120_000))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(120_000));
        Integer historyRows = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM budget_amount_history WHERE budget_id = ?", Integer.class, id);
        org.assertj.core.api.Assertions.assertThat(historyRows).isEqualTo(2);

        mockMvc.perform(authed(delete("/api/budgets/" + id))).andExpect(status().isNoContent());
        mockMvc.perform(authed(get("/api/budgets/" + id + "/results"))).andExpect(status().isNotFound());
        Integer results = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM budget_period_results WHERE budget_id = ?", Integer.class, id);
        org.assertj.core.api.Assertions.assertThat(results).isEqualTo(1);
    }

    @Test
    @DisplayName("결과 이력은 확정분 최근순")
    void listsConfirmedResults() throws Exception {
        long id = seedBudget("TOTAL", null, "MONTH", 100_000, thisMonth.minusMonths(4));
        for (int back = 3; back >= 2; back--) {
            jdbcTemplate.update("""
                    INSERT INTO budget_period_results
                        (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                    VALUES (?, ?, ?, 100000, 40000, 'SUCCESS', 60000)
                    """, id, thisMonth.minusMonths(back), thisMonth.minusMonths(back - 1).minusDays(1));
        }
        mockMvc.perform(authed(get("/api/budgets/" + id + "/results?limit=12")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].periodStart").value(thisMonth.minusMonths(2).toString()))
                .andExpect(jsonPath("$[0].confirmed").value(true))
                .andExpect(jsonPath("$[0].outcome").value("SUCCESS"))
                .andExpect(jsonPath("$[0].savedAmount").value(60_000));
    }

    @Test
    @DisplayName("지난 기간 목록은 확정 결과를 담는다")
    void pastPeriodCarriesResult() throws Exception {
        long id = seedBudget("TOTAL", null, "MONTH", 100_000, thisMonth.minusMonths(4));
        LocalDate past = thisMonth.minusMonths(2);
        jdbcTemplate.update("""
                INSERT INTO budget_period_results
                    (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                VALUES (?, ?, ?, 100000, 130000, 'OVER', 0)
                """, id, past, past.plusMonths(1).minusDays(1));

        list("MONTH", past.plusDays(3))
                .andExpect(jsonPath("$.budgets[0].result.outcome").value("OVER"))
                .andExpect(jsonPath("$.budgets[0].result.confirmed").value(true))
                .andExpect(jsonPath("$.budgets[0].applicable").value(true));
    }

    // --- 도우미 -----------------------------------------------------------

    private ResultActions create(Map<String, Object> body) throws Exception {
        return mockMvc.perform(authed(post("/api/budgets"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new HashMap<>(body))));
    }

    private ResultActions list(String unit, LocalDate date) throws Exception {
        return mockMvc.perform(authed(get("/api/budgets?periodUnit=" + unit + "&date=" + date)));
    }

    private MockHttpServletRequestBuilder authed(MockHttpServletRequestBuilder builder) {
        return builder.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
    }

    private long seedBudget(String scope, Long targetId, String unit, long amount, LocalDate createdOn) {
        long id = jdbcTemplate.queryForObject("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, ?, ?, ?, ?) RETURNING id
                """, Long.class, userId, scope, targetId, unit, amount);
        addHistory(id, amount, createdOn.atStartOfDay(SEOUL).toInstant());
        return id;
    }

    private void addHistory(long budgetId, long amount, Instant at) {
        jdbcTemplate.update("INSERT INTO budget_amount_history (budget_id, amount, effective_at) VALUES (?, ?, ?)",
                budgetId, amount, OffsetDateTime.ofInstant(at, ZoneOffset.UTC));
    }

    private void insertExpense(long categoryId, long amount, Instant at) {
        jdbcTemplate.update("""
                INSERT INTO transactions (user_id, type, amount, category_id, occurred_at)
                VALUES (?, 'EXPENSE', ?, ?, ?)
                """, userId, amount, categoryId, OffsetDateTime.ofInstant(at, ZoneOffset.UTC));
    }
}
```

- [ ] **Step 2: 실패 확인**

Run: `cd backend && ./gradlew test --tests "dev.munit.budget.BudgetApiTest"`
Expected: FAIL — 404(컨트롤러 없음) 또는 컴파일 오류

- [ ] **Step 3: 오류 코드** — `ErrorCode` 의 결제수단 항목 아래에 추가

```java
    BUDGET_NOT_FOUND(HttpStatus.NOT_FOUND, "예산을 찾을 수 없어요"),
    BUDGET_DUPLICATE(HttpStatus.CONFLICT, "같은 대상·기간 단위의 예산이 이미 있어요"),
    BUDGET_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST, "예산을 더 만들 수 없어요"),
    BUDGET_TARGET_INVALID(HttpStatus.BAD_REQUEST, "예산 대상을 확인해 주세요"),
```

- [ ] **Step 4: DTO 작성**

`BudgetCreateRequest.java`
```java
package dev.munit.domain.budget.dto;

import dev.munit.domain.budget.BudgetScope;
import dev.munit.domain.stats.StatsPeriod;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record BudgetCreateRequest(
        @NotNull BudgetScope scope,
        Long targetId,
        @NotNull StatsPeriod periodUnit,
        @NotNull @Positive @Max(999_999_999_999L) Long amount
) {}
```

`BudgetUpdateRequest.java`
```java
package dev.munit.domain.budget.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record BudgetUpdateRequest(@NotNull @Positive @Max(999_999_999_999L) Long amount) {}
```

`BudgetStatusResponse.java`
```java
package dev.munit.domain.budget.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import dev.munit.domain.budget.BudgetLevel;
import dev.munit.domain.budget.BudgetOutcome;
import dev.munit.domain.budget.BudgetScope;
import dev.munit.domain.stats.StatsPeriod;
import java.time.LocalDate;

/**
 * 진행 중 기간이면 {@code result} 가 없고, 지난 기간이면 확정·유예 중 결과를 싣는다.
 * {@code applicable=false} 는 예산을 만들기 전 기간이다 — 화면은 "기록 대상 아님"으로 흐리게 둔다.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record BudgetStatusResponse(
        long id,
        BudgetScope scope,
        Target target,
        StatsPeriod periodUnit,
        Period period,
        long amount,
        Long judgedAmount,
        long spent,
        long scheduled,
        double usageRate,
        BudgetLevel level,
        boolean firstPeriod,
        boolean applicable,
        Result result
) {
    public record Target(long id, String name, String icon, boolean deleted) {}

    public record Period(LocalDate start, LocalDate endExclusive) {}

    public record Result(BudgetOutcome outcome, boolean confirmed, long judgedAmount, long spent, long savedAmount) {}
}
```

`BudgetListResponse.java`
```java
package dev.munit.domain.budget.dto;

import java.util.List;

/** totalCount 는 모든 기간 단위 합계다 — 상한(limit) 도달 여부를 화면이 판단한다 */
public record BudgetListResponse(List<BudgetStatusResponse> budgets, long totalCount, int limit) {}
```

`BudgetResultResponse.java`
```java
package dev.munit.domain.budget.dto;

import dev.munit.domain.budget.BudgetOutcome;
import java.time.LocalDate;

public record BudgetResultResponse(
        LocalDate periodStart,
        LocalDate periodEnd,
        BudgetOutcome outcome,
        boolean confirmed,
        long judgedAmount,
        long spent,
        long savedAmount
) {}
```

- [ ] **Step 5: 대상 이름 도우미** — `BudgetTargets.java`

```java
package dev.munit.domain.budget;

import dev.munit.domain.stats.StatsPeriod;
import java.util.Map;

/** 경고 토스트·목록이 같은 이름을 쓰도록 한 곳에 둔다 */
public final class BudgetTargets {

    private BudgetTargets() {
    }

    public static String unitLabel(StatsPeriod unit) {
        return switch (unit) {
            case DAY -> "일";
            case WEEK -> "주";
            case MONTH -> "월";
        };
    }

    public static String targetName(Budget budget, Map<Long, String> categoryNames, Map<Long, String> paymentNames) {
        return switch (budget.getScope()) {
            case TOTAL -> "전체";
            case CATEGORY -> categoryNames.getOrDefault(budget.getTargetId(), "카테고리");
            case PAYMENT_METHOD -> paymentNames.getOrDefault(budget.getTargetId(), "결제수단");
        };
    }

    /** 예: "식비 · 주 예산" */
    public static String label(Budget budget, Map<Long, String> categoryNames, Map<Long, String> paymentNames) {
        return targetName(budget, categoryNames, paymentNames) + " · " + unitLabel(budget.getPeriodUnit()) + " 예산";
    }
}
```

- [ ] **Step 6: 서비스 작성** — `BudgetService.java`

```java
package dev.munit.domain.budget;

import dev.munit.common.TransactionType;
import dev.munit.common.error.BusinessException;
import dev.munit.common.error.ErrorCode;
import dev.munit.config.MunitProperties;
import dev.munit.domain.budget.dto.BudgetCreateRequest;
import dev.munit.domain.budget.dto.BudgetListResponse;
import dev.munit.domain.budget.dto.BudgetResultResponse;
import dev.munit.domain.budget.dto.BudgetStatusResponse;
import dev.munit.domain.budget.dto.BudgetUpdateRequest;
import dev.munit.domain.category.Category;
import dev.munit.domain.category.CategoryRepository;
import dev.munit.domain.paymentmethod.PaymentMethod;
import dev.munit.domain.paymentmethod.PaymentMethodRepository;
import dev.munit.domain.stats.PeriodRange;
import dev.munit.domain.stats.StatsPeriod;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BudgetService {

    /** 확정 전 정정 기간(설계서 D5). 종료일 다음 날부터 이 일수 동안은 결과가 바뀔 수 있다 */
    public static final int GRACE_DAYS = 3;

    private static final Comparator<Budget> DISPLAY_ORDER = Comparator
            .comparing((Budget b) -> b.getScope().ordinal())
            .thenComparing(Budget::getId);

    private final BudgetRepository budgetRepository;
    private final BudgetAmountChangeRepository historyRepository;
    private final BudgetUsageRepository usageRepository;
    private final BudgetResultRepository resultRepository;
    private final CategoryRepository categoryRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final MunitProperties properties;

    @Transactional(readOnly = true)
    public BudgetListResponse list(Long userId, StatsPeriod unit, LocalDate date) {
        List<Budget> budgets = budgetRepository.findByUserIdAndPeriodUnitAndDeletedAtIsNull(userId, unit).stream()
                .sorted(DISPLAY_ORDER)
                .toList();
        List<BudgetStatusResponse> statuses = statuses(userId, budgets, unit.rangeOf(date));
        return new BudgetListResponse(statuses, budgetRepository.countByUserIdAndDeletedAtIsNull(userId),
                properties.limits().budget());
    }

    @Transactional
    public BudgetStatusResponse create(Long userId, BudgetCreateRequest request) {
        if (budgetRepository.countByUserIdAndDeletedAtIsNull(userId) >= properties.limits().budget()) {
            throw new BusinessException(ErrorCode.BUDGET_LIMIT_EXCEEDED,
                    "예산은 최대 %d개까지 만들 수 있어요".formatted(properties.limits().budget()));
        }
        requireValidTarget(userId, request.scope(), request.targetId());
        if (exists(userId, request.scope(), request.targetId(), request.periodUnit())) {
            throw new BusinessException(ErrorCode.BUDGET_DUPLICATE);
        }

        Budget budget;
        try {
            budget = budgetRepository.saveAndFlush(Budget.create(userId, request.scope(), request.targetId(),
                    request.periodUnit(), request.amount()));
        } catch (DataIntegrityViolationException e) {
            // 동시에 같은 예산을 만든 경우 — 부분 유일 인덱스가 막는다
            throw new BusinessException(ErrorCode.BUDGET_DUPLICATE);
        }
        historyRepository.save(BudgetAmountChange.of(budget.getId(), request.amount(), Instant.now()));
        return statusOf(userId, budget);
    }

    @Transactional
    public BudgetStatusResponse update(Long userId, Long budgetId, BudgetUpdateRequest request) {
        Budget budget = findActive(userId, budgetId);
        if (budget.getAmount() != request.amount()) {
            budget.changeAmount(request.amount());
            historyRepository.save(BudgetAmountChange.of(budget.getId(), request.amount(), Instant.now()));
        }
        return statusOf(userId, budget);
    }

    @Transactional
    public void delete(Long userId, Long budgetId) {
        findActive(userId, budgetId).softDelete(Instant.now());
    }

    @Transactional(readOnly = true)
    public List<BudgetResultResponse> results(Long userId, Long budgetId, int limit) {
        Budget budget = findActive(userId, budgetId);
        ZoneId zone = properties.timezone();
        LocalDate today = LocalDate.now(zone);
        List<BudgetAmountChange> history = historyRepository.findByBudgetIdInOrderByEffectiveAtAsc(
                List.of(budget.getId()));

        List<BudgetResultResponse> responses = new ArrayList<>();
        // 유예 중(확정 전) 기간을 먼저 — 최근순이다
        PeriodRange range = budget.getPeriodUnit().previousOf(budget.getPeriodUnit().rangeOf(today));
        while (!range.endExclusive().plusDays(GRACE_DAYS).isBefore(today.plusDays(1))
                && BudgetRules.isJudgedPeriod(history, range.startInstant(zone))) {
            BudgetStatusResponse.Result pending = liveResult(userId, budget, history, range);
            responses.add(new BudgetResultResponse(range.start(), range.endExclusive().minusDays(1),
                    pending.outcome(), false, pending.judgedAmount(), pending.spent(), pending.savedAmount()));
            range = budget.getPeriodUnit().previousOf(range);
        }
        resultRepository.recent(budget.getId(), limit).forEach(row -> responses.add(new BudgetResultResponse(
                row.periodStart(), row.periodEnd(), row.outcome(), true,
                row.judgedAmount(), row.spent(), row.savedAmount())));
        return responses.stream().limit(limit).toList();
    }

    // --- 내부 -------------------------------------------------------------

    private BudgetStatusResponse statusOf(Long userId, Budget budget) {
        LocalDate today = LocalDate.now(properties.timezone());
        return statuses(userId, List.of(budget), budget.getPeriodUnit().rangeOf(today)).get(0);
    }

    private List<BudgetStatusResponse> statuses(Long userId, List<Budget> budgets, PeriodRange range) {
        if (budgets.isEmpty()) {
            return List.of();
        }
        ZoneId zone = properties.timezone();
        Instant now = Instant.now();
        Instant start = range.startInstant(zone);
        Instant end = range.endInstant(zone);
        boolean past = !end.isAfter(now);

        Map<Long, List<BudgetAmountChange>> history = historyRepository
                .findByBudgetIdInOrderByEffectiveAtAsc(budgets.stream().map(Budget::getId).toList())
                .stream()
                .collect(Collectors.groupingBy(BudgetAmountChange::getBudgetId));
        Map<Long, BudgetUsageRepository.Usage> usage = usageRepository.usage(userId, budgets, start, end, now);
        Map<Long, Category> categories = loadCategories(userId, budgets);
        Map<Long, PaymentMethod> paymentMethods = loadPaymentMethods(userId, budgets);

        List<BudgetStatusResponse> responses = new ArrayList<>();
        for (Budget budget : budgets) {
            List<BudgetAmountChange> changes = history.getOrDefault(budget.getId(), List.of());
            Long judged = BudgetRules.judgedAmount(changes, start).orElse(null);
            // 첫 이력이 기간 끝 이후면 예산을 만들기 전 기간이다
            boolean applicable = !changes.isEmpty() && changes.get(0).getEffectiveAt().isBefore(end);
            BudgetUsageRepository.Usage used = usage.get(budget.getId());

            BudgetStatusResponse.Result result = null;
            if (past && applicable && judged != null) {
                result = resultRepository.find(budget.getId(), range.start())
                        .map(row -> new BudgetStatusResponse.Result(row.outcome(), true,
                                row.judgedAmount(), row.spent(), row.savedAmount()))
                        .orElseGet(() -> liveResult(userId, budget, changes, range));
            }

            responses.add(new BudgetStatusResponse(
                    budget.getId(),
                    budget.getScope(),
                    target(budget, categories, paymentMethods),
                    budget.getPeriodUnit(),
                    new BudgetStatusResponse.Period(range.start(), range.endExclusive()),
                    budget.getAmount(),
                    judged,
                    used.spent(),
                    used.scheduled(),
                    BudgetRules.usageRate(budget.getAmount(), used.spent()),
                    BudgetRules.level(budget.getAmount(), used.spent()),
                    applicable && judged == null,
                    applicable,
                    result));
        }
        return responses;
    }

    /** 아직 확정하지 않은 지난 기간의 결과. 확정 서비스와 같은 규칙이라 확정 뒤 값과 같다 */
    BudgetStatusResponse.Result liveResult(Long userId, Budget budget, List<BudgetAmountChange> history,
                                           PeriodRange range) {
        ZoneId zone = properties.timezone();
        Instant start = range.startInstant(zone);
        Instant end = range.endInstant(zone);
        long judged = BudgetRules.judgedAmount(history, start).orElseThrow();
        long spent = usageRepository.usage(userId, List.of(budget), start, end, end).get(budget.getId()).spent();
        boolean recorded = usageRepository.hasAnyRecord(userId, start, end);
        BudgetOutcome outcome = BudgetRules.judge(judged, spent, recorded);
        return new BudgetStatusResponse.Result(outcome, false, judged, spent, BudgetRules.saved(judged, spent));
    }

    private BudgetStatusResponse.Target target(Budget budget, Map<Long, Category> categories,
                                               Map<Long, PaymentMethod> paymentMethods) {
        return switch (budget.getScope()) {
            case TOTAL -> null;
            case CATEGORY -> {
                Category c = categories.get(budget.getTargetId());
                yield c == null ? null
                        : new BudgetStatusResponse.Target(c.getId(), c.getName(), c.getIcon(), c.isDeleted());
            }
            case PAYMENT_METHOD -> {
                PaymentMethod p = paymentMethods.get(budget.getTargetId());
                yield p == null ? null
                        : new BudgetStatusResponse.Target(p.getId(), p.getName(), null, p.isDeleted());
            }
        };
    }

    private Map<Long, Category> loadCategories(Long userId, List<Budget> budgets) {
        Set<Long> ids = targetIds(budgets, BudgetScope.CATEGORY);
        return ids.isEmpty() ? Map.of() : categoryRepository.findByUserIdAndIdIn(userId, ids).stream()
                .collect(Collectors.toMap(Category::getId, Function.identity()));
    }

    private Map<Long, PaymentMethod> loadPaymentMethods(Long userId, List<Budget> budgets) {
        Set<Long> ids = targetIds(budgets, BudgetScope.PAYMENT_METHOD);
        return ids.isEmpty() ? Map.of() : paymentMethodRepository.findByUserIdAndIdIn(userId, ids).stream()
                .collect(Collectors.toMap(PaymentMethod::getId, Function.identity()));
    }

    private static Set<Long> targetIds(List<Budget> budgets, BudgetScope scope) {
        return budgets.stream().filter(b -> b.getScope() == scope).map(Budget::getTargetId)
                .collect(Collectors.toSet());
    }

    private void requireValidTarget(Long userId, BudgetScope scope, Long targetId) {
        switch (scope) {
            case TOTAL -> {
                if (targetId != null) {
                    throw new BusinessException(ErrorCode.BUDGET_TARGET_INVALID);
                }
            }
            case CATEGORY -> {
                Category category = targetId == null ? null
                        : categoryRepository.findByIdAndUserIdAndDeletedAtIsNull(targetId, userId).orElse(null);
                if (category == null || category.getType() != TransactionType.EXPENSE) {
                    throw new BusinessException(ErrorCode.BUDGET_TARGET_INVALID);
                }
            }
            case PAYMENT_METHOD -> {
                if (targetId == null
                        || paymentMethodRepository.findByIdAndUserIdAndDeletedAtIsNull(targetId, userId).isEmpty()) {
                    throw new BusinessException(ErrorCode.BUDGET_TARGET_INVALID);
                }
            }
        }
    }

    private boolean exists(Long userId, BudgetScope scope, Long targetId, StatsPeriod unit) {
        return targetId == null
                ? budgetRepository.existsByUserIdAndScopeAndTargetIdIsNullAndPeriodUnitAndDeletedAtIsNull(
                        userId, scope, unit)
                : budgetRepository.existsByUserIdAndScopeAndTargetIdAndPeriodUnitAndDeletedAtIsNull(
                        userId, scope, targetId, unit);
    }

    private Budget findActive(Long userId, Long budgetId) {
        return budgetRepository.findByIdAndUserIdAndDeletedAtIsNull(budgetId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.BUDGET_NOT_FOUND));
    }
}
```

`Category`·`PaymentMethod` 모두 `BaseEntity` 를 상속해 `isDeleted()` 가 있다.

- [ ] **Step 7: 컨트롤러** — `BudgetController.java`

```java
package dev.munit.domain.budget;

import dev.munit.domain.budget.dto.BudgetCreateRequest;
import dev.munit.domain.budget.dto.BudgetListResponse;
import dev.munit.domain.budget.dto.BudgetResultResponse;
import dev.munit.domain.budget.dto.BudgetStatusResponse;
import dev.munit.domain.budget.dto.BudgetUpdateRequest;
import dev.munit.domain.stats.StatsPeriod;
import dev.munit.security.AuthPrincipal;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/budgets")
@RequiredArgsConstructor
public class BudgetController {

    private final BudgetService budgetService;

    @GetMapping
    public BudgetListResponse list(@AuthenticationPrincipal AuthPrincipal principal,
                                   @RequestParam StatsPeriod periodUnit,
                                   @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return budgetService.list(principal.userId(), periodUnit, date);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BudgetStatusResponse create(@AuthenticationPrincipal AuthPrincipal principal,
                                       @Valid @RequestBody BudgetCreateRequest request) {
        return budgetService.create(principal.userId(), request);
    }

    @PatchMapping("/{id}")
    public BudgetStatusResponse update(@AuthenticationPrincipal AuthPrincipal principal,
                                       @PathVariable Long id,
                                       @Valid @RequestBody BudgetUpdateRequest request) {
        return budgetService.update(principal.userId(), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        budgetService.delete(principal.userId(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/results")
    public List<BudgetResultResponse> results(@AuthenticationPrincipal AuthPrincipal principal,
                                              @PathVariable Long id,
                                              @RequestParam(defaultValue = "12") int limit) {
        // 파라미터 검증 예외 처리기가 없어 범위는 여기서 맞춘다
        return budgetService.results(principal.userId(), id, Math.clamp(limit, 1, 60));
    }
}
```


- [ ] **Step 8: 통과 확인**

Run: `cd backend && ./gradlew test --tests "dev.munit.budget.*"`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
git add backend/src
git commit -m "feat(api): 예산 CRUD·현황·결과 이력 API"
```

---

### Task 5: 대상 삭제 시 예산 연쇄 삭제

**Files:**
- Modify: `backend/src/main/java/dev/munit/domain/category/CategoryService.java` (`delete`)
- Modify: `backend/src/main/java/dev/munit/domain/paymentmethod/PaymentMethodService.java` (`delete`)
- Test: `backend/src/test/java/dev/munit/budget/BudgetCascadeTest.java`

**Interfaces:**
- Consumes: `BudgetRepository.softDeleteByTarget` (Task 1)

- [ ] **Step 1: 실패 테스트**

```java
package dev.munit.budget;

import static org.assertj.core.api.Assertions.assertThat;

import dev.munit.domain.category.CategoryService;
import dev.munit.domain.paymentmethod.PaymentMethodService;
import dev.munit.support.IntegrationTestBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class BudgetCascadeTest extends IntegrationTestBase {

    @Autowired private CategoryService categoryService;
    @Autowired private PaymentMethodService paymentMethodService;

    @Test
    @DisplayName("카테고리를 지우면 그 카테고리 예산도 지워지고 확정 결과는 남는다")
    void categoryDeleteCascades() {
        long userId = createUser("cascade@munit.dev");
        long foodId = categoryId(userId, "EXPENSE", "식비");
        long budgetId = budget(userId, "CATEGORY", foodId);
        long totalId = budget(userId, "TOTAL", null);
        jdbcTemplate.update("""
                INSERT INTO budget_period_results
                    (budget_id, period_start, period_end, judged_amount, spent, outcome, saved_amount)
                VALUES (?, DATE '2026-08-01', DATE '2026-08-31', 100, 10, 'SUCCESS', 90)
                """, budgetId);

        categoryService.delete(userId, foodId);

        assertThat(deleted(budgetId)).isTrue();
        assertThat(deleted(totalId)).isFalse();
        assertThat(jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM budget_period_results WHERE budget_id = ?", Integer.class, budgetId))
                .isEqualTo(1);
    }

    @Test
    @DisplayName("결제수단을 지우면 그 결제수단 예산도 지워진다")
    void paymentMethodDeleteCascades() {
        long userId = createUser("cascade2@munit.dev");
        long cardId = jdbcTemplate.queryForObject(
                "SELECT id FROM payment_methods WHERE user_id = ? ORDER BY sort_order LIMIT 1", Long.class, userId);
        long budgetId = budget(userId, "PAYMENT_METHOD", cardId);

        paymentMethodService.delete(userId, cardId);

        assertThat(deleted(budgetId)).isTrue();
    }

    private long budget(long userId, String scope, Long targetId) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, ?, ?, 'MONTH', 1000) RETURNING id
                """, Long.class, userId, scope, targetId);
    }

    private boolean deleted(long budgetId) {
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                "SELECT deleted_at IS NOT NULL FROM budgets WHERE id = ?", Boolean.class, budgetId));
    }
}
```

- [ ] **Step 2: 실패 확인**

Run: `cd backend && ./gradlew test --tests "dev.munit.budget.BudgetCascadeTest"`
Expected: FAIL — `deleted(budgetId)` 가 false

- [ ] **Step 3: 구현**

`CategoryService` 필드에 `private final BudgetRepository budgetRepository;` 추가, `delete` 의 마지막 줄 `category.softDelete(now);` **뒤에**:
```java
        // 대상이 사라진 예산은 판정할 수 없다. 확정 결과는 남긴다(예산 설계서 D9)
        budgetRepository.softDeleteByTarget(userId, BudgetScope.CATEGORY, categoryId, now);
```

`PaymentMethodService` 필드에 `private final BudgetRepository budgetRepository;` 추가, `delete` 를:
```java
    @Transactional
    public void delete(Long userId, Long id) {
        Instant now = Instant.now();
        findActive(userId, id).softDelete(now);
        budgetRepository.softDeleteByTarget(userId, BudgetScope.PAYMENT_METHOD, id, now);
    }
```
순서가 중요하다: `softDeleteByTarget` 은 `clearAutomatically = true` 라 실행 뒤 영속성 컨텍스트를 비운다. 엔티티 soft delete 를 **먼저** 하고 연쇄 삭제를 뒤에 두면 `flushAutomatically = true` 가 쿼리 직전에 엔티티 변경(과 고정 규칙 중지)을 먼저 내려 보낸다. 반대 순서면 분리된 엔티티를 고쳐 반영되지 않는다.

- [ ] **Step 4: 통과 확인** — 카테고리 동시 삭제 테스트 포함

Run: `cd backend && ./gradlew test --tests "dev.munit.budget.BudgetCascadeTest" --tests "dev.munit.category.*"`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add backend/src
git commit -m "feat(api): 카테고리·결제수단 삭제 시 대상 예산 삭제"
```

---

### Task 6: 확정 서비스·이벤트·스케줄러

**Files:**
- Create: `backend/src/main/java/dev/munit/domain/budget/{BudgetConfirmService,BudgetPeriodConfirmed,PeriodConfirmScheduler}.java`
- Test: `backend/src/test/java/dev/munit/budget/BudgetConfirmServiceTest.java`

**Interfaces:**
- Consumes: Task 1~3, `BudgetService.GRACE_DAYS`
- Produces:
  - `record BudgetPeriodConfirmed(long userId, long budgetId, long resultId, BudgetOutcome outcome, long savedAmount, StatsPeriod periodUnit, LocalDate periodStart)` — 뱃지 설계서가 구독
  - `int BudgetConfirmService.confirmUpTo(LocalDate today)` — 새로 확정한 결과 수
  - `PeriodConfirmScheduler#confirm()` — `@Scheduled(cron = "0 10 0 * * *", zone = "${munit.timezone}")`

- [ ] **Step 1: 실패 테스트**

```java
package dev.munit.budget;

import static org.assertj.core.api.Assertions.assertThat;

import dev.munit.domain.budget.BudgetConfirmService;
import dev.munit.domain.budget.BudgetOutcome;
import dev.munit.domain.budget.BudgetPeriodConfirmed;
import dev.munit.support.IntegrationTestBase;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;

@RecordApplicationEvents
class BudgetConfirmServiceTest extends IntegrationTestBase {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired private BudgetConfirmService confirmService;
    @Autowired private ApplicationEvents events;

    private long userId;
    private long foodId;

    @BeforeEach
    void seed() {
        userId = createUser("confirm@munit.dev");
        foodId = categoryId(userId, "EXPENSE", "식비");
    }

    @Test
    @DisplayName("종료 +3일까지는 확정하지 않고, +4일째 확정한다")
    void confirmsAfterGrace() {
        long id = budget("MONTH", 100_000, LocalDate.parse("2026-07-15"));
        expense(40_000, LocalDate.parse("2026-08-10"));

        assertThat(confirmService.confirmUpTo(LocalDate.parse("2026-09-03"))).isZero(); // 8/31 + 3
        assertThat(confirmService.confirmUpTo(LocalDate.parse("2026-09-04"))).isEqualTo(1);

        assertThat(outcome(id, "2026-08-01")).isEqualTo("SUCCESS");
        assertThat(events.stream(BudgetPeriodConfirmed.class))
                .singleElement()
                .satisfies(e -> {
                    assertThat(e.outcome()).isEqualTo(BudgetOutcome.SUCCESS);
                    assertThat(e.savedAmount()).isEqualTo(60_000);
                    assertThat(e.periodStart()).isEqualTo(LocalDate.parse("2026-08-01"));
                });
    }

    @Test
    @DisplayName("만든 기간(7월)은 판정하지 않는다")
    void skipsCreationPeriod() {
        long id = budget("MONTH", 100_000, LocalDate.parse("2026-07-15"));
        confirmService.confirmUpTo(LocalDate.parse("2026-09-04"));
        assertThat(outcome(id, "2026-07-01")).isNull();
    }

    @Test
    @DisplayName("두 번 돌려도 결과는 하나, 이벤트도 한 번")
    void idempotent() {
        budget("MONTH", 100_000, LocalDate.parse("2026-07-15"));
        expense(1, LocalDate.parse("2026-08-10"));
        confirmService.confirmUpTo(LocalDate.parse("2026-09-04"));
        assertThat(confirmService.confirmUpTo(LocalDate.parse("2026-09-04"))).isZero();
        assertThat(events.stream(BudgetPeriodConfirmed.class)).hasSize(1);
    }

    @Test
    @DisplayName("빠진 기간은 다음 실행 때 한꺼번에 확정한다")
    void backfillsMissedPeriods() {
        long id = budget("DAY", 10_000, LocalDate.parse("2026-08-01"));
        expense(5_000, LocalDate.parse("2026-08-02"));
        expense(15_000, LocalDate.parse("2026-08-03"));

        // 8/2~8/4 판정 대상. 8/4 는 8/8 에 확정 가능
        assertThat(confirmService.confirmUpTo(LocalDate.parse("2026-08-08"))).isEqualTo(3);
        assertThat(outcome(id, "2026-08-02")).isEqualTo("SUCCESS");
        assertThat(outcome(id, "2026-08-03")).isEqualTo("OVER");
        assertThat(outcome(id, "2026-08-04")).isEqualTo("NO_RECORD");
    }

    @Test
    @DisplayName("기간 시작 전 금액으로 판정한다 — 기간 중 올린 금액은 무시")
    void judgesWithStartAmount() {
        long id = budget("MONTH", 30_000, LocalDate.parse("2026-07-15"));
        jdbcTemplate.update("INSERT INTO budget_amount_history (budget_id, amount, effective_at) VALUES (?, ?, ?)",
                id, 100_000, at(LocalDate.parse("2026-08-20")));
        expense(40_000, LocalDate.parse("2026-08-10"));

        confirmService.confirmUpTo(LocalDate.parse("2026-09-04"));
        assertThat(outcome(id, "2026-08-01")).isEqualTo("OVER");
    }

    @Test
    @DisplayName("삭제된 예산은 확정하지 않는다")
    void skipsDeleted() {
        long id = budget("MONTH", 100_000, LocalDate.parse("2026-07-15"));
        jdbcTemplate.update("UPDATE budgets SET deleted_at = now() WHERE id = ?", id);
        assertThat(confirmService.confirmUpTo(LocalDate.parse("2026-09-04"))).isZero();
    }

    private long budget(String unit, long amount, LocalDate createdOn) {
        long id = jdbcTemplate.queryForObject("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, 'TOTAL', NULL, ?, ?) RETURNING id
                """, Long.class, userId, unit, amount);
        jdbcTemplate.update("INSERT INTO budget_amount_history (budget_id, amount, effective_at) VALUES (?, ?, ?)",
                id, amount, at(createdOn));
        return id;
    }

    private void expense(long amount, LocalDate date) {
        jdbcTemplate.update("""
                INSERT INTO transactions (user_id, type, amount, category_id, occurred_at)
                VALUES (?, 'EXPENSE', ?, ?, ?)
                """, userId, amount, foodId,
                OffsetDateTime.ofInstant(date.atTime(LocalTime.NOON).atZone(SEOUL).toInstant(), ZoneOffset.UTC));
    }

    private OffsetDateTime at(LocalDate date) {
        return OffsetDateTime.ofInstant(date.atTime(LocalTime.of(9, 0)).atZone(SEOUL).toInstant(), ZoneOffset.UTC);
    }

    private String outcome(long budgetId, String start) {
        return jdbcTemplate.query(
                "SELECT outcome FROM budget_period_results WHERE budget_id = ? AND period_start = ?::date",
                rs -> rs.next() ? rs.getString(1) : null, budgetId, start);
    }
}
```

- [ ] **Step 2: 실패 확인**

Run: `cd backend && ./gradlew test --tests "dev.munit.budget.BudgetConfirmServiceTest"`
Expected: FAIL — 컴파일 오류

- [ ] **Step 3: 구현**

`BudgetPeriodConfirmed.java`
```java
package dev.munit.domain.budget;

import dev.munit.domain.stats.StatsPeriod;
import java.time.LocalDate;

/** 기간 결과를 새로 확정했을 때만 발행한다(중복 실행 시 발행 안 함). 뱃지 설계서 §5-1 이 구독한다 */
public record BudgetPeriodConfirmed(
        long userId,
        long budgetId,
        long resultId,
        BudgetOutcome outcome,
        long savedAmount,
        StatsPeriod periodUnit,
        LocalDate periodStart
) {}
```

`BudgetConfirmService.java`
```java
package dev.munit.domain.budget;

import dev.munit.config.MunitProperties;
import dev.munit.domain.stats.PeriodRange;
import dev.munit.domain.stats.StatsPeriod;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 유예(3일)가 끝난 기간의 결과를 확정한다. 마지막 확정 기간 다음부터 이어 가므로
 * 서버가 며칠 멈춰도 다음 실행이 빠진 기간을 모두 채운다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BudgetConfirmService {

    private final BudgetRepository budgetRepository;
    private final BudgetAmountChangeRepository historyRepository;
    private final BudgetUsageRepository usageRepository;
    private final BudgetResultRepository resultRepository;
    private final ApplicationEventPublisher events;
    private final MunitProperties properties;

    @Transactional
    public int confirmUpTo(LocalDate today) {
        ZoneId zone = properties.timezone();
        List<Budget> budgets = budgetRepository.findByDeletedAtIsNull();
        if (budgets.isEmpty()) {
            return 0;
        }
        Map<Long, List<BudgetAmountChange>> history = historyRepository
                .findByBudgetIdInOrderByEffectiveAtAsc(budgets.stream().map(Budget::getId).toList())
                .stream()
                .collect(Collectors.groupingBy(BudgetAmountChange::getBudgetId));

        int confirmed = 0;
        for (Budget budget : budgets) {
            List<BudgetAmountChange> changes = history.getOrDefault(budget.getId(), List.of());
            if (changes.isEmpty()) {
                continue;
            }
            confirmed += confirmBudget(budget, changes, today, zone);
        }
        log.info("budget periods confirmed. today={}, count={}", today, confirmed);
        return confirmed;
    }

    private int confirmBudget(Budget budget, List<BudgetAmountChange> changes, LocalDate today, ZoneId zone) {
        StatsPeriod unit = budget.getPeriodUnit();
        LocalDate createdOn = LocalDate.ofInstant(changes.get(0).getEffectiveAt(), zone);
        Optional<LocalDate> latest = resultRepository.latestStart(budget.getId());
        // 만든 기간은 건너뛴다 — 첫 판정 기간은 그 다음 기간이다
        PeriodRange range = latest
                .map(start -> unit.nextOf(unit.rangeOf(start)))
                .orElseGet(() -> unit.nextOf(unit.rangeOf(createdOn)));

        int count = 0;
        while (!range.endExclusive().plusDays(BudgetService.GRACE_DAYS).isAfter(today)) {
            Instant start = range.startInstant(zone);
            Instant end = range.endInstant(zone);
            Optional<Long> judged = BudgetRules.judgedAmount(changes, start);
            if (judged.isPresent()) {
                long spent = usageRepository.usage(budget.getUserId(), List.of(budget), start, end, end)
                        .get(budget.getId()).spent();
                boolean recorded = usageRepository.hasAnyRecord(budget.getUserId(), start, end);
                BudgetOutcome outcome = BudgetRules.judge(judged.get(), spent, recorded);
                long saved = BudgetRules.saved(judged.get(), spent);
                // 동시에 다른 실행이 먼저 넣었으면 비어 온다 — 그때는 세지도 알리지도 않는다
                Optional<Long> inserted = resultRepository.insertIfAbsent(budget.getId(), range.start(),
                        range.endExclusive().minusDays(1), judged.get(), spent, outcome, saved);
                if (inserted.isPresent()) {
                    events.publishEvent(new BudgetPeriodConfirmed(budget.getUserId(), budget.getId(),
                            inserted.get(), outcome, saved, unit, range.start()));
                    count++;
                }
            }
            range = unit.nextOf(range);
        }
        return count;
    }
}
```

`PeriodConfirmScheduler.java`
```java
package dev.munit.domain.budget;

import dev.munit.config.MunitProperties;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 예산(이후 소비 실험도) 기간 결과 확정. 자정 고정 거래 생성 뒤라 그날 자동 기록이 반영된다.
 */
@Component
@RequiredArgsConstructor
public class PeriodConfirmScheduler {

    private final BudgetConfirmService budgetConfirmService;
    private final MunitProperties properties;

    @Scheduled(cron = "0 10 0 * * *", zone = "${munit.timezone}")
    public void confirm() {
        budgetConfirmService.confirmUpTo(LocalDate.now(properties.timezone()));
    }
}
```

- [ ] **Step 4: 통과 확인**

Run: `cd backend && ./gradlew test --tests "dev.munit.budget.BudgetConfirmServiceTest"`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add backend/src
git commit -m "feat(api): 예산 기간 결과 확정 스케줄러와 확정 이벤트"
```

---

### Task 7: 기록 저장 직후 예산 경고

**Files:**
- Create: `backend/src/main/java/dev/munit/domain/budget/BudgetAlertService.java`
- Create: `backend/src/main/java/dev/munit/domain/budget/dto/BudgetAlert.java`
- Create: `backend/src/main/java/dev/munit/domain/transaction/dto/TransactionSaveResponse.java`
- Modify: `backend/src/main/java/dev/munit/domain/transaction/TransactionService.java` (`create`, `update`)
- Modify: `backend/src/main/java/dev/munit/domain/transaction/TransactionController.java` (반환 타입)
- Test: `backend/src/test/java/dev/munit/budget/BudgetAlertApiTest.java`

**Interfaces:**
- Consumes: Task 1~4 (`BudgetTargets.label`, `BudgetRules.crossedThreshold`)
- Produces:
  - `record BudgetAlert(long budgetId, String label, int threshold, double usageRate)`
  - `Map<Long, Long> BudgetAlertService.snapshot(Long userId)` — 활성 예산별 **진행 중 기간** 사용액
  - `List<BudgetAlert> BudgetAlertService.alerts(Long userId, Map<Long, Long> before)`
  - `record TransactionSaveResponse(@JsonUnwrapped TransactionResponse transaction, List<BudgetAlert> budgetAlerts)`
  - `TransactionService.create/update` 반환 타입 `TransactionSaveResponse`

- [ ] **Step 1: 실패 테스트**

```java
package dev.munit.budget;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.munit.support.IntegrationTestBase;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@AutoConfigureMockMvc
class BudgetAlertApiTest extends IntegrationTestBase {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private String token;
    private long userId;
    private long foodId;
    private long cafeId;

    @BeforeEach
    void seed() throws Exception {
        String response = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("email", "alert@munit.dev", "password", "munit-pass-1234"))))
                .andReturn().getResponse().getContentAsString();
        token = objectMapper.readTree(response).get("accessToken").asText();
        userId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, "alert@munit.dev");
        foodId = categoryId(userId, "EXPENSE", "식비");
        cafeId = categoryId(userId, "EXPENSE", "카페·간식");
        jdbcTemplate.update("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, 'CATEGORY', ?, 'MONTH', 100000)
                """, userId, foodId);
    }

    @Test
    @DisplayName("80% 를 새로 넘는 저장에만 경고를 담는다. 기존 필드는 그대로 평평하게 나온다")
    void alertsOnCrossing80() throws Exception {
        save(Map.of("amount", 70_000)).andExpect(jsonPath("$.budgetAlerts.length()").value(0));
        save(Map.of("amount", 15_000))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.amount").value(15_000))
                .andExpect(jsonPath("$.budgetAlerts[0].threshold").value(80))
                .andExpect(jsonPath("$.budgetAlerts[0].label").value("식비 · 월 예산"));
        save(Map.of("amount", 1_000)).andExpect(jsonPath("$.budgetAlerts.length()").value(0));
    }

    @Test
    @DisplayName("100% 초과 진입은 80 보다 우선이고, 딱 100% 는 초과가 아니다")
    void alertsOnCrossing100() throws Exception {
        save(Map.of("amount", 90_000));
        save(Map.of("amount", 10_000)).andExpect(jsonPath("$.budgetAlerts.length()").value(0));
        save(Map.of("amount", 1)).andExpect(jsonPath("$.budgetAlerts[0].threshold").value(100));
    }

    @Test
    @DisplayName("미래 날짜 기록은 예정이라 경고하지 않는다")
    void futureDoesNotAlert() throws Exception {
        save(Map.of("amount", 99_000, "occurredAt", Instant.now().plusSeconds(86_400).toString()))
                .andExpect(jsonPath("$.budgetAlerts.length()").value(0));
    }

    @Test
    @DisplayName("다른 카테고리로 옮기면 늘어난 예산만 판단한다")
    void moveBetweenBudgets() throws Exception {
        jdbcTemplate.update("""
                INSERT INTO budgets (user_id, scope, target_id, period_unit, amount)
                VALUES (?, 'CATEGORY', ?, 'MONTH', 10000)
                """, userId, cafeId);
        String body = save(Map.of("amount", 90_000)).andReturn().getResponse().getContentAsString();
        long id = objectMapper.readTree(body).get("id").asLong();

        Map<String, Object> moved = new HashMap<>(base());
        moved.put("categoryId", cafeId);
        moved.put("amount", 9_000);
        mockMvc.perform(patch("/api/transactions/" + id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(moved)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.budgetAlerts.length()").value(1))
                .andExpect(jsonPath("$.budgetAlerts[0].label").value("카페·간식 · 월 예산"))
                .andExpect(jsonPath("$.budgetAlerts[0].threshold").value(80));
    }

    private Map<String, Object> base() {
        Map<String, Object> body = new HashMap<>();
        body.put("type", "EXPENSE");
        body.put("categoryId", foodId);
        body.put("occurredAt", Instant.now().minusSeconds(60).toString());
        return body;
    }

    private ResultActions save(Map<String, Object> overrides) throws Exception {
        Map<String, Object> body = base();
        body.putAll(overrides);
        return mockMvc.perform(post("/api/transactions")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }
}
```

**주의(시계 의존)**: 이 테스트는 "지금이 속한 달"에 기록을 넣는다. 매월 1일 00:00~00:01 사이에 돌리면 `now().minusSeconds(60)` 이 지난달로 넘어가 첫 테스트가 흔들린다. 허용 가능한 창이라 두되, CI 산발 실패 시 이 테스트부터 본다.

- [ ] **Step 2: 실패 확인**

Run: `cd backend && ./gradlew test --tests "dev.munit.budget.BudgetAlertApiTest"`
Expected: FAIL — `$.budgetAlerts` 없음

- [ ] **Step 3: 구현**

`dto/BudgetAlert.java`
```java
package dev.munit.domain.budget.dto;

/** threshold 80 = 80% 이상 진입, 100 = 100% 초과 진입 */
public record BudgetAlert(long budgetId, String label, int threshold, double usageRate) {}
```

`BudgetAlertService.java`
```java
package dev.munit.domain.budget;

import dev.munit.config.MunitProperties;
import dev.munit.domain.budget.dto.BudgetAlert;
import dev.munit.domain.category.Category;
import dev.munit.domain.category.CategoryRepository;
import dev.munit.domain.paymentmethod.PaymentMethod;
import dev.munit.domain.paymentmethod.PaymentMethodRepository;
import dev.munit.domain.stats.PeriodRange;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 저장 전후 사용액을 비교해 새로 넘은 기준만 알린다(설계서 §5-2). 저장해 두는 상태가 없어
 * 기록을 지워 내려갔다 다시 넘으면 다시 알린다 — 의도한 동작이다.
 * 전후 비교라 날짜·카테고리를 옮긴 수정도 따로 처리할 필요가 없다.
 */
@Service
@RequiredArgsConstructor
public class BudgetAlertService {

    private final BudgetRepository budgetRepository;
    private final BudgetUsageRepository usageRepository;
    private final CategoryRepository categoryRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final MunitProperties properties;

    public Map<Long, Long> snapshot(Long userId) {
        List<Budget> budgets = budgetRepository.findByUserIdAndDeletedAtIsNull(userId);
        if (budgets.isEmpty()) {
            return Map.of();
        }
        ZoneId zone = properties.timezone();
        LocalDate today = LocalDate.now(zone);
        Instant now = Instant.now();
        Map<Long, Long> spent = new HashMap<>();
        budgets.stream().collect(Collectors.groupingBy(Budget::getPeriodUnit)).forEach((unit, group) -> {
            PeriodRange range = unit.rangeOf(today);
            usageRepository.usage(userId, group, range.startInstant(zone), range.endInstant(zone), now)
                    .forEach((id, usage) -> spent.put(id, usage.spent()));
        });
        return spent;
    }

    public List<BudgetAlert> alerts(Long userId, Map<Long, Long> before) {
        if (before.isEmpty()) {
            return List.of();
        }
        Map<Long, Long> after = snapshot(userId);
        List<Budget> budgets = budgetRepository.findByUserIdAndDeletedAtIsNull(userId);
        Map<Long, String> categoryNames = categoryRepository.findByUserIdAndIdIn(userId,
                        ids(budgets, BudgetScope.CATEGORY)).stream()
                .collect(Collectors.toMap(Category::getId, Category::getName));
        Map<Long, String> paymentNames = paymentMethodRepository.findByUserIdAndIdIn(userId,
                        ids(budgets, BudgetScope.PAYMENT_METHOD)).stream()
                .collect(Collectors.toMap(PaymentMethod::getId, PaymentMethod::getName));

        List<BudgetAlert> alerts = new ArrayList<>();
        for (Budget budget : budgets) {
            long previous = before.getOrDefault(budget.getId(), 0L);
            long current = after.getOrDefault(budget.getId(), 0L);
            int threshold = BudgetRules.crossedThreshold(budget.getAmount(), previous, current);
            if (threshold > 0) {
                alerts.add(new BudgetAlert(budget.getId(),
                        BudgetTargets.label(budget, categoryNames, paymentNames),
                        threshold, BudgetRules.usageRate(budget.getAmount(), current)));
            }
        }
        return alerts;
    }

    private static List<Long> ids(List<Budget> budgets, BudgetScope scope) {
        return budgets.stream().filter(b -> b.getScope() == scope).map(Budget::getTargetId).toList();
    }
}
```

`transaction/dto/TransactionSaveResponse.java`
```java
package dev.munit.domain.transaction.dto;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import dev.munit.domain.budget.dto.BudgetAlert;
import java.util.List;

/**
 * 저장(생성·수정) 응답만 예산 경고를 싣는다. 거래 필드는 평평하게 펼쳐 기존 응답과 같은 모양을 유지한다 —
 * 목록·단건 조회는 그대로 {@link TransactionResponse} 다.
 */
public record TransactionSaveResponse(
        @JsonUnwrapped TransactionResponse transaction,
        List<BudgetAlert> budgetAlerts
) {}
```

`TransactionService` — 필드 `private final BudgetAlertService budgetAlertService;` 추가, `create`/`update` 를 다음처럼 바꾼다:
```java
    @Transactional
    public TransactionSaveResponse create(Long userId, TransactionCreateRequest request) {
        requireMatchingCategory(userId, request.categoryId(), request.type());
        requireOwnedPaymentMethod(userId, request.paymentMethodId());
        Map<Long, Long> before = budgetAlertService.snapshot(userId);

        Transaction transaction = Transaction.create(userId, request.type(), request.amount(),
                request.categoryId(), request.paymentMethodId(), request.occurredAt(),
                normalizeMemo(request.memo()));
        Transaction saved = transactionRepository.saveAndFlush(transaction);

        return new TransactionSaveResponse(toResponses(userId, List.of(saved)).get(0),
                budgetAlertService.alerts(userId, before));
    }

    @Transactional
    public TransactionSaveResponse update(Long userId, Long transactionId, TransactionUpdateRequest request) {
        Transaction transaction = findActive(userId, transactionId);
        requireMatchingCategory(userId, request.categoryId(), request.type());
        requireOwnedPaymentMethod(userId, request.paymentMethodId());
        Map<Long, Long> before = budgetAlertService.snapshot(userId);

        transaction.update(request.type(), request.amount(), request.categoryId(),
                request.paymentMethodId(), request.occurredAt(), normalizeMemo(request.memo()));
        // 경고 집계는 JDBC 라 변경을 먼저 DB 에 내려야 보인다
        transactionRepository.flush();

        return new TransactionSaveResponse(toResponses(userId, List.of(transaction)).get(0),
                budgetAlertService.alerts(userId, before));
    }
```
기존 Javadoc 은 그대로 둔다. `TransactionController` 의 `create`/`update` 반환 타입을 `TransactionSaveResponse` 로 바꾼다.

record 구성요소의 `@JsonUnwrapped` 직렬화가 펼쳐지는지는 Jackson 버전별 이력이 있어 불확실하다. Step 4 에서 `$.id` 단언이 실패하면 아래 클래스로 바꾼다:
```java
public final class TransactionSaveResponse {

    private final TransactionResponse transaction;
    private final List<BudgetAlert> budgetAlerts;

    public TransactionSaveResponse(TransactionResponse transaction, List<BudgetAlert> budgetAlerts) {
        this.transaction = transaction;
        this.budgetAlerts = budgetAlerts;
    }

    @JsonUnwrapped
    public TransactionResponse getTransaction() {
        return transaction;
    }

    public List<BudgetAlert> getBudgetAlerts() {
        return budgetAlerts;
    }
}
```

- [ ] **Step 4: 통과 확인** — 거래 기존 테스트 포함(평평한 응답 유지 확인)

Run: `cd backend && ./gradlew test`
Expected: PASS 전체

- [ ] **Step 5: Commit**

```bash
git add backend/src
git commit -m "feat(api): 기록 저장 응답에 예산 80%/100% 경고"
```

---

### Task 8: 프론트 API 타입

**Files:**
- Create: `frontend/src/features/budget/api.ts`
- Create: `frontend/src/features/budget/budgetText.ts`
- Test: `frontend/src/features/budget/budgetText.test.ts`
- Modify: `frontend/src/features/transaction/api.ts` (`create`/`update` 반환 타입)

**Interfaces:**
- Produces (TS):
  - 타입 `BudgetScope`, `BudgetLevel`, `BudgetOutcome`, `BudgetStatus`, `BudgetList`, `BudgetResult`, `BudgetInput`, `BudgetAlert`
  - `budgetApi.list(periodUnit, date)`, `.create(input)`, `.update(id, amount)`, `.remove(id)`, `.results(id, limit?)`
  - `unitLabel(unit)`, `budgetTitle(status)`, `alertToastMessage(alerts): string | null`, `outcomeLabel(outcome, confirmed)`, `shortWon(n): string`
  - `TransactionSaveResult = Transaction & { budgetAlerts: BudgetAlert[] }`

- [ ] **Step 1: 실패 테스트** — `budgetText.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import { alertToastMessage, budgetTitle, outcomeLabel, shortWon } from './budgetText';
import type { BudgetAlert, BudgetStatus } from './api';

const status = (over: Partial<BudgetStatus>): BudgetStatus => ({
  id: 1,
  scope: 'TOTAL',
  periodUnit: 'MONTH',
  period: { start: '2026-09-01', endExclusive: '2026-10-01' },
  amount: 400000,
  spent: 0,
  scheduled: 0,
  usageRate: 0,
  level: 'NORMAL',
  firstPeriod: false,
  applicable: true,
  ...over,
});

describe('budgetTitle', () => {
  it('전체·카테고리·삭제된 대상을 구분한다', () => {
    expect(budgetTitle(status({}))).toBe('전체 · 월');
    expect(budgetTitle(status({ scope: 'CATEGORY', periodUnit: 'WEEK', target: { id: 3, name: '식비', icon: null, deleted: false } }))).toBe('식비 · 주');
    expect(budgetTitle(status({ scope: 'CATEGORY', target: { id: 3, name: '식비', icon: null, deleted: true } }))).toBe('식비(삭제됨) · 월');
  });
});

describe('alertToastMessage', () => {
  const a80: BudgetAlert = { budgetId: 1, label: '식비 · 주 예산', threshold: 80, usageRate: 0.826 };
  const a100: BudgetAlert = { budgetId: 2, label: '전체 · 월 예산', threshold: 100, usageRate: 1.02 };

  it('없으면 null', () => {
    expect(alertToastMessage([])).toBeNull();
  });
  it('80 은 쓴 비율을 내림해 알린다', () => {
    expect(alertToastMessage([a80])).toBe('식비 · 주 예산 82% 썼어요');
  });
  it('100 이 80 보다 우선이고 나머지는 "외 N개"', () => {
    expect(alertToastMessage([a80, a100])).toBe('전체 · 월 예산을 넘었어요 외 1개');
  });
});

describe('shortWon', () => {
  it('1만 이상은 만 단위(소수 첫째 자리까지 내림), 미만은 원 단위', () => {
    expect(shortWon(340000)).toBe('34만 원');
    expect(shortWon(32000)).toBe('3.2만 원');
    expect(shortWon(10000)).toBe('1만 원');
    expect(shortWon(5000)).toBe('5,000원');
    expect(shortWon(0)).toBe('0원');
    expect(shortWon(1234567)).toBe('123.4만 원');
  });
});

describe('outcomeLabel', () => {
  it('확정 전이면 결과와 무관하게 확정 전', () => {
    expect(outcomeLabel('SUCCESS', false)).toBe('확정 전');
    expect(outcomeLabel('SUCCESS', true)).toBe('성공');
    expect(outcomeLabel('OVER', true)).toBe('초과');
    expect(outcomeLabel('NO_RECORD', true)).toBe('기록 없음');
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `cd frontend && npx vitest run src/features/budget`
Expected: FAIL — 모듈 없음

- [ ] **Step 3: 구현**

`features/budget/api.ts`
```ts
import { apiFetch } from '@/lib/apiClient';
import type { StatsPeriod } from '@/features/stats/api';

export type BudgetScope = 'TOTAL' | 'CATEGORY' | 'PAYMENT_METHOD';
export type BudgetLevel = 'NORMAL' | 'WARN' | 'OVER';
export type BudgetOutcome = 'SUCCESS' | 'OVER' | 'NO_RECORD';

export interface BudgetTarget {
  id: number;
  name: string;
  icon: string | null;
  deleted: boolean;
}

export interface BudgetPeriodResult {
  outcome: BudgetOutcome;
  confirmed: boolean;
  judgedAmount: number;
  spent: number;
  savedAmount: number;
}

/** 진행 중 기간이면 result 가 없다. applicable=false 는 예산을 만들기 전 기간이다 */
export interface BudgetStatus {
  id: number;
  scope: BudgetScope;
  target?: BudgetTarget;
  periodUnit: StatsPeriod;
  period: { start: string; endExclusive: string };
  amount: number;
  /** 만든 기간이면 없다 — 그 기간은 판정하지 않는다 */
  judgedAmount?: number;
  spent: number;
  scheduled: number;
  usageRate: number;
  level: BudgetLevel;
  firstPeriod: boolean;
  applicable: boolean;
  result?: BudgetPeriodResult;
}

export interface BudgetList {
  budgets: BudgetStatus[];
  /** 모든 기간 단위 합계. limit 에 닿으면 추가를 막는다 */
  totalCount: number;
  limit: number;
}

export interface BudgetResult {
  periodStart: string;
  periodEnd: string;
  outcome: BudgetOutcome;
  confirmed: boolean;
  judgedAmount: number;
  spent: number;
  savedAmount: number;
}

export interface BudgetInput {
  scope: BudgetScope;
  targetId?: number;
  periodUnit: StatsPeriod;
  amount: number;
}

export interface BudgetAlert {
  budgetId: number;
  label: string;
  /** 80 = 80% 이상 진입, 100 = 100% 초과 진입 */
  threshold: 80 | 100;
  usageRate: number;
}

export const budgetApi = {
  list: (periodUnit: StatsPeriod, date: string) =>
    apiFetch<BudgetList>(`/api/budgets?periodUnit=${periodUnit}&date=${date}`),

  create: (input: BudgetInput) =>
    apiFetch<BudgetStatus>('/api/budgets', { method: 'POST', body: JSON.stringify(input) }),

  update: (id: number, amount: number) =>
    apiFetch<BudgetStatus>(`/api/budgets/${id}`, { method: 'PATCH', body: JSON.stringify({ amount }) }),

  remove: (id: number) => apiFetch<void>(`/api/budgets/${id}`, { method: 'DELETE' }),

  results: (id: number, limit = 12) => apiFetch<BudgetResult[]>(`/api/budgets/${id}/results?limit=${limit}`),
};
```

`features/budget/budgetText.ts`
```ts
import type { StatsPeriod } from '@/features/stats/api';
import type { BudgetAlert, BudgetOutcome, BudgetStatus } from './api';

export function unitLabel(unit: StatsPeriod): string {
  return unit === 'DAY' ? '일' : unit === 'WEEK' ? '주' : '월';
}

export function budgetTitle(status: BudgetStatus): string {
  const name =
    status.scope === 'TOTAL'
      ? '전체'
      : `${status.target?.name ?? '삭제된 대상'}${status.target?.deleted ? '(삭제됨)' : ''}`;
  return `${name} · ${unitLabel(status.periodUnit)}`;
}

function messageOf(alert: BudgetAlert): string {
  return alert.threshold === 100
    ? `${alert.label}을 넘었어요`
    : `${alert.label} ${Math.floor(alert.usageRate * 100)}% 썼어요`;
}

/** 여러 개면 가장 심각한 것(100 우선, 같으면 사용률 높은 것) 하나 + "외 N개" */
export function alertToastMessage(alerts: BudgetAlert[]): string | null {
  if (alerts.length === 0) return null;
  const [top] = [...alerts].sort((a, b) => b.threshold - a.threshold || b.usageRate - a.usageRate);
  const rest = alerts.length - 1;
  return rest > 0 ? `${messageOf(top)} 외 ${rest}개` : messageOf(top);
}

/** 카드·토스트용 축약 금액. 1만 이상은 만 단위로 내림(소수 첫째 자리) — 정확한 값은 기록 화면이 맡는다 */
export function shortWon(n: number): string {
  if (n < 10000) return `${n.toLocaleString('ko-KR')}원`;
  const man = Math.floor(n / 1000) / 10;
  return `${Number.isInteger(man) ? man : man.toFixed(1)}만 원`;
}

export function outcomeLabel(outcome: BudgetOutcome, confirmed: boolean): string {
  if (!confirmed) return '확정 전';
  return outcome === 'SUCCESS' ? '성공' : outcome === 'OVER' ? '초과' : '기록 없음';
}
```

`features/transaction/api.ts` — 타입 추가와 `create`/`update` 반환 타입 변경:
```ts
import type { BudgetAlert } from '@/features/budget/api';

/** 저장(생성·수정) 응답만 예산 경고를 싣는다. 목록·단건 조회는 Transaction 그대로다 */
export type TransactionSaveResult = Transaction & { budgetAlerts: BudgetAlert[] };
```
그리고 `transactionApi.create`·`update` 의 `apiFetch<Transaction>` 을 `apiFetch<TransactionSaveResult>` 로 바꾼다.

- [ ] **Step 4: 통과 확인** — 타입 검사까지

Run: `cd frontend && npx vitest run src/features/budget && npm run typecheck`
Expected: PASS. `RecordSheet.test.tsx` 등의 `transactionApi.create` 목이 `budgetAlerts` 없이 `Transaction` 만 돌려줘 타입 오류가 나면, 그 목의 반환값에 `budgetAlerts: []` 를 더한다.

- [ ] **Step 5: Commit**

```bash
git add frontend/src
git commit -m "feat(web): 예산 API 타입과 표시 문구"
```

---

### Task 9: 앱 공용 토스트

**Files:**
- Create: `frontend/src/stores/toastStore.ts`
- Create: `frontend/src/components/ui/Toaster.tsx`, `Toaster.module.css`
- Modify: `frontend/src/components/ui/index.ts` (export)
- Modify: `frontend/src/components/layout/AppLayout.tsx`
- Test: `frontend/src/components/ui/Toaster.test.tsx`

**Interfaces:**
- Produces: `useToastStore` — `{ message: string | null; key: number; show(message: string): void; dismiss(): void }`, `<Toaster />`

- [ ] **Step 1: 실패 테스트**

```tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useToastStore } from '@/stores/toastStore';
import { Toaster } from './Toaster';

afterEach(() => {
  vi.useRealTimers();
  act(() => useToastStore.getState().dismiss());
});

describe('Toaster', () => {
  it('메시지를 status 영역에 알리고 5초 뒤 사라진다', () => {
    vi.useFakeTimers();
    render(<Toaster />);
    act(() => useToastStore.getState().show('식비 · 주 예산 82% 썼어요'));
    expect(screen.getByRole('status')).toHaveTextContent('식비 · 주 예산 82% 썼어요');
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('닫기 버튼으로 바로 닫는다', async () => {
    render(<Toaster />);
    act(() => useToastStore.getState().show('전체 · 월 예산을 넘었어요'));
    await userEvent.click(screen.getByRole('button', { name: '알림 닫기' }));
    expect(screen.getByRole('status')).toHaveTextContent('');
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `cd frontend && npx vitest run src/components/ui/Toaster.test.tsx`
Expected: FAIL — 모듈 없음

- [ ] **Step 3: 구현**

`stores/toastStore.ts`
```ts
import { create } from 'zustand';

interface ToastState {
  message: string | null;
  /** 같은 문구를 연달아 띄워도 타이머가 다시 시작되도록 매번 바뀐다 */
  key: number;
  show: (message: string) => void;
  dismiss: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  key: 0,
  show: (message) => set((s) => ({ message, key: s.key + 1 })),
  dismiss: () => set({ message: null }),
}));
```

`components/ui/Toaster.tsx`
```tsx
import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useToastStore } from '@/stores/toastStore';
import styles from './Toaster.module.css';

const VISIBLE_MS = 5000;

/**
 * 앱에 하나만 둔다(AppLayout). status 영역은 항상 DOM 에 남겨 둬야 낭독기가 새 문구를 읽는다 —
 * 메시지가 생길 때 영역을 새로 만들면 첫 알림을 놓친다.
 */
export function Toaster() {
  const { message, key, dismiss } = useToastStore();

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(dismiss, VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [message, key, dismiss]);

  return (
    <div className={styles.region}>
      <div role="status" aria-live="polite" className={message ? styles.toast : undefined}>
        {message && (
          <>
            <span className={styles.text}>{message}</span>
            <button type="button" className={styles.close} onClick={dismiss} aria-label="알림 닫기">
              <X size={16} aria-hidden />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
```

`components/ui/Toaster.module.css`
```css
.region {
  position: fixed;
  inset-inline: 0;
  bottom: calc(var(--space-6) + env(safe-area-inset-bottom, 0px));
  display: flex;
  justify-content: center;
  padding-inline: var(--space-4);
  pointer-events: none;
  z-index: calc(var(--z-sheet) + 10);
}

.toast {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  max-width: 480px;
  padding: var(--space-3) var(--space-4);
  border: var(--bevel-width) solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-raised);
  color: var(--content);
  font-size: var(--text-body-sm);
  pointer-events: auto;
}

.text {
  flex: 1;
  min-width: 0;
}

.close {
  display: inline-flex;
  padding: var(--space-1);
  border: 0;
  background: transparent;
  color: var(--content-muted);
  cursor: pointer;
}
```
토스트는 시트(`--z-sheet: 110`) 위에 떠야 한다 — 시트를 닫으며 뜨지만 다른 시트가 열린 상태에서도 가려지지 않게.

`components/ui/index.ts` 에 `export { Toaster } from './Toaster';` 추가.

`AppLayout.tsx` — `RecordSheet` 아래에 `<Toaster />` 추가(`@/components/ui` 에서 import).

- [ ] **Step 4: 통과 확인**

Run: `cd frontend && npx vitest run src/components/ui/Toaster.test.tsx src/test/axe.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src
git commit -m "feat(web): 앱 공용 토스트"
```

---

### Task 10: 진행 막대와 예산 카드

**Files:**
- Create: `frontend/src/pages/stats/budget/BudgetMeter.tsx`, `BudgetMeter.module.css`
- Create: `frontend/src/pages/stats/budget/BudgetCard.tsx`, `BudgetCard.module.css`
- Test: `frontend/src/pages/stats/budget/BudgetCard.test.tsx`

**Interfaces:**
- Consumes: `BudgetStatus`, `budgetTitle`, `outcomeLabel`, `shortWon` (Task 8), `toRecordSearch` (`pages/home/recordConditions`)
- Produces:
  - `<BudgetMeter amount spent scheduled />`
  - `<BudgetCard status={BudgetStatus} anchorIso={string} onEdit={() => void} onShowResults={() => void} />`

- [ ] **Step 1: 실패 테스트**

```tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import type { BudgetStatus } from '@/features/budget/api';
import { BudgetCard } from './BudgetCard';

const base: BudgetStatus = {
  id: 7,
  scope: 'CATEGORY',
  target: { id: 3, name: '식비', icon: null, deleted: false },
  periodUnit: 'MONTH',
  period: { start: '2026-09-01', endExclusive: '2026-10-01' },
  amount: 400000,
  judgedAmount: 350000,
  spent: 340000,
  scheduled: 30000,
  usageRate: 0.85,
  level: 'WARN',
  firstPeriod: false,
  applicable: true,
};

function renderCard(status: BudgetStatus, handlers = { onEdit: vi.fn(), onShowResults: vi.fn() }) {
  render(
    <MemoryRouter>
      <BudgetCard status={status} anchorIso="2026-09-28" {...handlers} />
    </MemoryRouter>,
  );
  return handlers;
}

describe('BudgetCard', () => {
  it('진행 막대가 사용·예정을 글로 읽힌다', () => {
    renderCard(base);
    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-valuenow', '85');
    expect(meter).toHaveAttribute('aria-valuetext', '40만 원 중 34만 원 사용, 예정 3만 원');
  });

  it('주의 배지와 판정 기준 문구를 낸다', () => {
    renderCard(base);
    expect(screen.getByText('주의')).toBeInTheDocument();
    expect(screen.getByText('이번 기간 판정 기준 35만 원')).toBeInTheDocument();
  });

  it('초과면 초과액을 글로 적는다', () => {
    renderCard({ ...base, spent: 480000, usageRate: 1.2, level: 'OVER', judgedAmount: 400000 });
    expect(screen.getByText('초과')).toBeInTheDocument();
    expect(screen.getByText(/8만 원 초과/)).toBeInTheDocument();
  });

  it('만든 기간은 판정하지 않는다고 알린다', () => {
    renderCard({ ...base, firstPeriod: true, judgedAmount: undefined });
    expect(screen.getByText('이번 기간은 판정하지 않아요')).toBeInTheDocument();
  });

  it('지난 기간은 결과 배지를 낸다', () => {
    renderCard({ ...base, result: { outcome: 'SUCCESS', confirmed: true, judgedAmount: 350000, spent: 300000, savedAmount: 50000 } });
    expect(screen.getByText('성공')).toBeInTheDocument();
    expect(screen.getByText('5만 원 절약')).toBeInTheDocument();
  });

  it('만들기 전 기간은 기록 대상 아님', () => {
    renderCard({ ...base, applicable: false, judgedAmount: undefined });
    expect(screen.getByText('기록 대상 아님')).toBeInTheDocument();
  });

  it('카드를 누르면 수정, 지난 결과 버튼은 이력', async () => {
    const handlers = renderCard(base);
    await userEvent.click(screen.getByRole('button', { name: '식비 · 월 예산 수정' }));
    expect(handlers.onEdit).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: '지난 결과' }));
    expect(handlers.onShowResults).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: /같은 조건의 기록 보기/ })).toHaveAttribute(
      'href',
      '/?view=month&date=2026-09-28&type=EXPENSE&categoryId=3',
    );
  });
});
```


- [ ] **Step 2: 실패 확인**

Run: `cd frontend && npx vitest run src/pages/stats/budget/BudgetCard.test.tsx`
Expected: FAIL — 모듈 없음

- [ ] **Step 3: 구현**

`BudgetMeter.tsx`
```tsx
import styles from './BudgetMeter.module.css';
import { shortWon } from '@/features/budget/budgetText';

export interface BudgetMeterProps {
  amount: number;
  spent: number;
  scheduled: number;
}

/** 사용은 채움, 예정은 빗금으로 이어 붙인다. 100% 를 넘으면 가득 채우고 초과는 글로 알린다(카드가 맡음) */
export function BudgetMeter({ amount, spent, scheduled }: BudgetMeterProps) {
  const usedPct = Math.min(100, (spent / amount) * 100);
  const scheduledPct = Math.max(0, Math.min(100 - usedPct, (scheduled / amount) * 100));
  const valueText = `${shortWon(amount)} 중 ${shortWon(spent)} 사용${scheduled > 0 ? `, 예정 ${shortWon(scheduled)}` : ''}`;

  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round((spent / amount) * 100)}
      aria-valuetext={valueText}
      className={styles.track}
    >
      <span className={styles.used} style={{ width: `${usedPct}%` }} />
      <span className={styles.scheduled} style={{ width: `${scheduledPct}%` }} />
    </div>
  );
}
```

`BudgetMeter.module.css`
```css
.track {
  display: flex;
  height: 12px;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface-sunken);
}

.used {
  background: var(--chart-1);
}

.scheduled {
  background: repeating-linear-gradient(
    -45deg,
    color-mix(in srgb, var(--chart-1) 55%, var(--surface)) 0 3px,
    var(--surface-sunken) 3px 6px
  );
}
```

`BudgetCard.tsx`
```tsx
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import type { BadgeTone } from '@/components/ui/Badge';
import type { BudgetStatus } from '@/features/budget/api';
import { budgetTitle, outcomeLabel, shortWon } from '@/features/budget/budgetText';
import { toRecordSearch } from '../../home/recordConditions';
import { BudgetMeter } from './BudgetMeter';
import styles from './BudgetCard.module.css';

export interface BudgetCardProps {
  status: BudgetStatus;
  anchorIso: string;
  onEdit: () => void;
  onShowResults: () => void;
}

/** 지난 기간은 결과, 진행 중은 사용 단계. 초과는 좋고 나쁨이 분명해 경고색을 쓴다(설계서 §7 #6) */
function badgeOf(status: BudgetStatus): { tone: BadgeTone; text: string } | null {
  const { result } = status;
  if (result) {
    const tone: BadgeTone = !result.confirmed
      ? 'neutral'
      : result.outcome === 'SUCCESS'
        ? 'success'
        : result.outcome === 'OVER'
          ? 'danger'
          : 'neutral';
    return { tone, text: outcomeLabel(result.outcome, result.confirmed) };
  }
  if (status.level === 'WARN') return { tone: 'warning', text: '주의' };
  if (status.level === 'OVER') return { tone: 'danger', text: '초과' };
  return null;
}

export function BudgetCard({ status, anchorIso, onEdit, onShowResults }: BudgetCardProps) {
  const title = budgetTitle(status);
  const recordSearch = toRecordSearch({
    view: status.periodUnit === 'WEEK' ? 'week' : 'month',
    date: anchorIso,
    type: 'EXPENSE',
    categoryIds: status.scope === 'CATEGORY' && status.target ? [status.target.id] : undefined,
    paymentMethodIds: status.scope === 'PAYMENT_METHOD' && status.target ? [status.target.id] : undefined,
  });

  if (!status.applicable) {
    return (
      <Card className={styles.card} data-muted="true">
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.note}>기록 대상 아님</p>
      </Card>
    );
  }

  const over = status.spent - status.amount;
  const badge = badgeOf(status);

  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <button type="button" className={styles.titleButton} onClick={onEdit} aria-label={`${title} 예산 수정`}>
          <h3 className={styles.title}>{title}</h3>
        </button>
        {badge && <Badge tone={badge.tone}>{badge.text}</Badge>}
      </div>

      <BudgetMeter amount={status.amount} spent={status.spent} scheduled={status.scheduled} />

      <p className={styles.numbers}>
        <span>{shortWon(status.spent)} 사용</span>
        {status.scheduled > 0 && <span>예정 {shortWon(status.scheduled)}</span>}
        {over > 0 ? <span>{shortWon(over)} 초과</span> : <span>남음 {shortWon(status.amount - status.spent)}</span>}
      </p>

      {status.result ? (
        status.result.savedAmount > 0 && <p className={styles.note}>{shortWon(status.result.savedAmount)} 절약</p>
      ) : status.firstPeriod ? (
        <p className={styles.note}>이번 기간은 판정하지 않아요</p>
      ) : status.judgedAmount !== undefined && status.judgedAmount !== status.amount ? (
        <p className={styles.note}>이번 기간 판정 기준 {shortWon(status.judgedAmount)}</p>
      ) : null}

      <div className={styles.links}>
        <Link className={styles.link} to={{ pathname: '/', search: recordSearch }}>
          같은 조건의 기록 보기
          <ArrowRight size={16} aria-hidden />
        </Link>
        <button type="button" className={styles.link} onClick={onShowResults}>
          지난 결과
        </button>
      </div>
    </Card>
  );
}
```
설계서 §11 #4 는 "카드 클릭 → 수정"이다. 카드 전체를 버튼으로 만들면 안의 링크·버튼과 중첩돼 접근성이 깨지므로 **제목을 버튼**으로 둔다(접근 이름 "식비 · 월 예산 수정").

`BudgetCard.module.css`
```css
.card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.card[data-muted='true'] {
  opacity: 0.6;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.titleButton {
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: start;
  cursor: pointer;
}

.title {
  margin: 0;
  font-size: var(--text-body-lg);
  line-height: var(--leading-tight);
}

.numbers {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-3);
  margin: 0;
  font-size: var(--text-body-sm);
}

.numbers span {
  white-space: nowrap;
}

.note {
  margin: 0;
  color: var(--content-muted);
  font-size: var(--text-body-sm);
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--interactive);
  font: inherit;
  font-size: var(--text-body-sm);
  text-decoration: underline;
  cursor: pointer;
}
```
`data-muted` 의 `opacity` 는 글자 대비를 떨어뜨린다. 5테마에서 대비 4.5 미만이면 `opacity` 대신 `color: var(--content-muted)` 로 바꾼다(실브라우저 Task 14 에서 확인).

- [ ] **Step 4: 통과 확인**

Run: `cd frontend && npx vitest run src/pages/stats/budget src/features/budget`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src
git commit -m "feat(web): 예산 진행 막대와 카드"
```

---

### Task 11: 예산 설정 시트·결과 이력 시트

**Files:**
- Create: `frontend/src/pages/stats/budget/BudgetSheet.tsx`, `BudgetSheet.module.css`
- Create: `frontend/src/pages/stats/budget/BudgetResultsSheet.tsx`
- Test: `frontend/src/pages/stats/budget/BudgetSheet.test.tsx`

**Interfaces:**
- Consumes: `budgetApi`, `BudgetStatus` (Task 8), `categoryApi.list('EXPENSE')`, `paymentMethodApi.list()`, UI `ResponsiveSheet`·`SegmentedControl`·`Select`·`AmountInput`·`Button`·`Modal`
- Produces:
  - `<BudgetSheet open onClose periodUnit existing={BudgetStatus | null} takenKeys={Set<string>} />` — `takenKeys` 는 `"SCOPE:targetId"`(전체는 `"TOTAL:"`) 형식, 같은 단위에서 이미 있는 대상
  - `<BudgetResultsSheet open onClose status={BudgetStatus | null} />`
  - 저장·삭제 성공 시 `['budgets']` 쿼리 무효화

- [ ] **Step 1: 실패 테스트**

```tsx
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { budgetApi, type BudgetStatus } from '@/features/budget/api';
import { BudgetSheet } from './BudgetSheet';

vi.mock('@/features/budget/api', () => ({
  budgetApi: { create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}));
vi.mock('@/features/category/api', () => ({
  categoryApi: {
    list: vi.fn(async () => [
      { id: 3, type: 'EXPENSE', name: '식비', icon: null, color: null, sortOrder: 1, isDefault: true, deleted: false },
      { id: 4, type: 'EXPENSE', name: '교통', icon: null, color: null, sortOrder: 2, isDefault: true, deleted: false },
    ]),
  },
}));
vi.mock('@/features/paymentMethod/api', () => ({ paymentMethodApi: { list: vi.fn(async () => []) } }));

function renderSheet(props: Partial<Parameters<typeof BudgetSheet>[0]> = {}) {
  const onClose = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <BudgetSheet open onClose={onClose} periodUnit="MONTH" existing={null} takenKeys={new Set()} {...props} />
    </QueryClientProvider>,
  );
  return { onClose };
}

describe('BudgetSheet', () => {
  beforeEach(() => vi.clearAllMocks());

  it('카테고리 예산을 만든다', async () => {
    vi.mocked(budgetApi.create).mockResolvedValue({} as BudgetStatus);
    const { onClose } = renderSheet();
    await userEvent.click(screen.getByRole('button', { name: '카테고리' }));
    await userEvent.selectOptions(await screen.findByLabelText('대상'), '3');
    await userEvent.type(screen.getByLabelText('금액'), '400000');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    await waitFor(() =>
      expect(budgetApi.create).toHaveBeenCalledWith({ scope: 'CATEGORY', targetId: 3, periodUnit: 'MONTH', amount: 400000 }),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it('같은 단위에 이미 있는 대상은 고를 수 없고 이유를 적는다', async () => {
    renderSheet({ takenKeys: new Set(['CATEGORY:3']) });
    await userEvent.click(screen.getByRole('button', { name: '카테고리' }));
    const option = await screen.findByRole('option', { name: '식비 (이미 있음)' });
    expect(option).toBeDisabled();
  });

  it('수정은 금액만 바꾸고 판정 안내를 보인다', async () => {
    vi.mocked(budgetApi.update).mockResolvedValue({} as BudgetStatus);
    const existing = {
      id: 7, scope: 'TOTAL', periodUnit: 'MONTH', amount: 300000,
      period: { start: '2026-09-01', endExclusive: '2026-10-01' },
      spent: 0, scheduled: 0, usageRate: 0, level: 'NORMAL', firstPeriod: false, applicable: true,
    } as BudgetStatus;
    renderSheet({ existing });
    expect(screen.queryByRole('button', { name: '카테고리' })).not.toBeInTheDocument();
    expect(screen.getByText('바꾼 금액은 진행률에 바로 반영되고, 이번 기간 판정은 기간 시작 금액으로 해요')).toBeInTheDocument();
    const amount = screen.getByLabelText('금액');
    await userEvent.clear(amount);
    await userEvent.type(amount, '350000');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    await waitFor(() => expect(budgetApi.update).toHaveBeenCalledWith(7, 350000));
  });

  it('삭제는 확인을 거친다', async () => {
    vi.mocked(budgetApi.remove).mockResolvedValue(undefined);
    const existing = { id: 7, scope: 'TOTAL', periodUnit: 'MONTH', amount: 300000 } as BudgetStatus;
    renderSheet({ existing });
    await userEvent.click(screen.getByRole('button', { name: '삭제' }));
    expect(screen.getByText('지난 결과는 남아요')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '삭제하기' }));
    await waitFor(() => expect(budgetApi.remove).toHaveBeenCalledWith(7));
  });
});
```
`AmountInput` 이 사용자 입력을 어떻게 받는지(숫자만/콤마 포함)는 `AmountInput.test.tsx` 를 보고 `type` 문자열을 맞춘다.

- [ ] **Step 2: 실패 확인**

Run: `cd frontend && npx vitest run src/pages/stats/budget/BudgetSheet.test.tsx`
Expected: FAIL — 모듈 없음

- [ ] **Step 3: 구현**

`BudgetSheet.tsx`
```tsx
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AmountInput, Button, Modal, ResponsiveSheet, SegmentedControl, Select } from '@/components/ui';
import { budgetApi, type BudgetScope, type BudgetStatus } from '@/features/budget/api';
import { budgetTitle, unitLabel } from '@/features/budget/budgetText';
import { categoryApi } from '@/features/category/api';
import { paymentMethodApi } from '@/features/paymentMethod/api';
import type { StatsPeriod } from '@/features/stats/api';
import { ApiError } from '@/lib/apiClient';
import styles from './BudgetSheet.module.css';

export interface BudgetSheetProps {
  open: boolean;
  onClose: () => void;
  periodUnit: StatsPeriod;
  /** null 이면 새로 만든다 */
  existing: BudgetStatus | null;
  /** 같은 단위에 이미 있는 대상 — "SCOPE:targetId", 전체는 "TOTAL:" */
  takenKeys: Set<string>;
}

const SCOPE_OPTIONS: { value: BudgetScope; label: string }[] = [
  { value: 'TOTAL', label: '전체' },
  { value: 'CATEGORY', label: '카테고리' },
  { value: 'PAYMENT_METHOD', label: '결제수단' },
];

export function BudgetSheet({ open, onClose, periodUnit, existing, takenKeys }: BudgetSheetProps) {
  const queryClient = useQueryClient();
  const [scope, setScope] = useState<BudgetScope>('TOTAL');
  const [targetId, setTargetId] = useState('');
  const [amount, setAmount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setScope(existing?.scope ?? 'TOTAL');
    setTargetId(existing?.target ? String(existing.target.id) : '');
    setAmount(existing?.amount ?? 0);
    setError(null);
  }, [open, existing]);

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'EXPENSE'],
    queryFn: () => categoryApi.list('EXPENSE'),
    enabled: open && !existing && scope === 'CATEGORY',
  });
  const paymentMethodsQuery = useQuery({
    queryKey: ['paymentMethods'],
    queryFn: paymentMethodApi.list,
    enabled: open && !existing && scope === 'PAYMENT_METHOD',
  });

  const done = () => {
    queryClient.invalidateQueries({ queryKey: ['budgets'] });
    onClose();
  };
  const fail = (e: unknown) => setError(e instanceof ApiError ? e.message : '저장하지 못했어요');

  const save = useMutation({
    mutationFn: () =>
      existing
        ? budgetApi.update(existing.id, amount)
        : budgetApi.create({
            scope,
            targetId: scope === 'TOTAL' ? undefined : Number(targetId),
            periodUnit,
            amount,
          }),
    onSuccess: done,
    onError: fail,
  });

  const remove = useMutation({
    mutationFn: () => budgetApi.remove(existing!.id),
    onSuccess: () => {
      setConfirmingDelete(false);
      done();
    },
    onError: fail,
  });

  const submit = () => {
    if (!existing && scope !== 'TOTAL' && targetId === '') {
      setError('대상을 골라 주세요');
      return;
    }
    if (amount < 1) {
      setError('금액을 입력해 주세요');
      return;
    }
    save.mutate();
  };

  const targetOptions = (scope === 'CATEGORY' ? categoriesQuery.data ?? [] : paymentMethodsQuery.data ?? []).map(
    (item) => {
      const taken = takenKeys.has(`${scope}:${item.id}`);
      return { value: String(item.id), label: taken ? `${item.name} (이미 있음)` : item.name, disabled: taken };
    },
  );
  const totalTaken = !existing && scope === 'TOTAL' && takenKeys.has('TOTAL:');

  return (
    <>
      <ResponsiveSheet
        open={open}
        onClose={onClose}
        title={existing ? `${budgetTitle(existing)} 예산` : `${unitLabel(periodUnit)} 예산 추가`}
        dismissOnScrim={false}
        footer={
          <>
            {existing && (
              <Button variant="outline" onClick={() => setConfirmingDelete(true)} disabled={save.isPending}>
                삭제
              </Button>
            )}
            <Button variant="outline" onClick={onClose} disabled={save.isPending}>
              취소
            </Button>
            <Button loading={save.isPending} onClick={submit} disabled={totalTaken}>
              저장
            </Button>
          </>
        }
      >
        <div className={styles.panel}>
          {!existing && (
            <SegmentedControl label="범위" options={SCOPE_OPTIONS} value={scope} onValueChange={(next) => {
              setScope(next);
              setTargetId('');
            }} />
          )}
          {!existing && scope !== 'TOTAL' && (
            <Select
              label="대상"
              options={targetOptions}
              placeholder="고르기"
              value={targetId}
              onChange={(event) => setTargetId(event.target.value)}
              hint="이미 같은 단위 예산이 있는 대상은 고를 수 없어요"
            />
          )}
          {totalTaken && <p className={styles.note}>이 단위의 전체 예산이 이미 있어요</p>}
          <AmountInput label="금액" value={amount} onValueChange={setAmount} error={error ?? undefined} />
          {existing && (
            <p className={styles.note}>바꾼 금액은 진행률에 바로 반영되고, 이번 기간 판정은 기간 시작 금액으로 해요</p>
          )}
        </div>
      </ResponsiveSheet>

      <Modal
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        title="예산을 삭제할까요?"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmingDelete(false)}>
              취소
            </Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
              삭제하기
            </Button>
          </>
        }
      >
        <p>지난 결과는 남아요</p>
      </Modal>
    </>
  );
}
```
`SegmentedControl` 은 `role="group"` 안의 `aria-pressed` 버튼이다(그래서 테스트가 `button` 역할로 찾는다). `Select`·`AmountInput` 의 `label` 은 `Labelled` 타입(`label` 또는 `aria-label` 중 하나)이다.

`BudgetSheet.module.css`
```css
.panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.note {
  margin: 0;
  color: var(--content-muted);
  font-size: var(--text-body-sm);
}
```

`BudgetResultsSheet.tsx`
```tsx
import { useQuery } from '@tanstack/react-query';
import { Badge, EmptyState, ErrorRetry, ResponsiveSheet, Skeleton } from '@/components/ui';
import { budgetApi, type BudgetStatus } from '@/features/budget/api';
import { budgetTitle, outcomeLabel, shortWon } from '@/features/budget/budgetText';

export interface BudgetResultsSheetProps {
  open: boolean;
  onClose: () => void;
  status: BudgetStatus | null;
}

export function BudgetResultsSheet({ open, onClose, status }: BudgetResultsSheetProps) {
  const query = useQuery({
    queryKey: ['budgets', 'results', status?.id],
    queryFn: () => budgetApi.results(status!.id),
    enabled: open && status != null,
  });

  return (
    <ResponsiveSheet open={open} onClose={onClose} title={status ? `${budgetTitle(status)} 지난 결과` : '지난 결과'}>
      {query.isPending ? (
        <Skeleton lines={3} label="지난 결과를 불러오는 중" />
      ) : query.isError ? (
        <ErrorRetry message="지난 결과를 불러오지 못했어요" onRetry={() => query.refetch()} />
      ) : query.data.length === 0 ? (
        <EmptyState title="아직 확정된 결과가 없어요" />
      ) : (
        <ul>
          {query.data.map((row) => (
            <li key={row.periodStart}>
              <span>
                {row.periodStart} ~ {row.periodEnd}
              </span>{' '}
              <Badge tone={row.confirmed && row.outcome === 'SUCCESS' ? 'success' : row.confirmed && row.outcome === 'OVER' ? 'danger' : 'neutral'}>
                {outcomeLabel(row.outcome, row.confirmed)}
              </Badge>{' '}
              <span>
                {shortWon(row.spent)} / {shortWon(row.judgedAmount)}
                {row.savedAmount > 0 && ` · ${shortWon(row.savedAmount)} 절약`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </ResponsiveSheet>
  );
}
```

- [ ] **Step 4: 통과 확인**

Run: `cd frontend && npx vitest run src/pages/stats/budget`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src
git commit -m "feat(web): 예산 설정·결과 이력 시트"
```

---

### Task 12: 예산 보기와 A1 연결

**Files:**
- Create: `frontend/src/pages/stats/budget/BudgetView.tsx`, `BudgetView.module.css`
- Modify: `frontend/src/pages/stats/StatsFilterBar.tsx` (`StatsView`, `VIEW_OPTIONS`, `dataFiltersHidden` prop)
- Modify: `frontend/src/pages/StatsPage.tsx`
- Test: `frontend/src/pages/stats/budget/BudgetView.test.tsx`, `frontend/src/pages/StatsPage.test.tsx`(추가), `frontend/src/pages/stats/StatsFilterBar.test.tsx`(추가)

**Interfaces:**
- Consumes: Task 8, 10, 11
- Produces: `<BudgetView periodUnit anchorIso />`, `StatsView = 'summary' | 'breakdown' | 'budget'`, `StatsFilterBarProps.dataFiltersHidden?: boolean`

- [ ] **Step 1: 실패 테스트**

`BudgetView.test.tsx`
```tsx
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { budgetApi, type BudgetList } from '@/features/budget/api';
import { BudgetView } from './BudgetView';

vi.mock('@/features/budget/api', () => ({ budgetApi: { list: vi.fn(), results: vi.fn() } }));
vi.mock('@/features/category/api', () => ({ categoryApi: { list: vi.fn(async () => []) } }));
vi.mock('@/features/paymentMethod/api', () => ({ paymentMethodApi: { list: vi.fn(async () => []) } }));

function renderView() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <BudgetView periodUnit="MONTH" anchorIso="2026-09-28" />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const EMPTY: BudgetList = { budgets: [], totalCount: 0, limit: 30 };

describe('BudgetView', () => {
  beforeEach(() => vi.clearAllMocks());

  it('빈 상태에서 예산 추가를 권한다', async () => {
    vi.mocked(budgetApi.list).mockResolvedValue(EMPTY);
    renderView();
    expect(await screen.findByText('이 단위의 예산이 없어요')).toBeInTheDocument();
    expect(budgetApi.list).toHaveBeenCalledWith('MONTH', '2026-09-28');
  });

  it('에러면 다시 시도', async () => {
    vi.mocked(budgetApi.list).mockRejectedValue(new Error('x'));
    renderView();
    expect(await screen.findByText('예산을 불러오지 못했어요')).toBeInTheDocument();
  });

  it('상한에 닿으면 추가를 막고 이유를 보인다', async () => {
    vi.mocked(budgetApi.list).mockResolvedValue({ ...EMPTY, totalCount: 30 });
    renderView();
    expect(await screen.findByRole('button', { name: '예산 추가' })).toBeDisabled();
    expect(screen.getByText('예산은 최대 30개까지 만들 수 있어요')).toBeInTheDocument();
  });

  it('카드를 순서대로 그린다', async () => {
    vi.mocked(budgetApi.list).mockResolvedValue({
      budgets: [
        { id: 1, scope: 'TOTAL', periodUnit: 'MONTH', period: { start: '2026-09-01', endExclusive: '2026-10-01' }, amount: 500000, judgedAmount: 500000, spent: 100000, scheduled: 0, usageRate: 0.2, level: 'NORMAL', firstPeriod: false, applicable: true },
      ],
      totalCount: 1,
      limit: 30,
    });
    renderView();
    expect(await screen.findByRole('heading', { name: '전체 · 월' })).toBeInTheDocument();
  });
});
```

`StatsPage.test.tsx` 에 추가(파일 상단 `vi.mock` 에 `'@/features/budget/api'` 목 `budgetApi: { list: vi.fn(async () => ({ budgets: [], totalCount: 0, limit: 30 })) }` 추가):
```tsx
  it('예산 보기는 유형·카테고리 필터를 숨기고, 돌아오면 필터가 다시 보인다', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: '예산' }));
    expect(await screen.findByText('이 단위의 예산이 없어요')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: '거래 유형' })).not.toBeInTheDocument();
    expect(screen.queryByText('같은 조건의 기록 보기')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '요약' }));
    expect(await screen.findByRole('group', { name: '거래 유형' })).toBeInTheDocument();
  });
```
(`SegmentedControl` 은 `role="group"`(접근 이름 = `label`) 안의 `aria-pressed` 버튼이다. `'예산'` 은 정확 일치라 `예산 추가` 버튼과 겹치지 않는다.)

- [ ] **Step 2: 실패 확인**

Run: `cd frontend && npx vitest run src/pages/stats/budget/BudgetView.test.tsx src/pages/StatsPage.test.tsx`
Expected: FAIL

- [ ] **Step 3: 구현**

`BudgetView.tsx`
```tsx
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, EmptyState, ErrorRetry, Skeleton } from '@/components/ui';
import { budgetApi, type BudgetStatus } from '@/features/budget/api';
import type { StatsPeriod } from '@/features/stats/api';
import { BudgetCard } from './BudgetCard';
import { BudgetResultsSheet } from './BudgetResultsSheet';
import { BudgetSheet } from './BudgetSheet';
import styles from './BudgetView.module.css';

export interface BudgetViewProps {
  periodUnit: StatsPeriod;
  anchorIso: string;
}

export function BudgetView({ periodUnit, anchorIso }: BudgetViewProps) {
  const query = useQuery({
    queryKey: ['budgets', periodUnit, anchorIso],
    queryFn: () => budgetApi.list(periodUnit, anchorIso),
  });
  const [editing, setEditing] = useState<BudgetStatus | null>(null);
  const [creating, setCreating] = useState(false);
  const [resultsOf, setResultsOf] = useState<BudgetStatus | null>(null);

  const data = query.data;
  const atLimit = data ? data.totalCount >= data.limit : false;
  const takenKeys = new Set((data?.budgets ?? []).map((b) => `${b.scope}:${b.target?.id ?? ''}`));

  return (
    <section className={styles.view} aria-label="예산">
      <div className={styles.toolbar}>
        <Button onClick={() => setCreating(true)} disabled={atLimit} aria-describedby={atLimit ? 'budget-limit' : undefined}>
          예산 추가
        </Button>
        {atLimit && data && (
          <p id="budget-limit" className={styles.note}>
            예산은 최대 {data.limit}개까지 만들 수 있어요
          </p>
        )}
      </div>

      {query.isPending ? (
        <Skeleton lines={3} label="예산을 불러오는 중" />
      ) : query.isError ? (
        <ErrorRetry message="예산을 불러오지 못했어요" onRetry={() => query.refetch()} />
      ) : data!.budgets.length === 0 ? (
        <EmptyState title="이 단위의 예산이 없어요" description="예산을 추가하면 진행률과 기간 결과를 볼 수 있어요" />
      ) : (
        <div className={styles.grid}>
          {data!.budgets.map((status) => (
            <BudgetCard
              key={status.id}
              status={status}
              anchorIso={anchorIso}
              onEdit={() => setEditing(status)}
              onShowResults={() => setResultsOf(status)}
            />
          ))}
        </div>
      )}

      <BudgetSheet
        open={creating || editing != null}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        periodUnit={periodUnit}
        existing={editing}
        takenKeys={takenKeys}
      />
      <BudgetResultsSheet open={resultsOf != null} onClose={() => setResultsOf(null)} status={resultsOf} />
    </section>
  );
}
```
`Button` 이 `aria-describedby` 를 전달하는지 `Button.tsx` 를 확인한다(`...rest` 전달이면 그대로 동작).

`BudgetView.module.css`
```css
.view {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
}

.note {
  margin: 0;
  color: var(--content-muted);
  font-size: var(--text-body-sm);
}

.grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

@media (min-width: 761px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
```

`StatsFilterBar.tsx` 수정:
```tsx
export type StatsView = 'summary' | 'breakdown' | 'budget';

const VIEW_OPTIONS: { value: StatsView; label: string }[] = [
  { value: 'summary', label: '요약' },
  { value: 'breakdown', label: '항목 분석' },
  { value: 'budget', label: '예산' },
];
```
`StatsFilterBarProps` 에 `/** 예산 보기 — 예산마다 대상이 정해져 있어 유형·카테고리·결제수단 필터가 의미 없다 */ dataFiltersHidden?: boolean;` 추가, 구조 분해에 `dataFiltersHidden = false` 추가, `filterCount` 를 `dataFiltersHidden ? 0 : selectedCategoryIds.length + selectedPaymentMethodIds.length` 로, `filters` 렌더의 "거래 유형" `SegmentedControl` 과 두 칩 그룹을 `{!dataFiltersHidden && (<>…</>)}` 로 감싼다(기간 단위 `SegmentedControl` 은 그대로).

`StatsPage.tsx` 수정:
- import 추가: `import { BudgetView } from './stats/budget/BudgetView';`
- `<StatsFilterBar … />` 에 `dataFiltersHidden={view === 'budget'}` 추가
- `{view === 'summary' ? (…) : (…)}` 삼항을 세 갈래로:
```tsx
      {view === 'budget' ? (
        <BudgetView periodUnit={period} anchorIso={anchorIso} />
      ) : view === 'summary' ? (
        /* 기존 요약 JSX 그대로 */
      ) : (
        /* 기존 항목 분석 JSX 그대로 */
      )}
```
- 맨 아래 "같은 조건의 기록 보기" 블록 전체를 `{view !== 'budget' && (…)}` 로 감싼다(예산 카드가 자기 링크를 가진다).
- `summaryQuery` 등 기존 쿼리의 `enabled` 는 이미 `view === 'summary'`/`'breakdown'` 조건이라 예산 보기에서 돌지 않는다 — `summaryQuery` 에 `enabled` 가 없으면 `enabled: view !== 'budget'` 을 추가한다.

- [ ] **Step 4: 통과 확인** — 전체 프론트

Run: `cd frontend && npm test && npm run typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src
git commit -m "feat(web): A1 예산 보기"
```

---

### Task 13: 기록 저장 후 경고 토스트

**Files:**
- Modify: `frontend/src/components/record/RecordSheet.tsx` (`save.onSuccess`)
- Test: `frontend/src/components/record/RecordSheet.test.tsx`(추가)

**Interfaces:**
- Consumes: `TransactionSaveResult` (Task 8), `alertToastMessage` (Task 8), `useToastStore` (Task 9)

- [ ] **Step 1: 실패 테스트** — 기존 `RecordSheet.test.tsx` 의 "새 기록 저장" 테스트 흐름을 복사해, `transactionApi.create` 목이 `{ ...저장된거래, budgetAlerts: [{ budgetId: 1, label: '식비 · 주 예산', threshold: 80, usageRate: 0.826 }] }` 를 돌려주게 하고 다음을 단언한다:

```tsx
import { useToastStore } from '@/stores/toastStore';

  it('저장 응답에 예산 경고가 있으면 토스트로 알린다', async () => {
    // (기존 저장 테스트와 같은 준비·입력 단계)
    await waitFor(() => expect(useToastStore.getState().message).toBe('식비 · 주 예산 82% 썼어요'));
  });

  it('경고가 없으면 토스트를 띄우지 않는다', async () => {
    // create 목이 budgetAlerts: [] 를 돌려준다
    await waitFor(() => expect(transactionApi.create).toHaveBeenCalled());
    expect(useToastStore.getState().message).toBeNull();
  });
```
각 테스트 `beforeEach` 에 `useToastStore.getState().dismiss()` 를 넣는다.

- [ ] **Step 2: 실패 확인**

Run: `cd frontend && npx vitest run src/components/record/RecordSheet.test.tsx`
Expected: FAIL — 토스트 없음

- [ ] **Step 3: 구현** — `RecordSheet.tsx`

import 추가:
```tsx
import { alertToastMessage } from '@/features/budget/budgetText';
import { useToastStore } from '@/stores/toastStore';
```
컴포넌트 안: `const showToast = useToastStore((s) => s.show);`

`save` 의 `onSuccess` 를:
```tsx
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['recurringRules'] });
      // 규칙 생성·수정은 recurring_rules 만 바꾼다. 거래는 자정 스케줄러가 만든다
      if (!recurringMode) {
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['stats'] });
        queryClient.invalidateQueries({ queryKey: ['budgets'] });
        const message = 'budgetAlerts' in saved ? alertToastMessage(saved.budgetAlerts) : null;
        if (message) showToast(message);
      }
      onClose();
    },
```
`mutationFn` 의 반환 타입이 `TransactionSaveResult | RecurringRule` 합집합이 되므로 `'budgetAlerts' in saved` 로 좁힌다.

- [ ] **Step 4: 통과 확인**

Run: `cd frontend && npm test && npm run typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add frontend/src
git commit -m "feat(web): 기록 저장 후 예산 경고 토스트"
```

---

### Task 14: 회귀 체크리스트·실브라우저 확인·문서

**Files:**
- Create: `docs/regression/regression-munit-budget-20260928.md` (+ 저장소 밖 사본) — `fo-regression-checklist` 스킬로 작성, **저장 전 사용자 확인**
- Modify: `docs/spec/spec-munit-예산-20260928.md` §15 (+ 저장소 밖 사본) — 계획 단계 차이 5건 반영
- Modify: `docs/prd/prd-munit-20260910.md` 변경 로그 (+ 저장소 밖 사본)

- [ ] **Step 1: 전체 테스트**

Run: `cd backend && ./gradlew test` 그리고 `cd frontend && npm test && npm run typecheck && npm run build`
Expected: 모두 PASS, 빌드 성공(500kB 경고는 기존과 같으면 무시)

- [ ] **Step 2: 실브라우저 확인** — `./gradlew startDevDb` → 로그의 포트로 `bootRun`(env `SPRING_DATASOURCE_URL`·`DB_USERNAME=postgres`·`DB_PASSWORD=postgres`·`JWT_SECRET`) → 프론트 `munit-web` 미리보기 → 테스트 계정 가입(비밀번호는 채팅에 쓰지 않음) → 기록 시드. 확인 항목:
  - 360·600·1200px 에서 예산 보기 가로 넘침 0, 카드 1열/2열 전환(761px)
  - 5테마에서 주의·초과 배지, 흐린 카드 글자 대비 4.5 이상(`data-muted` opacity 판단)
  - 예산 추가 → 기록 저장으로 80%·100% 초과 진입 시 토스트 1회, 낭독 영역 문구
  - 지난 달로 이동 시 결과 카드(확정 전/기록 대상 아님)
  - 이미 있는 대상 비활성·상한 사유
- [ ] **Step 3: 설계서 §15 에 "계획 단계 차이" 5건을 추가**(이 계획 맨 위 목록 그대로), PRD 변경 로그 한 줄. 두 사본 동기화.
- [ ] **Step 4: 회귀 체크리스트 작성 → 저장 확인 → 저장.**
- [ ] **Step 5: Commit & PR**

```bash
git add docs
git commit -m "docs: 예산 구현 반영 — 설계서 차이·회귀 체크리스트"
```
