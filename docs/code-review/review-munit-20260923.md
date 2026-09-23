# 코드 리뷰 결과 — 2026-09-23 머지분

**대상**: `ac0b94f..0c10e23 -- frontend` — PR #33(0건 링크 비활성·SegmentedControl 틀·로그아웃), #35(마스코트 이름 수정), #36(ListItem 후행 요소 줄바꿈), #37(판단 대기 항목 반영). 16파일 +577/−97
**작성일**: 2026-09-23
**요약**: 🔴 없음. 🟡 2건은 모두 접근성이다 — ▶ 가 비활성으로 바뀌는 순간 키보드 포커스가 사라지고, 비활성 "같은 조건의 기록 보기"가 스크린리더에 비활성으로 전달되지 않는다. **두 건 모두 같은 날 수정했다(아래 "반영 결과").**

잘된 점: 로그아웃 실패 시 머무름(리프레시 쿠키 잔존 대응)과 캐시 비움(계정 교차 노출 방지), 마스코트 이름 규칙을 서버와 일치, 삭제 확인 창의 취소 후 포커스 복귀, 결정 변경마다 테스트 동반.

---

## 🟡 Warning

### 1. ▶ 가 비활성으로 바뀌면 키보드 포커스가 사라진다 — ✅ 수정
- 위치: `frontend/src/pages/stats/StatsFilterBar.tsx`, `StatsPage.tsx`
- 문제: 지난달에서 ▶ 에 포커스를 두고 Enter → 이번 달로 오면서 `disabled` 가 켜진다. 포커스된 버튼이 `disabled` 가 되면 브라우저가 포커스를 `body` 로 떨어뜨린다. 키보드 사용자는 처음부터 Tab 을 다시 돌아야 하고, 스크린리더 사용자는 무슨 일이 일어났는지 모른다.
- 수정: `disabled` 대신 `aria-disabled` + 클릭 무시. 스타일 선택자도 `[aria-disabled='true']` 로 옮겼다.
  ```tsx
  <button
    type="button"
    className={styles.navButton}
    onClick={() => canGoNext && onShift(1)}
    aria-label="다음 기간"
    aria-disabled={!canGoNext || undefined}
  >
  ```

### 2. 비활성 "같은 조건의 기록 보기"가 스크린리더에 비활성으로 전달되지 않는다 — ✅ 수정
- 위치: `frontend/src/pages/StatsPage.tsx`
- 문제: role 이 없는 `<span>` 의 `aria-disabled` 는 보조기기가 무시한다. 흐린 글자 대신 평범한 텍스트로 읽히고 왜 못 가는지도 알 수 없다.
- 수정: `role="link"` + `aria-disabled="true"`, 이유를 숨김 텍스트로 붙였다.
  ```tsx
  <span role="link" aria-disabled="true" className={...}>
    같은 조건의 기록 보기
    <span className="visually-hidden"> (이 조건에 맞는 기록이 없어요)</span>
    <ArrowRight size={16} aria-hidden />
  </span>
  ```

---

## 🟢 Suggestion (5건 반영)

### 1. [수입] 요약에서 증가가 지출 색(빨강)으로 보인다
- 위치: `frontend/src/pages/stats/SummaryView.tsx` `ChangeBadge`
- 문제: 증가면 항상 `tone="expense"`. 원래 있던 동작이지만 #37 로 [수입] 에서 수입 줄이 단독 노출되면서 "수입 ▲4800%"가 경고색으로 두드러진다.
- 방향: 유형을 받아 의미를 뒤집을지, 증감을 중립색으로 둘지는 **디자인 판단 필요**.

### 2. 숫자·영문으로 끝나는 마스코트 이름의 조사
- 위치: `frontend/src/components/settings/MascotNameEditor.tsx` `withParticle`
- 문제: 한글이 아니면 항상 '와' — "두부3와"(삼과), "Bob와".
- 방향: 숫자는 끝자리별 받침표(0·1·3·6·7·8 → 과), 영문은 "와(과)" 또는 조사가 필요 없는 문장.

### 3. 삭제 성공 후 포커스
- 위치: `frontend/src/pages/HomePage.tsx`
- 문제: 취소 시에는 [삭제] 로 복귀한다(확인함). 성공하면 그 카드가 사라져 포커스가 `body` 로 떨어진다.
- 방향: 성공 시 [이날 기록 추가] 또는 일간 기록 제목으로 이동.

### 4. 로그아웃 뒤 이중 이동
- 위치: `frontend/src/pages/SettingsPage.tsx`
- 문제: `signOut()` 이 `ProtectedRoute` 의 `/login`(`from: /settings`) 이동을 일으키고, 이어 `navigate('/login', { replace: true })` 도 부른다. 재로그인 후 도착지(`/settings` 또는 `/`)가 어느 쪽이 이기느냐에 달렸다 — **확인 안 함**.
- 방향: 하나로. 로그아웃은 의도한 이동이라 `from` 이 남지 않는 명시적 `navigate` 가 예측 가능하다.

### 5. 테스트가 고정하지 않은 것
- `StatsPage.tsx` 의 `minIso` 기준일 보정(월말 → 오늘)은 날짜 의존이라 테스트가 없다. `vi.setSystemTime` 으로 고정해 8/31 → ▶ 를 검증할 수 있다.
- `ListItem`·`SegmentedControl` 레이아웃 수정은 jsdom 으로 검증할 수 없어 실브라우저 실측으로만 확인됐다.

---

## 요약 테이블

| 심각도 | 개수 | 주요 이슈 | 상태 |
|---|---|---|---|
| 🔴 Critical | 0 | — | — |
| 🟡 Warning | 2 | ▶ 비활성 시 포커스 소실, 비활성 링크가 스크린리더에 전달 안 됨 | **2건 수정** |
| 🟢 Suggestion | 5 | 수입 배지 색, 조사, 삭제 후 포커스, 이중 이동, 테스트 공백 | **5건 반영** |

## 반영 결과 (2026-09-23)

- Warning 1·2 수정. 테스트: ▶ 는 `aria-disabled` 이고 눌러도 기간이 안 바뀌며, 지난달에서 Enter 로 돌아온 뒤에도 포커스가 버튼에 남는다 / 비활성 링크는 `role=link` + `aria-disabled` + 이유 포함 이름, `href` 없음.
- **한계**: jsdom 은 `disabled` 로 바뀐 요소에서 포커스를 빼지 않아 "수정 전 포커스 소실" 자체는 테스트로 재현되지 않는다. 수정은 `disabled` 속성을 아예 쓰지 않는 방식이라 브라우저의 포커스 해제 조건에 걸리지 않는다. 실브라우저 Enter 확인은 인앱 브라우저 도구가 keydown 만 보내 **사람이 직접 확인해야 한다**.
- 함께 고친 것: #37 에서 추가한 `HomePage` 삭제 확인 테스트가 부하 시 20초 제한에 닿아(전체 실행에서 1회 실패, 단독 재실행 2회 통과) 취소·확정 두 테스트로 나눴다.
- 검증: `npx vitest run` 60파일 625건 통과, `npm run typecheck` 통과.

## 반영 결과 — Suggestion (2026-09-23)

- #1 수입 배지 색: 증감 배지를 **중립색**으로(2026-09-23 결정). 유형별로 의미를 뒤집는 안은 같은 ▲ 가 화면마다 다른 색이 되어 기각. 방향은 ▲▼ 기호와 "증가"/"감소" 낭독으로 전달된다. 분석 설계서 §4 구성요소 #9(기간 대비 배지) 갱신.
- #2 조사: 숫자는 끝자리의 읽는 소리 받침으로 고른다(0·1·3·6·7·8 → 과). 영문은 읽는 법을 알 수 없어 "와(과)". `withParticle` 단위 테스트 4건.
- #4 이중 이동: 수정 전을 테스트로 재현함 — 데이터 라우터 + `ProtectedRoute` 구성에서 로그아웃하면 로그인 화면이 `{"from":"/settings"}` 를 받았다(재로그인 시 설정으로 복귀). `SettingsPage` 의 `navigate` 를 빼고 이동은 `ProtectedRoute` 한 곳에서만 한다. `authStore.signOut({ byUser: true })` 이면 `from` 을 남기지 않고, 세션 만료(`signOut()`)는 그대로 남긴다 — 두 경우 모두 테스트. `navigate` 순서만 바꾸는 방식은 인증 상태의 로그인 화면이 `/` 로 되돌리는 새 경쟁이 생겨 쓰지 않았다.
- #3 삭제 후 포커스: 성공하면 일간 기록 제목(`#dayHeading`, `tabIndex=-1`)으로 옮긴다. [이날 기록 추가] 는 좁은 화면에서 숨겨져(FAB 가 대신함) 포커스를 받을 수 없어 제목을 골랐다. 포커스가 패널 안이나 `body` 에 있을 때만 옮긴다. 키보드 사용자에게는 제목에 포커스 링이 보인다.
- #5 테스트 공백: `vi.setSystemTime(2026-09-01)` 로 8/31 → [월] ▶ → 오늘(9/1)로 맞추는지 검증. 보정을 빼면 실패함을 확인. `ListItem`·`SegmentedControl` 레이아웃은 여전히 실브라우저 실측으로만 확인된다.
- 검증: `npx vitest run` 60파일 632건 통과, `tsc -b` 통과. #3 실브라우저 포커스 이동은 **확인 안 함**(jsdom 테스트만).

## 회귀 확인 포인트

- 공용 프리미티브 3종 변경: `SegmentedControl`(사용처 전부 실측, 폭 변화는 카테고리 관리뿐), `ListItem`(5곳 × 320·360·760·1024 실측), `Button` `.ghost:disabled`(IconButton 기본이 ghost — 카테고리 순서 버튼 외 비활성 IconButton 사용처는 **확인 안 함**).
- A1 요약 카드가 두 줄 → 고른 유형 한 줄. 직접 지정 비교가 수입도 계산한다.
- 키보드만으로: ▶ 로 이번 달 도착 직후 포커스, 로그아웃·삭제 확인 창의 Enter/Esc — 사람이 직접.
