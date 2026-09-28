# 코드 리뷰 결과 — Phase 2 예산 머지분

**대상**: `4953b6c` Merge `feat/phase2-budget` 중 `frontend/src/**` (테스트·CSS 제외 17파일) + 영향 주변 코드(RecordSheet 저장 흐름, AppLayout FAB, StatsPage 쿼리)
**작성일**: 2026-09-28
**요약**: 🔴 없음. 🟡 3건 — 사진 업로드 부분 실패 시 예산 경고 유실, 모바일 토스트가 FAB 가림, 로딩 중 "예산 추가" 중복 방지 공백. 🟢 4건. **7건 모두 같은 날 수정했다(아래 "반영 결과").** 백엔드(Java)는 이 리뷰 범위 밖.

잘된 점: Toaster `role="status"` 영역 상시 유지(첫 알림 누락 방지), `BudgetMeter` 초과 시 aria 값 범위 유지, 예산 보기에서 stats 쿼리 `enabled` 차단, 카테고리·결제수단 변경 시 `['budgets']` 무효화, 상태별(로딩·에러·빈) 처리 누락 없음.

---

## 🟡 Warning

### 1. 사진 업로드 부분 실패 시 예산 경고 유실·예산 캐시 미갱신 — ✅ 수정
- 위치: `frontend/src/components/record/RecordSheet.tsx` `save` mutation
- 문제: `transactionApi.create` 성공 뒤 `uploadAttachment` 가 throw 하면 `onError` 로 빠져 응답의 `budgetAlerts` 를 버린다. 서버 경고는 저장 전후 사용액 비교(`BudgetAlertService`)라 같은 값으로 다시 저장해도 다시 오지 않는다 — 경고 영구 유실. 이 상태로 시트를 닫으면 `['budgets']`(및 기존부터 `['transactions']`·`['stats']`)도 무효화되지 않는다.
- 수정: 거래 저장 직후 경고를 `pendingAlertsRef` 에 담고, 성공·"가계부는 저장됨" 실패 양쪽에서 `applyLedgerSaved()`(무효화 3종 + 토스트)를 부른다. 열 때 ref 초기화.
- 트레이드오프: 실패 시 시트 안 에러 문구와 토스트가 동시에 보인다. 경고를 놓치지 않는 쪽을 택했다.

### 2. 모바일에서 토스트가 FAB 을 5초간 가림 — ✅ 수정
- 위치: `Toaster.module.css` `.region`, `AppLayout.module.css` `.fab`
- 문제: 토스트(bottom 24px, 가운데, 글자 길이만큼·최대 480px, z 120)와 FAB(bottom 16px·right 16px, 52px, z 10)이 같은 높이에 있다. 토스트 폭이 `화면 폭 − 2×(16+52)px` 를 넘으면(360px 에서 약 224px) 겹쳐 저장 직후 다음 기록 추가 탭을 막는다. **정정**: 리뷰 초안은 "거의 전체 폭이라 늘 겹친다"고 썼으나 토스트는 글자 폭만큼만 넓어진다 — 짧은 문구는 겹치지 않고(회귀 D2 실측 9px 간격), 긴 대상 이름·"외 N개" 문구에서만 겹친다. 심각도는 유지(조건부 발생).
- 수정: `max-width: 640px` 에서 토스트를 FAB 위(간격 12px)로 올림. FAB 크기를 `--fab-size` 토큰으로 빼 두 파일이 같이 참조(`tokens.test.ts` 필수 토큰에 추가).

### 3. 목록 로딩·에러 중 "예산 추가"가 눌려 중복 방지가 비어 있음 — ✅ 수정
- 위치: `frontend/src/pages/stats/budget/BudgetView.tsx`
- 문제: `data` 가 없으면 `atLimit=false`·`takenKeys` 빈 Set 이라 "(이미 있음)"·상한 안내 없이 시트가 열리고, 저장 뒤에야 서버 에러로 알게 된다.
- 수정: `disabled={!data}`.

## 🟢 Suggestion (4건 반영)

### 1. 서버 저장 에러가 금액 칸 아래에 표시됨 — ✅ 수정
- 위치: `BudgetSheet.tsx`
- 수정: `amountError`(클라이언트 검증)와 `submitError`(서버 거절)를 분리, `submitError` 는 시트 안 `role="alert"` 문단.
- 함께 수정: 대상·금액을 한 번에 검사 — 대상 미선택으로 끊기면 이전 금액 오류가 남던 문제(설계서 §15 후속 항목).

### 2. 결과 시트 행 모양·배지 색 로직 중복 — ✅ 수정
- 위치: `BudgetResultsSheet.tsx`, `BudgetCard.tsx`
- 수정: `pages/stats/budget/outcomeTone.ts` 로 색 규칙 통합. 결과 목록 불릿 제거·행 구분선(`BudgetResultsSheet.module.css`). 하루 기간은 날짜 하나만 표기. 목록 모양은 시안 근거 없음 — 디자인 확인 필요.

### 3. 상한 안내가 disabled 버튼의 `aria-describedby` 라 키보드로 닿지 않음 — ✅ 수정
- 위치: `BudgetView.tsx`, `Button.module.css`
- 수정: 상한은 `aria-disabled` + 클릭 무시(로딩·에러는 `disabled` 유지). 공용 `Button` 에 `[aria-disabled='true']` 비활성 모양과 hover·active 제외 추가. 현재 `Button` 의 `aria-disabled` 사용처는 이곳 하나.

### 4. 라우터 import 경로 혼재 — ✅ 수정
- 위치: `StatsPage.tsx`, `BudgetCard.tsx`, 테스트 3파일
- 문제: `package.json` 에는 `react-router-dom@^7` 만 선언. `'react-router'` 는 전이 의존성 hoisting 에 기댄다.
- 수정: 선언된 `'react-router-dom'` 으로 통일(기존 15곳과 같은 쪽). 설치 버전 둘 다 7.18.3.

---

## 요약 테이블

| 심각도 | 개수 | 주요 이슈 | 상태 |
|---|---|---|---|
| 🔴 Critical | 0 | — | — |
| 🟡 Warning | 3 | 경고 유실·캐시 미갱신 / 토스트 FAB 가림 / 로딩 중 추가 | 모두 수정 |
| 🟢 Suggestion | 4 | 에러 위치 / 결과 시트 스타일·tone 중복 / aria-disabled / 라우터 import | 모두 수정 |

## 반영 결과 (2026-09-28)

- 브랜치 `fix/budget-review-20260928`
- `tsc -b --noEmit` 통과, 프론트 vitest 67파일 672건 통과, `npm run build` 성공(500kB 청크 경고는 기존)
- 신규 테스트: 사진 실패 시 경고 토스트·예산 무효화, 로딩/에러 중 추가 차단·목록 수신 후 허용, 서버 거절 알림 위치, 상한 버튼 aria-disabled·설명·클릭 무시, 결과 시트 행·하루 기간
- **실브라우저 미확인** — 무인 실행이라 개발 서버를 못 띄움. 아래 회귀 포인트 수동 확인 필요

## 회귀 확인 포인트

- 기록 저장(RecordSheet, 공유 흐름): 일반 저장 / 반복 규칙 저장(토스트 없음) / 사진 첨부 저장 / 사진 업로드 실패 → 토스트·에러 문구 동시 표시 → 재저장 시 토스트 중복 없음
- 폭 375px: 저장 → 토스트 표시 중 FAB 탭 가능, 토스트가 FAB 위에 뜸 / 641px 이상은 기존 위치
- 예산 보기: 로딩·에러 중 "예산 추가" 비활성, 상한 도달 시 Tab 포커스·안내 낭독·클릭 무반응, 비활성 모양이 disabled 와 같음
- 예산 시트: 중복·상한 서버 거절이 시트 알림으로, 금액 칸 오류는 금액 칸에
- 지난 결과 시트: 행 구분·배지 색(성공 초록 / 초과 빨강 / 확정 전·기록 없음 중립), 일 단위 날짜 하나
- 분석 화면 요약·항목 분석의 "같은 조건의 기록 보기" 링크(라우터 import 변경)
- 위 항목은 `docs/regression/regression-budget-20260928.md` §G(G1–G11)로 옮겼다
