# 코드 리뷰 결과

**대상**: main `332dbba` 기준 A1 분석 화면 — `frontend/src/pages/StatsPage.tsx`, `frontend/src/pages/stats/*`(10파일), `frontend/src/features/stats/api.ts` (PR #12·#13 머지분)
**요약**: 🔴 Critical 없음. 상태별 처리(로딩·에러·빈 상태)·쿼리 키 설계·`enabled` 로 보이지 않는 보기의 요청을 막은 것은 잘 돼 있다. 대신 **실제 데이터에서 바로 재현되는 버그 2건**(오늘 날짜 9월 vs 8월에서 그대로 나는 점선 넘침, 유형 전환 시 전부 0)과, 비교 조회 실패가 화면에 드러나지 않는 문제가 있다.

---

### 🟡 Warning

#### 1. 유형과 맞지 않는 카테고리 칩이 남아 모든 집계가 0 이 된다
- 위치: `frontend/src/pages/StatsPage.tsx:81`, `frontend/src/pages/stats/StatsFilterBar.tsx:86-97`
- 문제: 칩 목록을 `categoryApi.list()` 로 **지출·수입 카테고리 전부** 불러온다. A1 유형 필터에는 '전체'가 없다.
  [지출]에서 "식비" 칩을 켠 뒤 [수입]으로 바꾸면 `type=INCOME&categoryId=식비` 로 조회돼 요약·항목 분석·추이가 전부 0/빈 상태가 되고, 칩은 선택된 채 남는다.
  R1 은 '유형 전체'가 있어 같은 구조로도 문제가 없었지만 A1 에서 그 전제가 사라졌다.
- 수정 방향: 칩을 현재 유형으로 거르고, 유형을 바꾸면 다른 유형의 선택을 비운다.
  ```tsx
  const visibleCategories = allCategories.filter((c) => c.type === type);

  function changeType(next: TransactionType) {
    setType(next);
    setCategoryIds((ids) => ids.filter((id) => allCategories.some((c) => c.id === id && c.type === next)));
  }
  ```

#### 2. 지난달이 더 길면 점선이 가로축 밖으로 나간다 — 9월 vs 8월에서 재현
- 위치: `frontend/src/pages/stats/TrendPace.tsx:31-39`
- 문제: 가로축 간격은 이번 기간 눈금 수(`expectedTicks`)로 잡는데, 지난 기간은 `toCells` 가 자르지 않는다.
  9월(30일) vs 8월(31일)이면 점선 31번째 점이 x=427.4 에 찍힌다(축 끝 414, viewBox 440 이라 잘리지 않는다 — 실측).
  세로축 최대값 라벨에도 8월 31일치 누적이 들어가, 그려지지 않는 점이 눈금 기준을 정한다.
- 수정 방향:
  ```ts
  const before = previous
    ? cumulative(toCells(previous, type, expectedTicks).slice(0, expectedTicks).map((c) => c.value))
    : [];
  ```

#### 3. 비교 조회가 실패해도 화면은 "비교할 게 없다"처럼 보인다
- 위치: `frontend/src/pages/StatsPage.tsx:84, 99-110`, `frontend/src/pages/stats/SummaryView.tsx:86-91, 142-145`
- 문제: `compareQuery`·`customBasisQuery` 의 에러를 아무도 읽지 않는다.
  직전 기간은 배지·보조 문구가 조용히 사라져 "변화 없음"으로 읽힌다(설계서 §4-10 은 보조 문구를 "생략 불가"로 정했다).
  직접 지정은 날짜를 다 고른 뒤 실패하면 "비교할 기간을 고르면 지출 차이를 계산해요"가 뜬다.
- 수정 방향: 두 쿼리의 에러를 `SummaryView` 로 넘겨 `ErrorRetry` 를 띄운다.

### 🟢 Suggestion

#### 1. 막대와 타일이 같은 버튼을 두 벌 만든다
- 위치: `frontend/src/pages/StatsPage.tsx:198-218`
- 문제: 항목 6개면 Tab 정지 12개, 스크린리더도 같은 이름·눌림 상태를 두 번 읽는다.
- 수정 방향: 타일을 포인터 전용 시각 보조로 — 그룹에 `aria-hidden`, 버튼에 `tabIndex={-1}`. 설계 의도(두 표현 모두 조작 가능)와 부딪혀 결정 필요.

#### 2. 막대 목록의 설명문이 `<li>` 라 항목 수가 하나 더 읽힌다
- 위치: `frontend/src/pages/stats/BreakdownBars.tsx:29-32`
- 수정 방향: 설명을 목록 밖 `<p className="visually-hidden">` 으로.

#### 3. 지나간 설계를 설명하는 주석
- 위치: `frontend/src/pages/StatsPage.tsx:37`("추이는 두 보기에 공통이다"), `:118`
- 문제: 같은 파일 47-49행("요약 보기 전용")과 어긋난다.

#### 4. 창 포커스 재조회 때 직접 지정 결과가 "불러오는 중"으로 깜빡인다
- 위치: `frontend/src/pages/StatsPage.tsx:189`
- 수정 방향: `isFetching` 대신 첫 로딩에만 true 인 `isLoading`.

#### 5. 스트립 선택이 기간을 바꿔도 남는다
- 위치: `frontend/src/pages/stats/TrendStrip.tsx:34`
- 수정 방향: 호출부에서 `key={`${period}-${anchorIso}-${type}`}`.

#### 6. 월 이동 뒤 기간 단위를 바꾸면 그 달 1일 기준으로 간다
- 위치: `frontend/src/pages/stats/statsPeriod.ts:9`
- 문제: 월 이동이 기준일을 1일로 고정한다. 그 뒤 [주] 로 바꾸면 1일이 든 주가 열린다. 확인 필요.

---

### 요약 테이블
| 심각도 | 개수 | 주요 이슈 |
|---|---|---|
| 🔴 Critical | 0 | — |
| 🟡 Warning | 3 | 유형 불일치 칩 → 전부 0 / 지난달이 길면 점선이 축 밖으로(지금 재현) / 비교 조회 실패 은폐 |
| 🟢 Suggestion | 6 | 막대·타일 이중 Tab 정지 / 목록 설명 `<li>` / 낡은 주석 / 재조회 깜빡임 / 스트립 선택 잔존 / 월→주 기준일 |

### 잘 된 부분
- 쿼리 키가 조건 줄 전체를 담고 `'stats'` 로 시작해, 기록 저장 쪽 `invalidateQueries(['stats'])` 한 줄로 전부 갱신된다.
- 보이지 않는 보기의 조회는 `enabled` 로 막았다(항목 분석에서 `trend` 2건 절약).
- XSS 위험 코드·`any`·토큰 노출 없음(`grep` 0건).

### 회귀 확인 포인트
- 지출 칩 선택 → 수입 전환 시 결과 (체크리스트 C4)
- 9월 화면 누적 곡선 점선 오른쪽 끝 (T1)
- compare / 직접 지정 요청 차단 시 표시 (S1·S3)
- 공용 자원 변경 없음 — A1 밖 화면의 회귀 위험은 낮다

---

### 반영 결과 (2026-09-21, PR #15 `fix/a1-review-followups`, main `09bf1d7`)

| 항목 | 처리 | 내용 |
|---|---|---|
| 🟡 Warning 1 | 반영 | 칩을 현재 유형 분류로 거르고, 유형 전환 시 다른 유형 선택을 비운다(`StatsPage.tsx` `changeType`) |
| 🟡 Warning 2 | 반영 | 지난 기간을 `slice(0, expectedTicks)` 로 잘라 점선·세로축 최대값 모두 이번 기간 눈금 안에서 정해진다 |
| 🟡 Warning 3 | 반영 | `compareError`·`customBasisError` 를 `SummaryView` 로 넘겨 "비교 기준/기간을 불러오지 못했어요" + [다시 시도] |
| 🟢 Suggestion 1 | 반영 | 타일 그리드 `aria-hidden`, 버튼 `tabIndex={-1}`. **설계 변경** — 타일은 마우스·터치 전용, 키보드·스크린리더는 막대가 맡는다(설계서 §9 기록) |
| 🟢 Suggestion 2 | 반영 | 설명문을 목록 밖 `<p>` 로. 목록 이름 "분류별 합계 막대", 항목 수 = 실제 항목 수 |
| 🟢 Suggestion 3 | 반영 | 주석 2곳 정리 |
| 🟢 Suggestion 4 | 반영 | `customBasisPending` 을 `isLoading` 으로 |
| 🟢 Suggestion 5 | 반영 | `TrendStrip` 에 조건 `key`. 리뷰 시점 판단보다 좁은 문제였다 — 처음 가는 기간은 스켈레톤을 거쳐 원래 풀렸고, **이미 캐시된 기간 사이를 오갈 때만** 선택이 남았다 |
| 🟢 Suggestion 6 | 반영 | 월 이동이 날짜를 지킨다(없으면 말일). 9/21 ◀ → 8/21, 1/31 ▶ → 2/28, 2028-01-31 ▶ → 2028-02-29 |

- 테스트: 신규 8건·기대값 갱신 2건. **신규 8건 모두 수정 전 코드에서 실패하는 것을 확인했다.** Suggestion 5 는 처음 쓴 테스트가 수정 전에도 통과해 버그를 못 잡았으므로, 캐시된 기간을 오가는 시나리오로 다시 썼다.
- 검증: `npm run typecheck` 통과, `vitest run` 48파일 523건 통과, `npm run build` 통과, CI 2 job 통과(PR #15 · 머지 후 main).
- 미검증: `/stats` 실화면 — 로그인 필요, 로컬 PostgreSQL 부재. 회귀 체크리스트 `regression-a1-stats-20260921.md` 의 C1·C4·S1·S3·T1·T7·P9·P10 기대 결과를 바뀐 동작에 맞춰 갱신했다.
