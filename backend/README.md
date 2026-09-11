# munit-api

머닛(Munit) 백엔드. Spring Boot 4.1 / Java 21 / PostgreSQL 16 / Flyway.

## 사전 준비

| 항목 | 버전 | 비고 |
|---|---|---|
| JDK | 21 | Gradle toolchain 으로 고정 |
| PostgreSQL | 16 | 로컬 실행용. 테스트는 별도 임베디드 PG 사용 |
| Gradle | 불필요 | `./gradlew` 래퍼(9.7.1) 사용 |

## 로컬 실행

1. PostgreSQL 에 DB·계정 생성

```sql
CREATE USER munit WITH PASSWORD 'munit';
CREATE DATABASE munit OWNER munit;
```

2. 환경변수 설정

| 변수 | 기본값 | 설명 |
|---|---|---|
| `JWT_SECRET` | **없음(필수)** | HS256 대칭키. 32바이트 이상 |
| `DB_URL` | `jdbc:postgresql://localhost:5432/munit` | |
| `DB_USERNAME` | `munit` | |
| `DB_PASSWORD` | `munit` (local 프로파일) | 운영은 필수 |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | 프론트 개발 서버 |

`JWT_SECRET` 은 기본값을 두지 않았다. 저장소에 시크릿 형태의 문자열을 남기지 않기 위함이다.
로컬용 키 생성:

```bash
openssl rand -base64 48
```

3. 실행

```bash
./gradlew bootRun
```

애플리케이션에는 기본 프로파일이 없다. 배포 환경에서 프로파일 지정을 빠뜨렸을 때
개발용 설정(Secure 쿠키 해제 등)이 켜지는 것을 막기 위해서다.
`bootRun` 태스크가 `local` 프로파일을 넣어주므로 로컬 실행은 그대로 하면 되고,
JAR 로 직접 띄울 때는 `--spring.profiles.active` 를 명시해야 한다.

기동 시 Flyway 가 `V1__init.sql` ~ `V3__refresh_tokens.sql` 을 적용한다.
`spring.jpa.hibernate.ddl-auto` 는 `validate` 로 고정한다. Hibernate 가 스키마를 만들게 두면
partial index, CHECK 제약, GENERATED 컬럼이 전부 사라진다.

## 테스트

```bash
./gradlew test
```

이 PC 에는 Docker 가 없어 Testcontainers 대신
[zonky embedded-postgres](https://github.com/zonkyio/embedded-postgres) 로 실제 PostgreSQL 16
바이너리를 JVM 당 한 번 띄운다. 스키마가 partial index·GENERATED 컬럼 등 PG 전용 기능에
의존하므로 H2 로 대체할 수 없다. 최초 실행 시 PG 바이너리를 내려받느라 시간이 걸린다.

Docker 를 쓸 수 있는 환경(CI 등)으로 옮길 때는 `EmbeddedPostgresHolder` 를
Testcontainers `PostgreSQLContainer` 로 교체하면 나머지 테스트 코드는 그대로 쓸 수 있다.

## 인증 방식

| 토큰 | 형식 | 수명 | 전달 |
|---|---|---|---|
| 액세스 토큰 | JWT(HS256), `sub` = userId | 30분 | `Authorization: Bearer` 헤더 |
| 리프레시 토큰 | 난수 32바이트(base64url), DB 에는 SHA-256 hex 만 저장 | 14일 | `HttpOnly` 쿠키(`munit_rt`, path `/api/auth`) |

- 로그인 1회 = `family_id` 1개. 리프레시할 때마다 기존 행에 `used_at` 을 찍고 같은 family 로 새 행을 발급한다(`parent_id` 로 체인 연결).
- **재사용 탐지**: 이미 쓴 토큰이 다시 들어오면 탈취로 보고 해당 family 전체를 `revoked_at` 처리한다(전 기기 로그아웃).
- 액세스 토큰은 프론트에서 **메모리에만** 보관한다. `localStorage` 는 XSS 시 그대로 탈취된다.

### 엔드포인트

| 메서드 | 경로 | 인증 | 설명 |
|---|---|---|---|
| POST | `/api/auth/signup` | 불필요 | 가입. 기본 카테고리 16건·결제수단 3건을 함께 생성 |
| POST | `/api/auth/login` | 불필요 | 로그인 |
| POST | `/api/auth/refresh` | 쿠키 | 토큰 회전 |
| POST | `/api/auth/logout` | 쿠키 | family 폐기 + 쿠키 만료 |
| GET | `/api/auth/me` | 액세스 토큰 | 내 정보 |

## 알려진 미구현

| 항목 | 상태 |
|---|---|
| `refresh_tokens.client_ip` | 컬럼은 있으나 JPA 매핑에서 제외. PostgreSQL `INET` 타입이라 별도 매핑 필요 |
| 만료 토큰 정리 배치 | 미구현. `RefreshTokenRepository.deleteExpiredBefore` 만 준비됨 |
| 카테고리·결제수단·거래·고정거래 API | 미구현(Phase 1 잔여) |
| S3 첨부 업로드 | 미구현. 업로드 방식 미결정 |
