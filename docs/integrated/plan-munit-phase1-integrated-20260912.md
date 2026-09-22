# Munit Phase 1 — 설계 결정·디자인 시스템 통합 계획

> 통합일: 2026-09-12
> 범위: 제품·백엔드 결정 10건, 디자인 시스템 계획 ①·②, 후속 계획 ③~⑤ 인계 사항.
> 테스트·구현 완료 상태는 원문 기록이다. 이번 문서 통합에서 앱 검증을 재실행하지 않았다.

| 영역                                 | 바로가기                                          |
| ------------------------------------ | ------------------------------------------------- |
| 통합 기준·충돌 처리                  | [1. 문서 적용 기준](#integration)                 |
| 완료 기록·실제 API                   | [2. 디자인 시스템 현재 상태](#design-status)      |
| 중복 제거한 공통 규칙                | [3. 디자인 시스템 공통 제약](#shared-constraints) |
| 5단계 로드맵·미해소 항목             | [4. 후속 작업](#follow-ups)                       |
| 제품·백엔드 정책·체크리스트          | [5. Phase 1 설계 결정](#phase1-decisions)         |
| 토큰 파일 구조·2개 태스크·예제       | [6. 계획 ① 구현 절차 기록](#tokens-history)       |
| 프리미티브 파일 구조·6개 태스크·예제 | [7. 계획 ② 구현 절차 기록](#primitives-history)   |

<a id="integration"></a>

## 1. 문서 적용 기준

세 문서는 같은 Phase 1 작업에 쓰이지만 책임이 다르다. 설계 결정은 제품·데이터·API 정책이고, 계획 ①·②는 화면 구현을 위한 공통 UI 기반이다. 한 문서에서 관리하되 정책 확정과 구현 완료를 구분한다.

- 이 문서가 세 원문을 대체한다. 기존 파일 경로는 해당 영역으로 연결하는 안내 문서로 유지한다.
- 공통 제약과 로드맵을 한곳에 모았다. 결정 근거·대안·수치·API 경로·체크리스트를 보존했다.
- §6·§7은 원래 구현 절차와 예제 기록이다. 코드 블록·명령·Step 체크 상태를 보존했으며 실제 구현과 다를 수 있다. 현행 사용 계약은 [UI README](../frontend/src/components/ui/README.md), 토큰·브랜드 규격은 [디자인 시스템 스펙](design-system/munit-design-system.md)을 확인한다.
- 원문의 에이전트 호출·설치·커밋·브라우저 조작 지시는 당시 실행 절차다. 이번 요청은 문서 통합이며 그 절차를 실행하거나 앱을 변경하는 요청으로 해석하지 않는다. 반복된 에이전트용 머리말은 제외했다.
- 예제 밖의 후속 단계 번호와 문서 경로는 현재 기준으로 정리했다. 코드 블록 안의 과거 경로·커밋 문구는 원문 그대로다.

### 통합 시 정리한 차이

| 항목                     | 원문 차이                                                                  | 통합 기준                                                                                           |
| ------------------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 후속 단계                | 계획 ①은 3분할, 계획 ②는 5분할                                             | 최신 계획 ②의 5단계 채택. `graphics.css`는 ④, `global.css` 해체는 ⑤                                 |
| 계획 ① 상태              | Step은 미체크, 계획 ②는 `be76168..90ab0f0` 완료 기록                       | 구현 완료 기록과 잔여 검증 분리. 과거 Step을 임의로 완료 체크하지 않음                              |
| MonaS R2                 | 계획 ①은 실측을 완료 조건에 포함, 계획 ②는 잔여 실측 인계                  | 스펙의 1차 실측은 부분 해소. Slow 3G의 `block`/`swap` 비교는 미해소                                 |
| 예제와 실제 API          | 라벨·ARIA 병합·날짜·금액 처리가 구현 중 보완됨                             | §2 실행 기록과 UI README 우선. §6·§7 예제를 현행 코드에 덮어쓰지 않음                               |
| 테스트 수                | 과거 기대값 95개·약 100개와 최종 기록 237개                                | 기록상 `95 + 8 = 103`, 이후 `103 + 134 = 237`. 현재 재실행 결과로 단정하지 않음                     |
| 결정 수·컬럼 수          | 머리말은 9건, 표는 #1~#10. “세 컬럼” 설명과 4개 행 불일치                  | 최초 9건 + 추가 #10 = 10건. 타입 변경 대상은 4개 컬럼으로 정정                                      |
| 고정 규칙 기본 필터 (#6) | 요약은 “활성만”, API는 `includeEnded=false`, 본문은 활성·비활성·종료 3상태 | **불확실**: 비활성 규칙의 기본 목록 포함 여부. 값과 양쪽 문구를 보존하고 구현 전 확인 항목으로 남김 |
| 고정 규칙 배지 (#6)      | `is_active = FALSE`와 종료일 경과 조건이 동시 성립 가능                    | **불확실**: “중지됨”/“종료됨” 우선순위. 새 정책을 임의로 추가하지 않음                              |
| 참조 경로                | 원문은 `docs/` 직하, 현재 파일은 하위 폴더                                 | 본문 링크를 `docs/design-system/`, `docs/prd/`, `docs/spec/`로 정리                                 |

### 관련 기준 문서

| 문서                                                            | 역할                                                       |
| --------------------------------------------------------------- | ---------------------------------------------------------- |
| [제품 요구사항](prd/prd-munit-20260910.md)                      | Phase 1~3 범위                                             |
| [DB 스키마](db/db-schema-munit-phase1.md)                       | 데이터 모델·마이그레이션 근거                              |
| [디자인 시스템](design-system/munit-design-system.md)           | §3~7 토큰·서체, §8 컴포넌트, §9 접근성, §12~13 검증·리스크 |
| [색상 시스템](design-system/munit-color-system.md)              | 팔레트·대비 기준                                           |
| [로고 시스템](design-system/munit-logo-system.md)               | 픽셀·베벨·하드 섀도·서체 기준                              |
| [프리미티브 사용 계약](../frontend/src/components/ui/README.md) | 공개 API·제약·검증 경계                                    |

<a id="design-status"></a>

## 2. 디자인 시스템 현재 상태

### 구현 구조·상태

- 계획 ①: `palette.css`(테마별 원시 값) → `tokens.css`(테마 무관 역할 토큰). `fonts.css`·`reset.css`·`index.css`로 서체·기본 스타일을 연결하고 리터럴 HEX를 읽는 대비 테스트로 규격을 검증한다.
- 레거시 전환: `tokens.css` 경로가 기존 파일과 같으므로 `--color-background`, `--color-border`, `--color-primary`, `--color-text`, `--font-sans`, `--font-mono` 6개를 `global.css`로 이관하는 절차를 포함한다. 화면 교체와 `global.css` 제거는 ⑤다.
- 계획 ②: 공개 컴포넌트 12종 + 내부 `Field` 1종. 네이티브 요소·속성·ref를 유지하고 `Field` 기반 폼 6종의 라벨·힌트·오류 연결을 공통화한다. 공개 폼은 `AmountInput`·`Switch`·`RadioGroup`을 포함해 8종이다.

| 구분             | 기록상 상태                             | 남은 확인                                                        |
| ---------------- | --------------------------------------- | ---------------------------------------------------------------- |
| 계획 ①           | 계획 ②가 `be76168..90ab0f0` 완료로 기록 | 원래 Step 상태는 이력 보존. MonaS R2 잔여 실측은 별도            |
| 계획 ②           | 2026-09-12 Task 1~6 완료 기록           | 금액 중간 편집 커서·브라우저 검증·화면 연결은 ⑤                  |
| 제품·백엔드 결정 | #1~#10 정책 확정 기록                   | 구현 체크리스트의 현재 완료 여부는 이번 통합에서 재검증하지 않음 |

### 실행 결과 — 2026-09-12

원문에 기록된 Task 1~6 실행 결과다. §7의 단계별 코드는 원래 계획이며 실제 API와 사용 조건은 [UI README](../frontend/src/components/ui/README.md)를 따른다.

| 태스크              | 결과                                                                |
| ------------------- | ------------------------------------------------------------------- |
| 1. 공통 기반        | `cx`·`Labelled`·axe 헬퍼, 토큰 참조 검사 보완. 커밋 `38e31a3`       |
| 2. 액션             | Button·IconButton·Fab, 이름 타입 검사, 최소 너비·안전한 포커스 색상 |
| 3. 공통 폼          | Field·Input·Textarea, 외부 설명 병합과 오류 우선순위                |
| 4. 금액             | Amount·AmountInput, 음수 잔액·ref·44px 입력 타깃                    |
| 5. 선택             | Select·Switch·RadioGroup, 행 클릭·전체 비활성화·외부 폼 제출        |
| 6. 파일·날짜·진입점 | FileInput·DateTimeField·배럴, 공개 폼 이름 계약 테스트              |

계획 예제에서 보완한 사항:

- 공개 폼 8종 모두 상위 설계 원칙의 `Labelled` 유니온 적용. `label: string`만 받던 예제와 이름 중복 허용을 교정했다. 음성 이름 누락·중복은 영구 `*.typecheck.tsx` 검사로 고정했다.
- Vitest `globals: false`에서는 자동 DOM 정리가 등록되지 않아 `afterEach(cleanup)`을 명시했다.
- 호출부의 `aria-describedby`·`aria-invalid` 보존, Amount·RadioGroup의 ref·네이티브 속성 전달을 보완했다.
- 버튼 최소 너비, 금액 input 최소 높이, 스위치 행 클릭·이름/설명 분리·글꼴 확대 시 썸 크기를 교정했다.
- DateTimeField는 초·밀리초·100년 미만 연도를 보존하며 잘못된 날짜·DST 누락 시각을 거부한다. DST 중복 시각 편집에서는 기존 UTC 오프셋을 유지한다.
- Task 2~6은 공통 이름 계약과 검증을 함께 반영하기 위해 한 커밋으로 묶는다. Task 1은 기존 커밋을 유지한다.

원문 검증 기록: 최종 전체 테스트 15개 파일·237개 통과(기존 기반 103개 + 추가 134개). 전체 타입 검사·프로덕션 빌드 통과. CSS Modules 7개의 토큰 참조 누락·레거시 색상·금지 색상 표현 없음. 태스크별 리뷰에서 나온 터치 영역·스위치 확대·DST 경고 모두 수정 및 재검토 완료.

남은 범위: 중간 금액 편집 커서 위치, 실제 브라우저 키보드·확대·터치 치수·5개 테마 시각 검증, 쇼케이스·기존 화면 마이그레이션은 계획 ⑤에서 처리한다. 여백·밀도·반경의 최종 시각값은 기존 보류 결정을 유지한다. 별도 브랜드·설정 작업은 이 변경에 포함하지 않는다.

Task 2~6의 최종 커밋 해시는 원문에 없어 보충하지 않는다. 위 “한 커밋으로 묶는다”는 당시 기록이며 이번 통합에서 커밋을 실행하지 않았다.

<a id="shared-constraints"></a>

## 3. 디자인 시스템 공통 제약

계획 ①·②의 중복 제약을 합쳤다. 제품·백엔드 작업까지 적용 범위를 확대하지 않는다.

### 의존성·구현 범위

- 런타임 의존성을 추가하지 않는다. Tailwind·CSS-in-JS·Storybook·dialog 폴리필을 도입하지 않는다.
- 계획 ①은 테스트 도구를 `devDependencies`에 추가하는 단계였고, ②는 설치된 `react`·`react-dom`·`lucide-react`와 테스트 도구를 사용한다.
- 원문 실행 환경은 Node `v20.10.0`. 현재 `frontend/package.json`의 고정값은 `vitest: "4.0.0"`, `jsdom: "25.0.1"`, `@testing-library/react: "16.3.3"`, `@testing-library/user-event: "14.6.7"`, `@testing-library/jest-dom: "6.9.1"`, `axe-core: "4.13.0"`이다. 원문의 설치 출발점과 확정 버전을 구분한다.
- Vite 6·React 19·TypeScript 5.6·CSS Modules 구성을 전제로 한다. `--force`·`--legacy-peer-deps`나 Vite 다운그레이드로 환경 충돌을 숨기지 않는다. 원문 계획 ②는 테스트 도구 버전 변경·의존성 설치를 범위에서 제외한다.
- 원래 구현 브랜치는 `design-system`으로 기록돼 있다. 이번 문서 통합에 브랜치 전환·생성·커밋을 요구하는 지시가 아니다.
- 계획 ②는 `global.css`·`palette.css`·`tokens.css`의 시각값을 유지한다. 예외는 `tokens.css` 대비 주석 정정, `tokens.test.ts`의 `var()` 폴백 검사 확장이다.

### 색·서체·시각 토큰

- `color-mix()`를 쓰지 않는다. 팔레트·파생 색은 리터럴 HEX, 컴포넌트 색은 역할 토큰(`var(--surface)` 등)으로 표현한다. 컴포넌트 CSS에 HEX 리터럴을 쓰지 않는다.
- `filter: blur()`를 쓰지 않는다. 컴포넌트 그림자는 `var(--shadow-hard-*)`, 토큰의 허용 형태는 `Npx Npx 0 var(--border)`이며 blur radius는 `0`이다.
- 원색 `--brand-1/2/3` 위에 텍스트를 올리지 않는다. 컴포넌트는 `--brand-*`를 직접 참조하지 않고 면에 `--interactive`, 글자에 `--content-on-fill`을 쓴다. 텍스트·아이콘·채워진 면의 팔레트 연결은 `-strong` 계열이다.
- 픽셀 서체는 금액·라벨형 그래픽에만 쓰고 `--text-pixel-*`(정수 px)를 적용한다. 본문·폼 라벨·힌트·오류는 `--text-body-*`(rem)를 쓴다.
- 원문의 서체 배포 제약을 유지한다: MonaS를 서브셋하지 않고 `frontend/public/fonts/LICENSE/`를 삭제·이동하지 않는다. 원문 근거는 OFL의 Reserved Font Name 및 웹 서빙 시 라이선스 동봉 조건이다.
- T1(여백 리듬·정보 밀도)·T2(반경 채택값)·T4(홈 요약 카드 시각 위계)는 보류다. 원문의 “T1·T2·T4 = 여백·밀도·반경” 축약은 스펙의 실제 항목명으로 정리했다.
- 패딩은 `--space-*`, 반경은 `--radius-md`, 보더는 `--bevel-width`를 참조한다. 잠정값은 `--space-4` 패딩·`--radius-md` 8px·2px 보더다. 여백 리듬에 리터럴 px를 쓰지 않는다.
- 원문은 `Switch` 트랙 44×24·썸 16, `Fab` 52×52를 형태·터치 규격으로 구분한다. 실제 확대 대응 등 사용 조건은 UI README·브라우저 검증을 따른다.

### 접근성·검증·문안

- 색 단독으로 상태를 전달하지 않는다. `Amount`의 지출/수입 부호·텍스트 병기는 끌 수 없다. 원문 근거는 두 색의 상호 대비 `1.12`, 적록색약 시뮬레이션 후 `1.86`이다.
- 터치 타깃 44×44 이상. `Button size="sm"`의 36px은 리스트 인라인 액션용이며 호출부가 주변 여백으로 터치 영역을 확보한다.
- `reduced-motion`은 필수. CSS 애니메이션·트랜지션은 `reset.css`에서 전역 대응하고 향후 JS 애니메이션은 별도 분기한다. 원문은 반복 점멸 위험을 대응 근거로 둔다.
- Vitest의 `css: false` 환경에서 CSS 클래스명을 단정하지 않는다. ARIA·DOM 구조·동작으로 검증하고 실제 색·치수·브라우저 동작은 별도 확인한다.
- 테스트의 `new URL('상대경로', import.meta.url)` 리터럴 패턴은 Vite 변환을 피하도록 `import.meta.url`을 변수로 전달한다. `node:fs` 의존 `frontend/src/test/contrast.ts`는 앱 코드에서 import하지 않는다.
- 한국어 UI 문안은 “불러오지 못했어요”, “다시 시도” 등 기존 톤을 유지한다. 코드 주석은 한국어로, 코드만으로 드러나지 않는 맥락·복잡한 로직·임시 TODO에 한정한다. 원문의 `CLAUDE.md` 참조는 현재 제공된 `AGENTS.md` 정책으로 정리했다.

<a id="follow-ups"></a>

## 4. 후속 작업

### 통합 로드맵

계획 ②의 5분할이 계획 ① 말미의 3분할을 대체한다. ③~⑤는 이 문서에 상세 구현 계획이 없는 후속 범위다.

| 단계                    | 범위                                                                                                                                     | 의존·완료 기준                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| ① 토큰                  | palette·tokens·reset·fonts·index + 대비 회귀 테스트                                                                                      | 구현 완료 기록. 잔여 서체 실측은 아래 목록                                           |
| ② 액션·금액·폼          | `cx`·`Labelled`·axe / Button·IconButton·Fab / Amount·AmountInput / Field·Input·Textarea·Select·Switch·RadioGroup·FileInput·DateTimeField | Task 1~6 완료 기록. 기록 작성 화면을 조립할 최소 집합                                |
| ③ 조합·오버레이·상태    | Chip·SegmentedControl·Tabs / Card·Badge·ListItem / Overlay·BottomSheet·Modal / Skeleton·EmptyState·ErrorRetry                            | **완료(2026-09-14)**. 12종 구현·테스트 86건. 계획서: `plan-munit-design-system-3-composites-20260914.md` |
| ④ 브랜드 그래픽·차트    | graphics.css / LabTag·DataTag·StatusDot·DotPattern·PixelDecor·GlitchNumber / ~~ChartTheme~~                                              | 장식 CSS. **ChartTheme·recharts 연동은 폐기(2026-09-21)** — A1 차트를 DOM/SVG 로 직접 그리고 `recharts` 의존성을 제거했다(분석 설계서 §11 #5) |
| ⑤ 쇼케이스·마이그레이션 | `/styleguide`(DEV 가드 + lazy), `global.css` 해체, 기존 5개 화면 교체, 스펙 §12 검증                                                     | **완료(2026-09-15)**. `global.css` 해체·화면 교체는 2026-09-14, `/styleguide` 와 5테마 실브라우저 검증은 2026-09-15 |

### 완료 기록과 잔여 항목

- [x] 기록상 계획 ② Task 1에서 `var(--x, fallback)` 검사 보완, `tokens.css` 지출/수입 대비 주석 `1.14` → `1.12` 정정.
- [x] 기록상 계획 ② 라벨 타입·외부 ARIA·ref·터치 영역·Switch 확대·DST 보완과 테스트·타입 검사·빌드 완료.
- [ ] R2 잔여: Slow 3G에서 `font-display: block`/`swap`의 금액 비표시 구간·레이아웃 흔들림 비교. 스펙 §13 R2는 2026-09-11 글리프·12/24/36px 1차 실측만 부분 해소로 기록.
- [ ] R2 일정 정합성: 스펙은 “계획 ② Amount 도입 전”, 후속 계획은 “④ 전”으로 기록. 미실측 상태를 유지하며 스펙의 시점 표기도 갱신 필요.
- [ ] T1·T2·T4: 레퍼런스 확보 후 시각값 확정. 토큰 변경 시 스펙·대비·타이포 검증도 갱신.
- [x] 계획 ③ `Badge`: `tone` + `direction`에 따른 ▲▼·텍스트 자동 병기. 제품 결정 #8의 기준 합계 0 시 숨김과 “지난달 같은 기간 대비” 문구는 화면에서 연결. **연결할 화면이 정해졌다(2026-09-14)** — [spec-munit-분석-20260914.md](spec/spec-munit-분석-20260914.md) §4-9·10, §6, §7-2. **구현 완료(2026-09-14)** — `direction` 이 ▲▼ 와 텍스트를 자동 병기한다. 기준 합계 0 시 숨김은 A1 화면의 책임으로 남겼다.
- [ ] 계획 ⑤ 금액 입력: 중간 자릿수 편집 커서 위치 보존 검토.
- [x] 계획 ⑤ 쇼케이스: **완료(2026-09-15, `b2606f6`)**. `/styleguide` 가 `@/components/ui` 25종을 7개 절(토큰·액션·금액·폼·조합·오버레이·상태)로 전개한다. `import.meta.env.DEV` 가드 + `lazy` 로 등록해 운영 번들에서 죽은 코드로 빠지며, 빌드 산출물에 쇼케이스 문자열이 JS·CSS 모두 0 건인 것을 grep 으로 확인했다. **`ProtectedRoute` 바깥에 둔 것이 핵심이다** — 아래 검증이 백엔드 없이 되게 하려는 것이 이 화면의 존재 이유다.
- [x] 계획 ⑤ 실제 브라우저: **완료(2026-09-15)**. 2026-09-14 에는 `global.css` 제거 후 로그인 화면의 포커스 링·테마 전환만 확인했고, 인증이 필요한 화면은 로컬에 PostgreSQL 이 없어 미확인이었다. `/styleguide` 를 인증 밖에 두면서 프리미티브 25종에 대해서는 백엔드 없이 확인이 가능해졌다.
  - 컨트롤 높이 실측: `Button` 36/44/52 · `IconButton` 44·36 · `Fab` 52 · `Chip` 44/40 · `Input`·`Select`·`Tabs` 44.
  - 5개 테마 대비: 렌더된 실제 색으로 계산해 최저 5.11:1 — 전부 AA 통과. 포커스 링은 5개 테마 모두 2px·오프셋 2px, 표면 대비 5.32~5.85.
  - 리플로: 400px·320px 에서 가로 스크롤 없음, 넘치는 요소 0.
  - 키보드: 포커스 가능 68개 중 크기 0 인 것 없음, 양수 `tabindex` 0, `Tabs` 로빙 `tabindex` 정상(3개 중 1개만 탭 순서).
  - 오버레이: 600px 모달 / 599px 시트, `#root` `inert`, Esc 닫힘·포커스 복귀·스크롤 복구, `dismissOnScrim={false}` 는 스크림 클릭을 무시하고 Esc 로만 닫힌다.
- [ ] 계획 ⑤ 남은 확인 — **사람이 창을 직접 끌어야 한다.** 폭을 바꾸는 *중*의 `ResponsiveSheet` 전환은 자동화로 확인하지 못했다. 뷰포트 에뮬레이션이 `resize`·matchMedia `change` 이벤트를 하나도 발화하지 않는다(리스너를 직접 달아 확인). `useMediaQuery` 자체는 정상이며 초기 마운트 기준으로 599px→시트·600px→모달을 확인했다.
- [x] 계획 ⑤ `SegmentedControl` 높이 합성 방식: **해소(2026-09-15)**. 이것만 `그룹 보더 1px×2 + 세그먼트 42px` 로 44px 을 만들어, `devicePixelRatio` 1.75 화면에서 1px 보더가 0.571px 로 내림 스냅되며 실제 높이가 43.1px(dense 39.1px)이 됐다. R1 필터 줄에서 `Chip`(44px)과 나란히 서면 1px 낮았다.
  - 고친 방식: 위아래 선을 **그룹이 아니라 세그먼트가** 그리게 옮겼다. 그룹은 `border-inline` 만 남기고, 세그먼트가 `border-block` 을 갖고 높이를 44px(dense 40px)로 직접 잡는다. `box-sizing: border-box` 전역 적용이라 세그먼트 높이가 자기 보더를 포함하므로, **보더가 몇 px 로 스냅되든 그룹 높이는 44px 로 고정된다.**
  - 확인: 계산값으로 그룹 상·하 보더 `0px` / 좌·우 `1px`, 세그먼트 상·하 `1px`, 첫 칸 좌 `0px`, 둘째 칸 좌 `1px` — 프레임 4면 유지. 실측 높이는 그룹·세그먼트 모두 44.00px(dense 40.00px)로 `Chip`·`Input`·`Tabs` 와 일치. 눌린 칸 채움과 둥근 모서리도 육안 확인.
  - **재현 환경 주의:** 확인 시점의 `devicePixelRatio` 가 1 이라 고배율 스냅 자체를 다시 재현하지는 못했다. 구조상 그룹에 상하 보더가 없어 DPR 과 무관하다는 근거로 판단했다. 고배율 화면에서 한 번 더 보면 확실하다.
- [x] 계획 ⑤ 레거시 제거: **완료(2026-09-14)**. `global.css` 삭제, `reset.css` 가 `body` 의 `font-size`·`line-height` 를 되살렸다. 로그인·설정·카테고리·결제수단·고정 거래의 로딩·에러·빈 상태를 `Skeleton`·`ErrorRetry`·`EmptyState` 로 교체. 5개 화면 스크린샷 비교는 미실시(위 항목과 같은 이유).
- [x] 계획 ⑤ `.tabbar`: **해소(2026-09-14)**. 하단 탭바가 헤더 문서 탭으로 교체되며 `.tabbar` 자체가 사라졌다.
- [x] 계획 ⑤ `BottomTabBar`: **해소(2026-09-14)**. `AppHeader` 가 `className={({ isActive }) => cx(...)}` 형태를 쓴다.
- [x] 제품 결정 #6: **확정(2026-09-14)**. 기본 목록은 **활성 + 중지**, 종료는 `includeEnded=true` 로만. 배지 우선순위는 **종료 > 중지 > 활성** — 기간이 끝난 규칙은 다시 켜도 생성되지 않아 '중지됨'이라 적으면 켜면 되살아난다고 읽힌다. 근거와 화면 처리는 M1 설계서 §7-4.
- [ ] §5의 구현 체크리스트·기존 설계서 갱신 목록은 실제 구현 근거를 확인한 뒤 완료 처리.

### 제품 결정과 프리미티브의 연결

| 제품 결정                            | UI 기반                  | 화면·서버가 맡는 부분                                                                       |
| ------------------------------------ | ------------------------ | ------------------------------------------------------------------------------------------- |
| #2 미래 날짜 허용, #8 미래 통계 제외 | `DateTimeField`          | 미래 입력 제한을 임의로 추가하지 않음. 로컬 입력·API 시간 처리와 통계 제외를 각각 연결·검증 |
| #3~#5 삭제·최소 개수·상한            | Button·Select·RadioGroup | 비활성 사유, 삭제 항목 표기·피커 제외, 서버 권한·동시성·상한 검사                           |
| #6 고정 규칙 상태                    | Switch, 후속 `Badge`     | 활성·중지·종료, `includeEnded` 필터. 기본 목록·상태 우선순위는 미확정                       |
| #8 기간 대비                         | Amount, 후속 `Badge`     | 같은 기간 비교, 기준 합계 0 시 배지 숨김, 기간 보조 문구                                    |
| #9 S3 첨부                           | `FileInput`              | 리사이즈·압축·미리보기·삭제·업로드·서버 검증. 파일 선택 컴포넌트에 업로드 정책을 넣지 않음  |

<a id="phase1-decisions"></a>

## 5. Phase 1 설계 결정

출처: `decisions-munit-phase1.md`. 원문 최종 갱신: 2026-09-11. 대상: 기록·사진/메모·통계·기간 대비. 최초 미결정 9건과 추가 #10이 확정된 기록이다. 아래 체크리스트는 원문 상태를 보존하며 현재 구현 완료 여부는 이번 통합에서 재검증하지 않았다.

**#6 해석 주의:** 아래 “기본 필터 활성만”과 `includeEnded=false`는 원문 표현이다. 비활성 규칙 포함 여부와 종료·중지 동시 충족 시 배지 우선순위는 [충돌 처리 표](#integration)의 불확실 항목을 따른다.

### 1. 확정 목록 요약

| #   | 항목                           | 결정                                                | 확정일     | 반영 위치                     |
| --- | ------------------------------ | --------------------------------------------------- | ---------- | ----------------------------- |
| 1   | 리프레시 토큰 운용             | DB 저장 + 회전(rotation) + 재사용 탐지              | 2026-09-10 | `V3__refresh_tokens.sql`      |
| 2   | 미래 날짜 입력                 | 허용(제약 없음)                                     | 2026-09-10 | 스키마 변경 없음              |
| 3   | 사용 중 카테고리·결제수단 삭제 | (b) 삭제 허용 + 과거 내역 유지                      | 2026-09-10 | 서비스 레이어                 |
| 4   | 기본 카테고리 삭제             | 허용 + 유형별 최소 1개 강제                         | 2026-09-11 | 서비스 레이어                 |
| 5   | 카테고리·결제수단 개수 상한    | 카테고리 유형별 50 / 결제수단 20                    | 2026-09-11 | 서비스 레이어                 |
| 6   | 종료된 고정 규칙 노출          | "종료됨" 배지로 노출, 기본 필터는 활성만            | 2026-09-11 | API 파라미터 + 프론트         |
| 7   | 집계 쿼리 구현                 | 혼용 — 내역 동적 필터 QueryDSL / 통계 집계 네이티브 | 2026-09-11 | 빌드 설정 + Repository        |
| 8   | 미래 거래의 통계 포함          | 통계·기간대비 제외 / 내역 전체 노출                 | 2026-09-11 | 집계 쿼리                     |
| 9   | S3 업로드 방식                 | 사전 서명 URL 직접 업로드                           | 2026-09-11 | 업로드 API                    |
| 10  | CHAR·INET 컬럼 타입            | VARCHAR로 정렬                                      | 2026-09-11 | `V4__align_types_for_jpa.sql` |

#### (#10) 타입 정렬 — 스캐폴딩 중 발생한 추가 결정

`ddl-auto: validate`는 Hibernate가 기대하는 JDBC 타입과 실제 컬럼 타입을 비교한다. Java `String`은 `varchar`로 기대되므로 `bpchar`(CHAR) 컬럼에서 검증이 실패한다. `inet`은 Hibernate 기본 매핑이 없어 `String` 바인딩 시 PostgreSQL이 타입 불일치로 거부한다.

네 컬럼 모두 CHAR의 blank padding·inet의 네트워크 연산이 필요 없어 `VARCHAR`로 정렬했다. CHECK 제약(색상 정규식, 해시 형식)과 UNIQUE 인덱스는 그대로 유지되며 재검증 완료.

| 컬럼                        | 변경 전    | 변경 후       |
| --------------------------- | ---------- | ------------- |
| `categories.color`          | `CHAR(7)`  | `VARCHAR(7)`  |
| `category_templates.color`  | `CHAR(7)`  | `VARCHAR(7)`  |
| `refresh_tokens.token_hash` | `CHAR(64)` | `VARCHAR(64)` |
| `refresh_tokens.client_ip`  | `INET`     | `VARCHAR(45)` |

대안(채택 안 함): `@JdbcTypeCode(SqlTypes.CHAR)`·`SqlTypes.INET` 매핑 유지. 동작 여부가 Hibernate 버전에 의존해 검증 비용이 더 크다.

---

### 2. 신규 확정 상세 (4~9)

#### 2-1. (#4) 기본 카테고리 삭제 — 허용, 단 유형별 최소 1개

**근거**: `is_default`는 템플릿에서 복사된 **사용자 소유 행**이다. 시스템 공용 행이 아니므로 전면 삭제 차단은 데이터 소유 구조와 맞지 않는다. 다만 카테고리 관리 설계서가 빈 상태를 "발생하지 않음(기본 카테고리가 항상 최소 1개 이상 존재)"으로 전제하고 있고, 기록 작성에서 카테고리는 필수값이라 0개가 되면 기록 자체가 불가능해진다.

**규칙**

| 지점             | 처리                                                                         |
| ---------------- | ---------------------------------------------------------------------------- |
| 삭제 요청        | 같은 `user_id` + 같은 `type`의 활성 카테고리(`deleted_at IS NULL`) 수를 센다 |
| 남은 수가 1      | 삭제 차단, 400 + `"카테고리는 유형별로 최소 1개가 필요해요"`                 |
| 남은 수가 2 이상 | `is_default` 여부와 무관하게 삭제 허용                                       |
| 카운트 기준      | 지출/수입 **각각 독립**으로 계산                                             |

~~**동시성 주의**~~ → **해소(2026-09-22)**. 삭제 전 `CategoryRepository.lockActiveByUserIdAndType`(`SELECT ... FOR UPDATE`)로 그 유형의 활성 행을 잠근다. 실제 스레드 두 개로 마지막 2개를 동시에 지우는 통합 테스트(`CategoryDeleteConcurrencyTest`)로 확인 — 잠금을 빼면 재현되고 있으면 하나만 통과하는 것을 실측했다.

**UI 연동**: 마지막 1개 항목은 삭제 버튼을 비활성화하고 사유를 툴팁·보조 텍스트로 노출(요청을 보내고 400을 받는 것보다 낫다).

---

#### 2-2. (#5) 개수 상한 — 카테고리 유형별 50 / 결제수단 20

**근거**: 상한이 없으면 (1) 기록 작성 카테고리 피커 그리드가 스크롤 지옥이 되고, (2) 대량 생성 요청을 막을 방어선이 없다.

**규칙**

| 대상     | 상한                    | 카운트 범위                 |
| -------- | ----------------------- | --------------------------- |
| 카테고리 | 유형(지출/수입)별 각 50 | `deleted_at IS NULL`인 행만 |
| 결제수단 | 20                      | `deleted_at IS NULL`인 행만 |

- 위반 시 400 + `"카테고리는 최대 50개까지 만들 수 있어요"`.
- **DB 제약이 아닌 서비스 레이어 검증**으로 둔다. 상한 조정 시 마이그레이션이 필요 없고, soft delete된 행을 카운트에서 빼는 조건을 DB 제약으로 표현하기 까다롭다.
- 상한값은 `application.yml`의 `munit.limits.category-per-type: 50`, `munit.limits.payment-method: 20`으로 외부화한다.
- **프론트**: 상한 도달 시 추가 버튼 비활성 + 잔여 개수 안내. 화면 설계서의 "최대 개수 제한 미결정" 항목을 이 값으로 갱신할 것.

---

#### 2-3. (#6) 종료된 고정 규칙 — "종료됨" 배지로 계속 노출

**근거**: 자동 숨김하면 사용자가 "왜 자동 기록이 멈췄는지" 추적할 수 없다. 고정 거래 관리 화면의 목적이 규칙 관리이므로 종료 사실 자체가 정보다.

**규칙**

- 종료 판정: `end_date IS NOT NULL AND end_date < 오늘(KST)`. 별도 컬럼을 추가하지 않고 계산으로 판별한다.
- `is_active = FALSE`(사용자가 끈 상태)와 **종료(기간 만료)는 다른 상태**다. 배지도 구분한다.

| 상태   | 조건                                | 배지     |
| ------ | ----------------------------------- | -------- |
| 활성   | `is_active = TRUE` && 종료일 미도래 | 없음     |
| 비활성 | `is_active = FALSE`                 | "중지됨" |
| 종료   | `end_date < 오늘`                   | "종료됨" |

- API: `GET /api/recurring-rules?type=&includeEnded=false` — **기본값 `false`**. 종료 규칙은 토글로 포함한다.
- 정렬: 활성 → 비활성 → 종료 순, 각 그룹 내에서는 다음 발생일 오름차순.
- 종료 규칙은 "다음 발생일" 대신 종료일을 표시한다(다음 발생일 계산이 무의미).
- **스케줄러**: 종료일이 지난 규칙은 조회 대상에서 제외. `ix_recurring_rules_scheduler` 조건에 종료일 비교가 포함되는지 확인 필요.

---

#### 2-4. (#7) 집계 쿼리 — QueryDSL + 네이티브 혼용

**분담**

| 대상                             | 구현                           | 이유                                                                                                                         |
| -------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| 내역 리스트 조회                 | QueryDSL                       | 기간·유형·카테고리 다중 선택·커서를 조합한 동적 WHERE. 특히 `categoryIds IN (...)`의 선택적 적용이 문자열 조립 없이 깔끔하다 |
| 통계 breakdown / trend / compare | 네이티브 쿼리 + DTO projection | `date_trunc`, KST 범위 변환, `GROUP BY` + 조인 집계. QueryDSL로 표현하면 오히려 장황해진다                                   |
| 단순 CRUD                        | Spring Data JPA 메서드         | —                                                                                                                            |

**대가(인지 필요)**

- Gradle에 annotation processor 설정 추가 필요. Q클래스 생성 경로가 IDE·CI에서 모두 잡히는지 확인해야 한다(흔한 빌드 실패 지점).
- Q클래스는 `.gitignore` 대상. 빌드 산출물이므로 커밋하지 않는다.

**네이티브 쿼리 작성 규칙(고정)**

- `occurred_at`은 `TIMESTAMPTZ`다. **WHERE절에 `AT TIME ZONE`을 쓰지 않는다** — 인덱스가 죽는다. KST 기간을 애플리케이션에서 UTC 범위(`>= from AND < to`)로 변환해 바인딩한다.
- 그룹핑 키로 KST 날짜가 필요한 경우(일/주/월 추이)에만 SELECT 절에서 `date_trunc('day', occurred_at AT TIME ZONE 'Asia/Seoul')`을 쓴다. SELECT 절 변환은 WHERE로 이미 좁혀진 행에만 적용되므로 인덱스에 영향이 없다.
- 모든 쿼리에 `user_id = :userId AND deleted_at IS NULL`을 포함한다. 빠뜨리면 삭제 데이터가 통계에 섞이고, 인덱스가 전부 partial이라 인덱스도 타지 못한다.

**대안(채택 안 함)**: 전부 네이티브 + `(:type IS NULL OR type = :type)` 패턴. 개인 프로젝트 규모면 동작은 하지만, 다중 카테고리 `IN` 절의 동적 처리와 커서 페이지네이션 조합에서 가독성이 급격히 나빠져 제외했다.

---

#### 2-5. (#8) 미래 거래 — 통계 제외 / 내역 노출

#2(미래 날짜 허용)의 부작용을 차단하는 결정이다.

| 영역                              | 처리                                                        |
| --------------------------------- | ----------------------------------------------------------- |
| 홈 요약 (`/api/stats/summary`)    | `occurred_at <= now()` 적용. 예정 건 제외                   |
| 통계 breakdown / trend            | 동일하게 제외                                               |
| 기간 대비 (`/api/stats/compare`)  | 동일하게 제외                                               |
| 내역 리스트 (`/api/transactions`) | **전체 노출**. `occurred_at DESC` 정렬이라 미래 건이 최상단 |

**근거**: "이번 달 얼마 썼나"는 실제 발생한 지출을 묻는 질문이다. 예정 건이 섞이면 홈 요약이 과대 표시되고 사용자가 수치를 신뢰하지 않게 된다. 반대로 내역은 "내가 입력한 기록의 목록"이므로 감추면 입력한 것이 사라진 것처럼 보인다.

**함께 확정 — 진행 중 기간의 대비 기준 (PRD 5-1 (4) 열린 이슈)**

진행 중인 기간은 **이전 기간의 같은 지점까지**와 비교한다.

- 예: 오늘이 9월 11일이면 `9/1~9/11` vs `8/1~8/11`. 8월 전체와 비교하면 월초에는 항상 ▼로 나와 증감 정보가 무의미해진다.
- 주간: 이번 주 월~오늘 vs 지난주 월~같은 요일.
- 일간: 오늘 vs 어제(같은 시각까지 자르지 않고 전일 전체. 하루 단위는 시각 절단이 오히려 부자연스럽다).
- **종료된 과거 기간끼리 비교할 때는 절단하지 않는다**(8월 vs 7월은 각 월 전체).
- 기준 기간 합계가 0이면 증감률을 계산하지 않고 배지를 숨긴다(홈 설계서 8번과 동일).

**프론트 표기**: 진행 중 기간임을 알 수 있게 "지난달 같은 기간 대비" 같은 보조 문구를 배지 옆에 노출한다. 문구 없이 숫자만 보이면 사용자가 전체 기간 대비로 오해한다.

---

#### 2-6. (#9) S3 업로드 — 사전 서명 URL 직접 업로드

기록 작성 설계서 8번에 이미 명시된 방식을 PRD 열린 이슈에서도 확정 처리한다.

**흐름**

1. `POST /api/attachments/presign` — 사진별 개별 요청. 서버가 `storage_key`(`u/{userId}/tx/tmp/{uuid}.jpg`)와 사전 서명 PUT URL을 발급.
2. 클라이언트가 리사이즈·압축 후 S3에 직접 PUT.
3. `POST /api/transactions` 요청 본문에 `storageKeys` 배열을 실어 커밋. 서버가 `attachments` 행을 생성하며 키를 `u/{userId}/tx/{txId}/...`로 확정한다.

**서버 검증(사전 서명 URL 사용 시 필수)**

- presign 응답의 `Content-Type`·`Content-Length` 상한(10MB)을 서명 조건에 포함한다. 포함하지 않으면 클라이언트가 임의 크기·타입 파일을 올릴 수 있다.
- 커밋 시 `storage_key`의 `{userId}` 세그먼트가 토큰의 user_id와 일치하는지 검증한다. 타 사용자 경로 주입 차단.
- 장당 3장 상한은 커밋 시점에도 재검증한다(프론트 비활성만으로는 불충분).

**미구현 인지 — 고아 객체**

- presign만 받고 커밋되지 않은 객체는 S3에 남는다. `tmp/` 프리픽스에 S3 Lifecycle 규칙(예: 1일 후 삭제)을 걸어 처리한다. Phase 1 필수는 아니나 방치 시 비용이 샌다.
- soft delete된 거래의 첨부도 S3에서 지워지지 않는다. 정리 배치 별도 필요(기존 문서 3-8과 동일 이슈).

---

### 3. 구현 반영 체크리스트

착수 시 이 목록을 각 단계 완료 조건으로 쓴다.

**서비스 레이어**

- [ ] 카테고리 삭제: 유형별 잔여 1개 차단 (#4)
- [ ] 카테고리 삭제: 참조 중인 `recurring_rules` 동일 트랜잭션 내 `is_active = FALSE` 전환 (#3 회귀 위험)
- [ ] 카테고리/결제수단 생성: 개수 상한 검증 (#5)
- [ ] 피커 조회: `deleted_at IS NULL` 필터, 삭제된 id 제출 시 400 (#3)
- [ ] 조회 응답: 삭제된 카테고리·결제수단은 원래 이름 + `deleted: true` (#3)

**집계·조회**

- [ ] 통계 3종 API에 `occurred_at <= now()` 적용 (#8)
- [ ] 진행 중 기간 대비는 이전 기간 동일 지점까지로 절단 (#8)
- [ ] 통계 breakdown에서 삭제된 카테고리도 개별 항목 유지 (#3)
- [ ] 네이티브 쿼리 WHERE절에 `AT TIME ZONE` 미사용 (#7)

**고정 거래**

- [ ] `includeEnded` 파라미터, 기본 `false` (#6)
- [ ] 활성/중지/종료 3상태 구분 (#6)
- [ ] 스케줄러: 종료일 경과 규칙 제외 (#6)
- [ ] 스케줄러: 카테고리가 삭제 상태면 생성 스킵 + 로그 (#3)

**첨부**

- [ ] presign 서명 조건에 Content-Type·10MB 상한 포함 (#9)
- [ ] 커밋 시 `storage_key`의 userId 세그먼트 검증 (#9)
- [ ] 커밋 시 3장 상한 재검증 (#9)
- [ ] `tmp/` 프리픽스 S3 Lifecycle 규칙 (#9, 인프라)

**인증**

- [ ] 리프레시 토큰 회전 + 재사용 탐지 시 family 전체 revoke (#1)
- [ ] 액세스 토큰 메모리 보관, 리프레시는 HttpOnly+Secure+SameSite=Strict 쿠키 (#1)
- [ ] 만료 토큰 정리 배치 (#1, 미구현)

---

### 4. 갱신 필요한 기존 문서

원문이 갱신 필요 대상으로 기록한 목록이다. 각 문서의 정책 반영 완료 여부는 이번 통합에서 판정하지 않았다. #6 문구는 §1의 불확실 항목을 확정한 뒤 정리한다.

| 문서                                                                            | 갱신 지점                                                                                          |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [prd-munit-20260910.md](prd/prd-munit-20260910.md)                              | ~~10장 열린 이슈 4건을 확정으로 이동~~ → **2026-09-14 v0.3 에서 미래 날짜 확정 이관 완료.** 기간 대비 기준·S3 업로드·QueryDSL 3건은 남아 있다 |
| [spec-munit-카테고리관리-20260910.md](spec/spec-munit-카테고리관리-20260910.md) | 10·11장: 기본 카테고리 삭제(허용+최소 1개), 사용 중 삭제(b), 최대 50개                             |
| [spec-munit-결제수단관리-20260910.md](spec/spec-munit-결제수단관리-20260910.md) | 10·11장: 사용 중 삭제(b), 최대 20개                                                                |
| [spec-munit-고정거래관리-20260910.md](spec/spec-munit-고정거래관리-20260910.md) | 10·11장: 종료 규칙 "종료됨" 배지 노출, 기본 필터 활성만                                            |
| ~~[spec-munit-통계-20260910.md](spec/spec-munit-통계-20260910.md)~~             | **해소(2026-09-14).** 문서를 폐지하고 [spec-munit-분석-20260914.md](spec/spec-munit-분석-20260914.md) 로 대체했다. 미래 거래 제외·진행 중 기간 대비 기준은 새 문서 §7-2·§8 에 들어갔다 |
| ~~[spec-munit-홈-20260910.md](spec/spec-munit-홈-20260910.md)~~                 | **해소(2026-09-14).** 기간 대비 배지 자체가 R1 에서 A1 으로 넘어갔다. 보조 문구는 [spec-munit-분석-20260914.md](spec/spec-munit-분석-20260914.md) §7-2 가 **생략 불가**로 못박았다 |

<a id="tokens-history"></a>

## 6. 계획 ① 구현 절차 기록 — 토큰 레이어

출처: `plan-munit-design-system-1-tokens-20260911.md`.

**이력 보존 영역:** 파일 구조·인터페이스·Step·코드·명령·원래 완료 조건을 보존했다. `[ ]`는 원문 상태이며 현재 미구현이라는 판정이 아니다. 예제 밖의 후속 단계는 5단계 로드맵으로 정리했다. 코드 블록 안의 과거 경로·커밋 문구·기대값은 현재 실행 지침이 아니며 실제 구현에 덮어쓰지 않는다.

- [Task 1: 테스트 인프라 + 팔레트 레이어](#tokens-task-1)
- [Task 2: 역할 토큰 + 리셋 + 서체 배선](#tokens-task-2)

### File Structure

| 파일                                           | 책임                                                                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `frontend/vite.config.ts` _(수정)_             | Vitest `test` 블록 추가                                                                                                              |
| `frontend/package.json` _(수정)_               | 테스트 devDependencies·스크립트                                                                                                      |
| `frontend/tsconfig.json` _(확인만)_            | `include: ["src"]` 이라 테스트 파일이 이미 타입 검사 대상이다. 수정 불필요                                                           |
| `frontend/src/test/setup.ts` _(신규)_          | jest-dom 등록, jsdom 미구현 API 스텁                                                                                                 |
| `frontend/src/test/contrast.ts` _(신규)_       | WCAG 대비 계산 + CSS 커스텀 프로퍼티 파서. **앱 코드에서 import 금지** (`node:fs` 의존)                                              |
| `frontend/src/styles/palette.css` _(신규)_     | Layer 1. `[data-theme]` 5블록의 원시 값                                                                                              |
| `frontend/src/styles/palette.test.ts` _(신규)_ | 팔레트 대비·토큰 집합 일치·명도 불변식                                                                                               |
| `frontend/src/styles/tokens.css` _(내용 교체)_ | Layer 2. 역할 토큰 + 타이포·간격·반경·고도·모션·z·레이아웃. **기존 `--color-*` 체계를 덮어쓰므로 먼저 `global.css`로 이관해야 한다** |
| `frontend/src/styles/global.css` _(수정)_      | 레거시 `--color-*`·`--font-sans/mono` 6종을 흡수. 계획 ⑤에서 파일 전체 제거                                                          |
| `frontend/src/styles/tokens.test.ts` _(신규)_  | 데이터·상태·차트 색 대비, 역할 토큰 전수 존재                                                                                        |
| `frontend/src/styles/reset.css` _(신규)_       | 박스사이징·마진·포커스 링·`visually-hidden`                                                                                          |
| `frontend/src/styles/fonts.css` _(신규)_       | `@font-face` 4종                                                                                                                     |
| `frontend/src/styles/index.css` _(신규)_       | 위 파일을 순서대로 `@import`                                                                                                         |
| `frontend/index.html` _(수정)_                 | Pretendard Regular preload                                                                                                           |
| `frontend/src/main.tsx` _(수정)_               | `index.css` import 배선                                                                                                              |

`graphics.css`는 브랜드 그래픽 컴포넌트와 함께 쓰이므로 계획 ④에서 만든다. 지금 만들면 쓰는 곳이 없다.

---

<a id="tokens-task-1"></a>

### Task 1: 테스트 인프라 + 팔레트 레이어

**Files:**

- Modify: `frontend/package.json`
- Modify: `frontend/vite.config.ts`
- Create: `frontend/src/test/setup.ts`
- Create: `frontend/src/test/contrast.ts`
- Create: `frontend/src/styles/palette.css`
- Test: `frontend/src/styles/palette.test.ts`

**Interfaces:**

- Consumes: 없음 (첫 태스크)
- Produces:
  - `contrast.ts`: `parseHex(hex: string): Rgb`, `relativeLuminance(hex: string): number`, `contrastRatio(a: string, b: string): number`, `readThemeBlocks(cssPath: string): Record<string, Record<string, string>>`, `readRootBlock(cssPath: string): Record<string, string>`, `readRootVarNames(cssPath: string): string[]`
  - `palette.css`: `[data-theme]` 5블록. 블록당 토큰 25개 — `--brand-{1,2,3}`, `--brand-{1,2,3}-strong`, `--brand-{1,2,3}-hl`, `--brand-{1,2,3}-shade`, `--base`, `--ink`, `--line`, `--raised`, `--sunken`, `--tint`, `--muted`, `--subtle`, `--hover`, `--press`, `--logo-{1,2,3}`
  - npm 스크립트 `test`, `test:watch`

---

- [ ] **Step 1: 테스트 의존성 설치**

**버전을 정확히 고정한다.** 이 환경의 Node는 `v20.10.0`이고, 레지스트리 최신인 `vitest@5` / `jsdom@30`은 Node `>=22.12`를 요구해 워커가 `ERR_REQUIRE_ESM`으로 기동조차 못 한다(실행 중 확인됨). Node를 올리는 것은 이 저장소 밖의 시스템 전역 변경이라 이 계획의 범위가 아니다.

Node 20의 `engines` 요구와 Vite 6의 peer 요구를 **동시에** 만족하는 조합을 찾아 설치한다. `vitest@4` + `jsdom@25`가 출발점이다.

```bash
cd frontend && npm i -D --save-exact vitest@4 jsdom@25 @testing-library/react @testing-library/user-event @testing-library/jest-dom axe-core
```

`^` 대신 `--save-exact`를 쓰는 이유: Node 20에 묶여 있어 캐럿을 두면 다음 `npm i`가 다시 엔진 미달 버전을 끌어온다.

`--force`·`--legacy-peer-deps`를 쓰지 않는다. peer 충돌을 숨기면 런타임에 더 비싼 실패가 된다.

설치 후 세 가지를 확인한다. 하나라도 실패하면 멈추고 보고한다.

```bash
cd frontend && npm ls --depth=0 && npx vitest --version
```

기대: unmet peer·invalid 없음, 버전 정상 출력. 세 번째 확인은 Step 7에서 한다 — RED 실패가 환경 오류가 아니라 `palette.css` 부재로 인한 `ENOENT`여야 한다.

임의로 Vite를 다운그레이드하지 않는다 — 앱 빌드 설정을 테스트 도구 때문에 되돌리는 것은 이 태스크의 권한 밖이다.

- [ ] **Step 2: npm 스크립트 추가**

`frontend/package.json`의 `scripts`에 두 줄을 더한다. 기존 `dev`·`build`·`preview`·`typecheck`는 그대로 둔다.

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 3: Vitest 설정 추가**

`frontend/vite.config.ts`를 수정한다. `defineConfig`의 import 출처가 `vite` → `vitest/config`로 바뀐다. 기존 주석·`resolve.alias`·`server.proxy`는 건드리지 않는다.

```ts
import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// 리프레시 쿠키가 SameSite=Strict라 크로스 사이트 요청에는 실리지 않는다.
// 개발 중에도 동일 출처를 유지하려고 /api를 백엔드로 프록시한다.
export default defineConfig({
  plugins: [react()],
  resolve: {
    // tsconfig의 paths는 타입 검사에만 적용된다. 번들러 해석은 여기서 따로 맞춰야 한다
    // (이 파일은 Vite 설정 로더가 별도 경로로 읽어 애셋 URL 치환을 타지 않는다.
    //  테스트 파일에서는 같은 관용구가 오작동하므로 그쪽은 변수 경유로 쓴다)
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: false,
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    restoreMocks: true,
    // CSS를 처리하지 않는다. 클래스명이 빌드와 달라지므로 테스트는 ARIA·DOM으로만 검증한다
    css: false,
  },
});
```

- [ ] **Step 4: 테스트 셋업 파일 작성**

`frontend/src/test/setup.ts`를 만든다.

```ts
import "@testing-library/jest-dom/vitest";

// jsdom은 matchMedia를 구현하지 않는다. reduced-motion 분기를 타는 컴포넌트가 있어 스텁이 필요하다
window.matchMedia = (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList;

// jsdom의 showModal/close는 미구현이거나 호출 시 예외를 던진다.
// Overlay 계열 테스트가 여기에 의존하므로 결과가 일정하도록 항상 덮어쓴다
if (window.HTMLDialogElement) {
  window.HTMLDialogElement.prototype.showModal = function showModal(
    this: HTMLDialogElement,
  ) {
    this.open = true;
  };
  window.HTMLDialogElement.prototype.show = function show(
    this: HTMLDialogElement,
  ) {
    this.open = true;
  };
  window.HTMLDialogElement.prototype.close = function close(
    this: HTMLDialogElement,
    returnValue?: string,
  ) {
    this.open = false;
    if (returnValue !== undefined) {
      this.returnValue = returnValue;
    }
    this.dispatchEvent(new Event("close"));
  };
}
```

- [ ] **Step 5: 대비 계산·CSS 파서 유틸 작성**

`frontend/src/test/contrast.ts`를 만든다. `node:fs`를 쓰므로 **앱 코드에서 import하면 브라우저 빌드가 깨진다.** 테스트에서만 쓴다.

```ts
import { readFileSync } from "node:fs";

export type Rgb = [number, number, number];

export function parseHex(hex: string): Rgb {
  const body = hex.trim().replace("#", "");
  if (!/^[0-9A-Fa-f]{6}$/.test(body)) {
    throw new Error(`6자리 HEX가 아니다: ${hex}`);
  }
  return [0, 2, 4].map((i) => parseInt(body.slice(i, i + 2), 16)) as Rgb;
}

export function relativeLuminance(hex: string): number {
  const linear = parseHex(hex)
    .map((channel) => channel / 255)
    .map((channel) =>
      channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastRatio(a: string, b: string): number {
  const [high, low] = [relativeLuminance(a), relativeLuminance(b)].sort(
    (x, y) => y - x,
  );
  return (high + 0.05) / (low + 0.05);
}

const HEX_DECLARATION = /(--[a-z0-9-]+)\s*:\s*(#[0-9A-Fa-f]{6})/g;

function collectHexVars(body: string): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [, name, value] of body.matchAll(HEX_DECLARATION)) {
    vars[name] = value.toUpperCase();
  }
  return vars;
}

/** `[data-theme='x'] { ... }` 블록들을 { 테마: { 토큰: HEX } } 로 읽는다 */
export function readThemeBlocks(
  cssPath: string,
): Record<string, Record<string, string>> {
  const css = readFileSync(cssPath, "utf8");
  const blocks: Record<string, Record<string, string>> = {};
  for (const [, theme, body] of css.matchAll(
    /\[data-theme='([a-z]+)'\][^{]*\{([^}]*)\}/g,
  )) {
    blocks[theme] = collectHexVars(body);
  }
  return blocks;
}

/** `:root { ... }` 블록의 리터럴 HEX 선언만 읽는다. var() 참조는 무시된다 */
export function readRootBlock(cssPath: string): Record<string, string> {
  const css = readFileSync(cssPath, "utf8");
  const merged: Record<string, string> = {};
  for (const [, body] of css.matchAll(/(?:^|\n)\s*:root\s*\{([^}]*)\}/g)) {
    Object.assign(merged, collectHexVars(body));
  }
  return merged;
}

/** `:root { ... }` 블록에 선언된 모든 커스텀 프로퍼티 이름 (var() 참조 포함) */
export function readRootVarNames(cssPath: string): string[] {
  const css = readFileSync(cssPath, "utf8");
  const names: string[] = [];
  for (const [, body] of css.matchAll(/(?:^|\n)\s*:root\s*\{([^}]*)\}/g)) {
    for (const [, name] of body.matchAll(/(--[a-z0-9-]+)\s*:/g)) {
      names.push(name);
    }
  }
  return names;
}
```

- [ ] **Step 6: 실패하는 팔레트 테스트 작성**

`frontend/src/styles/palette.test.ts`를 만든다.

```ts
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import {
  contrastRatio,
  relativeLuminance,
  readThemeBlocks,
} from "@/test/contrast";

// Vite 는 `new URL('상대경로', import.meta.url)` 리터럴 패턴을 소스 변환 단계에서
// 정적 애셋 URL 로 치환한다. 테스트 파일도 같은 파이프라인을 타므로 그대로 쓰면
// dev 서버 오리진(http://localhost/...)으로 해석돼 fileURLToPath 가 던진다.
// import.meta.url 을 변수에 담아 그 패턴 매칭을 피한다
const testFileUrl = import.meta.url;
const PALETTE_PATH = fileURLToPath(new URL("./palette.css", testFileUrl));
const THEMES = ["original", "sunny", "celadon", "sky", "berry"] as const;

/** 본문 텍스트 기준 (WCAG AA) */
const AA_TEXT = 4.5;
/** 비텍스트 경계 기준 (WCAG 1.4.11) */
const AA_NON_TEXT = 3;

const REQUIRED_TOKENS = [
  "--brand-1",
  "--brand-1-strong",
  "--brand-1-hl",
  "--brand-1-shade",
  "--brand-2",
  "--brand-2-strong",
  "--brand-2-hl",
  "--brand-2-shade",
  "--brand-3",
  "--brand-3-strong",
  "--brand-3-hl",
  "--brand-3-shade",
  "--base",
  "--ink",
  "--line",
  "--raised",
  "--sunken",
  "--tint",
  "--muted",
  "--subtle",
  "--hover",
  "--press",
  "--logo-1",
  "--logo-2",
  "--logo-3",
];

const palette = readThemeBlocks(PALETTE_PATH);

describe("palette.css 구조", () => {
  it("5개 테마 블록이 모두 있다", () => {
    expect(Object.keys(palette).sort()).toEqual([...THEMES].sort());
  });

  it.each(THEMES)("%s 테마가 필수 토큰을 모두 선언한다", (theme) => {
    const missing = REQUIRED_TOKENS.filter(
      (token) => !(token in palette[theme]),
    );
    expect(missing).toEqual([]);
  });

  it("모든 테마가 동일한 토큰 집합을 선언한다", () => {
    const [first, ...rest] = THEMES.map((theme) =>
      Object.keys(palette[theme]).sort(),
    );
    for (const other of rest) {
      expect(other).toEqual(first);
    }
  });
});

describe("palette.css 대비 — 본문 텍스트 (AA 4.5:1)", () => {
  it.each(THEMES)("%s: --ink 가 --base 위에서 읽힌다", (theme) => {
    const { ink, base } = {
      ink: palette[theme]["--ink"],
      base: palette[theme]["--base"],
    };
    expect(contrastRatio(ink, base)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(THEMES)("%s: --muted 가 --base 위에서 읽힌다", (theme) => {
    expect(
      contrastRatio(palette[theme]["--muted"], palette[theme]["--base"]),
    ).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(THEMES)("%s: --muted 가 --raised 위에서도 읽힌다", (theme) => {
    expect(
      contrastRatio(palette[theme]["--muted"], palette[theme]["--raised"]),
    ).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(THEMES)("%s: brand -strong 3종이 --base 위에서 읽힌다", (theme) => {
    for (const token of [
      "--brand-1-strong",
      "--brand-2-strong",
      "--brand-3-strong",
    ]) {
      expect(
        contrastRatio(palette[theme][token], palette[theme]["--base"]),
      ).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });
});

describe("palette.css 대비 — 채워진 면 위 글자", () => {
  // 스펙 §6-1 규칙 1. 원색이 아니라 -strong 을 면으로 쓰고 --base(크림) 글자를 얹는다
  it.each(THEMES)(
    "%s: --base 글자가 --brand-1-strong 면 위에서 읽힌다",
    (theme) => {
      expect(
        contrastRatio(
          palette[theme]["--base"],
          palette[theme]["--brand-1-strong"],
        ),
      ).toBeGreaterThanOrEqual(AA_TEXT);
    },
  );

  it.each(THEMES)(
    "%s: --base 글자가 --hover / --press 면 위에서도 읽힌다",
    (theme) => {
      for (const token of ["--hover", "--press"]) {
        expect(
          contrastRatio(palette[theme]["--base"], palette[theme][token]),
        ).toBeGreaterThanOrEqual(AA_TEXT);
      }
    },
  );
});

describe("palette.css 대비 — 경계 (비텍스트 3:1)", () => {
  it.each(THEMES)("%s: --line 이 --base 와 구분된다", (theme) => {
    expect(
      contrastRatio(palette[theme]["--line"], palette[theme]["--base"]),
    ).toBeGreaterThanOrEqual(AA_NON_TEXT);
  });
});

describe("palette.css 명도 불변식", () => {
  // 값이 바뀌거나 뒤바뀐 경우를 잡는다. -strong 은 항상 원색보다 어둡다
  it.each(THEMES)("%s: 원색이 -strong 보다 밝다", (theme) => {
    for (const index of [1, 2, 3]) {
      const base = relativeLuminance(palette[theme][`--brand-${index}`]);
      const strong = relativeLuminance(
        palette[theme][`--brand-${index}-strong`],
      );
      expect(base).toBeGreaterThanOrEqual(strong);
    }
  });

  it.each(THEMES)("%s: -hl > 원색 > -shade 순으로 어두워진다", (theme) => {
    for (const index of [1, 2, 3]) {
      const highlight = relativeLuminance(
        palette[theme][`--brand-${index}-hl`],
      );
      const base = relativeLuminance(palette[theme][`--brand-${index}`]);
      const shade = relativeLuminance(palette[theme][`--brand-${index}-shade`]);
      expect(highlight).toBeGreaterThan(base);
      expect(base).toBeGreaterThan(shade);
    }
  });

  it.each(THEMES)(
    "%s: --raised > --base > --sunken 순으로 어두워진다",
    (theme) => {
      const raised = relativeLuminance(palette[theme]["--raised"]);
      const base = relativeLuminance(palette[theme]["--base"]);
      const sunken = relativeLuminance(palette[theme]["--sunken"]);
      expect(raised).toBeGreaterThan(base);
      expect(base).toBeGreaterThan(sunken);
    },
  );

  it.each(THEMES)("%s: --press 가 --hover 보다 어둡다", (theme) => {
    expect(relativeLuminance(palette[theme]["--press"])).toBeLessThan(
      relativeLuminance(palette[theme]["--hover"]),
    );
  });
});
```

- [ ] **Step 7: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/styles/palette.test.ts
```

기대: `palette.css` 파일이 없어 `readThemeBlocks`의 `readFileSync`가 `ENOENT`로 던지며 전체 스위트 실패.

**실패의 종류를 반드시 확인한다.** `ENOENT`가 아닌 오류 — 특히 `ERR_REQUIRE_ESM`이나 워커 기동 실패 — 는 RED가 아니라 환경이 깨진 것이다. 그 경우 Step 8로 넘어가지 말고 Step 1의 버전 조합으로 돌아간다. 파일이 없어서 실패한 것과 러너가 못 뜨는 것을 구분하지 않으면 TDD의 RED가 아무것도 증명하지 못한다.

- [ ] **Step 8: palette.css 작성**

`frontend/src/styles/palette.css`를 만든다. 값은 스펙 §5-2 그대로다. 임의로 바꾸지 않는다 — 바꾸면 Step 6의 팔레트 테스트가 잡는다.

`:root`에 `original`을 함께 얹는 이유: 로그인 화면은 `AppLayout` 밖이라 `data-theme` 속성이 붙지 않으므로 기본 테마가 적용될 곳이 필요하다.

```css
/* Layer 1 — 원시 팔레트. 색 변경은 이 파일만 고친다.
   -hl = base + 38% white, -shade = base − 18% (munit-logo-system.md §3-2)
   -strong = base 에 16% 감광을 배경 대비 4.5:1 달성까지 반복 (munit-design-system.md §5-1)
   --logo-* 는 로고 전용 대비 보정값이라 --brand-* 와 다르다 (munit-logo-system.md §6) */

:root,
[data-theme="original"] {
  --brand-1: #d95845;
  --brand-1-strong: #993e31;
  --brand-1-hl: #e7978c;
  --brand-1-shade: #b24839;
  --brand-2: #e5b34c;
  --brand-2-strong: #725926;
  --brand-2-hl: #efd090;
  --brand-2-shade: #bc933e;
  --brand-3: #7f9255;
  --brand-3-strong: #5a673c;
  --brand-3-hl: #b0bb96;
  --brand-3-shade: #687846;

  --base: #f5eddf;
  --ink: #24211d;
  --line: #3c3730;
  --raised: #f9f4ec;
  --sunken: #e8e1d3;
  --tint: #f1d8c9;
  --muted: #5f5a53;
  --subtle: #bab4a9;
  --hover: #8b3b2f;
  --press: #7d372c;

  --logo-1: #d95845;
  --logo-2: #c09640;
  --logo-3: #7f9255;
}

[data-theme="sunny"] {
  --brand-1: #e5b83f;
  --brand-1-strong: #725c1f;
  --brand-1-hl: #efd388;
  --brand-1-shade: #bc9734;
  --brand-2: #e87545;
  --brand-2-strong: #a45331;
  --brand-2-hl: #f1a98c;
  --brand-2-shade: #be6039;
  --brand-3: #5f784d;
  --brand-3-strong: #506541;
  --brand-3-hl: #9cab91;
  --brand-3-shade: #4e623f;

  --base: #fff2d2;
  --ink: #29251e;
  --line: #3e3729;
  --raised: #fff7e4;
  --sunken: #f2e6c7;
  --tint: #fbeabd;
  --muted: #655e50;
  --subtle: #c3b9a0;
  --hover: #69551f;
  --press: #604f1f;

  --logo-1: #c09b35;
  --logo-2: #e87545;
  --logo-3: #5f784d;
}

[data-theme="celadon"] {
  --brand-1: #78a978;
  --brand-1-strong: #476447;
  --brand-1-hl: #abcaab;
  --brand-1-shade: #628b62;
  --brand-2: #a34c67;
  --brand-2-strong: #a34c67;
  --brand-2-hl: #c690a1;
  --brand-2-shade: #863e54;
  --brand-3: #d3a74a;
  --brand-3-strong: #7d632c;
  --brand-3-hl: #e4c88f;
  --brand-3-shade: #ad893d;

  --base: #eef0df;
  --ink: #29302a;
  --line: #37402f;
  --raised: #f5f6ec;
  --sunken: #e2e4d4;
  --tint: #dde6d1;
  --muted: #60665d;
  --subtle: #b7baac;
  --hover: #435e44;
  --press: #405840;

  --logo-1: #78a978;
  --logo-2: #a34c67;
  --logo-3: #b18c3e;
}

[data-theme="sky"] {
  --brand-1: #69add0;
  --brand-1-strong: #3e677b;
  --brand-1-hl: #a2cce2;
  --brand-1-shade: #568eab;
  --brand-2: #d85b49;
  --brand-2-strong: #984034;
  --brand-2-hl: #e7998e;
  --brand-2-shade: #b14b3c;
  --brand-3: #d1a94a;
  --brand-3-strong: #7c642c;
  --brand-3-hl: #e2ca8f;
  --brand-3-shade: #ab8b3d;

  --base: #eef0e8;
  --ink: #262827;
  --line: #2f3a3e;
  --raised: #f5f6f1;
  --sunken: #e2e4dc;
  --tint: #dbe7e5;
  --muted: #5e605d;
  --subtle: #b6b8b2;
  --hover: #3b5f71;
  --press: #385867;

  --logo-1: #5891af;
  --logo-2: #d85b49;
  --logo-3: #b08e3e;
}

[data-theme="berry"] {
  --brand-1: #b94769;
  --brand-1-strong: #9b3c58;
  --brand-1-hl: #d48da2;
  --brand-1-shade: #983a56;
  --brand-2: #c69bca;
  --brand-2-strong: #755c78;
  --brand-2-hl: #dcc1de;
  --brand-2-shade: #a27fa6;
  --brand-3: #7b9270;
  --brand-3-strong: #57674f;
  --brand-3-hl: #adbba6;
  --brand-3-shade: #65785c;

  --base: #f0e7d9;
  --ink: #292329;
  --line: #3b2c36;
  --raised: #f6f1e8;
  --sunken: #e4dbce;
  --tint: #e8d1c9;
  --muted: #615a5a;
  --subtle: #b8b0a8;
  --hover: #8d3952;
  --press: #80364d;

  --logo-1: #b94769;
  --logo-2: #a682aa;
  --logo-3: #7b9270;
}
```

- [ ] **Step 9: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/styles/palette.test.ts
```

기대: 전부 PASS.

`berry`의 `--brand-1-shade`(`#983A56`)와 `--brand-1-strong`(`#9B3C58`)이 거의 같은 값이라는 점을 확인해 두자. 역할이 다르고(음영 vs 텍스트) 명도 불변식 테스트도 `>=`가 아닌 방향으로 걸려 있지 않으므로 통과한다. **실패하면 값을 고치지 말고 보고한다** — 스펙의 계산이 틀린 것이므로 스펙부터 수정해야 한다.

- [ ] **Step 10: 타입 검사**

```bash
cd frontend && npm run typecheck
```

기대: 에러 없음. `noUnusedLocals`가 켜져 있어 테스트의 미사용 import를 잡는다. `palette.test.ts`의 구조 분해에서 쓰지 않는 변수를 만들지 않도록 주의한다.

- [ ] **Step 11: 커밋**

```bash
cd .. && git add frontend/package.json frontend/package-lock.json frontend/vite.config.ts frontend/src/test frontend/src/styles/palette.css frontend/src/styles/palette.test.ts && git commit -m "test: Vitest 도입 및 5테마 팔레트 대비 회귀 테스트

palette.css 를 텍스트로 파싱해 WCAG 대비를 계산한다. 파생값을 color-mix 없이
리터럴로 둔 덕분에 브라우저 없이 검증할 수 있다.

- 5테마 × 25토큰 집합 일치 검사 — 한 테마에만 토큰이 빠지는 사고를 잡는다
- 본문·muted·brand-strong 의 AA(4.5:1), 경계의 3:1 검증
- 채워진 면 위 크림 글자 대비 검증 (스펙 §6-1 규칙 1)
- 명도 불변식 — hl > 원색 > shade, raised > base > sunken, press < hover

설치된 테스트 도구 버전은 package.json 참조.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

<a id="tokens-task-2"></a>

### Task 2: 역할 토큰 + 리셋 + 서체 배선

**Files:**

- Modify: `frontend/src/styles/global.css:1` (레거시 토큰 이관)
- Replace: `frontend/src/styles/tokens.css` (기존 `--color-*` 체계 → 새 역할 토큰)
- Create: `frontend/src/styles/reset.css`
- Create: `frontend/src/styles/fonts.css`
- Create: `frontend/src/styles/index.css`
- Test: `frontend/src/styles/tokens.test.ts`
- Modify: `frontend/index.html`
- Modify: `frontend/src/main.tsx:9`

**Interfaces:**

- Consumes: Task 1의 `contrast.ts`(`contrastRatio`, `readThemeBlocks`, `readRootBlock`, `readRootVarNames`), `palette.css`의 `--base`·`--raised`
- Produces:
  - `tokens.css` 역할 토큰 — `--surface`, `--surface-raised`, `--surface-sunken`, `--surface-tint`, `--scrim`, `--content`, `--content-muted`, `--content-on-fill`, `--content-link`, `--border`, `--border-strong`, `--border-subtle`, `--interactive`, `--interactive-hover`, `--interactive-press`, `--focus-ring`, `--data-expense`, `--data-income`, `--data-neutral`, `--chart-1`…`--chart-5`, `--danger`/`--warning`/`--success`/`--info` (+ 각 `-surface`)
  - 타이포·간격·반경·고도·모션·z·레이아웃 토큰 (스펙 §7)
  - 전역 클래스 `.visually-hidden`
  - `index.css` — 계획 ②~④의 모든 컴포넌트가 이 파일을 진입점으로 삼는다

---

- [ ] **Step 1: 실패하는 토큰 테스트 작성**

`frontend/src/styles/tokens.test.ts`를 만든다.

```ts
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  contrastRatio,
  readRootBlock,
  readRootVarNames,
  readThemeBlocks,
} from "@/test/contrast";

// Vite 는 `new URL('상대경로', import.meta.url)` 리터럴 패턴을 소스 변환 단계에서
// 정적 애셋 URL 로 치환한다. 테스트 파일도 같은 파이프라인을 타므로 그대로 쓰면
// dev 서버 오리진(http://localhost/...)으로 해석돼 fileURLToPath 가 던진다.
// import.meta.url 을 변수에 담아 그 패턴 매칭을 피한다
const testFileUrl = import.meta.url;
const TOKENS_PATH = fileURLToPath(new URL("./tokens.css", testFileUrl));
const PALETTE_PATH = fileURLToPath(new URL("./palette.css", testFileUrl));

const AA_TEXT = 4.5;

const tokensSource = readFileSync(TOKENS_PATH, "utf8");
const tokens = readRootBlock(TOKENS_PATH);
const tokenNames = readRootVarNames(TOKENS_PATH);
const palette = readThemeBlocks(PALETTE_PATH);

/** 5테마의 배경 계열. 테마 무관 고정색은 이 전부에서 읽혀야 한다 */
const BACKGROUNDS = Object.entries(palette).flatMap(([theme, vars]) => [
  [`${theme}/base`, vars["--base"]] as const,
  [`${theme}/raised`, vars["--raised"]] as const,
]);

const REQUIRED_ROLE_TOKENS = [
  "--surface",
  "--surface-raised",
  "--surface-sunken",
  "--surface-tint",
  "--scrim",
  "--content",
  "--content-muted",
  "--content-on-fill",
  "--content-link",
  "--border",
  "--border-strong",
  "--border-subtle",
  "--interactive",
  "--interactive-hover",
  "--interactive-press",
  "--focus-ring",
  "--data-expense",
  "--data-income",
  "--data-neutral",
  "--chart-1",
  "--chart-2",
  "--chart-3",
  "--chart-4",
  "--chart-5",
  "--danger",
  "--danger-surface",
  "--warning",
  "--warning-surface",
  "--success",
  "--success-surface",
  "--info",
  "--info-surface",
  "--font-display",
  "--font-body",
  "--font-amount",
  "--text-pixel-sm",
  "--text-pixel-md",
  "--text-pixel-lg",
  "--text-body-xs",
  "--text-body-sm",
  "--text-body-md",
  "--text-body-lg",
  "--text-body-xl",
  "--leading-tight",
  "--leading-normal",
  "--weight-regular",
  "--weight-semibold",
  "--weight-bold",
  "--space-1",
  "--space-2",
  "--space-3",
  "--space-4",
  "--space-5",
  "--space-6",
  "--space-8",
  "--space-10",
  "--space-12",
  "--space-bevel",
  "--radius-none",
  "--radius-sm",
  "--radius-md",
  "--radius-lg",
  "--radius-pill",
  "--radius-appicon",
  "--bevel-width",
  "--shadow-hard-sm",
  "--shadow-hard-md",
  "--shadow-hard-lg",
  "--duration-fast",
  "--duration-normal",
  "--duration-slow",
  "--ease-step",
  "--ease-out",
  "--z-base",
  "--z-sticky",
  "--z-overlay",
  "--z-sheet",
  "--tabbar-height",
  "--content-max-width",
];

describe("tokens.css 구조", () => {
  it("필수 역할 토큰을 모두 선언한다", () => {
    const missing = REQUIRED_ROLE_TOKENS.filter(
      (token) => !tokenNames.includes(token),
    );
    expect(missing).toEqual([]);
  });
});

describe("tokens.css — 데이터 색은 5테마 전 배경에서 읽힌다", () => {
  const dataTokens = [
    "--data-expense",
    "--data-income",
    "--data-neutral",
  ] as const;

  it.each(dataTokens)("%s", (token) => {
    for (const [label, background] of BACKGROUNDS) {
      const ratio = contrastRatio(tokens[token], background);
      expect(ratio, `${token} on ${label}`).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it("지출과 수입은 서로 다른 색이다", () => {
    expect(tokens["--data-expense"]).not.toBe(tokens["--data-income"]);
  });
});

describe("tokens.css — 차트 색은 5테마 전 배경에서 읽힌다", () => {
  const chartTokens = [
    "--chart-1",
    "--chart-2",
    "--chart-3",
    "--chart-4",
    "--chart-5",
  ] as const;

  it.each(chartTokens)("%s", (token) => {
    for (const [label, background] of BACKGROUNDS) {
      const ratio = contrastRatio(tokens[token], background);
      expect(ratio, `${token} on ${label}`).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it("5색이 서로 중복되지 않는다", () => {
    const values = chartTokens.map((token) => tokens[token]);
    expect(new Set(values).size).toBe(values.length);
  });
});

describe("tokens.css — 상태 색", () => {
  const statusTokens = [
    "--danger",
    "--warning",
    "--success",
    "--info",
  ] as const;

  it.each(statusTokens)("%s 가 5테마 전 배경에서 읽힌다", (token) => {
    for (const [label, background] of BACKGROUNDS) {
      const ratio = contrastRatio(tokens[token], background);
      expect(ratio, `${token} on ${label}`).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it.each(statusTokens)("%s 가 자신의 -surface 틴트 위에서 읽힌다", (token) => {
    const ratio = contrastRatio(tokens[token], tokens[`${token}-surface`]);
    expect(ratio, `${token} on ${token}-surface`).toBeGreaterThanOrEqual(
      AA_TEXT,
    );
  });

  it.each(statusTokens)("%s-surface 는 배경처럼 밝다", (token) => {
    // 틴트가 실수로 진한 색으로 바뀌면 위 테스트만으로는 못 잡는다
    const ratio = contrastRatio(tokens[`${token}-surface`], "#FFFFFF");
    expect(ratio, `${token}-surface vs white`).toBeLessThan(2);
  });
});

function rawDeclaration(token: string): string {
  const match = tokensSource.match(new RegExp(`${token}\\s*:\\s*([^;]+);`));
  if (!match) {
    throw new Error(`${token} 선언을 찾지 못했다`);
  }
  return match[1].trim();
}

describe("tokens.css — 고도·타이포 형식", () => {
  // munit-logo-system.md 7절: 그라디언트·블러·외곽 글로우 금지
  it.each(["--shadow-hard-sm", "--shadow-hard-md", "--shadow-hard-lg"])(
    "%s 의 blur 가 0이다",
    (token) => {
      expect(rawDeclaration(token)).toMatch(
        /^-?\d+px\s+-?\d+px\s+0\s+var\(--border\)$/,
      );
    },
  );

  it("픽셀 타이포 스케일은 정수 px 이다", () => {
    for (const token of [
      "--text-pixel-sm",
      "--text-pixel-md",
      "--text-pixel-lg",
    ]) {
      expect(rawDeclaration(token), token).toMatch(/^\d+px$/);
    }
  });

  it("본문 타이포 스케일은 rem 이다", () => {
    for (const token of [
      "--text-body-xs",
      "--text-body-sm",
      "--text-body-md",
      "--text-body-lg",
      "--text-body-xl",
    ]) {
      expect(rawDeclaration(token), token).toMatch(/rem$/);
    }
  });
});
```

- [ ] **Step 2: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/styles/tokens.test.ts
```

기대: 실패. `tokens.css`는 이미 존재하지만 `--color-*` 체계라서 `readRootBlock`이 HEX를 못 찾고, `tokens['--data-expense']`가 `undefined`가 되어 `parseHex`가 던진다. 필수 역할 토큰 테스트도 전부 실패한다.

- [ ] **Step 3: 기존 tokens.css 의 레거시 토큰을 global.css 로 이관**

**이 단계를 건너뛰면 현재 5개 화면이 전부 깨진다.** `frontend/src/styles/tokens.css`는 이미 존재하고, `global.css`가 첫 줄에서 `@import './tokens.css'`로 이 파일의 `--color-*`를 받아 쓰고 있다. Step 4에서 같은 경로에 새 파일을 쓰면 그 정의가 사라진다.

`global.css`가 실제로 소비하는 레거시 토큰은 `--color-background`, `--color-border`, `--color-primary`, `--color-text`, `--font-sans`, `--font-mono` 6개다. 나머지(`--space-*`, `--radius-md`, `--tabbar-height`, `--content-max-width`)는 새 `tokens.css`가 **동일한 값으로** 다시 선언하므로 옮기지 않는다.

`global.css`의 첫 줄 `@import './tokens.css';`를 지우고, 그 자리에 아래를 넣는다.

```css
/* 계획 ③에서 이 블록과 함께 global.css 전체를 제거한다.
   과도기 동안만 기존 화면을 살려 두기 위한 것으로, 새 컴포넌트는 절대 참조하지 않는다 */
:root,
[data-theme="original"] {
  --color-primary: #d95845;
  --color-background: #f5eddf;
  --color-text: #24211d;
  --color-border: #3c3730;
}

[data-theme="sunny"] {
  --color-primary: #e5b83f;
  --color-background: #fff2d2;
  --color-text: #29251e;
  --color-border: #3c3730;
}

[data-theme="celadon"] {
  --color-primary: #78a978;
  --color-background: #eef0df;
  --color-text: #29302a;
  --color-border: #343b34;
}

[data-theme="sky"] {
  --color-primary: #69add0;
  --color-background: #eef0e8;
  --color-text: #262827;
  --color-border: #333533;
}

[data-theme="berry"] {
  --color-primary: #b94769;
  --color-background: #f0e7d9;
  --color-text: #292329;
  --color-border: #352d35;
}

:root {
  --font-sans:
    "Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui,
    sans-serif;
  --font-mono: "D2Coding", "SFMono-Regular", Consolas, monospace;
}
```

값은 **현재 `tokens.css`에서 그대로 복사**한다. 위 HEX는 현재 파일의 값을 옮겨 적은 것이며, `celadon`·`sky`·`berry`의 `--color-border`가 팔레트의 `--line`과 다른 것은 오래된 값이 남아 있기 때문이다. **고치지 않는다** — 과도기 동안 기존 화면의 겉모습을 바꾸지 않는 것이 이 단계의 목적이고, 새 컴포넌트는 `--border`(즉 `--line`)를 쓴다.

`--color-secondary`·`--color-accent`는 어디에서도 참조되지 않으므로 옮기지 않는다.

이관 후 기존 화면이 그대로인지 확인한다.

```bash
cd frontend && npm run build
```

기대: 빌드 성공. 이 시점에 `tokens.css`는 아직 옛 내용이고 `global.css`가 자급자족하게 된 상태다.

- [ ] **Step 4: tokens.css 를 새 역할 토큰 레이어로 교체**

`frontend/src/styles/tokens.css`의 **내용을 전부 지우고** 아래로 바꾼다. 색 값은 스펙 §6, 나머지는 §7 그대로다.

```css
/* Layer 2 — 역할 토큰. 테마와 무관하게 고정한다.
   테마 의존값은 palette.css 의 변수를 가리키고, 테마 무관 고정색은 리터럴로 적는다.
   다크 팔레트를 넣을 때도 이 파일은 고치지 않는다 */

:root {
  /* 표면 */
  --surface: var(--base);
  --surface-raised: var(--raised);
  --surface-sunken: var(--sunken);
  --surface-tint: var(--tint);
  --scrim: rgb(0 0 0 / 55%);

  /* 내용 */
  --content: var(--ink);
  --content-muted: var(--muted);
  /* 채워진 면 위 글자는 전 테마 크림 고정. 원색 면에 올리면 AA 미달이라
     면 자체를 --interactive(-strong 단계)로 쓴다 */
  --content-on-fill: var(--base);
  --content-link: var(--brand-1-strong);

  /* 경계 */
  --border: var(--line);
  --border-strong: var(--ink);
  --border-subtle: var(--subtle);

  /* 상호작용 */
  --interactive: var(--brand-1-strong);
  --interactive-hover: var(--hover);
  --interactive-press: var(--press);
  --focus-ring: var(--brand-1-strong);

  /* 데이터 — 테마 무관 고정.
     테마를 바꿨더니 지출 색이 수입 색으로 보이는 사고를 구조로 막는다.
     두 색의 상호 대비는 1.14 뿐이라 색만으로는 구분되지 않는다.
     구분은 Amount·Badge 가 부호와 텍스트를 병기해서 만든다 */
  --data-expense: #a8402f;
  --data-income: #37624a;
  --data-neutral: #6b6257;

  /* 차트 5색 = 5테마의 대표색. 상호 대비는 1.0 이므로
     조각 스트로크와 라벨이 필수다 (스펙 §6-1 규칙 4) */
  --chart-1: #993e31;
  --chart-2: #725c1f;
  --chart-3: #476447;
  --chart-4: #3e677b;
  --chart-5: #9b3c58;

  /* 상태 — 테마 무관 고정. 에러가 테마에 따라 초록으로 보이면 안 된다.
     -surface 는 해당 색 8% 틴트. 12%면 그 위 글자가 4.41로 AA 미달이다 */
  --danger: #b02a22;
  --danger-surface: #efddd0;
  --warning: #7a5a16;
  --warning-surface: #ebe1cf;
  --success: #2f6b45;
  --success-surface: #e5e3d3;
  --info: #33607f;
  --info-surface: #e5e2d7;

  /* 타이포 */
  --font-display: "MonaS10x12", ui-monospace, SFMono-Regular, monospace;
  --font-body:
    "Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui,
    sans-serif;
  --font-amount: var(--font-display);

  /* 픽셀 서체는 설계 크기의 정수배에서만 선명해 px 정수로 고정한다 */
  --text-pixel-sm: 12px;
  --text-pixel-md: 24px;
  --text-pixel-lg: 36px;

  --text-body-xs: 0.75rem;
  --text-body-sm: 0.875rem;
  --text-body-md: 1rem;
  --text-body-lg: 1.125rem;
  --text-body-xl: 1.5rem;

  --leading-tight: 1.2;
  --leading-normal: 1.6;

  --weight-regular: 400;
  --weight-semibold: 600;
  --weight-bold: 700;

  /* 간격 — 4px 그리드 */
  --space-0: 0;
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-10: 2.5rem;
  --space-12: 3rem;
  /* 그리드 예외. 보더·섀도 오프셋과 정렬해야 하는 여백에만 쓴다 */
  --space-bevel: 2px;

  --radius-none: 0;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 999px;
  --radius-appicon: 25%;

  /* 고도 — 블러를 쓰지 않는다. 로고의 (+2,+2) 드롭섀도를 UI 전체 언어로 승격 */
  --bevel-width: 2px;
  --shadow-hard-sm: 2px 2px 0 var(--border);
  --shadow-hard-md: 4px 4px 0 var(--border);
  --shadow-hard-lg: 6px 6px 0 var(--border);

  --duration-fast: 80ms;
  --duration-normal: 160ms;
  --duration-slow: 240ms;
  --ease-step: steps(4, end);
  --ease-out: cubic-bezier(0.2, 0.8, 0.3, 1);

  --z-base: 0;
  --z-sticky: 10;
  --z-overlay: 100;
  --z-sheet: 110;

  /* 레이아웃 — global.css 에서 쓰던 값을 그대로 옮긴다 */
  --tabbar-height: 60px;
  --content-max-width: 720px;
}
```

- [ ] **Step 5: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/styles/tokens.test.ts
```

기대: 전부 PASS.

- [ ] **Step 6: reset.css 작성**

`frontend/src/styles/reset.css`를 만든다. 내용은 현재 `global.css` 상단부를 토큰 이름만 바꿔 옮긴 것이다. 포커스 링 색이 `--color-primary`(원색) → `--focus-ring`(-strong 단계)로 교정되는 것이 유일한 동작 변경이다.

```css
*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body,
#root {
  height: 100%;
  margin: 0;
}

body {
  font-family: var(--font-body);
  font-size: var(--text-body-md);
  line-height: var(--leading-normal);
  background: var(--surface);
  color: var(--content);
  -webkit-font-smoothing: antialiased;
}

button {
  font: inherit;
  color: inherit;
  cursor: pointer;
}

:focus-visible {
  outline: var(--bevel-width) solid var(--focus-ring);
  outline-offset: var(--space-bevel);
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

`clip: rect(0 0 0 0)`을 `clip-path: inset(50%)`로 바꾼 이유: `clip`은 폐지된 속성이고, `clip-path`가 같은 효과를 내면서 일부 브라우저의 텍스트 선택·낭독 순서 문제를 덜 일으킨다.

`prefers-reduced-motion` 전역 차단을 여기 두는 이유: 컴포넌트마다 개별 대응하면 빠뜨리는 곳이 생긴다. 전역에서 먼저 막고, 개별 컴포넌트는 필요한 경우에만 추가 처리한다.

- [ ] **Step 7: fonts.css 작성**

`frontend/src/styles/fonts.css`를 만든다.

```css
/* MonaS 에 unicode-range 를 거는 이유: 한글이 픽셀 서체로 새는 것을 서체 레이어에서
   원천 차단한다. 호출부가 --font-display 를 한글에 잘못 적용해도 Pretendard 로 폴백된다.
   범위에는 브랜드 그래픽이 쓰는 −(U+2212) ₩(U+20A9) ●▲▼(U+25xx) ✦(U+2726) 이 포함된다.
   MonaS 는 OFL 의 Reserved Font Name 대상이라 서브셋하면 이름을 바꿔야 한다. 원본을 그대로 쓴다 */
@font-face {
  font-family: "MonaS10x12";
  src: url("/fonts/MonaS10x12.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  /* swap 이면 비례폭 폴백 → 픽셀 등폭 전환에서 금액 레이아웃이 튄다.
     block 은 최대 3초 비표시 구간이 생기므로 Step 12 실측 후 확정한다 */
  font-display: block;
  unicode-range:
    U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20A9, U+2190-21FF,
    U+2200-22FF, U+2460-24FF, U+25A0-25FF, U+2600-26FF, U+2700-27BF;
}

@font-face {
  font-family: "Pretendard";
  src: url("/fonts/Pretendard-Regular.subset.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Pretendard";
  src: url("/fonts/Pretendard-SemiBold.subset.woff2") format("woff2");
  font-weight: 600;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Pretendard";
  src: url("/fonts/Pretendard-Bold.subset.woff2") format("woff2");
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
```

- [ ] **Step 8: index.css 작성**

`frontend/src/styles/index.css`를 만든다. `@import` 순서가 의미를 갖는다 — `palette`가 `tokens`보다 먼저 와야 `var()` 참조가 해석된다.

```css
@import "./fonts.css";
@import "./palette.css";
@import "./tokens.css";
@import "./reset.css";
```

- [ ] **Step 9: Pretendard Regular preload 추가**

`frontend/index.html`의 `<head>`에 한 줄 넣는다. 본문 서체가 첫 페인트에 늦으면 화면 전체가 폴백으로 한 번 그려졌다 바뀐다.

```html
<link
  rel="preload"
  href="/fonts/Pretendard-Regular.subset.woff2"
  as="font"
  type="font/woff2"
  crossorigin
/>
```

MonaS는 preload하지 않는다. 라벨·금액에만 쓰여 첫 페인트의 임계 경로가 아니고, 167KB를 초기 로드에 밀어 넣을 이유가 없다.

- [ ] **Step 10: main.tsx 에 index.css 배선**

`frontend/src/main.tsx:9`의 import 한 줄을 두 줄로 바꾼다.

```ts
import "@/styles/index.css";
import "@/styles/global.css";
```

`global.css`를 **아직 지우지 않는다.** 기존 화면이 `--color-*` 토큰과 `.tabbar`·`.auth-page` 클래스에 의존하고 있어, 지우면 이 계획의 범위를 넘어 화면이 깨진다. 해체는 계획 ⑤에서 한다.

순서상 `global.css`가 뒤에 와서 `:focus-visible`을 다시 `--color-primary`로 덮는다. 과도기 동안은 기존 동작이 유지되고, 계획 ⑤에서 `global.css`가 사라지면 `reset.css`의 교정된 포커스 링이 적용된다. **이건 의도된 과도 상태다.**

- [ ] **Step 11: 전체 테스트·타입·빌드 확인**

```bash
cd frontend && npm test && npm run typecheck && npm run build
```

기대: 테스트 전부 PASS, 타입 에러 없음, 빌드 성공.

빌드 후 폰트가 산출물에 들어갔는지 확인한다. `public/`은 그대로 복사되므로 경로가 유지되어야 한다.

```bash
cd frontend && ls dist/fonts && ls dist/fonts/LICENSE
```

기대: `woff2` 4개와 `LICENSE/` 6개 파일. **`LICENSE/`가 없으면 멈추고 보고한다** — OFL 위반 상태로 배포될 수 있다.

- [ ] **Step 12: 브라우저 실측 — 서체 확인 (스펙 §12-3, R2 해소)**

`.claude/launch.json`에 정의된 dev 서버를 Browser pane으로 띄우고 확인한다. `mcp__Claude_Browser__preview_start`를 쓴다. Bash로 서버를 돌리지 않는다.

확인 항목:

1. **본문이 Pretendard로 렌더되는지** — Network에서 `Pretendard-Regular.subset.woff2`가 200으로 로드되는지 확인
2. **MonaS 글리프가 실제로 있는지** — 콘솔에서 아래를 실행해 각 문자의 렌더 폭을 재고, 두부(tofu) 판정을 한다

```js
(() => {
  const chars = [
    "0",
    "9",
    "A",
    "Z",
    "[",
    "]",
    "_",
    "+",
    "−",
    "₩",
    "●",
    "▲",
    "▼",
    "▪",
    "▫",
    "✦",
  ];
  const c = document.createElement("canvas").getContext("2d");
  const measure = (font) =>
    chars.map((ch) => {
      c.font = font;
      return c.measureText(ch).width;
    });
  const mona = measure("12px MonaS10x12");
  const fallback = measure("12px monospace");
  return chars.map((ch, i) => ({
    ch,
    mona: mona[i],
    fallback: fallback[i],
    same: mona[i] === fallback[i],
  }));
})();
```

`same: true`가 나오는 문자는 MonaS에 글리프가 없어 폴백으로 떨어졌을 가능성이 있다. 등폭 서체끼리 폭이 우연히 같을 수도 있으니, 해당 문자는 화면에 크게 띄워 눈으로 두부 여부를 확인한다.

3. **12 / 24 / 36px에서 픽셀이 선명한지** — 세 크기로 `₩82,400`을 렌더해 스크린샷을 찍고 확대해 확인한다. 흐려지면 그 크기는 MonaS의 설계 크기 정수배가 아니므로 `--text-pixel-*` 값을 조정한다
4. **`font-display: block`과 `swap` 비교** — 네트워크를 Slow 3G로 조절해 두 값에서 각각 새로고침하고, 금액 영역의 레이아웃 흔들림과 비표시 구간 길이를 비교한다

- [ ] **Step 13: 실측 결과를 스펙에 반영**

Step 12의 결과로 아래를 갱신한다.

- `--text-pixel-sm/md/lg` 값이 바뀌면 `tokens.css`와 스펙 §7-1 표를 함께 고친다
- `font-display`를 `swap`으로 바꾸면 `fonts.css`와 스펙 §4-2를 함께 고친다
- `unicode-range`에서 글리프가 없는 것이 확인된 범위는 제거한다. 그대로 두면 해당 문자가 두부로 렌더된다
- `docs/design-system/munit-design-system.md` §13의 R2 행을 실측 결과로 갱신한다. 문제가 없으면 해소 처리하고, 남은 문제가 있으면 내용을 구체화한다

값이 바뀌었으면 `npm test`를 다시 돌려 픽셀 스케일 형식 테스트(`/^\d+px$/`)가 여전히 통과하는지 확인한다.

- [ ] **Step 14: 커밋**

```bash
cd .. && git add frontend/src/styles frontend/index.html frontend/src/main.tsx docs/munit-design-system.md && git commit -m "feat: 디자인 시스템 토큰 레이어 구축

palette.css(테마별 원시값) → tokens.css(역할 토큰) 2계층과 reset·fonts·index
레이어를 추가했다. 기존 global.css 와 토큰 이름이 겹치지 않아 현재 화면은
그대로 동작한다. global.css 해체는 계획 3에서 한다.

- 역할 토큰 80종 + 데이터·차트·상태 색 대비 회귀 테스트
- 고도는 하드 섀도만 — 테스트가 box-shadow 의 blur 가 0인지 검사한다
- 픽셀/본문 타이포 스케일 단위(px/rem)를 테스트로 고정
- MonaS 에 unicode-range 를 걸어 한글이 픽셀 서체로 새는 것을 차단
- reduced-motion 전역 차단을 reset 에 배치
- Pretendard Regular preload, MonaS 는 preload 하지 않음

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### 계획 ①의 완료 조건

- `npm test` 전부 통과 — 팔레트·토큰 대비 회귀 테스트가 스펙 §5·§6의 보증을 코드로 고정
- `npm run typecheck`·`npm run build` 통과
- `dist/fonts/`에 woff2 4개와 `LICENSE/` 6개가 들어감
- 브라우저에서 Pretendard·MonaS가 실제로 로드되고, MonaS 글리프 두부가 없음
- 기존 5개 화면이 이전과 동일하게 동작 (회귀 없음)
- 스펙 §13의 R2가 실측 결과로 갱신됨

<a id="primitives-history"></a>

## 7. 계획 ② 구현 절차 기록 — 액션·금액·폼

출처: `plan-munit-design-system-2-primitives-20260912.md`.

**이력 보존 영역:** `[x]`는 원문 실행 기록이다. 예제의 `label: string`, ARIA 전달, 날짜·금액 처리는 실제 구현에서 보완됐다. §2 실행 결과와 [UI README](../frontend/src/components/ui/README.md)가 현행 사용 계약이다. Step별 커밋 예제는 실제 커밋 구성과 다를 수 있다.

- [Task 1: 공통 기반 — cx · Labelled · axe 헬퍼](#primitives-task-1)
- [Task 2: Button · IconButton · Fab](#primitives-task-2)
- [Task 3: Field · Input · Textarea](#primitives-task-3)
- [Task 4: Amount · AmountInput](#primitives-task-4)
- [Task 5: Select · Switch · RadioGroup](#primitives-task-5)
- [Task 6: FileInput · DateTimeField · 배럴](#primitives-task-6)

### File Structure

| 파일                                                                  | 책임                                                                                                                                                                        |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `frontend/src/components/ui/cx.ts` _(신규)_                           | 클래스명 결합. 13개 컴포넌트가 같은 3줄을 반복하는 것을 막는다                                                                                                              |
| `frontend/src/components/ui/types.ts` _(신규)_                        | `Labelled` 유니온. 라벨 연결을 컴파일에서 강제                                                                                                                              |
| `frontend/src/test/axe.ts` _(신규)_                                   | axe-core 접근성 스모크 헬퍼. jsdom에서 무의미한 규칙을 끈다                                                                                                                 |
| `frontend/src/test/setup.ts` _(수정)_                                 | `documentElement.lang` 설정 (axe의 `html-has-lang` 대응)                                                                                                                    |
| `frontend/src/styles/tokens.css` _(주석만 수정)_                      | 지출/수입 상호 대비 주석이 감광 전 값 `1.14`로 남아 있다 → `1.12`                                                                                                           |
| `frontend/src/styles/tokens.test.ts` _(수정)_                         | `var()` 정규식을 콤마 폴백(`var(--x, y)`)까지 잡도록 확장 (계획 ①의 보류 항목)                                                                                              |
| `frontend/src/components/ui/Button.tsx` + `.module.css` _(신규)_      | 액션 버튼. variant 4종 × size 3종                                                                                                                                           |
| `frontend/src/components/ui/IconButton.tsx` _(신규)_                  | 아이콘 전용 버튼. `Labelled` 필수. `Button.module.css` 공유                                                                                                                 |
| `frontend/src/components/ui/Fab.tsx` _(신규)_                         | 원형 강조 버튼. `Labelled` 필수. 위치 지정은 하지 않는다                                                                                                                    |
| `frontend/src/components/ui/Amount.tsx` + `.module.css` _(신규)_      | 금액 표시. 부호·텍스트 자동 병기                                                                                                                                            |
| `frontend/src/components/ui/AmountInput.tsx` + `.module.css` _(신규)_ | 금액 입력. `type="text"` + `inputMode="numeric"`. 라벨·오류는 `Field`, 표면만 자기 모듈                                                                                     |
| `frontend/src/components/ui/Field.tsx` + `.module.css` _(신규)_       | 폼 공통 껍데기. label·hint·error와 `aria-describedby`·`aria-invalid` 배선을 한곳에 모은다. `AmountInput`·`Input`·`Textarea`·`Select`·`FileInput`·`DateTimeField` 6종이 쓴다 |
| `frontend/src/components/ui/Input.tsx` _(신규)_                       | 단일 행 텍스트 입력                                                                                                                                                         |
| `frontend/src/components/ui/Textarea.tsx` _(신규)_                    | 여러 행 텍스트 입력                                                                                                                                                         |
| `frontend/src/components/ui/Select.tsx` _(신규)_                      | 네이티브 `<select>`                                                                                                                                                         |
| `frontend/src/components/ui/Switch.tsx` + `.module.css` _(신규)_      | `role="switch"` 체크박스                                                                                                                                                    |
| `frontend/src/components/ui/RadioGroup.tsx` + `.module.css` _(신규)_  | `fieldset`/`legend` 라디오 그룹                                                                                                                                             |
| `frontend/src/components/ui/FileInput.tsx` _(신규)_                   | 파일 첨부                                                                                                                                                                   |
| `frontend/src/components/ui/DateTimeField.tsx` _(신규)_               | `datetime-local` 입력                                                                                                                                                       |
| `frontend/src/components/ui/index.ts` _(신규)_                        | 배럴. 호출부가 `@/components/ui`에서 한 번에 가져온다                                                                                                                       |

`Field`는 배럴에서 내보내지 않는다. 폼 6종의 내부 구현이고, 커스텀 컨트롤이 필요해지는 시점에 내보낸다.

---

<a id="primitives-task-1"></a>

### Task 1: 공통 기반 — cx · Labelled · axe 헬퍼

**Files:**

- Create: `frontend/src/components/ui/cx.ts`
- Create: `frontend/src/components/ui/types.ts`
- Create: `frontend/src/test/axe.ts`
- Modify: `frontend/src/test/setup.ts`
- Modify: `frontend/src/styles/tokens.css` (주석 1줄)
- Modify: `frontend/src/styles/tokens.test.ts` (정규식 1줄 + 테스트 1개)
- Test: `frontend/src/components/ui/cx.test.ts`
- Test: `frontend/src/test/axe.test.tsx`

**Interfaces:**

- Consumes: 계획 ①의 `frontend/src/test/setup.ts`, `frontend/src/styles/tokens.test.ts`
- Produces:
  - `cx(...values: Array<string | false | null | undefined>): string`
  - `type Labelled = { label: string; 'aria-label'?: never } | { label?: never; 'aria-label': string }`
  - `expectNoA11yViolations(container: HTMLElement): Promise<void>`

---

- [x] **Step 1: 실패하는 `cx` 테스트 작성**

`frontend/src/components/ui/cx.test.ts`를 만든다.

```ts
import { describe, expect, it } from "vitest";
import { cx } from "./cx";

describe("cx", () => {
  it("문자열을 공백으로 잇는다", () => {
    expect(cx("a", "b")).toBe("a b");
  });

  it("false·null·undefined·빈 문자열을 버린다", () => {
    expect(cx("a", false, null, undefined, "", "b")).toBe("a b");
  });

  it("인수가 전부 falsy 면 빈 문자열을 준다", () => {
    expect(cx(false, undefined)).toBe("");
  });

  it("인수가 없으면 빈 문자열을 준다", () => {
    expect(cx()).toBe("");
  });
});
```

- [x] **Step 2: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/components/ui/cx.test.ts
```

기대: `./cx` 모듈을 찾을 수 없어 실패.

- [x] **Step 3: `cx` 구현**

`frontend/src/components/ui/cx.ts`를 만든다.

```ts
/** CSS Modules 클래스와 호출부 className 을 합친다. 13개 컴포넌트가 같은 filter/join 을 반복하지 않게 한다 */
export function cx(
  ...values: Array<string | false | null | undefined>
): string {
  return values.filter(Boolean).join(" ");
}
```

- [x] **Step 4: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/components/ui/cx.test.ts
```

기대: 4개 PASS.

- [x] **Step 5: `Labelled` 타입 작성**

`frontend/src/components/ui/types.ts`를 만든다.

```ts
/** 라벨 연결을 컴파일에서 강제한다. 런타임 경고는 놓치기 쉽다.
    두 분기 모두 양쪽 키를 선언해야 구조 분해로 꺼낼 수 있다 */
export type Labelled =
  | { label: string; "aria-label"?: never }
  | { label?: never; "aria-label": string };
```

- [x] **Step 6: `setup.ts`에 문서 언어 설정 추가**

`frontend/src/test/setup.ts`의 import 아래에 추가한다. jsdom은 `documentElement.lang`이 비어 있어 axe의 `html-has-lang` 규칙이 컴포넌트마다 위반으로 뜬다. 실제 앱은 `index.html`에서 설정된다.

```ts
// jsdom 은 documentElement.lang 이 비어 있다. axe 의 html-has-lang 규칙이
// 컴포넌트마다 위반으로 뜨는 것을 막는다. 실제 앱은 index.html 에서 설정된다
document.documentElement.lang = "ko";
```

- [x] **Step 7: 실패하는 axe 헬퍼 테스트 작성**

`frontend/src/test/axe.test.tsx`를 만든다. 헬퍼 자체가 위반을 실제로 잡는지 검증한다 — 항상 통과하는 헬퍼는 접근성 테스트를 전부 무력화한다.

```tsx
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { expectNoA11yViolations } from "./axe";

describe("expectNoA11yViolations", () => {
  it("접근성 문제가 없으면 통과한다", async () => {
    const { container } = render(
      <label>
        이메일
        <input type="email" />
      </label>,
    );
    await expect(expectNoA11yViolations(container)).resolves.toBeUndefined();
  });

  it("라벨 없는 입력을 위반으로 잡는다", async () => {
    const { container } = render(<input type="text" />);
    await expect(expectNoA11yViolations(container)).rejects.toThrow(
      /접근성 위반/,
    );
  });

  it("위반 내용을 메시지에 담는다", async () => {
    const { container } = render(<input type="text" />);
    await expect(expectNoA11yViolations(container)).rejects.toThrow(/label/);
  });
});
```

- [x] **Step 8: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/test/axe.test.tsx
```

기대: `./axe` 모듈을 찾을 수 없어 실패.

- [x] **Step 9: axe 헬퍼 구현**

`frontend/src/test/axe.ts`를 만든다.

```ts
import axe from "axe-core";

/** jsdom 에서 판정이 무의미하거나 컴포넌트 단위 검사와 맞지 않는 규칙 */
const DISABLED_RULES = {
  // jsdom 은 CSS 를 적용하지 않아 계산된 색이 없다. 대비는 palette/tokens 테스트가 검증한다
  "color-contrast": { enabled: false },
  // 컴포넌트를 랜드마크 없이 격리 렌더하므로 항상 위반이 된다
  region: { enabled: false },
};

export async function expectNoA11yViolations(
  container: HTMLElement,
): Promise<void> {
  const results = await axe.run(container, { rules: DISABLED_RULES });
  if (results.violations.length === 0) {
    return;
  }
  const summary = results.violations
    .map((violation) => {
      const targets = violation.nodes
        .map((node) => node.target.join(" "))
        .join(", ");
      return `- [${violation.id}] ${violation.help} → ${targets}`;
    })
    .join("\n");
  throw new Error(`접근성 위반 ${results.violations.length}건\n${summary}`);
}
```

- [x] **Step 10: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/test/axe.test.tsx
```

기대: 3개 PASS.

axe가 jsdom에서 뜨지 않거나 타임아웃하면 값을 조작해 억지로 통과시키지 말고 **BLOCKED로 보고하라.** 접근성 검사가 이 계획의 핵심 장치이므로, 작동하지 않는 헬퍼를 남기면 이후 모든 컴포넌트 테스트가 거짓 안심을 준다.

- [x] **Step 11: 계획 ①의 보류 항목 해소 — `var()` 정규식 확장**

`frontend/src/styles/tokens.test.ts`의 var() 무결성 테스트가 쓰는 정규식 `/var\((--[a-z0-9-]+)\)/g`는 `var(--x, fallback)` 형태를 매치하지 못한다(닫는 괄호가 이름 바로 뒤에 와야 한다). 이 계획의 컴포넌트 CSS가 폴백을 쓰기 시작하면 그 안의 오타를 놓친다.

정규식을 아래로 바꾼다. 이름 뒤에 `)` 또는 `,`가 오는 경우를 모두 잡는다.

```ts
const referenced = [
  ...tokensSource.matchAll(/var\(\s*(--[a-z0-9-]+)\s*[,)]/g),
].map((m) => m[1]);
```

그리고 폴백 문법도 잡히는지 확인하는 테스트를 같은 `describe` 안에 추가한다.

```ts
it("폴백 문법의 var() 참조도 잡는다", () => {
  // 정규식이 var(--x, y) 를 놓치면 이 단정이 실패한다
  const sample = "a: var(--known); b: var(--unknown-token, 1rem);";
  const names = [...sample.matchAll(/var\(\s*(--[a-z0-9-]+)\s*[,)]/g)].map(
    (m) => m[1],
  );
  expect(names).toEqual(["--known", "--unknown-token"]);
});
```

- [x] **Step 12: `tokens.css`의 낡은 주석 정정**

`frontend/src/styles/tokens.css`의 데이터 색 주석이 감광 전 값을 말하고 있다. `--data-expense`가 `#A8402F` → `#8D3627`로 바뀌면서 지출/수입 상호 대비가 `1.14` → `1.12`가 됐다.

`두 색의 상호 대비는 1.14 뿐이라` → `두 색의 상호 대비는 1.12 뿐이라`

이 한 줄만 고친다. 색 값은 건드리지 마라.

- [x] **Step 13: 전체 테스트·타입 확인**

```bash
cd frontend && npm test && npm run typecheck
```

기대: 기존 95개 + 신규 8개(`cx` 4 + axe 3 + 폴백 정규식 1) = **103개** 전부 PASS. 타입 에러 없음.

- [x] **Step 14: 커밋**

```bash
cd .. && git add frontend/src/components/ui frontend/src/test frontend/src/styles/tokens.css frontend/src/styles/tokens.test.ts && git commit -m "feat: 프리미티브 공통 기반 — cx·Labelled·axe 헬퍼

- cx: 13개 컴포넌트가 반복할 filter/join 을 한곳으로
- Labelled: label 또는 aria-label 중 하나를 유니온 타입으로 강제.
  런타임 경고는 놓치기 쉬워 컴파일에서 막는다
- axe 헬퍼: jsdom 에서 무의미한 color-contrast·region 규칙을 끄고,
  헬퍼 자체가 위반을 실제로 잡는지 테스트로 검증했다
- 계획 ① 보류 항목 해소: var() 정규식을 콤마 폴백까지 잡도록 확장
- tokens.css 주석의 지출/수입 상호 대비를 감광 후 값 1.12 로 정정

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

<a id="primitives-task-2"></a>

### Task 2: Button · IconButton · Fab

**Files:**

- Create: `frontend/src/components/ui/Button.tsx`
- Create: `frontend/src/components/ui/Button.module.css`
- Create: `frontend/src/components/ui/IconButton.tsx`
- Create: `frontend/src/components/ui/Fab.tsx`
- Create: `frontend/src/components/ui/Fab.module.css`
- Test: `frontend/src/components/ui/Button.test.tsx`

**Interfaces:**

- Consumes: `cx` from `./cx`, `Labelled` from `./types`, `expectNoA11yViolations` from `@/test/axe`
- Produces:
  - `Button` — `variant?: 'fill' | 'outline' | 'ghost' | 'danger'`(기본 `'fill'`), `size?: 'sm' | 'md' | 'lg'`(기본 `'md'`), `loading?: boolean`, 그 외 `<button>` 속성 전부. `type`은 기본 `'button'`
  - `IconButton` — `Button`과 같은 `variant`/`size` + `Labelled`. children은 아이콘
  - `Fab` — `Labelled` + `<button>` 속성. `variant`/`size` 없음
  - `ButtonVariant`, `ButtonSize` 타입

---

- [x] **Step 1: 실패하는 테스트 작성**

`frontend/src/components/ui/Button.test.tsx`를 만든다.

```tsx
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expectNoA11yViolations } from "@/test/axe";
import { Button } from "./Button";
import { IconButton } from "./IconButton";
import { Fab } from "./Fab";

describe("Button", () => {
  it("기본 type 이 button 이다", () => {
    // 폼 안에서 의도치 않은 submit 을 막는 기본값이다
    render(<Button>저장</Button>);
    expect(screen.getByRole("button", { name: "저장" })).toHaveAttribute(
      "type",
      "button",
    );
  });

  it("type 을 넘기면 그대로 쓴다", () => {
    render(<Button type="submit">저장</Button>);
    expect(screen.getByRole("button", { name: "저장" })).toHaveAttribute(
      "type",
      "submit",
    );
  });

  it("클릭을 호출부에 전달한다", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>저장</Button>);
    await userEvent.click(screen.getByRole("button", { name: "저장" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("loading 이면 disabled + aria-busy 이고 라벨을 유지한다", () => {
    // 라벨을 스피너로 바꾸면 버튼 너비가 튄다
    render(<Button loading>저장</Button>);
    const button = screen.getByRole("button", { name: "저장" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("loading 이 아니면 aria-busy 를 붙이지 않는다", () => {
    render(<Button>저장</Button>);
    expect(screen.getByRole("button", { name: "저장" })).not.toHaveAttribute(
      "aria-busy",
    );
  });

  it("loading 이면 클릭이 전달되지 않는다", async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        저장
      </Button>,
    );
    await userEvent.click(screen.getByRole("button", { name: "저장" }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("disabled 를 그대로 반영한다", () => {
    render(<Button disabled>저장</Button>);
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled();
  });

  it("ref 를 네이티브 button 으로 포워딩한다", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>저장</Button>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  it("rest 속성을 네이티브 button 에 전달한다", () => {
    render(
      <Button data-testid="save" aria-describedby="hint">
        저장
      </Button>,
    );
    expect(screen.getByTestId("save")).toHaveAttribute(
      "aria-describedby",
      "hint",
    );
  });

  it("호출부 className 을 유지한다", () => {
    render(<Button className="custom">저장</Button>);
    expect(screen.getByRole("button", { name: "저장" })).toHaveClass("custom");
  });

  it("접근성 위반이 없다", async () => {
    const { container } = render(<Button>저장</Button>);
    await expectNoA11yViolations(container);
  });
});

describe("IconButton", () => {
  it("aria-label 을 접근 가능한 이름으로 쓴다", () => {
    render(
      <IconButton aria-label="설정">
        <svg aria-hidden="true" />
      </IconButton>,
    );
    expect(screen.getByRole("button", { name: "설정" })).toBeInTheDocument();
  });

  it("label 을 넘기면 보이지 않는 텍스트로 이름을 만든다", () => {
    render(
      <IconButton label="설정">
        <svg aria-hidden="true" />
      </IconButton>,
    );
    expect(screen.getByRole("button", { name: "설정" })).toBeInTheDocument();
  });

  it("ref 를 포워딩한다", () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <IconButton aria-label="설정" ref={ref}>
        <svg aria-hidden="true" />
      </IconButton>,
    );
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  it("접근성 위반이 없다", async () => {
    const { container } = render(
      <IconButton aria-label="설정">
        <svg aria-hidden="true" />
      </IconButton>,
    );
    await expectNoA11yViolations(container);
  });
});

describe("Fab", () => {
  it("aria-label 을 접근 가능한 이름으로 쓴다", () => {
    render(
      <Fab aria-label="기록 추가">
        <svg aria-hidden="true" />
      </Fab>,
    );
    expect(
      screen.getByRole("button", { name: "기록 추가" }),
    ).toBeInTheDocument();
  });

  it("클릭을 전달한다", async () => {
    const onClick = vi.fn();
    render(
      <Fab aria-label="기록 추가" onClick={onClick}>
        <svg aria-hidden="true" />
      </Fab>,
    );
    await userEvent.click(screen.getByRole("button", { name: "기록 추가" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("접근성 위반이 없다", async () => {
    const { container } = render(
      <Fab aria-label="기록 추가">
        <svg aria-hidden="true" />
      </Fab>,
    );
    await expectNoA11yViolations(container);
  });
});
```

- [x] **Step 2: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/components/ui/Button.test.tsx
```

기대: `./Button`·`./IconButton`·`./Fab` 모듈을 찾을 수 없어 실패.

- [x] **Step 3: `Button.module.css` 작성**

`frontend/src/components/ui/Button.module.css`를 만든다.

```css
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  border: var(--bevel-width) solid var(--border);
  border-radius: var(--radius-md);
  font-family: var(--font-body);
  font-size: var(--text-body-md);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
  text-decoration: none;
  transition:
    transform var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out);
}

/* 눌림은 섀도 오프셋만큼 면을 내려앉힌다. 로고의 (+2,+2) 드롭섀도를 모션으로 재사용한다 */
.button:active:not(:disabled) {
  transform: translate(var(--space-bevel), var(--space-bevel));
  box-shadow: none;
}

.button:disabled {
  background: var(--surface-sunken);
  color: var(--content-muted);
  border-color: var(--border-subtle);
  box-shadow: none;
  cursor: not-allowed;
}

.fill {
  background: var(--interactive);
  color: var(--content-on-fill);
  box-shadow: var(--shadow-hard-sm);
}

.fill:hover:not(:disabled) {
  background: var(--interactive-hover);
}

.outline {
  background: var(--surface);
  color: var(--interactive);
  box-shadow: var(--shadow-hard-sm);
}

.outline:hover:not(:disabled) {
  background: var(--surface-tint);
}

/* 보더를 투명으로 둬서 다른 variant 와 크기가 어긋나지 않게 한다 */
.ghost {
  background: transparent;
  color: var(--interactive);
  border-color: transparent;
}

.ghost:hover:not(:disabled) {
  background: var(--surface-tint);
}

.danger {
  background: var(--danger);
  color: var(--content-on-fill);
  box-shadow: var(--shadow-hard-sm);
}

/* 36px. 44px 미만이므로 리스트 내부 인라인 액션에만 쓰고,
   주변 여백을 포함해 44 를 확보하는 것이 사용 조건이다 */
.sm {
  min-height: 36px;
  padding: var(--space-1) var(--space-3);
  font-size: var(--text-body-sm);
}

.md {
  min-height: 44px;
  padding: var(--space-2) var(--space-4);
}

.lg {
  min-height: 52px;
  padding: var(--space-3) var(--space-6);
  font-size: var(--text-body-lg);
}

/* 아이콘 전용은 정사각형이라 좌우 패딩을 없애고 최소 너비를 높이에 맞춘다 */
.iconOnly {
  padding-inline: var(--space-1);
  aspect-ratio: 1;
}
```

- [x] **Step 4: `Button.tsx` 작성**

`frontend/src/components/ui/Button.tsx`를 만든다.

```tsx
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cx } from "./cx";
import styles from "./Button.module.css";

export type ButtonVariant = "fill" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** 라벨을 유지한 채 비활성화한다. 스피너로 교체하면 버튼 너비가 튄다 */
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "fill",
      size = "md",
      loading = false,
      disabled,
      type = "button",
      className,
      ...rest
    },
    ref,
  ) {
    return (
      <button
        {...rest}
        ref={ref}
        type={type}
        className={cx(styles.button, styles[variant], styles[size], className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
      />
    );
  },
);
```

`type`의 기본값을 `'button'`으로 두는 이유: 폼 안에 놓인 버튼이 의도치 않게 submit하는 것이 가장 흔한 버그다. submit이 필요한 호출부가 명시하게 한다.

- [x] **Step 5: `IconButton.tsx` 작성**

`frontend/src/components/ui/IconButton.tsx`를 만든다.

```tsx
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cx } from "./cx";
import type { Labelled } from "./types";
import type { ButtonSize, ButtonVariant } from "./Button";
import styles from "./Button.module.css";

export type IconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-label"
> &
  Labelled & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    children: ReactNode;
  };

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(props, ref) {
    const {
      label,
      variant = "ghost",
      size = "md",
      type = "button",
      className,
      children,
      ...rest
    } = props;

    return (
      <button
        {...rest}
        ref={ref}
        type={type}
        className={cx(
          styles.button,
          styles[variant],
          styles[size],
          styles.iconOnly,
          className,
        )}
      >
        {children}
        {label !== undefined && (
          <span className="visually-hidden">{label}</span>
        )}
      </button>
    );
  },
);
```

기본 `variant`가 `Button`(`'fill'`)과 달리 `'ghost'`인 이유: 아이콘 버튼은 헤더·리스트 행처럼 이미 내용이 있는 곳에 얹히는 보조 액션이 대부분이다. 채워진 면을 기본값으로 두면 호출부마다 `variant="ghost"`를 적게 된다.

`label`을 `aria-label`이 아니라 보이지 않는 텍스트로 렌더하는 이유: 아이콘이 `aria-hidden`이므로 접근 가능한 이름이 이 텍스트 하나로 결정된다. `aria-label`을 쓰면 번역 도구가 건너뛰는 경우가 있다. `aria-label`을 직접 넘기는 분기도 `Labelled` 유니온으로 열어 뒀고 그때는 `rest`로 전달된다.

- [x] **Step 6: `Fab.module.css` 작성**

`frontend/src/components/ui/Fab.module.css`를 만든다. 위치 지정(`position: fixed` 등)은 넣지 않는다 — 어디에 뜨는지는 레이아웃의 결정이다.

```css
.fab {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  background: var(--interactive);
  color: var(--content-on-fill);
  border: var(--bevel-width) solid var(--border);
  border-radius: var(--radius-pill);
  box-shadow: var(--shadow-hard-md);
  transition:
    transform var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out);
}

.fab:hover:not(:disabled) {
  background: var(--interactive-hover);
}

.fab:active:not(:disabled) {
  transform: translate(var(--space-bevel), var(--space-bevel));
  box-shadow: var(--shadow-hard-sm);
}

.fab:disabled {
  background: var(--surface-sunken);
  color: var(--content-muted);
  border-color: var(--border-subtle);
  box-shadow: none;
  cursor: not-allowed;
}
```

- [x] **Step 7: `Fab.tsx` 작성**

`frontend/src/components/ui/Fab.tsx`를 만든다.

```tsx
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cx } from "./cx";
import type { Labelled } from "./types";
import styles from "./Fab.module.css";

export type FabProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-label"
> &
  Labelled & { children: ReactNode };

export const Fab = forwardRef<HTMLButtonElement, FabProps>(
  function Fab(props, ref) {
    const { label, type = "button", className, children, ...rest } = props;

    return (
      <button
        {...rest}
        ref={ref}
        type={type}
        className={cx(styles.fab, className)}
      >
        {children}
        {label !== undefined && (
          <span className="visually-hidden">{label}</span>
        )}
      </button>
    );
  },
);
```

- [x] **Step 8: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/components/ui/Button.test.tsx
```

기대: 18개 PASS.

- [x] **Step 9: 라벨 강제가 컴파일에서 실제로 걸리는지 확인**

`Labelled`가 타입으로 작동하는지 임시 확인한다. `frontend/src/components/ui/Button.test.tsx` 맨 아래에 잠깐 붙여 `npm run typecheck`가 **실패**하는 것을 보고, 확인 후 지운다. 커밋에 포함하지 마라.

```tsx
// 임시 확인용 — typecheck 가 실패해야 정상이다
render(<IconButton>{null}</IconButton>);
render(<Fab>{null}</Fab>);
```

```bash
cd frontend && npm run typecheck
```

기대: `label` 또는 `aria-label`이 없다는 타입 에러. 에러가 **나지 않으면** `Labelled` 유니온이 작동하지 않는 것이므로 BLOCKED로 보고하라 — 라벨 강제가 이 컴포넌트들의 접근성 계약이다.

확인 후 두 줄을 지우고 다시 `npm run typecheck`가 통과하는지 본다.

- [x] **Step 10: 전체 테스트·타입 확인**

```bash
cd frontend && npm test && npm run typecheck
```

- [x] **Step 11: 커밋**

```bash
cd .. && git add frontend/src/components/ui && git commit -m "feat: Button·IconButton·Fab 프리미티브

- Button: variant 4종(fill/outline/ghost/danger) × size 3종.
  type 기본값을 button 으로 둬 폼 안 의도치 않은 submit 을 막는다.
  loading 은 disabled + aria-busy 로 표현하고 라벨을 유지한다(너비 점프 방지)
- IconButton·Fab: Labelled 유니온으로 라벨 연결을 컴파일에서 강제.
  label 은 aria-label 대신 visually-hidden 텍스트로 렌더한다
- 눌림은 섀도를 죽이고 오프셋만큼 translate — 로고의 (+2,+2) 드롭섀도를
  모션으로 재사용한다. 블러는 쓰지 않는다
- Fab 은 위치를 지정하지 않는다. 어디에 뜨는지는 레이아웃의 결정이다

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

<a id="primitives-task-3"></a>

### Task 3: Field · Input · Textarea

**Files:**

- Create: `frontend/src/components/ui/Field.tsx`
- Create: `frontend/src/components/ui/Field.module.css`
- Create: `frontend/src/components/ui/Input.tsx`
- Create: `frontend/src/components/ui/Textarea.tsx`
- Test: `frontend/src/components/ui/Field.test.tsx`
- Test: `frontend/src/components/ui/Input.test.tsx`

**Interfaces:**

- Consumes: `cx` from `./cx`, `expectNoA11yViolations` from `@/test/axe`
- Produces:
  - `Field` — `label: string`, `hint?: string`, `error?: string`, `id?: string`, `extraDescribedBy?: string`, `className?: string`, `children: (aria: FieldAria) => ReactNode`. 배럴에서 내보내지 않는다
  - `type FieldAria = { id: string; 'aria-describedby': string | undefined; 'aria-invalid': true | undefined }`
  - `Input` — `label: string`, `hint?: string`, `error?: string`, 그 외 `<input>` 속성
  - `Textarea` — `label: string`, `hint?: string`, `error?: string`, 그 외 `<textarea>` 속성
  - `frontend/src/components/ui/Field.module.css` — 폼 6종이 공유하는 `.field`·`.label`·`.hint`·`.error`·`.control` 클래스

---

- [x] **Step 1: 실패하는 `Field` 테스트 작성**

`frontend/src/components/ui/Field.test.tsx`를 만든다. `Field`는 폼 6종의 배선을 혼자 담당하므로 직접 테스트한다.

```tsx
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Field } from "./Field";

describe("Field", () => {
  it("라벨을 컨트롤에 연결한다", () => {
    render(<Field label="이메일">{(aria) => <input {...aria} />}</Field>);
    expect(screen.getByLabelText("이메일")).toBeInTheDocument();
  });

  it("hint 를 접근 가능한 설명으로 연결한다", () => {
    render(
      <Field label="이메일" hint="회사 메일을 써주세요">
        {(aria) => <input {...aria} />}
      </Field>,
    );
    expect(screen.getByLabelText("이메일")).toHaveAccessibleDescription(
      "회사 메일을 써주세요",
    );
  });

  it("error 를 접근 가능한 설명으로 연결하고 aria-invalid 를 붙인다", () => {
    render(
      <Field label="이메일" error="형식이 올바르지 않아요">
        {(aria) => <input {...aria} />}
      </Field>,
    );
    const input = screen.getByLabelText("이메일");
    expect(input).toHaveAccessibleDescription("형식이 올바르지 않아요");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it("hint 와 error 가 함께 있으면 둘 다 설명에 넣는다", () => {
    render(
      <Field
        label="이메일"
        hint="회사 메일을 써주세요"
        error="형식이 올바르지 않아요"
      >
        {(aria) => <input {...aria} />}
      </Field>,
    );
    const description = screen
      .getByLabelText("이메일")
      .getAttribute("aria-describedby");
    expect(description?.split(" ")).toHaveLength(2);
    expect(screen.getByLabelText("이메일")).toHaveAccessibleDescription(
      /회사 메일을 써주세요.*형식이 올바르지 않아요/,
    );
  });

  it("error 를 alert 로 알린다", () => {
    render(
      <Field label="이메일" error="형식이 올바르지 않아요">
        {(aria) => <input {...aria} />}
      </Field>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "형식이 올바르지 않아요",
    );
  });

  it("hint·error 가 없으면 aria-describedby 와 aria-invalid 를 붙이지 않는다", () => {
    render(<Field label="이메일">{(aria) => <input {...aria} />}</Field>);
    const input = screen.getByLabelText("이메일");
    expect(input).not.toHaveAttribute("aria-describedby");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("extraDescribedBy 를 설명 앞에 붙인다", () => {
    render(
      <Field label="금액" extraDescribedBy="unit" hint="원 단위로 입력해주세요">
        {(aria) => (
          <>
            <input {...aria} />
            <span id="unit">원</span>
          </>
        )}
      </Field>,
    );
    const ids = screen
      .getByLabelText("금액")
      .getAttribute("aria-describedby")
      ?.split(" ");
    expect(ids?.[0]).toBe("unit");
    expect(ids).toHaveLength(2);
  });

  it("호출부가 준 id 를 쓴다", () => {
    render(
      <Field label="이메일" id="email">
        {(aria) => <input {...aria} />}
      </Field>,
    );
    expect(screen.getByLabelText("이메일")).toHaveAttribute("id", "email");
  });

  it("id 를 주지 않으면 필드마다 다른 id 를 만든다", () => {
    render(
      <>
        <Field label="이름">{(aria) => <input {...aria} />}</Field>
        <Field label="별명">{(aria) => <input {...aria} />}</Field>
      </>,
    );
    const first = screen.getByLabelText("이름").getAttribute("id");
    const second = screen.getByLabelText("별명").getAttribute("id");
    expect(first).toBeTruthy();
    expect(first).not.toBe(second);
  });
});
```

- [x] **Step 2: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/components/ui/Field.test.tsx
```

기대: `./Field` 모듈을 찾을 수 없어 실패.

- [x] **Step 3: `Field.module.css` 작성**

```css
.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.label {
  font-size: var(--text-body-sm);
  font-weight: var(--weight-semibold);
  color: var(--content);
}

.hint {
  margin: 0;
  font-size: var(--text-body-sm);
  color: var(--content-muted);
}

.error {
  margin: 0;
  font-size: var(--text-body-sm);
  color: var(--danger);
}

/* 폼 컨트롤 공통 표면. Input·Textarea·Select·FileInput·DateTimeField 가 함께 쓴다.
   AmountInput 은 input 과 단위 표기를 묶어야 해서 자기 표면을 따로 갖는다 */
.control {
  min-height: 44px;
  padding: var(--space-2) var(--space-3);
  background: var(--surface-sunken);
  color: var(--content);
  border: var(--bevel-width) solid var(--border);
  border-radius: var(--radius-md);
  font-family: var(--font-body);
  font-size: var(--text-body-md);
}

.control[aria-invalid="true"] {
  border-color: var(--danger);
}

.control:disabled {
  color: var(--content-muted);
  border-color: var(--border-subtle);
  cursor: not-allowed;
}
```

- [x] **Step 4: `Field.tsx` 작성**

```tsx
import { useId, type ReactNode } from "react";
import { cx } from "./cx";
import styles from "./Field.module.css";

/** Field 가 계산해 컨트롤에 그대로 펼치는 속성들 */
export interface FieldAria {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
}

export interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
  /** 컨트롤에 추가로 연결할 설명 요소의 id. AmountInput 의 단위 표기('원')처럼
      Field 가 알 수 없는 설명이 있을 때 쓴다 */
  extraDescribedBy?: string;
  className?: string;
  children: (aria: FieldAria) => ReactNode;
}

/** 폼 6종의 label·hint·error 배선을 한곳에 모은다. 각 컴포넌트가 같은 useId·
    aria-describedby 조립을 반복하면 한 곳만 틀려도 알아채기 어렵다 */
export function Field({
  label,
  hint,
  error,
  id,
  extraDescribedBy,
  className,
  children,
}: FieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;

  const describedBy = cx(extraDescribedBy, hint && hintId, error && errorId);

  return (
    <div className={cx(styles.field, className)}>
      <label className={styles.label} htmlFor={controlId}>
        {label}
      </label>

      {children({
        id: controlId,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
      })}

      {hint && (
        <p className={styles.hint} id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className={styles.error} id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
```

`children`을 함수로 받는 이유: 컨트롤이 `<input>`·`<textarea>`·`<select>`·`<fieldset>`으로 다르기 때문에 `Field`가 직접 렌더할 수 없다. 그렇다고 각 컴포넌트가 배선을 복제하면 한 곳만 틀려도 알아채기 어렵다. 계산된 속성만 넘기고 요소는 호출부가 만든다.

**스프레드 순서는 `{...rest}` 다음 `{...aria}`로 고정한다.** 호출부가 `aria-describedby`를 직접 넘겨도 `Field`의 계산값이 이긴다. 설명 연결의 단일 소유자를 `Field`로 두는 쪽이 안전하다 — 두 값을 병합하면 중복 id·순서 문제가 생기고, 호출부가 이기게 하면 `hint`·`error`가 조용히 낭독기에서 사라진다. 추가 설명이 필요한 호출부는 `hint`를 쓴다.

- [x] **Step 5: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/components/ui/Field.test.tsx
```

기대: 9개 PASS.

- [x] **Step 6: 실패하는 `Input`·`Textarea` 테스트 작성**

`frontend/src/components/ui/Input.test.tsx`를 만든다.

```tsx
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expectNoA11yViolations } from "@/test/axe";
import { Input } from "./Input";
import { Textarea } from "./Textarea";

describe("Input", () => {
  it("라벨로 찾을 수 있다", () => {
    render(<Input label="이메일" />);
    expect(screen.getByLabelText("이메일")).toBeInTheDocument();
  });

  it("입력을 호출부에 전달한다", async () => {
    const onChange = vi.fn();
    render(<Input label="이메일" onChange={onChange} />);
    await userEvent.type(screen.getByLabelText("이메일"), "a");
    expect(onChange).toHaveBeenCalled();
  });

  it("hint 를 설명으로 연결한다", () => {
    render(<Input label="이메일" hint="회사 메일을 써주세요" />);
    expect(screen.getByLabelText("이메일")).toHaveAccessibleDescription(
      "회사 메일을 써주세요",
    );
  });

  it("error 를 설명·aria-invalid·alert 로 연결한다", () => {
    render(<Input label="이메일" error="형식이 올바르지 않아요" />);
    expect(screen.getByLabelText("이메일")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "형식이 올바르지 않아요",
    );
  });

  it("rest 속성을 네이티브 input 에 전달한다", () => {
    render(<Input label="이메일" type="email" autoComplete="email" />);
    const input = screen.getByLabelText("이메일");
    expect(input).toHaveAttribute("type", "email");
    expect(input).toHaveAttribute("autoComplete", "email");
  });

  it("ref 를 네이티브 input 으로 포워딩한다", () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input label="이메일" ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it("disabled 를 반영한다", () => {
    render(<Input label="이메일" disabled />);
    expect(screen.getByLabelText("이메일")).toBeDisabled();
  });

  it("접근성 위반이 없다", async () => {
    const { container } = render(
      <Input label="이메일" hint="회사 메일을 써주세요" />,
    );
    await expectNoA11yViolations(container);
  });
});

describe("Textarea", () => {
  it("라벨로 찾을 수 있다", () => {
    render(<Textarea label="메모" />);
    expect(screen.getByLabelText("메모")).toBeInTheDocument();
  });

  it("입력을 호출부에 전달한다", async () => {
    const onChange = vi.fn();
    render(<Textarea label="메모" onChange={onChange} />);
    await userEvent.type(screen.getByLabelText("메모"), "a");
    expect(onChange).toHaveBeenCalled();
  });

  it("error 를 aria-invalid 와 alert 로 연결한다", () => {
    render(<Textarea label="메모" error="200자 이내로 써주세요" />);
    expect(screen.getByLabelText("메모")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "200자 이내로 써주세요",
    );
  });

  it("rest 속성을 네이티브 textarea 에 전달한다", () => {
    render(<Textarea label="메모" rows={5} maxLength={200} />);
    const textarea = screen.getByLabelText("메모");
    expect(textarea).toHaveAttribute("rows", "5");
    expect(textarea).toHaveAttribute("maxLength", "200");
  });

  it("ref 를 네이티브 textarea 로 포워딩한다", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea label="메모" ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement);
  });

  it("접근성 위반이 없다", async () => {
    const { container } = render(<Textarea label="메모" />);
    await expectNoA11yViolations(container);
  });
});
```

- [x] **Step 7: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/components/ui/Input.test.tsx
```

기대: `./Input`·`./Textarea` 모듈을 찾을 수 없어 실패.

- [x] **Step 8: `Input.tsx` 작성**

```tsx
import { forwardRef, type InputHTMLAttributes } from "react";
import { cx } from "./cx";
import { Field } from "./Field";
import styles from "./Field.module.css";

export interface InputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id"
> {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, id, className, fieldClassName, ...rest },
  ref,
) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      id={id}
      className={fieldClassName}
    >
      {(aria) => (
        <input
          {...rest}
          {...aria}
          ref={ref}
          className={cx(styles.control, className)}
        />
      )}
    </Field>
  );
});
```

`className`과 `fieldClassName`을 나누는 이유: 컨트롤 자체를 꾸미는 경우와 라벨·오류를 포함한 필드 전체 배치를 조정하는 경우가 다르다. 하나로 합치면 호출부가 어느 쪽에 붙는지 매번 확인해야 한다.

- [x] **Step 9: `Textarea.tsx` 작성**

```tsx
import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cx } from "./cx";
import { Field } from "./Field";
import styles from "./Field.module.css";

export interface TextareaProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "id"
> {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    { label, hint, error, id, className, fieldClassName, rows = 3, ...rest },
    ref,
  ) {
    return (
      <Field
        label={label}
        hint={hint}
        error={error}
        id={id}
        className={fieldClassName}
      >
        {(aria) => (
          <textarea
            {...rest}
            {...aria}
            ref={ref}
            rows={rows}
            className={cx(styles.control, className)}
          />
        )}
      </Field>
    );
  },
);
```

- [x] **Step 10: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/components/ui/Input.test.tsx
```

기대: 14개 PASS.

- [x] **Step 11: 전체 테스트·타입 확인**

```bash
cd frontend && npm test && npm run typecheck
```

- [x] **Step 12: 커밋**

```bash
cd .. && git add frontend/src/components/ui && git commit -m "feat: Field·Input·Textarea 프리미티브

- Field: 폼 6종의 label·hint·error 와 aria-describedby·aria-invalid 배선을
  한곳에 모았다. 컨트롤 요소가 input/textarea/select/fieldset 으로 달라
  children 을 함수로 받아 계산된 속성만 넘긴다. 배럴에서 내보내지 않는다
- error 는 role=alert 로 알리고 hint 와 함께 있으면 둘 다 설명에 넣는다
- className(컨트롤)과 fieldClassName(필드 전체)을 분리 — 하나로 합치면
  호출부가 어느 쪽에 붙는지 매번 확인해야 한다

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

<a id="primitives-task-4"></a>

### Task 4: Amount · AmountInput

**Files:**

- Create: `frontend/src/components/ui/Amount.tsx`
- Create: `frontend/src/components/ui/Amount.module.css`
- Create: `frontend/src/components/ui/AmountInput.tsx`
- Create: `frontend/src/components/ui/AmountInput.module.css`
- Test: `frontend/src/components/ui/Amount.test.tsx`
- Test: `frontend/src/components/ui/AmountInput.test.tsx`

**Interfaces:**

- Consumes: `cx` from `./cx`, `Field` from `./Field`(Task 3), `expectNoA11yViolations` from `@/test/axe`
- Produces:
  - `Amount` — `value: number`, `type?: 'expense' | 'income'`, `size?: 'sm' | 'md' | 'lg'`(기본 `'md'`), 그 외 `<span>` 속성
  - `AmountInput` — `label: string`, `value: number`, `onValueChange: (value: number) => void`, `hint?: string`, `error?: string`, `id?: string`, `fieldClassName?: string`, 그 외 `<input>` 속성(`value`·`onChange`·`type`·`inputMode`·`id` 제외)
  - `AmountType` 타입

---

- [x] **Step 1: 실패하는 `Amount` 테스트 작성**

`frontend/src/components/ui/Amount.test.tsx`를 만든다.

```tsx
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { expectNoA11yViolations } from "@/test/axe";
import { Amount } from "./Amount";

describe("Amount", () => {
  it("천 단위로 끊어 원 단위로 보여준다", () => {
    render(<Amount value={82400} />);
    expect(screen.getByText("82,400원")).toBeInTheDocument();
  });

  it("축약하지 않는다", () => {
    // 설계서 확정 사항: 금액 축약 없이 원 단위 표기
    render(<Amount value={12345678} />);
    expect(screen.getByText("12,345,678원")).toBeInTheDocument();
  });

  it("0 을 그대로 보여준다", () => {
    render(<Amount value={0} />);
    expect(screen.getByText("0원")).toBeInTheDocument();
  });

  it("지출에 마이너스 부호를 붙인다", () => {
    render(<Amount value={82400} type="expense" />);
    expect(screen.getByText("−82,400원")).toBeInTheDocument();
  });

  it("수입에 플러스 부호를 붙인다", () => {
    render(<Amount value={82400} type="income" />);
    expect(screen.getByText("+82,400원")).toBeInTheDocument();
  });

  it('지출을 낭독기에 "지출"이라는 말로 알린다', () => {
    // 지출/수입 두 색의 상호 대비는 1.12 라 색만으로는 구분되지 않는다
    render(<Amount value={82400} type="expense" />);
    expect(screen.getByText("지출 82,400원")).toBeInTheDocument();
  });

  it('수입을 낭독기에 "수입"이라는 말로 알린다', () => {
    render(<Amount value={82400} type="income" />);
    expect(screen.getByText("수입 82,400원")).toBeInTheDocument();
  });

  it("type 이 없으면 부호도 유형 표기도 없고 텍스트가 한 번만 들어간다", () => {
    render(<Amount value={82400} />);
    expect(screen.queryByText("−82,400원")).not.toBeInTheDocument();
    expect(screen.queryByText("+82,400원")).not.toBeInTheDocument();
    // getByText 는 둘 이상 찾으면 던진다. 이 단정이 중복 렌더를 잡는다
    expect(screen.getAllByText("82,400원")).toHaveLength(1);
  });

  it("음수를 넘겨도 부호가 겹치지 않는다", () => {
    // 부호는 type 이 결정한다. value 의 음수 여부로 이중 부호가 생기면 안 된다
    render(<Amount value={-82400} type="expense" />);
    expect(screen.getByText("−82,400원")).toBeInTheDocument();
  });

  it("rest 속성을 전달한다", () => {
    render(<Amount value={100} data-testid="total" />);
    expect(screen.getByTestId("total")).toBeInTheDocument();
  });

  it("호출부 className 을 유지한다", () => {
    render(<Amount value={100} className="custom" data-testid="total" />);
    expect(screen.getByTestId("total")).toHaveClass("custom");
  });

  it("접근성 위반이 없다", async () => {
    const { container } = render(<Amount value={82400} type="expense" />);
    await expectNoA11yViolations(container);
  });
});
```

- [x] **Step 2: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/components/ui/Amount.test.tsx
```

기대: `./Amount` 모듈을 찾을 수 없어 실패.

- [x] **Step 3: `Amount.module.css` 작성**

```css
.amount {
  font-family: var(--font-amount);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.sm {
  font-size: var(--text-pixel-sm);
}

.md {
  font-size: var(--text-pixel-md);
}

.lg {
  font-size: var(--text-pixel-lg);
}

.expense {
  color: var(--data-expense);
}

.income {
  color: var(--data-income);
}
```

- [x] **Step 4: `Amount.tsx` 작성**

```tsx
import type { HTMLAttributes } from "react";
import { cx } from "./cx";
import styles from "./Amount.module.css";

export type AmountType = "expense" | "income";

export interface AmountProps extends HTMLAttributes<HTMLSpanElement> {
  value: number;
  type?: AmountType;
  size?: "sm" | "md" | "lg";
}

const SIGN: Record<AmountType, string> = { expense: "−", income: "+" };
const WORD: Record<AmountType, string> = { expense: "지출", income: "수입" };

const formatter = new Intl.NumberFormat("ko-KR");

export function Amount({
  value,
  type,
  size = "md",
  className,
  ...rest
}: AmountProps) {
  // 부호는 type 이 결정한다. value 의 음수 여부까지 부호로 반영하면 이중 부호가 된다
  const formatted = `${formatter.format(Math.abs(value))}원`;
  const visible = type ? `${SIGN[type]}${formatted}` : formatted;
  const spoken = type ? `${WORD[type]} ${formatted}` : formatted;

  return (
    <span
      {...rest}
      className={cx(
        styles.amount,
        styles[size],
        type && styles[type],
        className,
      )}
    >
      {type ? (
        <>
          <span className="visually-hidden">{spoken}</span>
          <span aria-hidden="true">{visible}</span>
        </>
      ) : (
        formatted
      )}
    </span>
  );
}
```

`type`이 없을 때 텍스트를 쪼개지 않는 이유: 부호도 유형 표기도 없으면 보이는 텍스트와 낭독기 텍스트가 완전히 같다. 그때 두 개로 쪼개면 같은 문자열이 DOM에 두 번 들어가 테스트의 `getByText`가 둘을 찾고, 낭독기도 상황에 따라 중복해 읽는다.

`aria-label`을 `<span>`에 걸지 않고 보이지 않는 텍스트를 쓰는 이유: `aria-label`은 역할이 없는 `<span>`(role=generic)에서 일부 보조기기가 무시한다. 보이지 않는 텍스트는 어디서나 읽힌다.

부호 문자는 하이픈(`-`)이 아니라 유니코드 마이너스(`−`, U+2212)다. 픽셀 서체의 `unicode-range`에 이 코드포인트가 포함돼 있다(스펙 §4-2).

- [x] **Step 5: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/components/ui/Amount.test.tsx
```

기대: 12개 PASS.

- [x] **Step 6: 실패하는 `AmountInput` 테스트 작성**

`frontend/src/components/ui/AmountInput.test.tsx`를 만든다.

```tsx
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expectNoA11yViolations } from "@/test/axe";
import { AmountInput } from "./AmountInput";

/** 제어 컴포넌트라 부모가 값을 되돌려줘야 키 입력이 누적된다 */
function Harness({ initial = 0 }: { initial?: number }) {
  const [value, setValue] = useState(initial);
  return <AmountInput label="금액" value={value} onValueChange={setValue} />;
}

describe("AmountInput", () => {
  it("라벨로 찾을 수 있다", () => {
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText(/금액/)).toBeInTheDocument();
  });

  it("type 은 text, inputMode 는 numeric 이다", () => {
    // type="number" 는 휠 스크롤로 값이 바뀌고 콤마가 섞이면 valueAsNumber 가 NaN 이 된다
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    const input = screen.getByLabelText(/금액/);
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveAttribute("inputMode", "numeric");
  });

  it("숫자를 입력하면 정수로 넘긴다", async () => {
    const onValueChange = vi.fn();
    render(
      <AmountInput label="금액" value={0} onValueChange={onValueChange} />,
    );
    await userEvent.type(screen.getByLabelText(/금액/), "8");
    expect(onValueChange).toHaveBeenLastCalledWith(8);
  });

  it("입력값을 천 단위로 끊어 보여준다", async () => {
    render(<Harness />);
    await userEvent.type(screen.getByLabelText(/금액/), "82400");
    expect(screen.getByLabelText(/금액/)).toHaveValue("82,400");
  });

  it("콤마·문자가 섞인 입력에서 숫자만 남긴다", async () => {
    // 부모가 값을 되돌려주지 않으면 키 입력이 누적되지 않아 Harness 가 필요하다
    render(<Harness />);
    await userEvent.type(screen.getByLabelText(/금액/), "a8,2b4");
    expect(screen.getByLabelText(/금액/)).toHaveValue("824");
  });

  it("전부 지우면 0 을 넘긴다", async () => {
    const onValueChange = vi.fn();
    render(
      <AmountInput label="금액" value={824} onValueChange={onValueChange} />,
    );
    await userEvent.clear(screen.getByLabelText(/금액/));
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it("값이 0 이면 빈 칸으로 둔다", () => {
    // 0 을 표시하면 사용자가 지우고 입력해야 한다
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText(/금액/)).toHaveValue("");
  });

  it("12자리를 넘는 입력을 자른다", async () => {
    render(<Harness />);
    await userEvent.type(screen.getByLabelText(/금액/), "12345678901234");
    expect(screen.getByLabelText(/금액/)).toHaveValue("123,456,789,012");
  });

  it("단위를 접근 가능한 설명으로 연결한다", () => {
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText(/금액/)).toHaveAccessibleDescription(/원/);
  });

  it("error 가 있으면 aria-invalid 와 alert 를 붙인다", () => {
    render(
      <AmountInput
        label="금액"
        value={0}
        onValueChange={vi.fn()}
        error="금액을 입력해주세요"
      />,
    );
    expect(screen.getByLabelText(/금액/)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("alert")).toHaveTextContent("금액을 입력해주세요");
  });

  it("error 를 접근 가능한 설명으로 연결한다", () => {
    render(
      <AmountInput
        label="금액"
        value={0}
        onValueChange={vi.fn()}
        error="금액을 입력해주세요"
      />,
    );
    expect(screen.getByLabelText(/금액/)).toHaveAccessibleDescription(
      /금액을 입력해주세요/,
    );
  });

  it("error 가 없으면 aria-invalid 를 붙이지 않는다", () => {
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText(/금액/)).not.toHaveAttribute("aria-invalid");
  });

  it("접근성 위반이 없다", async () => {
    const { container } = render(
      <AmountInput label="금액" value={82400} onValueChange={vi.fn()} />,
    );
    await expectNoA11yViolations(container);
  });
});
```

- [x] **Step 7: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/components/ui/AmountInput.test.tsx
```

기대: `./AmountInput` 모듈을 찾을 수 없어 실패.

- [x] **Step 8: `AmountInput.module.css` 작성**

`.field`·`.label`·`.error`는 `Field.module.css`에 이미 있으므로 다시 만들지 않는다. 이 파일은 금액 입력 고유의 표면만 갖는다.

```css
/* input 과 단위 표기를 한 테두리 안에 묶는다. 금액은 52px 로 다른 필드보다 높다 */
.control {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 52px;
  padding: var(--space-2) var(--space-3);
  background: var(--surface-sunken);
  border: var(--bevel-width) solid var(--border);
  border-radius: var(--radius-md);
}

.control:focus-within {
  outline: var(--bevel-width) solid var(--focus-ring);
  outline-offset: var(--space-bevel);
}

.control[data-invalid="true"] {
  border-color: var(--danger);
}

.input {
  flex: 1;
  min-width: 0;
  background: none;
  border: none;
  font-family: var(--font-amount);
  font-size: var(--text-pixel-md);
  font-variant-numeric: tabular-nums;
  color: var(--content);
  text-align: right;
}

/* 컨테이너가 focus-within 으로 링을 그리므로 입력 자체의 링은 이중이 된다 */
.input:focus {
  outline: none;
}

.unit {
  font-family: var(--font-body);
  font-size: var(--text-body-md);
  color: var(--content-muted);
}
```

- [x] **Step 9: `AmountInput.tsx` 작성**

```tsx
import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cx } from "./cx";
import { Field } from "./Field";
import styles from "./AmountInput.module.css";

/** 원 단위 정수. 12자리면 999,999,999,999 원까지 담는다 */
const MAX_DIGITS = 12;

const formatter = new Intl.NumberFormat("ko-KR");

export interface AmountInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "type" | "inputMode" | "id"
> {
  label: string;
  value: number;
  onValueChange: (value: number) => void;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
}

export const AmountInput = forwardRef<HTMLInputElement, AmountInputProps>(
  function AmountInput(
    {
      label,
      value,
      onValueChange,
      hint,
      error,
      id,
      className,
      fieldClassName,
      ...rest
    },
    ref,
  ) {
    const unitId = useId();

    return (
      <Field
        label={label}
        hint={hint}
        error={error}
        id={id}
        extraDescribedBy={unitId}
        className={fieldClassName}
      >
        {(aria) => (
          <div
            className={cx(styles.control, className)}
            data-invalid={error ? "true" : undefined}
          >
            <input
              {...rest}
              {...aria}
              ref={ref}
              className={styles.input}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              // 0 을 표시하면 사용자가 지우고 입력해야 한다
              value={value === 0 ? "" : formatter.format(value)}
              onChange={(event) => {
                const digits = event.target.value
                  .replace(/\D/g, "")
                  .slice(0, MAX_DIGITS);
                onValueChange(digits === "" ? 0 : Number(digits));
              }}
            />
            <span className={styles.unit} id={unitId}>
              원
            </span>
          </div>
        )}
      </Field>
    );
  },
);
```

`Field`를 쓰는 이유: 라벨·오류 렌더와 `useId`·`aria-describedby` 조립을 직접 하면 `Field`와 같은 로직이 두 곳에 생긴다. 단위 표기만 `Field`가 모르는 설명이므로 `extraDescribedBy`로 넘긴다. `data-invalid`는 테두리 색을 바꾸기 위한 것이고 `aria-invalid`는 `Field`가 컨트롤에 직접 붙인다.

`type="number"`를 쓰지 않는 이유 세 가지:

1. 휠 스크롤·스피너로 값이 의도 없이 바뀐다
2. 콤마가 포함된 문자열에서 `valueAsNumber`가 `NaN`이 된다
3. 한글 IME 활성 상태의 입력 처리가 브라우저마다 다르다

**알려진 한계:** 표시값을 매 렌더 `props.value`에서 다시 만들기 때문에, 문자열 중간을 편집하면 커서가 끝으로 간다. 금액은 왼쪽에서 오른쪽으로 입력하는 것이 일반적이라 수용 가능한 범위로 판단했다. 실사용에서 문제가 되면 커서 위치 보정을 별건으로 다룬다.

- [x] **Step 10: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/components/ui/AmountInput.test.tsx
```

기대: 13개 PASS.

- [x] **Step 11: 전체 테스트·타입 확인**

```bash
cd frontend && npm test && npm run typecheck
```

- [x] **Step 12: 커밋**

```bash
cd .. && git add frontend/src/components/ui && git commit -m "feat: Amount·AmountInput 프리미티브

- Amount: 부호(−/+)와 유형 표기(지출/수입)를 자동 병기하며 끌 수 없다.
  두 색의 상호 대비가 1.12 뿐이라 색만으로는 구분되지 않는 것이 전제다.
  낭독기용 텍스트는 aria-label 이 아니라 visually-hidden 으로 넣는다
  (role=generic 인 span 의 aria-label 을 무시하는 보조기기가 있다)
- 부호는 하이픈이 아니라 유니코드 마이너스(U+2212). 픽셀 서체의
  unicode-range 에 포함된 코드포인트다
- AmountInput: type=\"text\" + inputMode=\"numeric\". type=\"number\" 는
  휠로 값이 바뀌고 콤마 입력 시 valueAsNumber 가 NaN 이 된다
- 단위 '원'을 aria-describedby 로 연결해 낭독기가 단위를 읽게 한다

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

<a id="primitives-task-5"></a>

### Task 5: Select · Switch · RadioGroup

**Files:**

- Create: `frontend/src/components/ui/Select.tsx`
- Create: `frontend/src/components/ui/Switch.tsx`
- Create: `frontend/src/components/ui/Switch.module.css`
- Create: `frontend/src/components/ui/RadioGroup.tsx`
- Create: `frontend/src/components/ui/RadioGroup.module.css`
- Test: `frontend/src/components/ui/Select.test.tsx`
- Test: `frontend/src/components/ui/Switch.test.tsx`
- Test: `frontend/src/components/ui/RadioGroup.test.tsx`

**Interfaces:**

- Consumes: `cx` from `./cx`, `Field` from `./Field`, `Field.module.css`, `expectNoA11yViolations` from `@/test/axe`
- Produces:
  - `type SelectOption = { value: string; label: string; disabled?: boolean }`
  - `Select` — `label: string`, `options: SelectOption[]`, `placeholder?: string`, `hint?: string`, `error?: string`, 그 외 `<select>` 속성
  - `Switch` — `label: string`, `checked: boolean`, `onCheckedChange: (checked: boolean) => void`, `description?: string`, 그 외 `<input>` 속성(`type`·`checked`·`onChange` 제외)
  - `type RadioOption = { value: string; label: string; disabled?: boolean }`
  - `RadioGroup` — `label: string`, `name: string`, `options: RadioOption[]`, `value: string`, `onValueChange: (value: string) => void`, `error?: string`

---

- [x] **Step 1: 실패하는 `Select` 테스트 작성**

`frontend/src/components/ui/Select.test.tsx`를 만든다.

```tsx
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expectNoA11yViolations } from "@/test/axe";
import { Select } from "./Select";

const OPTIONS = [
  { value: "card", label: "카드" },
  { value: "cash", label: "현금" },
  { value: "transfer", label: "계좌이체", disabled: true },
];

describe("Select", () => {
  it("라벨로 찾을 수 있다", () => {
    render(
      <Select
        label="결제수단"
        options={OPTIONS}
        value="card"
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("결제수단")).toBeInTheDocument();
  });

  it("옵션을 전부 렌더한다", () => {
    render(
      <Select
        label="결제수단"
        options={OPTIONS}
        value="card"
        onChange={vi.fn()}
      />,
    );
    expect(screen.getAllByRole("option")).toHaveLength(3);
  });

  it("선택을 호출부에 전달한다", async () => {
    const onChange = vi.fn();
    render(
      <Select
        label="결제수단"
        options={OPTIONS}
        value="card"
        onChange={onChange}
      />,
    );
    await userEvent.selectOptions(screen.getByLabelText("결제수단"), "cash");
    expect(onChange).toHaveBeenCalled();
  });

  it("disabled 옵션을 비활성으로 렌더한다", () => {
    render(
      <Select
        label="결제수단"
        options={OPTIONS}
        value="card"
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("option", { name: "계좌이체" })).toBeDisabled();
  });

  it("placeholder 를 값 없는 첫 옵션으로 넣는다", () => {
    render(
      <Select
        label="결제수단"
        options={OPTIONS}
        placeholder="선택해주세요"
        value=""
        onChange={vi.fn()}
      />,
    );
    const placeholder = screen.getByRole("option", { name: "선택해주세요" });
    expect(placeholder).toHaveValue("");
    expect(screen.getAllByRole("option")[0]).toBe(placeholder);
  });

  it("error 를 aria-invalid 와 alert 로 연결한다", () => {
    render(
      <Select
        label="결제수단"
        options={OPTIONS}
        value=""
        onChange={vi.fn()}
        error="결제수단을 선택해주세요"
      />,
    );
    expect(screen.getByLabelText("결제수단")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "결제수단을 선택해주세요",
    );
  });

  it("ref 를 네이티브 select 로 포워딩한다", () => {
    const ref = createRef<HTMLSelectElement>();
    render(
      <Select
        label="결제수단"
        options={OPTIONS}
        value="card"
        onChange={vi.fn()}
        ref={ref}
      />,
    );
    expect(ref.current).toBeInstanceOf(HTMLSelectElement);
  });

  it("접근성 위반이 없다", async () => {
    const { container } = render(
      <Select
        label="결제수단"
        options={OPTIONS}
        value="card"
        onChange={vi.fn()}
      />,
    );
    await expectNoA11yViolations(container);
  });
});
```

- [x] **Step 2: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/components/ui/Select.test.tsx
```

기대: `./Select` 모듈을 찾을 수 없어 실패.

- [x] **Step 3: `Select.tsx` 작성**

```tsx
import { forwardRef, type SelectHTMLAttributes } from "react";
import { cx } from "./cx";
import { Field } from "./Field";
import styles from "./Field.module.css";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  "id"
> {
  label: string;
  options: SelectOption[];
  placeholder?: string;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select(
    {
      label,
      options,
      placeholder,
      hint,
      error,
      id,
      className,
      fieldClassName,
      ...rest
    },
    ref,
  ) {
    return (
      <Field
        label={label}
        hint={hint}
        error={error}
        id={id}
        className={fieldClassName}
      >
        {(aria) => (
          <select
            {...rest}
            {...aria}
            ref={ref}
            className={cx(styles.control, className)}
          >
            {placeholder !== undefined && (
              <option value="">{placeholder}</option>
            )}
            {options.map((option) => (
              <option
                key={option.value}
                value={option.value}
                disabled={option.disabled}
              >
                {option.label}
              </option>
            ))}
          </select>
        )}
      </Field>
    );
  },
);
```

- [x] **Step 4: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/components/ui/Select.test.tsx
```

기대: 8개 PASS.

- [x] **Step 5: 실패하는 `Switch` 테스트 작성**

`frontend/src/components/ui/Switch.test.tsx`를 만든다.

```tsx
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expectNoA11yViolations } from "@/test/axe";
import { Switch } from "./Switch";

describe("Switch", () => {
  it("switch 역할로 노출된다", () => {
    render(
      <Switch
        label="고정 거래로 등록"
        checked={false}
        onCheckedChange={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("switch", { name: "고정 거래로 등록" }),
    ).toBeInTheDocument();
  });

  it("checked 를 반영한다", () => {
    render(
      <Switch label="고정 거래로 등록" checked onCheckedChange={vi.fn()} />,
    );
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("클릭하면 반대 값을 넘긴다", async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="고정 거래로 등록"
        checked={false}
        onCheckedChange={onCheckedChange}
      />,
    );
    await userEvent.click(screen.getByRole("switch"));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("켜진 상태에서 클릭하면 false 를 넘긴다", async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="고정 거래로 등록"
        checked
        onCheckedChange={onCheckedChange}
      />,
    );
    await userEvent.click(screen.getByRole("switch"));
    expect(onCheckedChange).toHaveBeenCalledWith(false);
  });

  it("라벨 클릭으로도 토글된다", async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="고정 거래로 등록"
        checked={false}
        onCheckedChange={onCheckedChange}
      />,
    );
    await userEvent.click(screen.getByText("고정 거래로 등록"));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("키보드 스페이스로 토글된다", async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="고정 거래로 등록"
        checked={false}
        onCheckedChange={onCheckedChange}
      />,
    );
    screen.getByRole("switch").focus();
    await userEvent.keyboard(" ");
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("description 을 설명으로 연결한다", () => {
    render(
      <Switch
        label="고정 거래로 등록"
        description="매달 같은 날에 자동으로 기록해요"
        checked={false}
        onCheckedChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("switch")).toHaveAccessibleDescription(
      "매달 같은 날에 자동으로 기록해요",
    );
  });

  it("disabled 를 반영하고 클릭이 전달되지 않는다", async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="고정 거래로 등록"
        checked={false}
        onCheckedChange={onCheckedChange}
        disabled
      />,
    );
    expect(screen.getByRole("switch")).toBeDisabled();
    await userEvent.click(screen.getByRole("switch"));
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("접근성 위반이 없다", async () => {
    const { container } = render(
      <Switch
        label="고정 거래로 등록"
        checked={false}
        onCheckedChange={vi.fn()}
      />,
    );
    await expectNoA11yViolations(container);
  });
});
```

- [x] **Step 6: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/components/ui/Switch.test.tsx
```

기대: `./Switch` 모듈을 찾을 수 없어 실패.

- [x] **Step 7: `Switch.module.css` 작성**

```css
/* 행 전체를 44px 로 잡아 트랙이 24px 이어도 터치 타깃을 확보한다 */
.row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 44px;
}

.text {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  flex: 1;
  min-width: 0;
}

.label {
  font-size: var(--text-body-md);
  color: var(--content);
}

.description {
  margin: 0;
  font-size: var(--text-body-sm);
  color: var(--content-muted);
}

.track {
  flex: none;
  appearance: none;
  position: relative;
  width: 44px;
  height: 24px;
  margin: 0;
  background: var(--surface-sunken);
  border: var(--bevel-width) solid var(--border);
  border-radius: var(--radius-pill);
  transition: background-color var(--duration-fast) var(--ease-out);
}

.track::after {
  content: "";
  position: absolute;
  inset-block: 2px;
  inset-inline-start: 2px;
  width: 16px;
  background: var(--content);
  border-radius: var(--radius-pill);
  transition: translate var(--duration-fast) var(--ease-out);
}

.track:checked {
  background: var(--interactive);
}

.track:checked::after {
  background: var(--content-on-fill);
  translate: 20px 0;
}

.track:disabled {
  border-color: var(--border-subtle);
  cursor: not-allowed;
}

.track:disabled::after {
  background: var(--content-muted);
}
```

- [x] **Step 8: `Switch.tsx` 작성**

```tsx
import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cx } from "./cx";
import styles from "./Switch.module.css";

export interface SwitchProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "checked" | "onChange" | "id"
> {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  description?: string;
  id?: string;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { label, checked, onCheckedChange, description, id, className, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;

  return (
    <div className={cx(styles.row, className)}>
      <span className={styles.text}>
        <label className={styles.label} htmlFor={inputId}>
          {label}
        </label>
        {description && (
          <p className={styles.description} id={descriptionId}>
            {description}
          </p>
        )}
      </span>

      <input
        {...rest}
        ref={ref}
        id={inputId}
        className={styles.track}
        type="checkbox"
        role="switch"
        checked={checked}
        aria-describedby={description ? descriptionId : undefined}
        onChange={(event) => onCheckedChange(event.target.checked)}
      />
    </div>
  );
});
```

체크박스에 `role="switch"`를 얹는 이유: 켜짐/꺼짐이 체크 여부가 아니라 상태 전환이라는 의미를 전달하면서, 네이티브 체크박스의 키보드 동작(스페이스 토글)과 라벨 연결을 그대로 쓴다. 커스텀 `<button role="switch">`로 만들면 `aria-checked`를 직접 관리해야 한다.

- [x] **Step 9: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/components/ui/Switch.test.tsx
```

기대: 9개 PASS.

- [x] **Step 10: 실패하는 `RadioGroup` 테스트 작성**

`frontend/src/components/ui/RadioGroup.test.tsx`를 만든다.

```tsx
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expectNoA11yViolations } from "@/test/axe";
import { RadioGroup } from "./RadioGroup";

const OPTIONS = [
  { value: "EXPENSE", label: "지출" },
  { value: "INCOME", label: "수입" },
];

describe("RadioGroup", () => {
  it("그룹 이름을 legend 로 노출한다", () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("group", { name: "유형" })).toBeInTheDocument();
  });

  it("옵션마다 라디오를 만든다", () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getAllByRole("radio")).toHaveLength(2);
  });

  it("현재 값을 선택 상태로 표시한다", () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("radio", { name: "지출" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "수입" })).not.toBeChecked();
  });

  it("선택을 호출부에 전달한다", async () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole("radio", { name: "수입" }));
    expect(onValueChange).toHaveBeenCalledWith("INCOME");
  });

  it("같은 name 으로 묶여 하나만 선택된다", () => {
    // 화살표 키 이동은 네이티브 라디오 그룹이 name 으로 묶였을 때만 동작한다.
    // jsdom 이 UA 의 화살표 이동을 구현하지 않으므로 여기서는 묶임 자체를 검증하고,
    // 실제 키보드 이동은 계획 ⑤ 의 브라우저 검증에서 확인한다
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    const names = screen
      .getAllByRole("radio")
      .map((radio) => radio.getAttribute("name"));
    expect(new Set(names).size).toBe(1);
    expect(
      screen
        .getAllByRole("radio")
        .filter((radio) => (radio as HTMLInputElement).checked),
    ).toHaveLength(1);
  });

  it("disabled 옵션을 비활성으로 렌더한다", () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={[
          ...OPTIONS,
          { value: "TRANSFER", label: "이체", disabled: true },
        ]}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("radio", { name: "이체" })).toBeDisabled();
  });

  it("error 를 alert 로 알리고 그룹 설명에 연결한다", () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value=""
        onValueChange={vi.fn()}
        error="유형을 선택해주세요"
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("유형을 선택해주세요");
    expect(
      screen.getByRole("group", { name: "유형" }),
    ).toHaveAccessibleDescription("유형을 선택해주세요");
  });

  it("접근성 위반이 없다", async () => {
    const { container } = render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    await expectNoA11yViolations(container);
  });
});
```

- [x] **Step 11: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/components/ui/RadioGroup.test.tsx
```

기대: `./RadioGroup` 모듈을 찾을 수 없어 실패.

- [x] **Step 12: `RadioGroup.module.css` 작성**

```css
.group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  border: none;
}

.legend {
  padding: 0;
  font-size: var(--text-body-sm);
  font-weight: var(--weight-semibold);
  color: var(--content);
}

.options {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.option {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: var(--space-2) var(--space-4);
  background: var(--surface);
  border: var(--bevel-width) solid var(--border);
  border-radius: var(--radius-md);
  font-size: var(--text-body-md);
  color: var(--content);
  cursor: pointer;
}

.option:has(input:checked) {
  background: var(--interactive);
  color: var(--content-on-fill);
  font-weight: var(--weight-semibold);
}

.option:has(input:disabled) {
  background: var(--surface-sunken);
  color: var(--content-muted);
  border-color: var(--border-subtle);
  cursor: not-allowed;
}

.option:has(input:focus-visible) {
  outline: var(--bevel-width) solid var(--focus-ring);
  outline-offset: var(--space-bevel);
}

/* 라디오 자체는 숨기지 않고 시각적으로만 제거한다. 숨기면 포커스를 못 받는다 */
.radio {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.error {
  margin: 0;
  font-size: var(--text-body-sm);
  color: var(--danger);
}
```

`:has()`를 쓰는 이유: 선택 상태를 라벨 전체 스타일에 반영해야 하는데, 체크된 자식을 부모에서 잡으려면 `:has()`가 필요하다. Chrome 105+·Safari 15.4+·Firefox 121+로 이 앱의 지원 범위에 든다.

- [x] **Step 13: `RadioGroup.tsx` 작성**

```tsx
import { useId } from "react";
import { cx } from "./cx";
import styles from "./RadioGroup.module.css";

export interface RadioOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  label: string;
  name: string;
  options: RadioOption[];
  value: string;
  onValueChange: (value: string) => void;
  error?: string;
  className?: string;
}

export function RadioGroup({
  label,
  name,
  options,
  value,
  onValueChange,
  error,
  className,
}: RadioGroupProps) {
  const generatedId = useId();
  const errorId = `${generatedId}-error`;

  return (
    <fieldset
      className={cx(styles.group, className)}
      aria-describedby={error ? errorId : undefined}
    >
      <legend className={styles.legend}>{label}</legend>

      <div className={styles.options}>
        {options.map((option) => (
          <label key={option.value} className={styles.option}>
            <input
              className={styles.radio}
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              onChange={() => onValueChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>

      {error && (
        <p className={styles.error} id={errorId} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
```

`Field`를 쓰지 않는 이유: 라디오 그룹은 라벨이 `<legend>`여야 하고 `htmlFor`로 연결할 단일 컨트롤이 없다. `Field`의 `label`+`htmlFor` 모델과 맞지 않는다.

`aria-invalid`를 `<fieldset>`에 붙이지 않는 이유: `aria-invalid`는 입력 위젯 역할에 쓰는 속성이고 `group` 역할에는 매핑되지 않는다. 오류는 `role="alert"`와 `aria-describedby`로 전달한다.

- [x] **Step 14: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/components/ui/RadioGroup.test.tsx
```

기대: 8개 PASS.

- [x] **Step 15: 전체 테스트·타입 확인**

```bash
cd frontend && npm test && npm run typecheck
```

- [x] **Step 16: 커밋**

```bash
cd .. && git add frontend/src/components/ui && git commit -m "feat: Select·Switch·RadioGroup 프리미티브

- Select: 네이티브 select + Field 배선. placeholder 는 값 없는 첫 옵션
- Switch: 체크박스에 role=switch 를 얹어 네이티브 키보드 동작(스페이스
  토글)과 라벨 연결을 그대로 쓴다. 커스텀 button 으로 만들면 aria-checked
  를 직접 관리해야 한다. 행 전체를 44px 로 잡아 트랙이 24px 이어도
  터치 타깃을 확보한다
- RadioGroup: fieldset/legend 모델이라 Field 를 쓰지 않는다. htmlFor 로
  연결할 단일 컨트롤이 없다. aria-invalid 는 group 역할에 매핑되지 않아
  오류를 role=alert + aria-describedby 로 전달한다
- 라디오는 숨기지 않고 시각적으로만 제거한다. 숨기면 포커스를 못 받는다

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

<a id="primitives-task-6"></a>

### Task 6: FileInput · DateTimeField · 배럴

**Files:**

- Create: `frontend/src/components/ui/FileInput.tsx`
- Create: `frontend/src/components/ui/DateTimeField.tsx`
- Create: `frontend/src/components/ui/index.ts`
- Test: `frontend/src/components/ui/FileInput.test.tsx`
- Test: `frontend/src/components/ui/DateTimeField.test.tsx`

**Interfaces:**

- Consumes: `cx` from `./cx`, `Field` from `./Field`, `Field.module.css`, `expectNoA11yViolations` from `@/test/axe`
- Produces:
  - `FileInput` — `label: string`, `hint?: string`, `error?: string`, 그 외 `<input type="file">` 속성
  - `DateTimeField` — `label: string`, `value: Date | null`, `onValueChange: (value: Date | null) => void`, `hint?: string`, `error?: string`, 그 외 `<input>` 속성(`type`·`value`·`onChange` 제외)
  - `frontend/src/components/ui/index.ts` — 12개 컴포넌트와 그 타입을 내보낸다

---

- [x] **Step 1: 실패하는 `FileInput` 테스트 작성**

`frontend/src/components/ui/FileInput.test.tsx`를 만든다.

```tsx
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expectNoA11yViolations } from "@/test/axe";
import { FileInput } from "./FileInput";

describe("FileInput", () => {
  it("라벨로 찾을 수 있다", () => {
    render(<FileInput label="사진 첨부" />);
    expect(screen.getByLabelText("사진 첨부")).toBeInTheDocument();
  });

  it("type 이 file 이다", () => {
    render(<FileInput label="사진 첨부" />);
    expect(screen.getByLabelText("사진 첨부")).toHaveAttribute("type", "file");
  });

  it("accept 를 그대로 전달한다", () => {
    render(<FileInput label="사진 첨부" accept="image/*" />);
    expect(screen.getByLabelText("사진 첨부")).toHaveAttribute(
      "accept",
      "image/*",
    );
  });

  it("선택한 파일을 호출부에 전달한다", async () => {
    const onChange = vi.fn();
    render(
      <FileInput label="사진 첨부" accept="image/*" onChange={onChange} />,
    );
    const file = new File(["x"], "receipt.png", { type: "image/png" });
    await userEvent.upload(screen.getByLabelText("사진 첨부"), file);
    expect(onChange).toHaveBeenCalled();
  });

  it("hint 를 설명으로 연결한다", () => {
    render(
      <FileInput label="사진 첨부" hint="10MB 이하 이미지만 올릴 수 있어요" />,
    );
    expect(screen.getByLabelText("사진 첨부")).toHaveAccessibleDescription(
      "10MB 이하 이미지만 올릴 수 있어요",
    );
  });

  it("error 를 aria-invalid 와 alert 로 연결한다", () => {
    render(
      <FileInput label="사진 첨부" error="이미지 파일만 올릴 수 있어요" />,
    );
    expect(screen.getByLabelText("사진 첨부")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "이미지 파일만 올릴 수 있어요",
    );
  });

  it("ref 를 네이티브 input 으로 포워딩한다", () => {
    const ref = createRef<HTMLInputElement>();
    render(<FileInput label="사진 첨부" ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it("접근성 위반이 없다", async () => {
    const { container } = render(
      <FileInput label="사진 첨부" accept="image/*" />,
    );
    await expectNoA11yViolations(container);
  });
});
```

- [x] **Step 2: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/components/ui/FileInput.test.tsx
```

기대: `./FileInput` 모듈을 찾을 수 없어 실패.

- [x] **Step 3: `FileInput.tsx` 작성**

```tsx
import { forwardRef, type InputHTMLAttributes } from "react";
import { cx } from "./cx";
import { Field } from "./Field";
import styles from "./Field.module.css";

export interface FileInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "id"
> {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
}

export const FileInput = forwardRef<HTMLInputElement, FileInputProps>(
  function FileInput(
    { label, hint, error, id, className, fieldClassName, ...rest },
    ref,
  ) {
    return (
      <Field
        label={label}
        hint={hint}
        error={error}
        id={id}
        className={fieldClassName}
      >
        {(aria) => (
          <input
            {...rest}
            {...aria}
            ref={ref}
            type="file"
            className={cx(styles.control, className)}
          />
        )}
      </Field>
    );
  },
);
```

선택한 파일명을 이 컴포넌트가 직접 표시하지 않는다. 브라우저가 기본으로 보여주고, 미리보기·삭제가 필요한 화면은 `FileList`를 받아 자기 방식으로 그리는 것이 맞다. 여기서 미리보기를 만들면 쓰지 않는 화면에도 따라붙는다.

- [x] **Step 4: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/components/ui/FileInput.test.tsx
```

기대: 8개 PASS.

- [x] **Step 5: 실패하는 `DateTimeField` 테스트 작성**

`frontend/src/components/ui/DateTimeField.test.tsx`를 만든다.

```tsx
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { expectNoA11yViolations } from "@/test/axe";
import { DateTimeField, toLocalInputValue } from "./DateTimeField";

describe("toLocalInputValue", () => {
  it("로컬 시간대 기준으로 datetime-local 문자열을 만든다", () => {
    // toISOString 은 UTC 로 변환해 한국 시간에서 9시간 어긋난다
    const date = new Date(2026, 8, 12, 9, 5);
    expect(toLocalInputValue(date)).toBe("2026-09-12T09:05");
  });

  it("월·일·시·분을 두 자리로 채운다", () => {
    const date = new Date(2026, 0, 2, 3, 4);
    expect(toLocalInputValue(date)).toBe("2026-01-02T03:04");
  });

  it("자정을 00:00 으로 만든다", () => {
    const date = new Date(2026, 8, 12, 0, 0);
    expect(toLocalInputValue(date)).toBe("2026-09-12T00:00");
  });
});

describe("DateTimeField", () => {
  it("라벨로 찾을 수 있다", () => {
    render(<DateTimeField label="일시" value={null} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText("일시")).toBeInTheDocument();
  });

  it("type 이 datetime-local 이다", () => {
    render(<DateTimeField label="일시" value={null} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText("일시")).toHaveAttribute(
      "type",
      "datetime-local",
    );
  });

  it("Date 를 로컬 시간 문자열로 보여준다", () => {
    render(
      <DateTimeField
        label="일시"
        value={new Date(2026, 8, 12, 9, 5)}
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("일시")).toHaveValue("2026-09-12T09:05");
  });

  it("value 가 null 이면 빈 칸이다", () => {
    render(<DateTimeField label="일시" value={null} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText("일시")).toHaveValue("");
  });

  it("입력을 로컬 시간 Date 로 바꿔 넘긴다", () => {
    const onValueChange = vi.fn();
    render(
      <DateTimeField label="일시" value={null} onValueChange={onValueChange} />,
    );
    // datetime-local 은 userEvent.type 으로 한 글자씩 넣기 까다롭다.
    // value 를 직접 대입하고 native event 를 쏘면 React 의 value tracker 가
    // 변화를 삼키므로, 그 처리를 해주는 fireEvent.change 를 쓴다
    fireEvent.change(screen.getByLabelText("일시"), {
      target: { value: "2026-09-12T09:05" },
    });

    expect(onValueChange).toHaveBeenCalledTimes(1);
    const passed = onValueChange.mock.calls[0][0] as Date;
    expect(passed.getFullYear()).toBe(2026);
    expect(passed.getMonth()).toBe(8);
    expect(passed.getDate()).toBe(12);
    expect(passed.getHours()).toBe(9);
    expect(passed.getMinutes()).toBe(5);
  });

  it("값을 지우면 null 을 넘긴다", () => {
    const onValueChange = vi.fn();
    render(
      <DateTimeField
        label="일시"
        value={new Date(2026, 8, 12, 9, 5)}
        onValueChange={onValueChange}
      />,
    );
    fireEvent.change(screen.getByLabelText("일시"), { target: { value: "" } });
    expect(onValueChange).toHaveBeenCalledWith(null);
  });

  it("error 를 aria-invalid 와 alert 로 연결한다", () => {
    render(
      <DateTimeField
        label="일시"
        value={null}
        onValueChange={vi.fn()}
        error="일시를 선택해주세요"
      />,
    );
    expect(screen.getByLabelText("일시")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("alert")).toHaveTextContent("일시를 선택해주세요");
  });

  it("접근성 위반이 없다", async () => {
    const { container } = render(
      <DateTimeField
        label="일시"
        value={new Date(2026, 8, 12, 9, 5)}
        onValueChange={vi.fn()}
      />,
    );
    await expectNoA11yViolations(container);
  });
});
```

- [x] **Step 6: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/components/ui/DateTimeField.test.tsx
```

기대: `./DateTimeField` 모듈을 찾을 수 없어 실패.

- [x] **Step 7: `DateTimeField.tsx` 작성**

```tsx
import { forwardRef, type InputHTMLAttributes } from "react";
import { cx } from "./cx";
import { Field } from "./Field";
import styles from "./Field.module.css";

const pad = (value: number) => String(value).padStart(2, "0");

/** datetime-local 은 로컬 시간 기준 `YYYY-MM-DDTHH:mm` 을 요구한다.
    toISOString 을 쓰면 UTC 로 변환돼 한국 시간에서 9시간 어긋난다 */
export function toLocalInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/** `YYYY-MM-DDTHH:mm` 을 로컬 시간 Date 로 만든다.
    new Date(문자열) 파싱은 브라우저 구현차가 있어 부분으로 직접 조립한다 */
function fromLocalInputValue(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  const [, year, month, day, hours, minutes] = match.map(Number);
  return new Date(year, month - 1, day, hours, minutes);
}

export interface DateTimeFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "onChange" | "id"
> {
  label: string;
  value: Date | null;
  onValueChange: (value: Date | null) => void;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
}

export const DateTimeField = forwardRef<HTMLInputElement, DateTimeFieldProps>(
  function DateTimeField(
    {
      label,
      value,
      onValueChange,
      hint,
      error,
      id,
      className,
      fieldClassName,
      ...rest
    },
    ref,
  ) {
    return (
      <Field
        label={label}
        hint={hint}
        error={error}
        id={id}
        className={fieldClassName}
      >
        {(aria) => (
          <input
            {...rest}
            {...aria}
            ref={ref}
            type="datetime-local"
            className={cx(styles.control, className)}
            value={value ? toLocalInputValue(value) : ""}
            onChange={(event) =>
              onValueChange(fromLocalInputValue(event.target.value))
            }
          />
        )}
      </Field>
    );
  },
);
```

`match.map(Number)`는 첫 원소(전체 일치 문자열)를 `NaN`으로 만들지만 구조 분해에서 버리므로 문제없다. 나머지 5개는 `\d` 단정을 통과한 숫자 문자열이다.

- [x] **Step 8: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/components/ui/DateTimeField.test.tsx
```

기대: 12개 PASS.

- [x] **Step 9: 배럴 작성**

`frontend/src/components/ui/index.ts`를 만든다. `Field`는 내보내지 않는다.

```ts
export { cx } from "./cx";
export type { Labelled } from "./types";

export { Button } from "./Button";
export type { ButtonProps, ButtonSize, ButtonVariant } from "./Button";
export { IconButton } from "./IconButton";
export type { IconButtonProps } from "./IconButton";
export { Fab } from "./Fab";
export type { FabProps } from "./Fab";

export { Amount } from "./Amount";
export type { AmountProps, AmountType } from "./Amount";
export { AmountInput } from "./AmountInput";
export type { AmountInputProps } from "./AmountInput";

export { Input } from "./Input";
export type { InputProps } from "./Input";
export { Textarea } from "./Textarea";
export type { TextareaProps } from "./Textarea";
export { Select } from "./Select";
export type { SelectOption, SelectProps } from "./Select";
export { Switch } from "./Switch";
export type { SwitchProps } from "./Switch";
export { RadioGroup } from "./RadioGroup";
export type { RadioGroupProps, RadioOption } from "./RadioGroup";
export { FileInput } from "./FileInput";
export type { FileInputProps } from "./FileInput";
export { DateTimeField, toLocalInputValue } from "./DateTimeField";
export type { DateTimeFieldProps } from "./DateTimeField";
```

- [x] **Step 10: 배럴이 실제로 쓰이는지 확인**

배럴이 타입 에러 없이 전부 내보내는지 확인한다. 임시 파일로 확인하고 지운다 — 커밋하지 마라.

```bash
cd frontend && printf "import * as ui from './index';
export default Object.keys(ui).sort();
" > src/components/ui/barrel-check.ts && npm run typecheck; rm -f src/components/ui/barrel-check.ts
```

기대: 타입 에러 없음. `;`로 이어 붙여 typecheck 가 실패해도 임시 파일이 지워지게 했다. 확인 후 `git status`로 `barrel-check.ts`가 남아 있지 않은지 본다 — 남으면 커밋에 섞인다.

- [x] **Step 11: 전체 테스트·타입·빌드 확인**

```bash
cd frontend && npm test && npm run typecheck && npm run build
```

기대: 계획 ① 95개 + 이 계획 분 전부 PASS. 타입 에러 없음. 빌드 성공.

`npm run build`가 `ui/` 폴더를 쓰는 곳이 없어 트리 셰이킹으로 전부 빠질 수 있다. 그건 정상이다 — 화면 연결은 계획 ⑤의 범위다.

- [x] **Step 12: 커밋**

```bash
cd .. && git add frontend/src/components/ui && git commit -m "feat: FileInput·DateTimeField 프리미티브 및 ui 배럴

- FileInput: 선택 파일명을 직접 표시하지 않는다. 브라우저가 기본으로
  보여주고, 미리보기·삭제가 필요한 화면이 FileList 를 받아 자기 방식으로
  그리는 것이 맞다. 여기서 만들면 쓰지 않는 화면에도 따라붙는다
- DateTimeField: datetime-local 은 로컬 시간 YYYY-MM-DDTHH:mm 을 요구한다.
  toISOString 을 쓰면 UTC 변환으로 한국 시간에서 9시간 어긋난다.
  변환 함수를 따로 내보내 테스트로 고정했다
- 파싱도 new Date(문자열) 대신 정규식으로 부분을 뽑아 조립한다.
  문자열 파싱은 브라우저 구현차가 있다
- index.ts 배럴. Field 는 폼 6종의 내부 구현이라 내보내지 않는다

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

### 계획 ②의 완료 조건

- `npm test` 전부 통과 — 계획 ① 95개 + 프리미티브 테스트 약 100개
- `npm run typecheck`·`npm run build` 통과
- 라벨 없는 `IconButton`·`Fab`이 **컴파일에서 막히는 것**을 확인 (Task 2 Step 9)
- axe 헬퍼가 라벨 없는 입력을 **실제로 위반으로 잡는 것**을 확인 (Task 1 Step 7)
- 계획 ①의 보류 항목(`var()` 폴백 정규식) 해소
- 기존 5개 화면에 변경 없음 — 이 계획은 어떤 화면에도 연결하지 않는다
