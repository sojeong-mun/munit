# 머닛 (Munit) — 내 소비 연구소

소비 기록·통계에 AI 분석·예측과 예산·챌린지를 결합한 개인 가계부 서비스.

## 저장소 구조

```
munit/
├── docs/          기획 산출물 (PRD, 화면 설계서, 컬러 시스템, DB 스키마 설계)
│   └── db/        데이터 모델·스키마 설계 근거
├── backend/       Spring Boot 3.5 / Java 21 / PostgreSQL 16  → backend/README.md
└── frontend/      Vite + React 19 / TypeScript          → frontend/README.md
```

## 브랜치

`main` 하나만 유지한다. 2026-09-14에 `dev`·`backend`·`design-system`·`prototype`을
정리했다 — 모두 main에 병합돼 있었고 각자 다른 시점에 멈춰 있어 어디서 따야 하는지가
매번 모호했다.

작업은 `main`에서 단기 브랜치를 따서 PR로 되돌린다.

```bash
git switch -c <타입>/<작업명> main
```

PR을 열면 `.github/workflows/ci.yml`이 백엔드 테스트와 프론트 타입 검사·테스트·빌드를
돌린다. 두 체크가 통과해야 머지한다.

## 문서

| 문서 | 내용 |
|---|---|
| [PRD](docs/prd/prd-munit-20260910.md) | 제품 요구사항, Phase 1~3 범위 |
| [DB 스키마 설계](docs/db/db-schema-munit-phase1.md) | Phase 1 데이터 모델과 설계 근거 |
| [Phase 1 통합 계획](docs/plan-munit-phase1-integrated-20260912.md) | 설계 결정 10건, 디자인 시스템 ①·② 구현 기록, 후속 계획 ③~⑤ |
| [컬러 시스템](docs/design-system/munit-color-system.md) | 브랜드 색 원본, 그래픽 언어 |
| [로고 시스템](docs/design-system/munit-logo-system.md) | 로고 픽셀 규격, 베벨·섀도 공식 |
| [디자인 시스템](docs/design-system/munit-design-system.md) | 색·타이포 토큰, 컴포넌트 계약, 접근성 기준 |
| `docs/spec/spec-munit-*.md` | 화면 설계서 8종 |

## Phase 1 진행

- [x] 데이터 모델·스키마 설계 및 마이그레이션 (V1~V4)
- [x] 인증(가입/로그인/토큰 회전/로그아웃) — Spring Security + JWT
- [x] 카테고리·결제수단 CRUD
- [x] 지출/수입 기록 CRUD (단건 CRUD + 기간·유형·분류 필터 커서 목록)
- [ ] 고정 지출/수입 규칙 + 자동 생성 스케줄러
- [ ] 사진·메모 첨부 (S3)
- [ ] 통계 (일/주/월, 카테고리·결제수단 집계)
- [ ] 기간 대비 증감
