# munit 프로젝트 지침

## 산출물 저장 정책 (이 저장소 전용 — 전역 정책 오버라이드)

전역 CLAUDE.md의 "산출물 저장 정책"은 기본 경로로 `C:\Users\munso\Desktop\report`를 쓰지만,
**munit 저장소에서 작업할 때는 아래 경로를 대신 쓴다.** munit 외 다른 저장소(kgm-front 등)에서
작업할 때는 전역 정책 그대로 `C:\Users\munso\Desktop\report\{prd, code-review, work-log\{daily,weekly,report}}`를 쓴다.

### 기준 — 개발하면서 다시 읽을 문서인가

munit 산출물은 두 갈래다. 판별 기준은 하나다. **앞으로 코드를 짜면서 다시 참조할 문서인가.**

| 갈래 | 저장 위치 | 왜 |
| --- | --- | --- |
| **개발 참고 문서** (prd · spec · code-review · regression · integrated) | **저장소와 저장소 밖 둘 다** | 저장소만 clone 한 사람이 문서를 못 찾으면 문서끼리 가리키는 참조가 끊긴다. 설계서가 코드의 근거라 코드와 같은 버전으로 따라다녀야 한다 |
| **개인 업무 기록** (work-log — daily · weekly · report) | **저장소 밖만** | 개인 업무 기록이 팀 git 저장소에 커밋되는 것을 막는다 |

**둘 다 저장할 때는 같은 파일명으로 두 경로에 모두 쓴다.** 문서를 고칠 때도 두 경로를 함께
갱신한다 — 한쪽만 고치면 두 사본이 갈리고, 어느 쪽이 최신인지 판별할 수 없게 된다.

| 산출물                                | 저장소 경로         | 저장소 밖 경로                                             | 파일명                                  | 저장 시점                 |
| ------------------------------------- | ------------------- | ---------------------------------------------------------- | --------------------------------------- | ------------------------- |
| PRD (`prd`)                           | `docs/prd/`         | `C:\Users\munso\Desktop\munit\docs\prd\`                   | `prd-[작업명]-YYYYMMDD.md`              | 저장할지 **먼저 확인** 후 |
| 코드리뷰 (`fo-code-review` 등)        | `docs/code-review/` | `C:\Users\munso\Desktop\munit\docs\code-review\`           | `review-[작업명 or 브랜치]-YYYYMMDD.md` | 저장할지 **먼저 확인** 후 |
| 회귀 체크리스트 (regression)          | `docs/regression/`  | `C:\Users\munso\Desktop\munit\docs\regression\`            | 스킬 산출물 기본 파일명 유지            | 저장할지 **먼저 확인** 후 |
| 통합 산출물 (integrated)              | `docs/integrated/`  | `C:\Users\munso\Desktop\munit\docs\integrated\`            | 스킬 산출물 기본 파일명 유지            | 저장할지 **먼저 확인** 후 |
| 화면/기능 명세 (spec)                 | `docs/spec/`        | `C:\Users\munso\Desktop\munit\docs\spec\`                  | 스킬 산출물 기본 파일명 유지            | 저장할지 **먼저 확인** 후 |
| 일간 기록 (work-report 모드 A)        | —                   | `C:\Users\munso\Desktop\munit\docs\work-log\daily\`        | `daily-YYYYMMDD.md`                     | 생성 직후 **자동 저장**   |
| 주간 보고 (work-report 모드 B)        | —                   | `C:\Users\munso\Desktop\munit\docs\work-log\weekly\`       | `weekly-YYYYMMDD.md` (주 시작일 기준)   | 생성 직후 **자동 저장**   |
| 제출용 단건 보고 (work-report 모드 C) | —                   | `C:\Users\munso\Desktop\munit\docs\work-log\report\`       | `report-[작업명]-YYYYMMDD.md`           | 생성 직후 **자동 저장**   |

```
저장소                                        저장소 밖
C:\Users\munso\Desktop\work\munit\docs\       C:\Users\munso\Desktop\munit\docs\
├── prd\                  ←── 같은 파일 ──→   ├── prd\
├── code-review\          ←── 같은 파일 ──→   ├── code-review\
├── regression\           ←── 같은 파일 ──→   ├── regression\
├── integrated\           ←── 같은 파일 ──→   ├── integrated\
├── spec\                 ←── 같은 파일 ──→   ├── spec\
├── db\        (저장소만)                     └── work-log\   (저장소 밖만)
└── design-system\ (저장소만)                     ├── daily\
                                                  ├── weekly\
                                                  └── report\
```

`docs/db/`와 `docs/design-system/`(디자인 시스템 문서·시안 HTML)은 원래부터 저장소 안의 코드 근거
문서다. 저장소 밖 사본을 만들지 않는다.

### 적용 규칙

- 파일명 규칙·저장 시점(보고서 자동 저장 / 나머지 사전 확인)은 전역 정책과 동일하게 따른다.
- 대상 폴더가 없으면 만들고 저장한다.
- 파일명에 브랜치명을 쓸 때는 슬래시를 제거한다. 예: `fix/pub-3131` → `review-pub-3131-YYYYMMDD.md`.
- 날짜는 문서 작성일 기준(주간 보고는 해당 주 월요일)으로 쓴다.
- 저장소 쪽 사본은 커밋 대상이다. 문서를 새로 쓰거나 고치면 같은 커밋에 담는다.
