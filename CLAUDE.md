# munit 프로젝트 지침

## 산출물 저장 정책 (이 저장소 전용 — 전역 정책 오버라이드)

전역 CLAUDE.md의 "산출물 저장 정책"은 기본 경로로 `C:\Users\munso\Desktop\report`를 쓰지만,
**munit 저장소에서 작업할 때는 아래 경로를 대신 쓴다.** munit 외 다른 저장소(kgm-front 등)에서
작업할 때는 전역 정책 그대로 `C:\Users\munso\Desktop\report\{prd, code-review, work-log\{daily,weekly,report}}`를 쓴다.

| 산출물                                | 저장 경로                                              | 파일명                                  | 저장 시점                 |
| ------------------------------------- | ------------------------------------------------------- | ---------------------------------------- | ------------------------- |
| PRD (`prd`)                           | `C:\Users\munso\Desktop\munit\docs\prd\`                | `prd-[작업명]-YYYYMMDD.md`               | 저장할지 **먼저 확인** 후 |
| 코드리뷰 (`fe-code-review` 등)        | `C:\Users\munso\Desktop\munit\docs\code-review\`        | `review-[작업명 or 브랜치]-YYYYMMDD.md`  | 저장할지 **먼저 확인** 후 |
| 회귀 체크리스트 (regression)          | `C:\Users\munso\Desktop\munit\docs\regression\`         | 스킬 산출물 기본 파일명 유지             | 저장할지 **먼저 확인** 후 |
| 통합 산출물 (integrated)              | `C:\Users\munso\Desktop\munit\docs\integrated\`         | 스킬 산출물 기본 파일명 유지             | 저장할지 **먼저 확인** 후 |
| 화면/기능 명세 (spec)                 | `C:\Users\munso\Desktop\munit\docs\spec\`               | 스킬 산출물 기본 파일명 유지             | 저장할지 **먼저 확인** 후 |
| 일간 기록 (work-report 모드 A)        | `C:\Users\munso\Desktop\munit\docs\work-log\daily\`     | `daily-YYYYMMDD.md`                      | 생성 직후 **자동 저장**   |
| 주간 보고 (work-report 모드 B)        | `C:\Users\munso\Desktop\munit\docs\work-log\weekly\`    | `weekly-YYYYMMDD.md` (주 시작일 기준)    | 생성 직후 **자동 저장**   |
| 제출용 단건 보고 (work-report 모드 C) | `C:\Users\munso\Desktop\munit\docs\work-log\report\`    | `report-[작업명]-YYYYMMDD.md`            | 생성 직후 **자동 저장**   |

```
C:\Users\munso\Desktop\munit\docs\
├── prd\
├── code-review\
├── regression\
├── integrated\
├── spec\
└── work-log\
    ├── daily\
    ├── weekly\
    └── report\
```

### 적용 규칙

- 파일명 규칙·저장 시점(보고서 자동 저장 / PRD·코드리뷰 사전 확인)은 전역 정책과 동일하게 따른다.
- 이 경로는 저장소 실제 코드(`C:\Users\munso\Desktop\work\munit`)와도, 전역 기본 경로(`C:\Users\munso\Desktop\report`)와도 별개다. munit 산출물은 오직 `C:\Users\munso\Desktop\munit\docs` 하위에만 저장한다.
- 대상 폴더가 없으면 만들고 저장한다(단, 위 폴더들은 이미 존재).
- 파일명에 브랜치명을 쓸 때는 슬래시를 제거한다. 예: `fix/pub-3131` → `review-pub-3131-YYYYMMDD.md`.
