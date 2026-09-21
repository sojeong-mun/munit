# 코드 리뷰 결과

**대상**: 커밋 `4aa016e` — "기록 작성 폼(F1)과 M1 추가·수정 연결" (17개 파일, +1240/-21)
**리뷰일**: 2026-09-14
**요약**: `RecordSheet`(거래·반복 규칙 공용 폼), `ResponsiveSheet`(반응형 시트/모달 전환), 관리 화면(분류·결제수단·고정거래) 추가·수정 연결까지 한 번에 들어온 큰 변경. 스키마 검증(zod)·상태별 disabled 처리·트레일링 액션과 행 클릭의 분리(ListItem 구조) 등 기본기가 탄탄하다. 다만 신규 `CategorySheet`/`PaymentMethodSheet`가 `RecordSheet`와 같은 설계 원칙(작성 중 닫힘 방지)을 적용하지 않은 불일치가 있다.

---

### 🔴 Critical
없음.

### 🟡 Warning

#### 1. CategorySheet·PaymentMethodSheet 는 작성 중 닫힘 방지가 없다
- 위치: `frontend/src/pages/manage/CategorySheet.tsx:52`, `frontend/src/pages/manage/PaymentMethodSheet.tsx:68`
- 문제: `RecordSheet`는 `requestClose()`로 `dirty` 상태를 확인해 확인 모달을 띄우고서 닫는다(설계서 §10, `RecordSheet.tsx:227`). 반면 `CategorySheet`/`PaymentMethodSheet`는 `onClose={onClose}`를 그대로 `ResponsiveSheet`에 넘긴다. `dismissOnScrim={false}`로 스크림 클릭은 막았지만, **Esc 키·모달 헤더의 닫기(X) 버튼·"취소" 버튼** 세 경로 모두 입력 중인 이름을 확인 없이 그대로 날린다. 같은 제품 원칙을 구현한 컴포넌트(`RecordSheet`)와 그렇지 않은 컴포넌트(`CategorySheet`/`PaymentMethodSheet`)가 한 커밋에 같이 들어와 사용자 입장에서 동작이 일관되지 않다.
- 수정 방향:
  ```tsx
  const [dirty, setDirty] = useState(false);
  // onChange 에서 setDirty(true)
  function requestClose() {
    if (dirty && !save.isPending && name.trim() !== '') {
      // 확인 후 닫기 또는 간단한 Modal 재사용
    }
    onClose();
  }
  // ResponsiveSheet 의 onClose, 취소 버튼의 onClick 모두 requestClose 로 교체
  ```
  단, 이름 한 줄짜리 입력이라 `RecordSheet`와 동일한 확인 모달까지 갈지, 그냥 넘어갈지는 제품 판단 필요 — 최소한 팀 내에서 "왜 여기는 다른가"에 대한 의도적 결정인지 확인 필요.

### 🟢 Suggestion

#### 1. 반복 규칙 저장 시 `transactions`·`stats` 쿼리까지 무효화
- 위치: `frontend/src/components/record/RecordSheet.tsx:186-188`
- 문제: `recurringMode` 저장 성공 시에도 `['transactions']`, `['stats']`를 함께 invalidate 한다. 코드 주석("규칙만 등록돼요, 자동 기록은 다음 주기부터")대로라면 규칙 저장은 거래·통계에 즉시 영향이 없어 불필요한 재조회가 발생한다.
- 수정 방향:
  ```ts
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['recurringRules'] });
    if (!recurringMode) {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    }
    onClose();
  },
  ```
  기능상 문제는 없고 트래픽만 낭비하는 수준이라 Suggestion.

---

### 잘 짜여진 부분
- `ListItem`이 trailing 액션을 본문 버튼 밖 형제 요소로 둬서 "버튼 안의 버튼" 중첩을 구조적으로 차단(`ListItem.tsx:16`). 행 클릭(편집)과 삭제 버튼 클릭이 서로 간섭하지 않는다.
- `recordSchema.ts`의 zod 검증과 서버 제약(예: `MAX_AMOUNT`, 요일/날짜-주기 조합)이 나란히 문서화돼 있고, 테스트(`recordSchema.test.ts`)가 경계값(0원, 종료일=시작일, 매일 반복일 없음)을 꼼꼼히 커버.
- `useMediaQuery`가 `useSyncExternalStore`로 SSR 불일치·리사이즈 중 리렌더 문제를 피하고, `ResponsiveSheet`를 상태 없는 컴포넌트로 명시해 폼 상태 소실 위험을 설계 단계에서 차단.

### 요약 테이블
| 심각도 | 개수 | 주요 이슈 |
|---|---|---|
| 🔴 Critical | 0 | — |
| 🟡 Warning | 1 | CategorySheet·PaymentMethodSheet 닫힘 확인 누락 |
| 🟢 Suggestion | 1 | 반복 규칙 저장 시 불필요한 쿼리 무효화 |

### 회귀 확인 포인트
- `AppLayout`의 FAB — 모든 화면에서 새 기록 시트/모달이 정상 오픈되는지 (전역 마운트로 변경됨)
- 카테고리/결제수단/고정거래 관리 화면 — 행 클릭 시 편집 시트가 열리고, 삭제 버튼 클릭이 편집 시트를 함께 띄우지 않는지
- 폭 599px ↔ 600px 경계에서 시트가 열린 채로 리사이즈될 때 입력값이 유지되는지 (`ResponsiveSheet`가 상태 없음을 전제로 함)
- 반복 규칙 생성/수정 후 `RecurringPanel` 목록·상태 배지가 올바르게 갱신되는지

---

### 반영 결과 (2026-09-21, 브랜치 `fix/recurring-save-invalidation`)
| 항목 | 처리 | 내용 |
|---|---|---|
| 🟢 Suggestion 1 | 반영 | `RecordSheet` 저장 성공 시 반복 규칙 모드면 `['recurringRules']`만 무효화. 거래 모드는 기존대로 `transactions`·`stats`·`recurringRules` |

- 근거(백엔드 대조): `RecurringRuleService.create`·`update`는 `recurring_rules`만 쓴다. 당일 회차를 함께 만드는 코드는 없다(`todayRecorded`·`writeHere` git 전체 이력 0건). 거래 응답은 `recurring`·`recurringRuleId`만 싣고, 통계 `RECURRING` 분해는 `t.is_recurring`만 본다 — 규칙 내용 변경이 거래·통계 응답을 바꾸지 않는다.
- 테스트: `RecordSheet.test.tsx` 신규 2건. 수정 전 코드에서 규칙 저장 테스트가 실패하는 것을 확인.
- 검증: `npm run typecheck` 통과, `vitest run` 40파일 413건 통과, `npm run build` 통과.
- 전제 변경 시 주의: 규칙 생성 시 당일 회차를 기록하도록 백엔드가 바뀌면 이 분기를 생성 응답 기준으로 다시 넓혀야 한다.
