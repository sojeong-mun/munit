# Munit Phase 1 — 데이터 모델·스키마 설계

- 대상 범위: PRD Phase 1(기록 / 사진·메모 / 통계 / 기간 대비) + 인증·카테고리·결제수단·고정거래
- 스택: PostgreSQL 15+ / Spring Boot / Flyway
- 마이그레이션: `src/main/resources/db/migration/` — `V1__init.sql`, `V2__seed_default_templates.sql`, `V3__refresh_tokens.sql`
- 작성일: 2026-09-10 (최종 수정 2026-09-11)

## 1. 테이블 목록

| 테이블 | 역할 | Phase |
|---|---|---|
| `users` | 인증·프로필(마스코트 이름) | 1 |
| `categories` | 지출/수입 카테고리(기본 + 사용자 정의, 순서) | 1 |
| `payment_methods` | 현금/카드/계좌 등 결제수단 | 1 |
| `recurring_rules` | 고정 지출/수입 반복 규칙 | 1 |
| `transactions` | 거래 원장(고정 거래 자동 생성분 포함) | 1 |
| `attachments` | 거래 첨부 이미지 메타데이터 | 1 |
| `category_templates` / `payment_method_templates` | 가입 시 복제되는 전역 기본값 | 1 |
| `refresh_tokens` | 리프레시 토큰 회전·재사용 탐지 | 1 |
| `budgets` / `goals` / `challenges` / `ai_queries` | Phase 2·3 | 미생성 |

Phase 2·3 테이블은 이번 마이그레이션에서 생성하지 않는다. 스키마를 미리 깔아두면 요구사항 변경 시 사용하지 않는 컬럼이 굳는다.

## 2. ERD

```
users 1 ──< categories        (user_id)
users 1 ──< payment_methods   (user_id)
users 1 ──< recurring_rules   (user_id)
users 1 ──< transactions      (user_id)
users 1 ──< attachments       (user_id)
users 1 ──< refresh_tokens    (user_id)
refresh_tokens 1 ──< refresh_tokens (parent_id, 회전 체인)

categories       1 ──< transactions     (user_id, category_id)        [복합 FK]
categories       1 ──< recurring_rules  (user_id, category_id)        [복합 FK]
payment_methods  1 ──< transactions     (user_id, payment_method_id)  [복합 FK, nullable]
payment_methods  1 ──< recurring_rules  (user_id, payment_method_id)  [복합 FK, nullable]
recurring_rules  1 ──< transactions     (recurring_rule_id)           [nullable]
transactions     1 ──< attachments      (transaction_id, ON DELETE CASCADE)
```

## 3. 설계 결정과 근거

### 3-1. 금액 — `BIGINT` 원 단위
PRD 확정 사항. `NUMERIC`/`DOUBLE` 미사용. `CHECK (amount > 0)`로 0원·음수를 DB에서 차단하고, 지출/수입 구분은 `type`이 담당(음수 금액 미사용).

### 3-2. 시각 — `TIMESTAMPTZ` + 집계 시 KST 변환
`occurred_at`은 `TIMESTAMPTZ`. 일/주/월 집계는 쿼리에서 KST로 변환해 경계를 잡는다.

```sql
SELECT (occurred_at AT TIME ZONE 'Asia/Seoul')::date AS day, SUM(amount)
  FROM transactions
 WHERE user_id = :userId AND deleted_at IS NULL
   AND occurred_at >= :fromTs AND occurred_at < :toTs
 GROUP BY 1 ORDER BY 1;
```

트레이드오프: `TIMESTAMP`(타임존 없음)로 저장하면 집계 쿼리가 단순해지지만, 나중에 다국가·기기 시간대 이슈가 생기면 되돌리기 어렵다. 단일 통화·단일 국가라도 저장 타입은 `TIMESTAMPTZ`를 유지하고 표현 계층에서 변환하는 쪽이 안전하다.
주의: 인덱스가 `occurred_at` 원본에 걸려 있으므로 집계 조건절에서 `AT TIME ZONE`을 **WHERE에 쓰지 말고** 애플리케이션에서 KST 기간 → UTC 인스턴트로 변환해 `>=`, `<` 범위로 넘긴다(SELECT/GROUP BY에서만 변환).

### 3-3. 삭제 — soft delete(`deleted_at`)
통계 과거 데이터 보존 목적(PRD 권장). 파급 효과:

- 모든 조회 쿼리에 `deleted_at IS NULL` 필수 → 인덱스도 전부 partial index로 동일 조건 부여.
- 유니크 제약은 테이블 제약이 아니라 `WHERE deleted_at IS NULL` partial unique index로 구현(삭제된 이름 재사용 가능).
- 삭제된 카테고리/결제수단을 참조하는 과거 거래는 그대로 남는다 → 카테고리 관리·홈 설계서의 "삭제된 카테고리" 라벨 방식(후보 b)이 스키마상 이미 가능. 삭제를 막는 방식(후보 a)을 택하면 서비스 레이어에서 사용 여부를 확인해 차단.
- S3 객체는 DB soft delete로 지워지지 않는다 → 정리 배치 필요(3-8).

### 3-4. 테넌트 격리 — 복합 FK
`categories`·`payment_methods`에 `UNIQUE (user_id, id)`를 두고, 하위 테이블이 `(user_id, category_id) → categories(user_id, id)` 형태로 참조한다. 애플리케이션 버그로 타 사용자의 카테고리 id를 넘겨도 DB가 거부한다. JWT + `user_id` 필터링(애플리케이션 레벨 인가)에 더한 2차 방어선.

트레이드오프: JPA 매핑이 약간 번거로워진다(연관관계에 `@JoinColumns` 2개 필요, `user_id`는 `insertable=false, updatable=false`로 중복 매핑). 금융성 데이터의 사용자 간 유출 위험을 감수할 이유가 없어 채택.

DB로 강제하지 못하는 규칙(서비스 레이어 검증 필요):
- `transactions.type` = 참조 카테고리의 `type` 일치
- 거래당 첨부 최대 3장
- 삭제된(`deleted_at IS NOT NULL`) 카테고리·결제수단을 신규 거래에 사용 금지

### 3-5. 고정 거래 — 실제 레코드 생성 + DB 멱등성
PRD 확정(스케줄러 자동 생성). 스케줄러 중복 실행 방지를 `last_generated_date` 하나에만 의존하면, 배치 인스턴스 2개 동시 실행이나 재시도 시 중복 생성이 가능하다. 따라서 DB 제약을 추가했다.

```sql
CREATE UNIQUE INDEX ux_transactions_recurring_occurrence
    ON transactions (recurring_rule_id, recurring_occurrence_date)
    WHERE recurring_rule_id IS NOT NULL;
```

- `recurring_occurrence_date`: 그 회차의 논리적 발생일(DATE). `occurred_at`과 별도로 둔 이유는 사용자가 생성된 거래의 시각을 수정해도 회차 식별자가 흔들리지 않게 하기 위함.
- 이 인덱스는 `deleted_at` 조건을 **일부러 포함하지 않았다.** 사용자가 특정 회차를 지웠는데 다음날 스케줄러가 되살리면 안 되기 때문. 대신 "삭제된 회차 복구" 기능은 불가(필요해지면 별도 컬럼으로 구분).
- 생성 로직은 `ON CONFLICT DO NOTHING`으로 작성하면 재시도 안전.
- 31일 등 없는 날 → 말일 생성은 PRD 확정. 스케줄러 코드에서 `LocalDate.of(y, m, 1).lengthOfMonth()`로 보정(스키마 제약은 `repeat_day BETWEEN 1 AND 31`까지만).

### 3-6. `is_recurring` — 생성 컬럼
PRD 데이터 모델에 있는 플래그지만 `recurring_rule_id`와 중복 상태다. 두 값이 어긋나면 통계(고정 vs 변동)가 틀어지므로 저장 생성 컬럼으로 바꿨다.

```sql
is_recurring BOOLEAN GENERATED ALWAYS AS (recurring_rule_id IS NOT NULL) STORED
```

JPA에서는 `@Column(insertable = false, updatable = false)` + `@Generated(GenerationTime.INSERT)` 처리 필요. 고정 vs 변동 집계는 Phase 2 이후지만 컬럼은 지금 두는 편이 마이그레이션 비용이 낮다.

### 3-7. 기본값 — 템플릿 테이블 복제 방식
기본 카테고리·결제수단을 전역 템플릿 테이블에 시드하고, 가입 시 사용자 행으로 복제한다(`is_default = TRUE`). 사용자가 기본 카테고리를 수정·삭제해도 다른 사용자에게 영향이 없고, 템플릿 문구를 나중에 바꿔도 기존 사용자 데이터가 변하지 않는다.

가입 트랜잭션에서 실행할 쿼리:

```sql
INSERT INTO categories (user_id, type, name, icon, color, sort_order, is_default)
SELECT :userId, t.type, t.name, t.icon, t.color, t.sort_order, TRUE
  FROM category_templates t;

INSERT INTO payment_methods (user_id, name, type, sort_order, is_default)
SELECT :userId, t.name, t.type, t.sort_order, TRUE
  FROM payment_method_templates t;
```

### 3-8. 첨부 — `storage_key` 보관, URL은 생성
DB에 퍼블릭 URL을 박아두면 버킷·CDN 도메인 변경 시 전부 마이그레이션해야 한다. `storage_key`(예: `u/{userId}/tx/{txId}/{uuid}.jpg`)만 저장하고 조회 URL(사전 서명 GET)은 애플리케이션이 생성한다. PRD의 `storage_url` 필드를 이렇게 대체했다.

`ON DELETE CASCADE`는 hard delete 시에만 동작하므로, 실제 S3 객체 정리는 별도 배치가 필요하다(soft delete된 거래의 첨부를 N일 후 삭제). Phase 1 필수는 아니지만 미구현 상태를 인지할 필요 있음.

### 3-9. Enum — `VARCHAR` + `CHECK`
PostgreSQL `ENUM` 타입은 값 추가 시 DDL이 필요하고 JPA·Flyway 조합에서 다루기 번거롭다. `VARCHAR` + `CHECK`로 두고 JPA는 `@Enumerated(EnumType.STRING)`. 값 추가는 마이그레이션에서 CHECK 제약 교체.

### 3-10. 리프레시 토큰 — DB 저장 + 회전(V3)
무상태 JWT만 쓰면 로그아웃·기기 강제 로그아웃·탈취 대응이 불가능하다. 금융성 데이터라 회전 방식을 채택했다.

- 토큰 원문 미저장. `SHA-256` hex(`CHAR(64)`)만 보관 → DB 유출 시에도 토큰 재사용 불가.
- `family_id`: 로그인 1회 = family 1개. 리프레시 시 기존 행에 `used_at`을 찍고 같은 `family_id`로 새 행 발급(`parent_id`로 체인 연결).
- **재사용 탐지**: 이미 `used_at`이 찍힌 토큰이 다시 들어오면 탈취로 간주하고 해당 `family_id` 전체를 `revoked_at` 처리(전 기기 로그아웃).
- 만료 토큰 정리 배치 필요(`ix_refresh_tokens_expires`).

권장 수명(변경 가능): 액세스 30분 / 리프레시 14일. 리프레시 토큰은 `HttpOnly` + `Secure` + `SameSite=Strict` 쿠키 전달, 액세스 토큰은 메모리 보관(localStorage 금지 — XSS 시 탈취).

### 3-11. 인덱스 근거

| 인덱스 | 대응 화면·쿼리 |
|---|---|
| `ix_transactions_user_occurred` | 홈 최근 내역, 내역 리스트 기본 정렬(커서 페이지네이션) |
| `ix_transactions_user_type_occurred` | 내역 유형 필터, 통계 지출/수입 합계 |
| `ix_transactions_user_category_occurred` | 통계 카테고리 비중, 내역 카테고리 필터, 도넛→내역 이동 |
| `ix_transactions_user_payment_method_occurred` | 통계 결제수단 비중 |
| `ix_recurring_rules_scheduler` | 매일 자정 배치의 활성 규칙 조회 |
| `ix_categories_user_type_sort` | 카테고리 관리 목록, 기록 작성 카테고리 피커 |

카테고리 다중 선택 필터(`categoryIds IN (...)`)는 위 인덱스로 커버되지만, 데이터가 커지고 기간+다중 카테고리 조합이 느려지면 `(user_id, occurred_at) INCLUDE (category_id, amount, type)` 커버링 인덱스를 검토한다. 지금 넣지 않는 이유는 쓰기 비용과 실제 병목 미확인.

## 4. Flyway 설정

`application.yml`:

```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/munit
    username: munit
    password: ${DB_PASSWORD}
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
    properties:
      hibernate:
        jdbc:
          time_zone: UTC
  flyway:
    enabled: true
    locations: classpath:db/migration
    baseline-on-migrate: false
```

`ddl-auto: validate` 고정. Hibernate가 스키마를 만들게 두면 partial index·CHECK·생성 컬럼이 전부 사라진다.

## 5. 검증 결과

PostgreSQL 16 클린 DB에 V1~V3 적용 후 `src/test/sql/schema_smoke.sql` 실행. 17개 항목 모두 기대대로 동작.

| # | 검증 항목 | 기대 | 결과 |
|---|---|---|---|
| 1 | 가입 시 템플릿 복제 | 사용자당 카테고리 16건·결제수단 3건 | OK |
| 2 | 이메일 대소문자 중복 | 차단 | OK |
| 3 | 같은 유형 내 카테고리 이름 중복 | 차단 | OK |
| 4 | soft delete 후 같은 이름 재사용 | 허용 | OK |
| 5 | 타 사용자 카테고리 참조 | 복합 FK로 차단 | OK |
| 6 | 0원 거래 | 차단 | OK |
| 7 | 정상 거래 + `is_recurring` | 자동 `false` | OK |
| 8 | 스케줄러 재실행(동일 회차 2회 INSERT) | 1건만 생성 | OK |
| 9 | 삭제한 회차 재생성 | 생성 안 됨 | OK |
| 10 | `WEEKLY` + `repeat_day=31` | 차단 | OK |
| 11 | 첨부 11MB | 차단 | OK |
| 12 | 거래 hard delete 시 첨부 | CASCADE 삭제 | OK |
| 13 | `updated_at` 트리거 | 자동 갱신 | OK |
| 14 | KST 일자 집계(23:30 KST) | 당일로 집계 | OK |
| 15 | 리프레시 토큰 해시 형식 위반 | 차단 | OK |
| 16 | 동일 토큰 해시 중복 | 차단 | OK |
| 17 | 토큰 회전 + family 일괄 폐기 | 체인 연결·전체 revoke | OK |

미검증(런타임 코드 필요): 31일 규칙의 말일 보정, 거래 type과 카테고리 type 일치, 첨부 3장 상한 — 모두 서비스 레이어 책임.

## 6. 확정 사항 (2026-09-11)

### 6-1. 리프레시 토큰 — DB 저장 회전 방식
`V3__refresh_tokens.sql` 추가. 상세는 3-10.

### 6-2. 미래 날짜 입력 — 허용
`occurred_at`에 상한 제약을 두지 않는다(스키마 변경 없음). 파급 효과:

- 홈·통계의 "이번 달" 집계에 미래 예정 거래가 포함되어 실제 지출보다 큰 금액이 표시된다. 집계 API는 요청 기간을 그대로 집계하고, 미래 구간 구분 표기(추이 차트 점선 등)는 통계 화면 착수 시 결정한다(PRD 열린 이슈 "진행 중 기간 비교"와 함께 처리).
- 기간 대비 증감도 같은 영향을 받는다. 전월 대비가 왜곡될 수 있으므로, 통계 API 설계 시 `occurred_at <= now()` 옵션 파라미터를 둘지 함께 결정.
- 내역 리스트는 `occurred_at DESC` 정렬이라 미래 거래가 최상단에 노출된다. 의도된 동작으로 본다.
- 고정 거래 스케줄러가 생성하는 거래는 항상 당일이므로 영향 없음.

### 6-3. 사용 중 카테고리·결제수단 삭제 — (b) 삭제 허용 + 과거 내역 유지
현재 스키마(soft delete + FK 유지)가 그대로 대응한다. 서비스 레이어 규칙:

| 지점 | 규칙 |
|---|---|
| 삭제 | `deleted_at` 기록. 참조 거래는 그대로 유지 |
| 기록 작성·수정 피커 | `deleted_at IS NULL`만 노출. 삭제된 id를 넘기면 400 |
| 내역·홈 조회 | 삭제된 카테고리는 원래 이름 + `deleted: true` 플래그로 응답. 프론트가 "삭제됨" 배지 표시 |
| 통계 breakdown | 삭제된 카테고리도 **개별 항목으로 유지**. "삭제된 카테고리" 하나로 합치면 과거 비중이 왜곡됨 |
| 도넛 → 내역 이동 | 삭제된 카테고리 id로도 필터 조회가 동작해야 함 |
| 결제수단 | 동일 규칙. 선택 항목이라 라벨 fallback만 필요 |

**회귀 위험 — 반드시 함께 처리**: 삭제된 카테고리를 참조하는 **활성 고정 규칙**이 남아 있으면, 매일 자정 스케줄러가 삭제된 카테고리로 거래를 계속 생성한다. 카테고리·결제수단 삭제 시 같은 트랜잭션에서 참조 중인 `recurring_rules`를 처리해야 한다.

- 카테고리 삭제: 참조 규칙을 `is_active = FALSE`로 전환하고 "고정 거래 N건이 함께 중지돼요" 사전 안내(삭제 확인 다이얼로그에 건수 표기).
- 결제수단 삭제: 규칙의 `payment_method_id`는 유지(선택 항목이므로 생성에 지장 없음).
- 스케줄러에도 방어 로직: 규칙의 카테고리가 삭제 상태면 생성을 건너뛰고 로그 남김.

## 7. 잔여 미결정

| # | 항목 | 스키마 현재 상태 | 필요한 결정 | 결정 시점 |
|---|---|---|---|---|
| 1 | 기본 카테고리 삭제 가능 여부 | `is_default` 컬럼만 존재, 차단 로직 없음 | 삭제 불가로 막을지 | 카테고리 API |
| 2 | 카테고리·결제수단 개수 상한 | 제약 없음 | 상한 도입 여부 | 카테고리 API |
| 3 | 종료된 고정 규칙 노출 방식 | `end_date`로 판별 가능 | 자동 숨김 vs "종료됨" 배지 | 고정거래 API |
| 4 | 집계 구현 | 미정 | QueryDSL vs 네이티브 쿼리 | 통계 API |
| 5 | 미래 거래의 통계 포함 방식 | 포함(제약 없음) | 필터 옵션 제공 여부 | 통계 API |
| 6 | S3 업로드 방식 | `storage_key` 기준으로 양쪽 다 가능 | 사전 서명 URL vs 백엔드 경유 | 첨부 API |
