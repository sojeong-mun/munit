# Munit — 백엔드

개인 가계부 서비스 Munit의 Spring Boot API 서버. Phase 1(기록·사진/메모·통계·기간 대비) 범위.

## 스택

| 영역 | 선택 |
|---|---|
| 런타임 | Java 21 |
| 프레임워크 | Spring Boot 3.5.x |
| DB | PostgreSQL 16 |
| 마이그레이션 | Flyway |
| ORM | JPA(Hibernate 6) + QueryDSL 5.1.0(jakarta) |
| 인증 | Spring Security + JWT(jjwt 0.12.x) |
| 파일 저장 | S3(로컬은 MinIO) |

## 로컬 실행

```bash
# 1. 인프라 기동
docker compose up -d

# 2. 환경변수
export DB_PASSWORD=munit
export JWT_SECRET=local-dev-secret-change-me-at-least-32-bytes-long

# 3. 실행 (Flyway가 V1~V4를 자동 적용)
./gradlew bootRun --args='--spring.profiles.active=local'
```

## 마이그레이션

| 파일 | 내용 |
|---|---|
| `V1__init.sql` | Phase 1 전체 스키마(users·categories·payment_methods·recurring_rules·transactions·attachments·템플릿 2종) |
| `V2__seed_default_templates.sql` | 기본 카테고리 16종·결제수단 3종 템플릿 |
| `V3__refresh_tokens.sql` | 리프레시 토큰 회전·재사용 탐지 테이블 |
| `V4__align_types_for_jpa.sql` | `ddl-auto: validate` 대응 타입 정렬(CHAR·INET → VARCHAR) |

적용된 마이그레이션은 수정하지 않는다. 변경이 필요하면 새 버전을 추가한다.

스키마 검증용 스모크: `src/test/sql/schema_smoke.sql`

```bash
psql -d munit -f src/test/sql/schema_smoke.sql
```

제약 위반을 일부러 유발하는 항목이 있어 `ERROR`가 출력되는 것이 정상이다. 각 항목의 기대 결과는 스크립트 주석 참조.

## 테스트

```bash
./gradlew test
```

Docker 없이 동작한다. `EmbeddedPostgresHolder`가 JVM당 한 번 실제 PostgreSQL 16 바이너리를 띄우고,
Flyway가 V1~V4를 적용한 뒤 `ddl-auto: validate`로 엔티티 매핑을 검증한다.
스키마가 partial index·GENERATED 컬럼 등 PG 전용 기능에 의존해 H2로 대체할 수 없다.

| 테스트 | 범위 |
|---|---|
| `MunitApplicationTests` | 컨텍스트 기동, Flyway 4건 적용, 엔티티↔스키마 일치 |
| `SchemaConstraintTest` | `schema_smoke.sql`과 동일한 DB 제약 17항목 |
| `AuthApiTest` | 가입·로그인·토큰 회전·재사용 탐지·로그아웃·`/api/users/me` |

최초 실행 시 PG 바이너리를 내려받으므로 시간이 걸린다.

## 설계 원칙 (변경 금지)

- **금액은 `BIGINT` 원 단위 정수.** 부동소수점 사용 금지.
- **`occurred_at`은 `TIMESTAMPTZ`.** WHERE절에 `AT TIME ZONE`을 쓰지 않는다 — 인덱스가 죽는다. KST 기간은 애플리케이션에서 UTC 범위로 변환해 바인딩한다.
- **모든 조회에 `user_id` + `deleted_at IS NULL`.** 인덱스가 전부 partial이라 조건을 빠뜨리면 인덱스를 타지 못하고, 삭제 데이터가 통계에 섞인다.
- **`ddl-auto: validate` 고정.** `update`로 두면 partial index·CHECK·생성 컬럼이 소실된다.
- **AI 키·JWT 시크릿은 백엔드 환경변수.** 클라이언트 노출 금지.

## 엔티티 매핑 규칙

- `created_at`·`updated_at`은 DB DEFAULT와 `set_updated_at` 트리거가 채운다. 엔티티는 `@Generated` + `insertable=false, updatable=false`로 읽기 전용 매핑.
- `transactions.is_recurring`은 DB 생성 컬럼(stored). 읽기 전용.
- `category_id`·`payment_method_id`는 `(user_id, id)` 복합 FK로 참조한다. 연관관계(`@ManyToOne`) 대신 **id 스칼라로 매핑**한다 — `@JoinColumns`로 매핑하면 `user_id`가 두 번 매핑되어 한쪽을 `insertable=false`로 죽여야 하고, 실수하면 타 사용자 참조 차단이 무력화된다. 타 사용자 리소스 참조는 DB 복합 FK가 막는다.
- soft delete에 `@SQLDelete`·`@SQLRestriction`을 쓰지 않는다. 통계 breakdown은 삭제된 카테고리도 조회해야 하므로 전역 필터가 오히려 방해된다. 조회 조건은 Repository 메서드에 명시한다.

## 인증

- 액세스 토큰: JWT(HS256), 30분. 응답 본문으로만 내려보내며 클라이언트는 메모리에 보관한다.
- 리프레시 토큰: JWT가 아닌 불투명 난수 32바이트. DB에는 SHA-256 hex만 저장한다. HttpOnly 쿠키(`munit_refresh_token`, path `/api/auth`)로 전달.
- **회전 + 재사용 탐지**: 리프레시 1회당 기존 토큰을 `used_at` 처리하고 같은 `family_id`로 새 행을 발급한다. 이미 사용된 토큰이 다시 오면 탈취로 보고 family 전체를 폐기한다(전 기기 로그아웃).
- 클라이언트는 리프레시를 **동시에 두 번 호출하면 안 된다.** 두 번째가 재사용으로 판정된다. 프론트의 `apiFetch`는 single-flight로 묶어 처리한다.

### CSRF

세션을 쓰지 않아 Spring Security CSRF 필터는 껐다. 리프레시 쿠키는 `SameSite=Strict` + `path=/api/auth`로 범위를 좁혀 막는다. 프론트와 API가 다른 출처가 되면 `SameSite=None`이 필요해지고 이 방어가 사라지므로, 그 시점에 double-submit 토큰 등 별도 대응이 필요하다. 개발 중에는 Vite 프록시로 동일 출처를 유지한다.

## API

| 메서드 | 경로 | 인증 |
|---|---|---|
| POST | `/api/auth/signup` | - |
| POST | `/api/auth/login` | - |
| POST | `/api/auth/refresh` | 쿠키 |
| POST | `/api/auth/logout` | 쿠키 |
| GET·PATCH | `/api/users/me` | 필요 |
| GET·POST | `/api/categories` | 필요 |
| PATCH·DELETE | `/api/categories/{id}` | 필요 |
| PATCH | `/api/categories/reorder` | 필요 |
| GET·POST | `/api/payment-methods` | 필요 |
| PATCH·DELETE | `/api/payment-methods/{id}` | 필요 |

## 미구현 / 알려진 제약

- 만료 리프레시 토큰 정리 배치 없음.
- soft delete된 거래의 S3 객체 정리 배치 없음.
- presign 후 커밋되지 않은 임시 객체(`tmp/` 프리픽스) 정리는 S3 Lifecycle 규칙에 의존. 규칙 미설정.
- 마스코트 이름 비속어 필터: `munit.mascot.blocked-words` 훅만 있고 **목록이 비어 있다.** 실질적으로 필터가 없는 상태.
- 카테고리 "유형별 최소 1개" 검증은 read-then-write라 동시 삭제 요청에서 0개가 될 수 있다. `SELECT ... FOR UPDATE` 또는 사용자 단위 직렬화 필요.
- 삭제된 결제수단을 참조하는 고정 규칙은 중지하지 않는다. 스케줄러 구현 시 `payment_method_id`를 null로 두고 생성해야 한다.
- 통계·기록·첨부 API 미착수. 테스트는 스키마 제약과 인증 흐름까지만 덮는다.

## 관련 문서

- `docs/decisions-munit-phase1.md` — Phase 1 설계 결정 9건과 구현 반영 체크리스트
