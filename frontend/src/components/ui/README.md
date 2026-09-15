# UI 프리미티브

공개 컴포넌트는 `@/components/ui`에서 가져온다. 내부 `Field`·`Overlay`는 내보내지 않는다.

| 분류 | 컴포넌트 |
| --- | --- |
| 액션 | `Button`, `IconButton`, `Fab` |
| 금액 | `Amount`, `AmountInput` |
| 폼 | `Input`, `Textarea`, `Select`, `Switch`, `RadioGroup`, `FileInput`, `DateTimeField` |
| 조합 | `Card`, `Badge`, `ListItem`, `Chip`, `SegmentedControl`, `Tabs` |
| 오버레이 | `BottomSheet`, `Modal`, `ResponsiveSheet` |
| 상태 | `Skeleton`, `EmptyState`, `ErrorRetry` |

## 공통 계약

- 공개 폼 8종과 `IconButton`·`Fab`은 `label` 또는 `aria-label` 중 하나만 받는다. 이름 누락·중복은 타입 오류다.
- 네이티브 속성과 `ref`를 전달한다. `RadioGroup`의 대상은 `fieldset`이며 `form`은 라디오에도 전달한다.
- Field 기반 폼의 `hint`·`error`는 외부 `aria-describedby`에 병합한다. `error`가 있으면 `aria-invalid=true`가 외부 값보다 우선한다.
- `error`는 `role="alert"`로 표시한다. 오류 문안과 검증 시점은 호출부 책임이다.
- `Input`·`Textarea`·`Select`·`FileInput`·`DateTimeField`의 `className`은 네이티브 컨트롤, `fieldClassName`은 필드 래퍼에 적용한다.
- `AmountInput`의 `className`은 입력·단위 묶음, `fieldClassName`은 필드 래퍼에 적용한다. `Switch`의 `className`은 클릭 가능한 행에 적용한다.

## 액션

- `Button` 기본값: `type="button"`, `variant="fill"`, `size="md"`.
- variant: `fill`, `outline`, `ghost`, `danger`. size: `sm` 36px, `md` 44px, `lg` 52px.
- `loading`은 버튼을 비활성화하고 `aria-busy`를 설정하되 라벨은 유지한다.
- `IconButton` 기본 variant는 `ghost`. `Fab`은 52px이며 화면 위치는 호출부가 정한다.
- `sm`은 리스트 내부 인라인 액션 전용. 호출부가 주변 여백을 포함한 44×44px 터치 영역을 확보해야 한다.

## 금액

- 원 단위 정수를 사용한다. `Amount`는 축약 없이 천 단위 콤마와 `원`을 표시한다.
- `type="expense"`·`"income"`이면 유형이 부호를 결정하며 낭독기에 지출·수입 문안을 제공한다. 유형이 없으면 음수 잔액의 부호를 보존한다.
- `AmountInput`은 제어 컴포넌트다. 호출부가 `onValueChange` 결과를 `value`에 반영한다.
- 입력은 숫자만 남기고 12자리로 제한한다. 빈 입력은 `0`, 외부 `value=0`은 빈 칸으로 표시한다. 외부 값도 0~999,999,999,999의 정수로 전달한다.
- 입력 중 콤마를 다시 적용하므로 중간 자릿수 편집 시 커서 위치 보존은 아직 보장하지 않는다.

## 선택·날짜·파일

- `Select`는 네이티브 선택 메뉴다. `placeholder`는 값이 빈 첫 옵션이다.
- `Switch`는 네이티브 체크박스와 `role="switch"`를 사용하며 행 전체 클릭·Space 키로 전환한다.
- `RadioGroup`은 같은 `name`의 네이티브 라디오를 사용한다. 독립된 그룹끼리는 서로 다른 `name`을 사용한다.
- `DateTimeField`의 `Date | null`은 로컬 시간 기준이다. 빈 입력은 `null`이며 UTC 문자열 변환을 하지 않는다.
- 날짜의 초·밀리초를 보존한다. 초 입력은 `step={1}`, 밀리초 입력은 `step={0.001}`로 네이티브 제약을 맞춘다.
- 유효하지 않은 `Date`는 빈 칸으로 표시한다. 존재하지 않는 날짜·DST 시각을 다른 시각으로 자동 보정하지 않는다.
- DST 중복 시각을 편집할 때는 기존 값의 UTC 오프셋을 유지한다. 기존 값 없이 입력하면 JavaScript Date의 기본값인 먼저 발생하는 시각을 사용한다. 시간대·오프셋을 직접 선택하는 UI는 제공하지 않는다.
- `FileInput`은 네이티브 파일 선택과 `accept`·`multiple`·`onChange`를 제공한다. 파일 크기·내용 검증과 업로드는 호출부 책임이다.

## 조합·선택

- 컨트롤 높이는 44px 로 통일한다. `Chip`·`SegmentedControl`의 `dense`(40px)는 좁은 화면 필터 줄 전용 예외다.
- **보기 전환은 `SegmentedControl`(`role="group"` + `aria-pressed`), 패널 전환은 `Tabs`(`tablist`)다.** 둘을 바꿔 쓰면 낭독기 안내가 틀린다. 화면을 재조회하는 필터는 전부 전자다.
- 구분이 애매하면 **바뀌는 것이 목록의 조건인지 목록의 정체인지**를 본다. 같은 종류의 목록을 조건만 바꿔 다시 읽으면(지출/수입 전환) `SegmentedControl`, 열·액션·API 가 통째로 바뀌면(카테고리/결제수단/고정 거래) `Tabs` 다. Phase 1 에서 `Tabs` 의 사용처는 M1 의 관리 대상 전환 하나뿐이다.
- `Tabs` 는 선택된 패널만 렌더한다. 선택되지 않은 패널은 언마운트된다.
- `SegmentedControl`·`Tabs` 의 `value` 는 `NoInfer` 라 `options`·`items` 에 없는 값을 넣으면 타입 오류다.
- `Badge` 는 `direction` 이 있으면 ▲▼ 기호와 '증가'/'감소' 텍스트를 자동 병기한다. 지출·수입 색의 상호 대비는 1.12 뿐이라 색만으로 구분되지 않는다.
- **기준 합계가 0일 때 비교 배지를 숨기는 것은 호출부 책임이다**(제품 결정 #8). `Badge` 는 자기 데이터를 모른다.
- `ListItem` 의 `onClick` 은 `leading`·`title`·`description` 만 버튼으로 감싼다. `trailing` 은 버튼 밖이라 액션 버튼을 넣어도 중첩되지 않는다.
- `Chip` 은 보이는 글자가 곧 이름이라 `Labelled` 를 받지 않는다. `SegmentedControl`·`Tabs` 는 그룹 이름이 필요해 받는다.

## 오버레이

- `BottomSheet`·`Modal` 만 공개한다. `Overlay` 는 내부 전용이다.
- 두 컴포넌트가 포커스 트랩·Esc·배경 스크롤 잠금·닫은 뒤 포커스 복귀를 보장한다.
- 입력 중 실수로 닫히면 안 되는 폼은 `dismissOnScrim={false}` 로 스크림 닫기를 끈다.
- `ResponsiveSheet` 는 같은 내용을 폭에 따라 둘 중 하나로 낸다 — 599px 이하 시트, 600px 이상 모달. 설계서 여러 곳이 같은 문장으로 규정하므로 기준값을 이 한 곳에 둔다.
- **`ResponsiveSheet` 는 상태를 갖지 않는다.** 두 표현을 오갈 때 패널이 갈아 끼워지므로 폼 값은 호출부가 들고 있어야 한다. 안에 두면 화면을 돌리는 순간 입력이 날아간다.
- `title` 이 `aria-labelledby` 로 연결된다. 별도 `label` 을 받지 않는다.
- 네이티브 `<dialog>` 를 쓰지 않는다 — jsdom 25.0.1 에 `showModal` 이 없어 접근성 동작을 테스트로 고정할 수 없다.
- 열려 있는 동안 `#root` 에 `inert` 를 건다. 겹쳐 열릴 수 있어 수를 세며, 위쪽이 닫혀도 아래쪽이 열려 있으면 배경은 계속 가려진다.

## 상태

- 세 컴포넌트는 **영역 단위**다. 요약과 목록은 각자 자기 자리에서 로딩·에러·빈 상태가 되고 독립적으로 재시도한다.
- `Skeleton` 의 셔머 블록은 `aria-hidden` 이고 알림은 감싸는 `role="status"` 가 한다. `label` 로 무엇을 기다리는지 밝힌다.
- `EmptyState` 는 삽화를 그리지 않고 `illustration` 슬롯만 둔다. 마스코트는 현재 테마를 아는 호출부가 넣는다.
- 화면에 같은 행동 버튼이 이미 있으면 `EmptyState` 에 `action` 을 주지 않는다 — 같은 행동을 두 번 보여 주지 않는다.
- `ErrorRetry` 는 `role="alert"` 이며 `size="sm"` 재시도 버튼을 쓴다. `--space-3` 패딩이 36px 버튼 둘레에 여백을 만들어 44×44px 터치 영역을 확보한다.

## 검증 경계

동작·접근성 DOM 검사는 Vitest/Testing Library/axe, 이름 계약은 `*.typecheck.tsx`로 검증한다. 색 대비는 기존 토큰 테스트가 담당한다. 기존 화면 교체와 `global.css` 제거는 2026-09-14에 끝났다.

실제 브라우저 검증은 2026-09-15에 `/styleguide` 로 끝냈다. 여기 25종을 눈으로 확인하려면 개발 서버에서 `/styleguide` 를 연다 — `ProtectedRoute` 바깥이라 백엔드가 없어도 열린다. 측정값은 `docs/integrated/plan-munit-phase1-integrated-20260912.md` 의 계획 ⑤ 항목에 있다.

남은 확인 하나: 폭을 바꾸는 *중*의 `ResponsiveSheet` 전환은 사람이 창을 직접 끌어야 한다(에뮬레이션이 `resize` 이벤트를 쏘지 않는다).

`SegmentedControl` 의 위아래 선은 **그룹이 아니라 세그먼트가** 그린다. 그룹이 그리면 높이가 "세그먼트 + 보더 2px" 합성이 되는데, 고배율 화면에서 1px 보더가 device pixel 로 내림 스냅되며 총 높이가 44px 에서 밀린다(2026-09-15 수정). 세그먼트가 `border-box` 로 44px 을 직접 잡으면 보더가 몇 px 이 되든 그룹 높이가 44px 로 고정된다. **이 구조를 되돌리지 않는다.**
