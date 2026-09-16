# 코드 리뷰 결과

**대상**: 최근 병합 커밋 `a7fb16c` (PR [#8](https://github.com/SoJeongMun/munit/pull/8) `fix/sheet-dismiss-confirm`) — `fix(web): 카테고리·결제수단 시트도 작성 중이면 닫기 전에 확인한다`
**요약**: RecordSheet 의 "작성 중 닫기 확인" 정책을 `DiscardConfirm` 공용 컴포넌트로 뽑아 CategorySheet·PaymentMethodSheet 에도 동일 적용. "초기값과 비교" 판정 방식이 올바르고, 신규 테스트 11건이 핵심 시나리오(Esc·취소·계속쓰기·그만두기·원복 시 미노출)를 잘 덮는다. Critical/Warning 없음.

---

### 🟢 Suggestion

#### 1. Fragment 래핑 후 JSX 들여쓰기가 한 단계 어긋남
- 위치: `frontend/src/pages/manage/CategorySheet.tsx:71-112`, `frontend/src/pages/manage/PaymentMethodSheet.tsx:78-124`
- 문제: `return (<> ... </>)` 로 감쌌는데 `<ResponsiveSheet>`·`<DiscardConfirm>` 이 Fragment 자식으로 한 단계 들여써지지 않고 기존 레벨 그대로 남음. 동작에는 지장 없으나 파일 내 다른 JSX 블록과 들여쓰기 규칙이 어긋나 가독성이 떨어짐.
- 수정 방향:
  ```tsx
  return (
    <>
      <ResponsiveSheet ...>
        ...
      </ResponsiveSheet>

      <DiscardConfirm ... />
    </>
  );
  ```
  에디터 자동 포맷(또는 `npx prettier --write`)으로 일괄 정리 가능. 단, 이 저장소엔 `.prettierrc`·lint 스크립트가 없어 CI 게이트는 아님 — 강제 사항은 아니고 다음 수정 시 정리 권장.

#### 2. 데스크톱(≥600px) 모달 경로는 이번 신규 테스트로 검증되지 않음
- 위치: `frontend/src/test/setup.ts:13-25` (jsdom `matchMedia` 가 항상 `matches: false` 를 반환)
- 문제: `ResponsiveSheet` 는 `(min-width: 600px)` 매치 여부로 `Modal`/`BottomSheet` 를 가르는데, 테스트 환경은 항상 `false` 로 고정돼 있어 `CategorySheet.test.tsx`·`PaymentMethodSheet.test.tsx` 의 11개 케이스가 전부 `BottomSheet` 경로만 실행함. `Modal` 경로(데스크톱 폭)의 Esc·스크림·X 버튼 흐름은 자동 테스트로 확인되지 않음.
- 확인 필요: 기존 RecordSheet 도 같은 제약이라 이번 커밋이 새로 만든 문제는 아님(회귀 아님). 다만 새로 옮긴 `DiscardConfirm` 이 데스크톱 폭에서도 동일하게 동작하는지는 코드 리뷰만으론 100% 보장 못함 — 수동 확인 권장.

---

### 요약 테이블
| 심각도 | 개수 | 주요 이슈 |
|---|---|---|
| 🔴 Critical | 0 | - |
| 🟡 Warning | 0 | - |
| 🟢 Suggestion | 2 | JSX 들여쓰기, 데스크톱 모달 경로 테스트 공백 |

### 재검증 결과 (직접 실행)
- `npm run typecheck` — 통과
- `npx vitest run` — 39 files / 411 tests 전부 통과 (커밋 메시지의 "38파일 406건"과 파일·건수가 다른 건 이후 커밋(#7 styleguide)이 테스트를 더 추가했기 때문 — 문제 아님)
- `npm run build` — 통과 (기존과 동일한 500KB 청크 경고만 존재, 이번 변경과 무관)

### 회귀 확인 포인트
- **데스크톱 폭(≥600px)**: 카테고리·결제수단 시트에서 이름/유형을 바꾼 뒤 Esc·X·취소로 닫을 때 "작성을 그만둘까요?" 확인이 뜨는지, "계속 쓰기" 시 입력이 유지되는지 수동 확인.
- **RecordSheet 리팩토링**: 인라인 `Modal` → `DiscardConfirm` 교체 자체는 회귀 테스트 대상에 없음(기존 RecordSheet 테스트 파일 부재). 그만두기/계속쓰기 버튼 라벨·순서·동작이 리팩토링 전과 동일한지 실제 화면에서 확인.
- **결제수단 유형만 변경 시**: 이름은 그대로 두고 유형만 바꾼 뒤 닫기 → 확인 노출 여부(코드·테스트상 정상이나 실제 Select 컴포넌트 상호작용까지 함께 확인 권장).

잘된 점: 확인 창을 `DiscardConfirm` 하나로 통합해 세 시트의 문안·버튼 순서 일치 보장, "초기값 비교" 방식으로 오탐(쳤다 지운 경우) 방지, 결제수단은 이름뿐 아니라 유형 변경까지 감지 — 설계 근거가 커밋 메시지에 명확히 남아있음.
