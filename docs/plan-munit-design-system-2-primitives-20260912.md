# 디자인 시스템 구현 계획 ② 프리미티브 — 액션·금액·폼

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 토큰 레이어 위에 액션(Button 계열)·금액(Amount 계열)·폼(Field 계열) 프리미티브 13종을 CSS Modules로 구현하고, 각 컴포넌트의 접근성 계약을 테스트로 고정한다.

**Architecture:** 모든 컴포넌트가 네이티브 요소에 `...rest`를 전달하고 `ref`를 포워딩한다. 상태는 `aria-*`로 표현하고 CSS가 그걸 선택자로 잡는다. 폼 6종의 label·hint·error·`aria-describedby` 배선은 내부 `Field` 컴포넌트 하나에 모아 중복을 없앤다. 라벨 연결은 런타임 경고가 아니라 **TypeScript 유니온 타입으로 강제**한다.

**Tech Stack:** React 19, TypeScript 5.6, CSS Modules, Vitest 4.0.0, @testing-library/react 16.3.3, @testing-library/user-event 14.6.7, axe-core 4.13.0

**Spec:** `docs/munit-design-system.md` (§8-1 API 원칙, §8-2 프리미티브 목록, §8-3 구현 결정, §9 접근성 기준)

**선행 계획:** `docs/plan-munit-design-system-1-tokens-20260911.md` (완료, 커밋 `be76168..90ab0f0`)

## 실행 결과 — 2026-09-12

Task 1~6 구현 완료. 아래 단계별 코드는 원래 계획을 보존한 것으로, 실제 API와 사용 조건은 `frontend/src/components/ui/README.md`를 따른다.

| 태스크 | 결과 |
| --- | --- |
| 1. 공통 기반 | `cx`·`Labelled`·axe 헬퍼, 토큰 참조 검사 보완. 커밋 `38e31a3` |
| 2. 액션 | Button·IconButton·Fab, 이름 타입 검사, 최소 너비·안전한 포커스 색상 |
| 3. 공통 폼 | Field·Input·Textarea, 외부 설명 병합과 오류 우선순위 |
| 4. 금액 | Amount·AmountInput, 음수 잔액·ref·44px 입력 타깃 |
| 5. 선택 | Select·Switch·RadioGroup, 행 클릭·전체 비활성화·외부 폼 제출 |
| 6. 파일·날짜·진입점 | FileInput·DateTimeField·배럴, 공개 폼 이름 계약 테스트 |

계획 예제에서 보완한 사항:

- 공개 폼 8종 모두 상위 설계 원칙의 `Labelled` 유니온 적용. `label: string`만 받던 예제와 이름 중복 허용을 교정했다. 음성 이름 누락·중복은 영구 `*.typecheck.tsx` 검사로 고정했다.
- Vitest `globals: false`에서는 자동 DOM 정리가 등록되지 않아 `afterEach(cleanup)`을 명시했다.
- 호출부의 `aria-describedby`·`aria-invalid` 보존, Amount·RadioGroup의 ref·네이티브 속성 전달을 보완했다.
- 버튼 최소 너비, 금액 input 최소 높이, 스위치 행 클릭·이름/설명 분리·글꼴 확대 시 썸 크기를 교정했다.
- DateTimeField는 초·밀리초·100년 미만 연도를 보존하며 잘못된 날짜·DST 누락 시각을 거부한다. DST 중복 시각 편집에서는 기존 UTC 오프셋을 유지한다.
- Task 2~6은 공통 이름 계약과 검증을 함께 반영하기 위해 한 커밋으로 묶는다. Task 1은 기존 커밋을 유지한다.

검증: 최종 전체 테스트 15개 파일·237개 통과(기존 기반 103개 + 추가 134개). 전체 타입 검사·프로덕션 빌드 통과. CSS Modules 7개의 토큰 참조 누락·레거시 색상·금지 색상 표현 없음. 태스크별 리뷰에서 나온 터치 영역·스위치 확대·DST 경고 모두 수정 및 재검토 완료.

남은 범위: 중간 금액 편집 커서 위치, 실제 브라우저 키보드·확대·터치 치수·5개 테마 시각 검증, 쇼케이스·기존 화면 마이그레이션은 계획 ⑤에서 처리한다. 여백·밀도·반경의 최종 시각값은 기존 보류 결정을 유지한다. 별도 브랜드·설정 작업은 이 변경에 포함하지 않는다.

## 계획 분해 — 어디까지가 이 계획인가

스펙 §8-2의 프리미티브 25종을 한 계획에 담으면 태스크 간 타입·이름 불일치가 생긴다. 의존 순서로 다시 쪼갰다. 앞 계획을 쓸 때 스케치한 3분할을 이 순서로 대체한다.

| 계획 | 범위 | 왜 이 경계인가 |
| --- | --- | --- |
| ① 토큰 레이어 | palette·tokens·reset·fonts·index + 대비 회귀 테스트 | 완료 |
| **② (이 문서)** | `cx`·`Labelled`·axe 헬퍼 / Button·IconButton·Fab / Amount·AmountInput / Field·Input·Textarea·Select·Switch·RadioGroup·FileInput·DateTimeField | 다른 컴포넌트가 의존하지 않는 잎(leaf) 컴포넌트들. 기록 작성 화면 하나를 온전히 조립할 수 있는 최소 집합이다 |
| ③ 조합·오버레이·상태 | Chip·SegmentedControl·Tabs / Card·Badge·ListItem / Overlay·BottomSheet·Modal / Skeleton·EmptyState·ErrorRetry | `Badge`가 `Amount`의 부호 병기 규약을 따르고 오버레이가 `Button`을 쓴다. ② 이후여야 한다 |
| ④ 브랜드 그래픽·차트 | graphics.css / LabTag·DataTag·StatusDot·DotPattern·PixelDecor·GlitchNumber / ChartTheme | 관심사가 다르다(장식 CSS·recharts 연동). 기능 프리미티브와 섞으면 리뷰 초점이 흐려진다 |
| ⑤ 쇼케이스·마이그레이션 | `/styleguide`, `global.css` 해체, 기존 5개 화면 교체, 스펙 §12 검증 | 모든 프리미티브가 있어야 쇼케이스가 의미를 갖는다 |

## Global Constraints

스펙 전반의 제약이다. **모든 태스크의 요구사항에 암묵적으로 포함된다.**

- **런타임 의존성 추가 금지.** 이 계획은 의존성을 하나도 추가하지 않는다. 이미 설치된 `react`·`react-dom`·`lucide-react`와 테스트 도구만 쓴다.
- **테스트 도구 버전을 올리지 마라.** 이 환경 Node는 `v20.10.0`이고 `vitest@4.0.0`·`jsdom@25.0.1`이 정확한 버전으로 고정돼 있다. 상위 버전은 실행조차 안 된다. `npm install`·`npm update`로 버전을 바꾸지 마라.
- **`color-mix()` 사용 금지.** 색은 전부 역할 토큰(`var(--surface)` 등) 참조로만 쓴다. 컴포넌트 CSS에 HEX 리터럴을 쓰지 마라.
- **블러 그림자 금지.** `filter: blur()`를 쓰지 않고, `box-shadow`는 `var(--shadow-hard-*)` 토큰만 쓴다. 직접 쓸 일이 있으면 blur radius는 항상 `0`.
- **원색 `--brand-1/2/3` 위에 텍스트를 올리지 않는다.** 컴포넌트는 `--brand-*`를 직접 참조하지 않는다. 채워진 면은 `--interactive`, 그 위 글자는 `--content-on-fill`.
- **픽셀 서체 크기는 `--text-pixel-*`(정수 px)만.** 본문·라벨·힌트·오류 메시지는 `--text-body-*`(rem). 픽셀 서체는 금액과 라벨형 그래픽에만 쓴다.
- **색 단독 의존 금지.** `Amount`는 부호와 텍스트를 자동 병기하며 **끌 수 없다.** 지출/수입 두 색의 상호 대비는 1.12뿐이고 적록색약 시뮬레이션 후 1.86이다. 색만으로는 구분되지 않는다는 것이 전제다.
- **터치 타깃 44×44 이상.** `Button size="sm"`(36px)은 리스트 내부 인라인 액션 전용이며, 주변 여백을 포함해 44를 확보하는 것이 사용 조건이다.
- **`reduced-motion` 대응.** `reset.css`가 전역으로 애니메이션·트랜지션을 차단하므로 컴포넌트가 추가로 할 일은 없다. 다만 JS로 애니메이션을 만들면 직접 분기해야 한다 — 이 계획에는 그런 컴포넌트가 없다.
- **테스트에서 CSS 클래스명을 단정하지 않는다.** Vitest는 `css: false`라 클래스명이 빌드와 다르다. ARIA·DOM 구조·동작으로만 검증한다.
- **테스트 파일에서 `new URL('상대경로', import.meta.url)` 리터럴 패턴을 쓰지 마라.** Vite가 이 패턴을 정적 애셋 URL로 치환해 경로 해석이 깨진다. `import.meta.url`을 변수에 담아 넘긴다.
- **한국어 문안은 기존 톤을 따른다.** "불러오지 못했어요", "다시 시도" 등 현재 페이지의 어투를 유지한다. 새 문안도 같은 톤으로 쓴다.
- **주석 정책 (`CLAUDE.md`):** 코드를 그대로 우리말로 옮기는 주석 금지. 변수·함수명만 봐도 아는 내용 금지. 코드만 봐서는 알 수 없는 맥락(왜 이렇게 했는지, 우회의 이유, 외부 제약)에만 단다. 한국어.
- **작업 브랜치는 `design-system`.** 새 브랜치를 만들지 않는다.
- **`global.css`·`palette.css`·`tokens.css`를 건드리지 않는다.** 단 하나의 예외는 Task 1의 주석 정정이다. `global.css` 해체는 계획 ⑤의 범위다.
- **시각 변수는 아직 미정이다** (스펙 §2 T1·T2·T4 — 여백 리듬·정보 밀도·반경 채택값). 잠정 규칙을 따른다: 패딩은 `--space-*`, 반경은 `--radius-md`, 보더는 `--bevel-width`. 레퍼런스 확보 후 토큰 값만 교체하면 전 컴포넌트에 반영되도록 **리터럴 px를 쓰지 마라.**

---

## File Structure

| 파일 | 책임 |
| --- | --- |
| `frontend/src/components/ui/cx.ts` *(신규)* | 클래스명 결합. 13개 컴포넌트가 같은 3줄을 반복하는 것을 막는다 |
| `frontend/src/components/ui/types.ts` *(신규)* | `Labelled` 유니온. 라벨 연결을 컴파일에서 강제 |
| `frontend/src/test/axe.ts` *(신규)* | axe-core 접근성 스모크 헬퍼. jsdom에서 무의미한 규칙을 끈다 |
| `frontend/src/test/setup.ts` *(수정)* | `documentElement.lang` 설정 (axe의 `html-has-lang` 대응) |
| `frontend/src/styles/tokens.css` *(주석만 수정)* | 지출/수입 상호 대비 주석이 감광 전 값 `1.14`로 남아 있다 → `1.12` |
| `frontend/src/styles/tokens.test.ts` *(수정)* | `var()` 정규식을 콤마 폴백(`var(--x, y)`)까지 잡도록 확장 (계획 ①의 보류 항목) |
| `frontend/src/components/ui/Button.tsx` + `.module.css` *(신규)* | 액션 버튼. variant 4종 × size 3종 |
| `frontend/src/components/ui/IconButton.tsx` *(신규)* | 아이콘 전용 버튼. `Labelled` 필수. `Button.module.css` 공유 |
| `frontend/src/components/ui/Fab.tsx` *(신규)* | 원형 강조 버튼. `Labelled` 필수. 위치 지정은 하지 않는다 |
| `frontend/src/components/ui/Amount.tsx` + `.module.css` *(신규)* | 금액 표시. 부호·텍스트 자동 병기 |
| `frontend/src/components/ui/AmountInput.tsx` + `.module.css` *(신규)* | 금액 입력. `type="text"` + `inputMode="numeric"`. 라벨·오류는 `Field`, 표면만 자기 모듈 |
| `frontend/src/components/ui/Field.tsx` + `.module.css` *(신규)* | 폼 공통 껍데기. label·hint·error와 `aria-describedby`·`aria-invalid` 배선을 한곳에 모은다. `AmountInput`·`Input`·`Textarea`·`Select`·`FileInput`·`DateTimeField` 6종이 쓴다 |
| `frontend/src/components/ui/Input.tsx` *(신규)* | 단일 행 텍스트 입력 |
| `frontend/src/components/ui/Textarea.tsx` *(신규)* | 여러 행 텍스트 입력 |
| `frontend/src/components/ui/Select.tsx` *(신규)* | 네이티브 `<select>` |
| `frontend/src/components/ui/Switch.tsx` + `.module.css` *(신규)* | `role="switch"` 체크박스 |
| `frontend/src/components/ui/RadioGroup.tsx` + `.module.css` *(신규)* | `fieldset`/`legend` 라디오 그룹 |
| `frontend/src/components/ui/FileInput.tsx` *(신규)* | 파일 첨부 |
| `frontend/src/components/ui/DateTimeField.tsx` *(신규)* | `datetime-local` 입력 |
| `frontend/src/components/ui/index.ts` *(신규)* | 배럴. 호출부가 `@/components/ui`에서 한 번에 가져온다 |

`Field`는 배럴에서 내보내지 않는다. 폼 6종의 내부 구현이고, 커스텀 컨트롤이 필요해지는 시점에 내보낸다.

---

## Task 1: 공통 기반 — cx · Labelled · axe 헬퍼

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
import { describe, expect, it } from 'vitest';
import { cx } from './cx';

describe('cx', () => {
  it('문자열을 공백으로 잇는다', () => {
    expect(cx('a', 'b')).toBe('a b');
  });

  it('false·null·undefined·빈 문자열을 버린다', () => {
    expect(cx('a', false, null, undefined, '', 'b')).toBe('a b');
  });

  it('인수가 전부 falsy 면 빈 문자열을 준다', () => {
    expect(cx(false, undefined)).toBe('');
  });

  it('인수가 없으면 빈 문자열을 준다', () => {
    expect(cx()).toBe('');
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
export function cx(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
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
  | { label: string; 'aria-label'?: never }
  | { label?: never; 'aria-label': string };
```

- [x] **Step 6: `setup.ts`에 문서 언어 설정 추가**

`frontend/src/test/setup.ts`의 import 아래에 추가한다. jsdom은 `documentElement.lang`이 비어 있어 axe의 `html-has-lang` 규칙이 컴포넌트마다 위반으로 뜬다. 실제 앱은 `index.html`에서 설정된다.

```ts
// jsdom 은 documentElement.lang 이 비어 있다. axe 의 html-has-lang 규칙이
// 컴포넌트마다 위반으로 뜨는 것을 막는다. 실제 앱은 index.html 에서 설정된다
document.documentElement.lang = 'ko';
```

- [x] **Step 7: 실패하는 axe 헬퍼 테스트 작성**

`frontend/src/test/axe.test.tsx`를 만든다. 헬퍼 자체가 위반을 실제로 잡는지 검증한다 — 항상 통과하는 헬퍼는 접근성 테스트를 전부 무력화한다.

```tsx
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { expectNoA11yViolations } from './axe';

describe('expectNoA11yViolations', () => {
  it('접근성 문제가 없으면 통과한다', async () => {
    const { container } = render(
      <label>
        이메일
        <input type="email" />
      </label>,
    );
    await expect(expectNoA11yViolations(container)).resolves.toBeUndefined();
  });

  it('라벨 없는 입력을 위반으로 잡는다', async () => {
    const { container } = render(<input type="text" />);
    await expect(expectNoA11yViolations(container)).rejects.toThrow(/접근성 위반/);
  });

  it('위반 내용을 메시지에 담는다', async () => {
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
import axe from 'axe-core';

/** jsdom 에서 판정이 무의미하거나 컴포넌트 단위 검사와 맞지 않는 규칙 */
const DISABLED_RULES = {
  // jsdom 은 CSS 를 적용하지 않아 계산된 색이 없다. 대비는 palette/tokens 테스트가 검증한다
  'color-contrast': { enabled: false },
  // 컴포넌트를 랜드마크 없이 격리 렌더하므로 항상 위반이 된다
  region: { enabled: false },
};

export async function expectNoA11yViolations(container: HTMLElement): Promise<void> {
  const results = await axe.run(container, { rules: DISABLED_RULES });
  if (results.violations.length === 0) {
    return;
  }
  const summary = results.violations
    .map((violation) => {
      const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ');
      return `- [${violation.id}] ${violation.help} → ${targets}`;
    })
    .join('\n');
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
  const referenced = [...tokensSource.matchAll(/var\(\s*(--[a-z0-9-]+)\s*[,)]/g)].map((m) => m[1]);
```

그리고 폴백 문법도 잡히는지 확인하는 테스트를 같은 `describe` 안에 추가한다.

```ts
it('폴백 문법의 var() 참조도 잡는다', () => {
  // 정규식이 var(--x, y) 를 놓치면 이 단정이 실패한다
  const sample = 'a: var(--known); b: var(--unknown-token, 1rem);';
  const names = [...sample.matchAll(/var\(\s*(--[a-z0-9-]+)\s*[,)]/g)].map((m) => m[1]);
  expect(names).toEqual(['--known', '--unknown-token']);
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

## Task 2: Button · IconButton · Fab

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
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { Fab } from './Fab';

describe('Button', () => {
  it('기본 type 이 button 이다', () => {
    // 폼 안에서 의도치 않은 submit 을 막는 기본값이다
    render(<Button>저장</Button>);
    expect(screen.getByRole('button', { name: '저장' })).toHaveAttribute('type', 'button');
  });

  it('type 을 넘기면 그대로 쓴다', () => {
    render(<Button type="submit">저장</Button>);
    expect(screen.getByRole('button', { name: '저장' })).toHaveAttribute('type', 'submit');
  });

  it('클릭을 호출부에 전달한다', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>저장</Button>);
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('loading 이면 disabled + aria-busy 이고 라벨을 유지한다', () => {
    // 라벨을 스피너로 바꾸면 버튼 너비가 튄다
    render(<Button loading>저장</Button>);
    const button = screen.getByRole('button', { name: '저장' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('loading 이 아니면 aria-busy 를 붙이지 않는다', () => {
    render(<Button>저장</Button>);
    expect(screen.getByRole('button', { name: '저장' })).not.toHaveAttribute('aria-busy');
  });

  it('loading 이면 클릭이 전달되지 않는다', async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        저장
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('disabled 를 그대로 반영한다', () => {
    render(<Button disabled>저장</Button>);
    expect(screen.getByRole('button', { name: '저장' })).toBeDisabled();
  });

  it('ref 를 네이티브 button 으로 포워딩한다', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>저장</Button>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  it('rest 속성을 네이티브 button 에 전달한다', () => {
    render(
      <Button data-testid="save" aria-describedby="hint">
        저장
      </Button>,
    );
    expect(screen.getByTestId('save')).toHaveAttribute('aria-describedby', 'hint');
  });

  it('호출부 className 을 유지한다', () => {
    render(<Button className="custom">저장</Button>);
    expect(screen.getByRole('button', { name: '저장' })).toHaveClass('custom');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<Button>저장</Button>);
    await expectNoA11yViolations(container);
  });
});

describe('IconButton', () => {
  it('aria-label 을 접근 가능한 이름으로 쓴다', () => {
    render(
      <IconButton aria-label="설정">
        <svg aria-hidden="true" />
      </IconButton>,
    );
    expect(screen.getByRole('button', { name: '설정' })).toBeInTheDocument();
  });

  it('label 을 넘기면 보이지 않는 텍스트로 이름을 만든다', () => {
    render(
      <IconButton label="설정">
        <svg aria-hidden="true" />
      </IconButton>,
    );
    expect(screen.getByRole('button', { name: '설정' })).toBeInTheDocument();
  });

  it('ref 를 포워딩한다', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <IconButton aria-label="설정" ref={ref}>
        <svg aria-hidden="true" />
      </IconButton>,
    );
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <IconButton aria-label="설정">
        <svg aria-hidden="true" />
      </IconButton>,
    );
    await expectNoA11yViolations(container);
  });
});

describe('Fab', () => {
  it('aria-label 을 접근 가능한 이름으로 쓴다', () => {
    render(
      <Fab aria-label="기록 추가">
        <svg aria-hidden="true" />
      </Fab>,
    );
    expect(screen.getByRole('button', { name: '기록 추가' })).toBeInTheDocument();
  });

  it('클릭을 전달한다', async () => {
    const onClick = vi.fn();
    render(
      <Fab aria-label="기록 추가" onClick={onClick}>
        <svg aria-hidden="true" />
      </Fab>,
    );
    await userEvent.click(screen.getByRole('button', { name: '기록 추가' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('접근성 위반이 없다', async () => {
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
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cx } from './cx';
import styles from './Button.module.css';

export type ButtonVariant = 'fill' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** 라벨을 유지한 채 비활성화한다. 스피너로 교체하면 버튼 너비가 튄다 */
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'fill', size = 'md', loading = false, disabled, type = 'button', className, ...rest },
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
});
```

`type`의 기본값을 `'button'`으로 두는 이유: 폼 안에 놓인 버튼이 의도치 않게 submit하는 것이 가장 흔한 버그다. submit이 필요한 호출부가 명시하게 한다.

- [x] **Step 5: `IconButton.tsx` 작성**

`frontend/src/components/ui/IconButton.tsx`를 만든다.

```tsx
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import type { ButtonSize, ButtonVariant } from './Button';
import styles from './Button.module.css';

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> &
  Labelled & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    children: ReactNode;
  };

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  props,
  ref,
) {
  const {
    label,
    variant = 'ghost',
    size = 'md',
    type = 'button',
    className,
    children,
    ...rest
  } = props;

  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={cx(styles.button, styles[variant], styles[size], styles.iconOnly, className)}
    >
      {children}
      {label !== undefined && <span className="visually-hidden">{label}</span>}
    </button>
  );
});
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
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import styles from './Fab.module.css';

export type FabProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> &
  Labelled & { children: ReactNode };

export const Fab = forwardRef<HTMLButtonElement, FabProps>(function Fab(props, ref) {
  const { label, type = 'button', className, children, ...rest } = props;

  return (
    <button {...rest} ref={ref} type={type} className={cx(styles.fab, className)}>
      {children}
      {label !== undefined && <span className="visually-hidden">{label}</span>}
    </button>
  );
});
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

## Task 3: Field · Input · Textarea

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
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Field } from './Field';

describe('Field', () => {
  it('라벨을 컨트롤에 연결한다', () => {
    render(<Field label="이메일">{(aria) => <input {...aria} />}</Field>);
    expect(screen.getByLabelText('이메일')).toBeInTheDocument();
  });

  it('hint 를 접근 가능한 설명으로 연결한다', () => {
    render(
      <Field label="이메일" hint="회사 메일을 써주세요">
        {(aria) => <input {...aria} />}
      </Field>,
    );
    expect(screen.getByLabelText('이메일')).toHaveAccessibleDescription('회사 메일을 써주세요');
  });

  it('error 를 접근 가능한 설명으로 연결하고 aria-invalid 를 붙인다', () => {
    render(
      <Field label="이메일" error="형식이 올바르지 않아요">
        {(aria) => <input {...aria} />}
      </Field>,
    );
    const input = screen.getByLabelText('이메일');
    expect(input).toHaveAccessibleDescription('형식이 올바르지 않아요');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('hint 와 error 가 함께 있으면 둘 다 설명에 넣는다', () => {
    render(
      <Field label="이메일" hint="회사 메일을 써주세요" error="형식이 올바르지 않아요">
        {(aria) => <input {...aria} />}
      </Field>,
    );
    const description = screen.getByLabelText('이메일').getAttribute('aria-describedby');
    expect(description?.split(' ')).toHaveLength(2);
    expect(screen.getByLabelText('이메일')).toHaveAccessibleDescription(
      /회사 메일을 써주세요.*형식이 올바르지 않아요/,
    );
  });

  it('error 를 alert 로 알린다', () => {
    render(
      <Field label="이메일" error="형식이 올바르지 않아요">
        {(aria) => <input {...aria} />}
      </Field>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('형식이 올바르지 않아요');
  });

  it('hint·error 가 없으면 aria-describedby 와 aria-invalid 를 붙이지 않는다', () => {
    render(<Field label="이메일">{(aria) => <input {...aria} />}</Field>);
    const input = screen.getByLabelText('이메일');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('extraDescribedBy 를 설명 앞에 붙인다', () => {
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
    const ids = screen.getByLabelText('금액').getAttribute('aria-describedby')?.split(' ');
    expect(ids?.[0]).toBe('unit');
    expect(ids).toHaveLength(2);
  });

  it('호출부가 준 id 를 쓴다', () => {
    render(<Field label="이메일" id="email">{(aria) => <input {...aria} />}</Field>);
    expect(screen.getByLabelText('이메일')).toHaveAttribute('id', 'email');
  });

  it('id 를 주지 않으면 필드마다 다른 id 를 만든다', () => {
    render(
      <>
        <Field label="이름">{(aria) => <input {...aria} />}</Field>
        <Field label="별명">{(aria) => <input {...aria} />}</Field>
      </>,
    );
    const first = screen.getByLabelText('이름').getAttribute('id');
    const second = screen.getByLabelText('별명').getAttribute('id');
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

.control[aria-invalid='true'] {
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
import { useId, type ReactNode } from 'react';
import { cx } from './cx';
import styles from './Field.module.css';

/** Field 가 계산해 컨트롤에 그대로 펼치는 속성들 */
export interface FieldAria {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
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
        'aria-describedby': describedBy || undefined,
        'aria-invalid': error ? true : undefined,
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
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Input } from './Input';
import { Textarea } from './Textarea';

describe('Input', () => {
  it('라벨로 찾을 수 있다', () => {
    render(<Input label="이메일" />);
    expect(screen.getByLabelText('이메일')).toBeInTheDocument();
  });

  it('입력을 호출부에 전달한다', async () => {
    const onChange = vi.fn();
    render(<Input label="이메일" onChange={onChange} />);
    await userEvent.type(screen.getByLabelText('이메일'), 'a');
    expect(onChange).toHaveBeenCalled();
  });

  it('hint 를 설명으로 연결한다', () => {
    render(<Input label="이메일" hint="회사 메일을 써주세요" />);
    expect(screen.getByLabelText('이메일')).toHaveAccessibleDescription('회사 메일을 써주세요');
  });

  it('error 를 설명·aria-invalid·alert 로 연결한다', () => {
    render(<Input label="이메일" error="형식이 올바르지 않아요" />);
    expect(screen.getByLabelText('이메일')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('형식이 올바르지 않아요');
  });

  it('rest 속성을 네이티브 input 에 전달한다', () => {
    render(<Input label="이메일" type="email" autoComplete="email" />);
    const input = screen.getByLabelText('이메일');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('autoComplete', 'email');
  });

  it('ref 를 네이티브 input 으로 포워딩한다', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input label="이메일" ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it('disabled 를 반영한다', () => {
    render(<Input label="이메일" disabled />);
    expect(screen.getByLabelText('이메일')).toBeDisabled();
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<Input label="이메일" hint="회사 메일을 써주세요" />);
    await expectNoA11yViolations(container);
  });
});

describe('Textarea', () => {
  it('라벨로 찾을 수 있다', () => {
    render(<Textarea label="메모" />);
    expect(screen.getByLabelText('메모')).toBeInTheDocument();
  });

  it('입력을 호출부에 전달한다', async () => {
    const onChange = vi.fn();
    render(<Textarea label="메모" onChange={onChange} />);
    await userEvent.type(screen.getByLabelText('메모'), 'a');
    expect(onChange).toHaveBeenCalled();
  });

  it('error 를 aria-invalid 와 alert 로 연결한다', () => {
    render(<Textarea label="메모" error="200자 이내로 써주세요" />);
    expect(screen.getByLabelText('메모')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('200자 이내로 써주세요');
  });

  it('rest 속성을 네이티브 textarea 에 전달한다', () => {
    render(<Textarea label="메모" rows={5} maxLength={200} />);
    const textarea = screen.getByLabelText('메모');
    expect(textarea).toHaveAttribute('rows', '5');
    expect(textarea).toHaveAttribute('maxLength', '200');
  });

  it('ref 를 네이티브 textarea 로 포워딩한다', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea label="메모" ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement);
  });

  it('접근성 위반이 없다', async () => {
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
import { forwardRef, type InputHTMLAttributes } from 'react';
import { cx } from './cx';
import { Field } from './Field';
import styles from './Field.module.css';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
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
    <Field label={label} hint={hint} error={error} id={id} className={fieldClassName}>
      {(aria) => <input {...rest} {...aria} ref={ref} className={cx(styles.control, className)} />}
    </Field>
  );
});
```

`className`과 `fieldClassName`을 나누는 이유: 컨트롤 자체를 꾸미는 경우와 라벨·오류를 포함한 필드 전체 배치를 조정하는 경우가 다르다. 하나로 합치면 호출부가 어느 쪽에 붙는지 매번 확인해야 한다.

- [x] **Step 9: `Textarea.tsx` 작성**

```tsx
import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cx } from './cx';
import { Field } from './Field';
import styles from './Field.module.css';

export interface TextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, id, className, fieldClassName, rows = 3, ...rest },
  ref,
) {
  return (
    <Field label={label} hint={hint} error={error} id={id} className={fieldClassName}>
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
});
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

## Task 4: Amount · AmountInput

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
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { Amount } from './Amount';

describe('Amount', () => {
  it('천 단위로 끊어 원 단위로 보여준다', () => {
    render(<Amount value={82400} />);
    expect(screen.getByText('82,400원')).toBeInTheDocument();
  });

  it('축약하지 않는다', () => {
    // 설계서 확정 사항: 금액 축약 없이 원 단위 표기
    render(<Amount value={12345678} />);
    expect(screen.getByText('12,345,678원')).toBeInTheDocument();
  });

  it('0 을 그대로 보여준다', () => {
    render(<Amount value={0} />);
    expect(screen.getByText('0원')).toBeInTheDocument();
  });

  it('지출에 마이너스 부호를 붙인다', () => {
    render(<Amount value={82400} type="expense" />);
    expect(screen.getByText('−82,400원')).toBeInTheDocument();
  });

  it('수입에 플러스 부호를 붙인다', () => {
    render(<Amount value={82400} type="income" />);
    expect(screen.getByText('+82,400원')).toBeInTheDocument();
  });

  it('지출을 낭독기에 "지출"이라는 말로 알린다', () => {
    // 지출/수입 두 색의 상호 대비는 1.12 라 색만으로는 구분되지 않는다
    render(<Amount value={82400} type="expense" />);
    expect(screen.getByText('지출 82,400원')).toBeInTheDocument();
  });

  it('수입을 낭독기에 "수입"이라는 말로 알린다', () => {
    render(<Amount value={82400} type="income" />);
    expect(screen.getByText('수입 82,400원')).toBeInTheDocument();
  });

  it('type 이 없으면 부호도 유형 표기도 없고 텍스트가 한 번만 들어간다', () => {
    render(<Amount value={82400} />);
    expect(screen.queryByText('−82,400원')).not.toBeInTheDocument();
    expect(screen.queryByText('+82,400원')).not.toBeInTheDocument();
    // getByText 는 둘 이상 찾으면 던진다. 이 단정이 중복 렌더를 잡는다
    expect(screen.getAllByText('82,400원')).toHaveLength(1);
  });

  it('음수를 넘겨도 부호가 겹치지 않는다', () => {
    // 부호는 type 이 결정한다. value 의 음수 여부로 이중 부호가 생기면 안 된다
    render(<Amount value={-82400} type="expense" />);
    expect(screen.getByText('−82,400원')).toBeInTheDocument();
  });

  it('rest 속성을 전달한다', () => {
    render(<Amount value={100} data-testid="total" />);
    expect(screen.getByTestId('total')).toBeInTheDocument();
  });

  it('호출부 className 을 유지한다', () => {
    render(<Amount value={100} className="custom" data-testid="total" />);
    expect(screen.getByTestId('total')).toHaveClass('custom');
  });

  it('접근성 위반이 없다', async () => {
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
import type { HTMLAttributes } from 'react';
import { cx } from './cx';
import styles from './Amount.module.css';

export type AmountType = 'expense' | 'income';

export interface AmountProps extends HTMLAttributes<HTMLSpanElement> {
  value: number;
  type?: AmountType;
  size?: 'sm' | 'md' | 'lg';
}

const SIGN: Record<AmountType, string> = { expense: '−', income: '+' };
const WORD: Record<AmountType, string> = { expense: '지출', income: '수입' };

const formatter = new Intl.NumberFormat('ko-KR');

export function Amount({ value, type, size = 'md', className, ...rest }: AmountProps) {
  // 부호는 type 이 결정한다. value 의 음수 여부까지 부호로 반영하면 이중 부호가 된다
  const formatted = `${formatter.format(Math.abs(value))}원`;
  const visible = type ? `${SIGN[type]}${formatted}` : formatted;
  const spoken = type ? `${WORD[type]} ${formatted}` : formatted;

  return (
    <span {...rest} className={cx(styles.amount, styles[size], type && styles[type], className)}>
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
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { AmountInput } from './AmountInput';

/** 제어 컴포넌트라 부모가 값을 되돌려줘야 키 입력이 누적된다 */
function Harness({ initial = 0 }: { initial?: number }) {
  const [value, setValue] = useState(initial);
  return <AmountInput label="금액" value={value} onValueChange={setValue} />;
}

describe('AmountInput', () => {
  it('라벨로 찾을 수 있다', () => {
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText(/금액/)).toBeInTheDocument();
  });

  it('type 은 text, inputMode 는 numeric 이다', () => {
    // type="number" 는 휠 스크롤로 값이 바뀌고 콤마가 섞이면 valueAsNumber 가 NaN 이 된다
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    const input = screen.getByLabelText(/금액/);
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveAttribute('inputMode', 'numeric');
  });

  it('숫자를 입력하면 정수로 넘긴다', async () => {
    const onValueChange = vi.fn();
    render(<AmountInput label="금액" value={0} onValueChange={onValueChange} />);
    await userEvent.type(screen.getByLabelText(/금액/), '8');
    expect(onValueChange).toHaveBeenLastCalledWith(8);
  });

  it('입력값을 천 단위로 끊어 보여준다', async () => {
    render(<Harness />);
    await userEvent.type(screen.getByLabelText(/금액/), '82400');
    expect(screen.getByLabelText(/금액/)).toHaveValue('82,400');
  });

  it('콤마·문자가 섞인 입력에서 숫자만 남긴다', async () => {
    // 부모가 값을 되돌려주지 않으면 키 입력이 누적되지 않아 Harness 가 필요하다
    render(<Harness />);
    await userEvent.type(screen.getByLabelText(/금액/), 'a8,2b4');
    expect(screen.getByLabelText(/금액/)).toHaveValue('824');
  });

  it('전부 지우면 0 을 넘긴다', async () => {
    const onValueChange = vi.fn();
    render(<AmountInput label="금액" value={824} onValueChange={onValueChange} />);
    await userEvent.clear(screen.getByLabelText(/금액/));
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it('값이 0 이면 빈 칸으로 둔다', () => {
    // 0 을 표시하면 사용자가 지우고 입력해야 한다
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText(/금액/)).toHaveValue('');
  });

  it('12자리를 넘는 입력을 자른다', async () => {
    render(<Harness />);
    await userEvent.type(screen.getByLabelText(/금액/), '12345678901234');
    expect(screen.getByLabelText(/금액/)).toHaveValue('123,456,789,012');
  });

  it('단위를 접근 가능한 설명으로 연결한다', () => {
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText(/금액/)).toHaveAccessibleDescription(/원/);
  });

  it('error 가 있으면 aria-invalid 와 alert 를 붙인다', () => {
    render(
      <AmountInput label="금액" value={0} onValueChange={vi.fn()} error="금액을 입력해주세요" />,
    );
    expect(screen.getByLabelText(/금액/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('금액을 입력해주세요');
  });

  it('error 를 접근 가능한 설명으로 연결한다', () => {
    render(
      <AmountInput label="금액" value={0} onValueChange={vi.fn()} error="금액을 입력해주세요" />,
    );
    expect(screen.getByLabelText(/금액/)).toHaveAccessibleDescription(/금액을 입력해주세요/);
  });

  it('error 가 없으면 aria-invalid 를 붙이지 않는다', () => {
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText(/금액/)).not.toHaveAttribute('aria-invalid');
  });

  it('접근성 위반이 없다', async () => {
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

.control[data-invalid='true'] {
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
import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { cx } from './cx';
import { Field } from './Field';
import styles from './AmountInput.module.css';

/** 원 단위 정수. 12자리면 999,999,999,999 원까지 담는다 */
const MAX_DIGITS = 12;

const formatter = new Intl.NumberFormat('ko-KR');

export interface AmountInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'value' | 'onChange' | 'type' | 'inputMode' | 'id'
  > {
  label: string;
  value: number;
  onValueChange: (value: number) => void;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
}

export const AmountInput = forwardRef<HTMLInputElement, AmountInputProps>(function AmountInput(
  { label, value, onValueChange, hint, error, id, className, fieldClassName, ...rest },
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
          data-invalid={error ? 'true' : undefined}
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
            value={value === 0 ? '' : formatter.format(value)}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, '').slice(0, MAX_DIGITS);
              onValueChange(digits === '' ? 0 : Number(digits));
            }}
          />
          <span className={styles.unit} id={unitId}>
            원
          </span>
        </div>
      )}
    </Field>
  );
});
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

## Task 5: Select · Switch · RadioGroup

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
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Select } from './Select';

const OPTIONS = [
  { value: 'card', label: '카드' },
  { value: 'cash', label: '현금' },
  { value: 'transfer', label: '계좌이체', disabled: true },
];

describe('Select', () => {
  it('라벨로 찾을 수 있다', () => {
    render(<Select label="결제수단" options={OPTIONS} value="card" onChange={vi.fn()} />);
    expect(screen.getByLabelText('결제수단')).toBeInTheDocument();
  });

  it('옵션을 전부 렌더한다', () => {
    render(<Select label="결제수단" options={OPTIONS} value="card" onChange={vi.fn()} />);
    expect(screen.getAllByRole('option')).toHaveLength(3);
  });

  it('선택을 호출부에 전달한다', async () => {
    const onChange = vi.fn();
    render(<Select label="결제수단" options={OPTIONS} value="card" onChange={onChange} />);
    await userEvent.selectOptions(screen.getByLabelText('결제수단'), 'cash');
    expect(onChange).toHaveBeenCalled();
  });

  it('disabled 옵션을 비활성으로 렌더한다', () => {
    render(<Select label="결제수단" options={OPTIONS} value="card" onChange={vi.fn()} />);
    expect(screen.getByRole('option', { name: '계좌이체' })).toBeDisabled();
  });

  it('placeholder 를 값 없는 첫 옵션으로 넣는다', () => {
    render(
      <Select
        label="결제수단"
        options={OPTIONS}
        placeholder="선택해주세요"
        value=""
        onChange={vi.fn()}
      />,
    );
    const placeholder = screen.getByRole('option', { name: '선택해주세요' });
    expect(placeholder).toHaveValue('');
    expect(screen.getAllByRole('option')[0]).toBe(placeholder);
  });

  it('error 를 aria-invalid 와 alert 로 연결한다', () => {
    render(
      <Select
        label="결제수단"
        options={OPTIONS}
        value=""
        onChange={vi.fn()}
        error="결제수단을 선택해주세요"
      />,
    );
    expect(screen.getByLabelText('결제수단')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('결제수단을 선택해주세요');
  });

  it('ref 를 네이티브 select 로 포워딩한다', () => {
    const ref = createRef<HTMLSelectElement>();
    render(
      <Select label="결제수단" options={OPTIONS} value="card" onChange={vi.fn()} ref={ref} />,
    );
    expect(ref.current).toBeInstanceOf(HTMLSelectElement);
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <Select label="결제수단" options={OPTIONS} value="card" onChange={vi.fn()} />,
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
import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cx } from './cx';
import { Field } from './Field';
import styles from './Field.module.css';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string;
  options: SelectOption[];
  placeholder?: string;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, options, placeholder, hint, error, id, className, fieldClassName, ...rest },
  ref,
) {
  return (
    <Field label={label} hint={hint} error={error} id={id} className={fieldClassName}>
      {(aria) => (
        <select {...rest} {...aria} ref={ref} className={cx(styles.control, className)}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
});
```

- [x] **Step 4: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/components/ui/Select.test.tsx
```

기대: 8개 PASS.

- [x] **Step 5: 실패하는 `Switch` 테스트 작성**

`frontend/src/components/ui/Switch.test.tsx`를 만든다.

```tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Switch } from './Switch';

describe('Switch', () => {
  it('switch 역할로 노출된다', () => {
    render(<Switch label="고정 거래로 등록" checked={false} onCheckedChange={vi.fn()} />);
    expect(screen.getByRole('switch', { name: '고정 거래로 등록' })).toBeInTheDocument();
  });

  it('checked 를 반영한다', () => {
    render(<Switch label="고정 거래로 등록" checked onCheckedChange={vi.fn()} />);
    expect(screen.getByRole('switch')).toBeChecked();
  });

  it('클릭하면 반대 값을 넘긴다', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch label="고정 거래로 등록" checked={false} onCheckedChange={onCheckedChange} />,
    );
    await userEvent.click(screen.getByRole('switch'));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('켜진 상태에서 클릭하면 false 를 넘긴다', async () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="고정 거래로 등록" checked onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByRole('switch'));
    expect(onCheckedChange).toHaveBeenCalledWith(false);
  });

  it('라벨 클릭으로도 토글된다', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch label="고정 거래로 등록" checked={false} onCheckedChange={onCheckedChange} />,
    );
    await userEvent.click(screen.getByText('고정 거래로 등록'));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('키보드 스페이스로 토글된다', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch label="고정 거래로 등록" checked={false} onCheckedChange={onCheckedChange} />,
    );
    screen.getByRole('switch').focus();
    await userEvent.keyboard(' ');
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('description 을 설명으로 연결한다', () => {
    render(
      <Switch
        label="고정 거래로 등록"
        description="매달 같은 날에 자동으로 기록해요"
        checked={false}
        onCheckedChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('switch')).toHaveAccessibleDescription(
      '매달 같은 날에 자동으로 기록해요',
    );
  });

  it('disabled 를 반영하고 클릭이 전달되지 않는다', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="고정 거래로 등록"
        checked={false}
        onCheckedChange={onCheckedChange}
        disabled
      />,
    );
    expect(screen.getByRole('switch')).toBeDisabled();
    await userEvent.click(screen.getByRole('switch'));
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <Switch label="고정 거래로 등록" checked={false} onCheckedChange={vi.fn()} />,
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
  content: '';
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
import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { cx } from './cx';
import styles from './Switch.module.css';

export interface SwitchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'checked' | 'onChange' | 'id'> {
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
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { RadioGroup } from './RadioGroup';

const OPTIONS = [
  { value: 'EXPENSE', label: '지출' },
  { value: 'INCOME', label: '수입' },
];

describe('RadioGroup', () => {
  it('그룹 이름을 legend 로 노출한다', () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('group', { name: '유형' })).toBeInTheDocument();
  });

  it('옵션마다 라디오를 만든다', () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('현재 값을 선택 상태로 표시한다', () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('radio', { name: '지출' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '수입' })).not.toBeChecked();
  });

  it('선택을 호출부에 전달한다', async () => {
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
    await userEvent.click(screen.getByRole('radio', { name: '수입' }));
    expect(onValueChange).toHaveBeenCalledWith('INCOME');
  });

  it('같은 name 으로 묶여 하나만 선택된다', () => {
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
    const names = screen.getAllByRole('radio').map((radio) => radio.getAttribute('name'));
    expect(new Set(names).size).toBe(1);
    expect(screen.getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked))
      .toHaveLength(1);
  });

  it('disabled 옵션을 비활성으로 렌더한다', () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={[...OPTIONS, { value: 'TRANSFER', label: '이체', disabled: true }]}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('radio', { name: '이체' })).toBeDisabled();
  });

  it('error 를 alert 로 알리고 그룹 설명에 연결한다', () => {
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
    expect(screen.getByRole('alert')).toHaveTextContent('유형을 선택해주세요');
    expect(screen.getByRole('group', { name: '유형' })).toHaveAccessibleDescription(
      '유형을 선택해주세요',
    );
  });

  it('접근성 위반이 없다', async () => {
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
import { useId } from 'react';
import { cx } from './cx';
import styles from './RadioGroup.module.css';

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

## Task 6: FileInput · DateTimeField · 배럴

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
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { FileInput } from './FileInput';

describe('FileInput', () => {
  it('라벨로 찾을 수 있다', () => {
    render(<FileInput label="사진 첨부" />);
    expect(screen.getByLabelText('사진 첨부')).toBeInTheDocument();
  });

  it('type 이 file 이다', () => {
    render(<FileInput label="사진 첨부" />);
    expect(screen.getByLabelText('사진 첨부')).toHaveAttribute('type', 'file');
  });

  it('accept 를 그대로 전달한다', () => {
    render(<FileInput label="사진 첨부" accept="image/*" />);
    expect(screen.getByLabelText('사진 첨부')).toHaveAttribute('accept', 'image/*');
  });

  it('선택한 파일을 호출부에 전달한다', async () => {
    const onChange = vi.fn();
    render(<FileInput label="사진 첨부" accept="image/*" onChange={onChange} />);
    const file = new File(['x'], 'receipt.png', { type: 'image/png' });
    await userEvent.upload(screen.getByLabelText('사진 첨부'), file);
    expect(onChange).toHaveBeenCalled();
  });

  it('hint 를 설명으로 연결한다', () => {
    render(<FileInput label="사진 첨부" hint="10MB 이하 이미지만 올릴 수 있어요" />);
    expect(screen.getByLabelText('사진 첨부')).toHaveAccessibleDescription(
      '10MB 이하 이미지만 올릴 수 있어요',
    );
  });

  it('error 를 aria-invalid 와 alert 로 연결한다', () => {
    render(<FileInput label="사진 첨부" error="이미지 파일만 올릴 수 있어요" />);
    expect(screen.getByLabelText('사진 첨부')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('이미지 파일만 올릴 수 있어요');
  });

  it('ref 를 네이티브 input 으로 포워딩한다', () => {
    const ref = createRef<HTMLInputElement>();
    render(<FileInput label="사진 첨부" ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<FileInput label="사진 첨부" accept="image/*" />);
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
import { forwardRef, type InputHTMLAttributes } from 'react';
import { cx } from './cx';
import { Field } from './Field';
import styles from './Field.module.css';

export interface FileInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
  fieldClassName?: string;
}

export const FileInput = forwardRef<HTMLInputElement, FileInputProps>(function FileInput(
  { label, hint, error, id, className, fieldClassName, ...rest },
  ref,
) {
  return (
    <Field label={label} hint={hint} error={error} id={id} className={fieldClassName}>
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
});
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
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { DateTimeField, toLocalInputValue } from './DateTimeField';

describe('toLocalInputValue', () => {
  it('로컬 시간대 기준으로 datetime-local 문자열을 만든다', () => {
    // toISOString 은 UTC 로 변환해 한국 시간에서 9시간 어긋난다
    const date = new Date(2026, 8, 12, 9, 5);
    expect(toLocalInputValue(date)).toBe('2026-09-12T09:05');
  });

  it('월·일·시·분을 두 자리로 채운다', () => {
    const date = new Date(2026, 0, 2, 3, 4);
    expect(toLocalInputValue(date)).toBe('2026-01-02T03:04');
  });

  it('자정을 00:00 으로 만든다', () => {
    const date = new Date(2026, 8, 12, 0, 0);
    expect(toLocalInputValue(date)).toBe('2026-09-12T00:00');
  });
});

describe('DateTimeField', () => {
  it('라벨로 찾을 수 있다', () => {
    render(<DateTimeField label="일시" value={null} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText('일시')).toBeInTheDocument();
  });

  it('type 이 datetime-local 이다', () => {
    render(<DateTimeField label="일시" value={null} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText('일시')).toHaveAttribute('type', 'datetime-local');
  });

  it('Date 를 로컬 시간 문자열로 보여준다', () => {
    render(
      <DateTimeField label="일시" value={new Date(2026, 8, 12, 9, 5)} onValueChange={vi.fn()} />,
    );
    expect(screen.getByLabelText('일시')).toHaveValue('2026-09-12T09:05');
  });

  it('value 가 null 이면 빈 칸이다', () => {
    render(<DateTimeField label="일시" value={null} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText('일시')).toHaveValue('');
  });

  it('입력을 로컬 시간 Date 로 바꿔 넘긴다', () => {
    const onValueChange = vi.fn();
    render(<DateTimeField label="일시" value={null} onValueChange={onValueChange} />);
    // datetime-local 은 userEvent.type 으로 한 글자씩 넣기 까다롭다.
    // value 를 직접 대입하고 native event 를 쏘면 React 의 value tracker 가
    // 변화를 삼키므로, 그 처리를 해주는 fireEvent.change 를 쓴다
    fireEvent.change(screen.getByLabelText('일시'), { target: { value: '2026-09-12T09:05' } });

    expect(onValueChange).toHaveBeenCalledTimes(1);
    const passed = onValueChange.mock.calls[0][0] as Date;
    expect(passed.getFullYear()).toBe(2026);
    expect(passed.getMonth()).toBe(8);
    expect(passed.getDate()).toBe(12);
    expect(passed.getHours()).toBe(9);
    expect(passed.getMinutes()).toBe(5);
  });

  it('값을 지우면 null 을 넘긴다', () => {
    const onValueChange = vi.fn();
    render(
      <DateTimeField
        label="일시"
        value={new Date(2026, 8, 12, 9, 5)}
        onValueChange={onValueChange}
      />,
    );
    fireEvent.change(screen.getByLabelText('일시'), { target: { value: '' } });
    expect(onValueChange).toHaveBeenCalledWith(null);
  });

  it('error 를 aria-invalid 와 alert 로 연결한다', () => {
    render(
      <DateTimeField
        label="일시"
        value={null}
        onValueChange={vi.fn()}
        error="일시를 선택해주세요"
      />,
    );
    expect(screen.getByLabelText('일시')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('일시를 선택해주세요');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <DateTimeField label="일시" value={new Date(2026, 8, 12, 9, 5)} onValueChange={vi.fn()} />,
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
import { forwardRef, type InputHTMLAttributes } from 'react';
import { cx } from './cx';
import { Field } from './Field';
import styles from './Field.module.css';

const pad = (value: number) => String(value).padStart(2, '0');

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

export interface DateTimeFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange' | 'id'> {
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
    { label, value, onValueChange, hint, error, id, className, fieldClassName, ...rest },
    ref,
  ) {
    return (
      <Field label={label} hint={hint} error={error} id={id} className={fieldClassName}>
        {(aria) => (
          <input
            {...rest}
            {...aria}
            ref={ref}
            type="datetime-local"
            className={cx(styles.control, className)}
            value={value ? toLocalInputValue(value) : ''}
            onChange={(event) => onValueChange(fromLocalInputValue(event.target.value))}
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
export { cx } from './cx';
export type { Labelled } from './types';

export { Button } from './Button';
export type { ButtonProps, ButtonSize, ButtonVariant } from './Button';
export { IconButton } from './IconButton';
export type { IconButtonProps } from './IconButton';
export { Fab } from './Fab';
export type { FabProps } from './Fab';

export { Amount } from './Amount';
export type { AmountProps, AmountType } from './Amount';
export { AmountInput } from './AmountInput';
export type { AmountInputProps } from './AmountInput';

export { Input } from './Input';
export type { InputProps } from './Input';
export { Textarea } from './Textarea';
export type { TextareaProps } from './Textarea';
export { Select } from './Select';
export type { SelectOption, SelectProps } from './Select';
export { Switch } from './Switch';
export type { SwitchProps } from './Switch';
export { RadioGroup } from './RadioGroup';
export type { RadioGroupProps, RadioOption } from './RadioGroup';
export { FileInput } from './FileInput';
export type { FileInputProps } from './FileInput';
export { DateTimeField, toLocalInputValue } from './DateTimeField';
export type { DateTimeFieldProps } from './DateTimeField';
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

## 계획 ②의 완료 조건

- `npm test` 전부 통과 — 계획 ① 95개 + 프리미티브 테스트 약 100개
- `npm run typecheck`·`npm run build` 통과
- 라벨 없는 `IconButton`·`Fab`이 **컴파일에서 막히는 것**을 확인 (Task 2 Step 9)
- axe 헬퍼가 라벨 없는 입력을 **실제로 위반으로 잡는 것**을 확인 (Task 1 Step 7)
- 계획 ①의 보류 항목(`var()` 폴백 정규식) 해소
- 기존 5개 화면에 변경 없음 — 이 계획은 어떤 화면에도 연결하지 않는다

## 다음 계획에 넘기는 것

- **계획 ③** — `Badge`는 `Amount`의 부호·텍스트 병기 규약을 그대로 따라야 한다(`tone` + `direction`으로 ▲▼와 텍스트를 자동 병기). `BottomSheet`·`Modal`은 `Button`을 쓴다.
- **계획 ④** — `--font-display`를 처음 넓게 쓰는 계획이다. 스펙 §13 R2(`font-display: block` + MonaS 무preload의 3초 비표시)를 그 전에 실측해 닫아야 한다.
- **계획 ⑤** — `global.css` 해체 시 `reset.css`의 `--focus-ring`과 `body { line-height }`가 동시에 살아난다. 5개 화면 스크린샷 비교를 회귀 체크리스트에 넣어야 한다. `.tabbar`의 60px 고정 높이는 행간 1.6에서 여유가 1px 미만이므로 `min-height`로 바꾸거나 라벨에 `--leading-tight`를 걸어야 한다.
- **시각 변수(T1·T2·T4)는 여전히 미정이다.** 이 계획의 컴포넌트는 전부 토큰을 참조하므로, 레퍼런스 확보 후 `tokens.css`의 `--space-*`·`--radius-*` 값만 바꾸면 전 컴포넌트에 반영된다. 리터럴 px를 쓴 곳은 `Switch`의 트랙 크기(44×24, 썸 16)와 `Fab`의 52×52뿐이며, 이건 터치 타깃·형태 규격이라 여백 리듬과 무관하다.
