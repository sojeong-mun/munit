# 계획 ③ 조합·오버레이·상태 컴포넌트 구현 계획

> **작업자용:** 이 계획은 태스크 단위로 실행한다. 각 태스크는 독립적으로 테스트 가능한 산출물로 끝난다. 단계는 체크박스(`- [ ]`)로 추적한다.

- 작성일: 2026-09-14
- 상태: 착수 전 계획. 구현 기록 아님.
- 선행 계획: 계획 ①(토큰) 완료 · 계획 ②(액션·금액·폼 프리미티브 13종) 완료·검증 완료

**목표:** R1 기록·F1 기록 작성·M1 기록 관리 화면을 조립하는 데 필요한 조합·오버레이·상태 컴포넌트 12종을 계획 ②와 같은 계약·검증 기준으로 구현한다.

**접근:** 계획 ②의 규약을 그대로 잇는다 — 네이티브 요소 우선, `Labelled`로 접근 가능한 이름을 타입에서 강제, CSS Modules + 역할 토큰, Vitest/Testing Library/axe로 동작·접근성 검증, `*.typecheck.tsx`로 이름 계약 검증. 오버레이 3종은 `Overlay` 하나에 스크림·포커스 트랩·Esc·스크롤 잠금·포커스 복귀를 모으고 `BottomSheet`·`Modal`은 그 위의 틀만 맡는다. **어떤 화면에도 연결하지 않는다** — 기존 화면 교체는 계획 ⑤ 범위다.

**기술 스택:** React 19 · TypeScript 5.6 · CSS Modules · Vitest 4 · Testing Library 16 · axe-core 4.13

**근거 문서:**
- `docs/integrated/plan-munit-phase1-integrated-20260912.md` §4 통합 로드맵 ③, §4 제품 결정과 프리미티브의 연결
- `docs/spec/spec-munit-기록-20260912.md` §8 형태 언어 · §9 상태 정의 · §12 접근성
- `docs/spec/spec-munit-카테고리관리-20260910.md` §4 (유형 탭 `role="tablist"`, 추가/수정 모달 `role="dialog"`)
- `frontend/src/components/ui/README.md` 공통 계약

---

## Global Constraints

계획 ②에서 이어받는 제약. 모든 태스크의 요구사항에 암묵적으로 포함된다.

| 제약 | 값 | 출처 |
| --- | --- | --- |
| 공개 경로 | `@/components/ui` 배럴만. 내부 전용(`Overlay`)은 내보내지 않는다 | ② README |
| 접근 가능한 이름 | 이름이 필요한 컴포넌트는 `Labelled`로 `label`·`aria-label` 중 **하나만** 받는다. 누락·중복은 타입 오류 | ② README |
| 네이티브 속성·ref | 네이티브 속성과 `ref`를 전달한다 | ② README |
| 컨트롤 높이 | **44px 하나로 통일**. 칩·세그먼트·버튼·아이콘 버튼·기간 이동 | R1 §8 |
| 컨트롤 높이 예외 | 좁은 화면(≤760px) 필터 줄만 **40px**. `dense` 프롭으로 표현한다 | R1 §5-7 |
| 반경 | `--radius-sm` (4px) | R1 §8 |
| 일반 구획 보더 | 1px `--border` | R1 §8 |
| 주요 행동·선택 강조 | 2px 보더 + `--shadow-hard-sm` (`2px 2px 0`) | R1 §8 |
| 오버레이 고도 | `--shadow-hard-lg` (`6px 6px 0`). **블러를 쓰지 않는다** | R1 §8 |
| 카드 밀도 | 촘촘 — 카드 패딩 `--space-3` | R1 §8 |
| 색만으로 구분 금지 | 증감·지출/수입은 부호·기호·텍스트를 병기한다 | PRD 5-4, 토큰 주석 |
| 시각적 숨김 | 전역 클래스 `.visually-hidden` (reset.css). 새로 만들지 않는다 | reset.css:34 |
| 모션 | `prefers-reduced-motion: reduce`에서 애니메이션 정지. reset.css의 전역 블록이 1차로 막고, 셔머처럼 자체 keyframe을 쓰는 곳은 각자 한 번 더 막는다 | reset.css:46 |
| 하드코딩 색 금지 | 모든 색은 `var(--…)` 역할 토큰. 리터럴 색은 tokens.css에만 | 계획 ① |
| 화면 연결 금지 | 기존 5개 화면에 변경을 넣지 않는다 | ② 완료 조건 |

### 이 계획이 하지 않는 것

- 기존 화면의 로딩·에러·빈 상태를 새 컴포넌트로 교체하는 일 → 계획 ⑤
- `global.css` 해체 → 계획 ⑤
- 실제 브라우저의 키보드·확대·터치·5테마 시각 검증 → 계획 ⑤
- 장식 그래픽(`LabTag`·`DotPattern`·`GlitchNumber`)과 차트 테마 → 계획 ④

---

## 선행 확인: 역할 마크업이 화면마다 다르다

같은 "탭처럼 보이는 것"이 명세에서 서로 다른 역할을 쓴다. 하나로 합치면 둘 중 하나가 틀린다.

| 화면 | 용도 | 역할 | 컴포넌트 |
| --- | --- | --- | --- |
| R1 필터 줄 | 월간/주간 **보기 전환** | `role="group"` + 버튼별 `aria-pressed`. **`tablist`가 아니다** (R1 §12) | `SegmentedControl` |
| R1 필터 줄 | 유형·카테고리·결제수단 다중 필터 | `<button aria-pressed>` 각각 | `Chip` |
| 카테고리 관리 | 지출/수입 유형 탭 | `<div role="tablist">` (카테고리관리 §4-1) | `Tabs` |
| R1 헤더 | 주 메뉴(기록·분석·설정) | `<nav>` + `<button aria-current="page">` (R1 §3) | **이 계획 범위 아님** — 레이아웃이 맡는다 |

`SegmentedControl`과 `Tabs`를 한 컴포넌트로 합치지 않는 이유가 이 표다. 전자는 화면을 재조회하는 필터라 눌린 상태를 알리고, 후자는 같은 자리의 패널을 바꾸므로 `aria-controls`로 패널을 가리킨다. 낭독기 안내 문장 자체가 다르다.

---

## File Structure

| 파일 | 책임 |
| --- | --- |
| `src/components/ui/Chip.tsx` | 다중 선택 필터 칩. `aria-pressed` 토글 |
| `src/components/ui/Chip.module.css` | 44px/40px 높이, 선택 시 2px 보더 + 하드 섀도 |
| `src/components/ui/SegmentedControl.tsx` | 보기 전환. `role="group"` + `aria-pressed` |
| `src/components/ui/SegmentedControl.module.css` | 이어 붙은 세그먼트 프레임 |
| `src/components/ui/Tabs.tsx` | 진짜 탭. `tablist`/`tab`/`tabpanel` + 로빙 tabindex |
| `src/components/ui/Tabs.module.css` | 선택 탭의 밑변을 본문 색으로 덮는 문서 탭 형태 |
| `src/components/ui/Card.tsx` | 구획 카드. 1px 보더 / `raised`는 2px + 하드 섀도 |
| `src/components/ui/Card.module.css` | 패딩 `--space-3`, 반경 4px |
| `src/components/ui/Badge.tsx` | 상태·증감 배지. `direction`이 있으면 ▲▼ + 텍스트 자동 병기 |
| `src/components/ui/Badge.module.css` | tone별 표면·글자색 |
| `src/components/ui/ListItem.tsx` | 목록 한 줄. 누를 수 있는 본문과 후행 액션을 분리 |
| `src/components/ui/ListItem.module.css` | 최소 높이 44px |
| `src/components/ui/Overlay.tsx` | **내부 전용.** 포털·스크림·포커스 트랩·Esc·스크롤 잠금·포커스 복귀 |
| `src/components/ui/Overlay.module.css` | 스크림, 모션 |
| `src/components/ui/BottomSheet.tsx` | `Overlay` + 하단 시트 틀(제목·닫기·본문·푸터) |
| `src/components/ui/BottomSheet.module.css` | 하단 부착, 최대 높이, 상단 반경 |
| `src/components/ui/Modal.tsx` | `Overlay` + 중앙 모달 틀(고정 폭 480px) |
| `src/components/ui/Modal.module.css` | 중앙 정렬, `--shadow-hard-lg` |
| `src/components/ui/Skeleton.tsx` | 로딩 자리표시. `role="status"` + 낭독 문구 |
| `src/components/ui/Skeleton.module.css` | 셔머, reduced-motion 정지 |
| `src/components/ui/EmptyState.tsx` | 빈 상태. 삽화·제목·설명·행동 슬롯 |
| `src/components/ui/EmptyState.module.css` | 가운데 정렬 블록 |
| `src/components/ui/ErrorRetry.tsx` | 에러 + 재시도. `role="alert"` |
| `src/components/ui/ErrorRetry.module.css` | `--danger-surface` 위 안내 |
| `src/components/ui/index.ts` | **수정** — 12종 중 11종 공개. `Overlay` 제외 |
| `src/components/ui/composites.typecheck.tsx` | **신규** — 이름 계약 컴파일 검증 |
| `src/components/ui/README.md` | **수정** — 조합·오버레이·상태 계약 절 추가 |

각 컴포넌트는 `*.test.tsx`를 짝으로 갖는다.

---

## Task 1: Card · Badge · ListItem

표시 3종. 다른 태스크에 의존하지 않고, `Badge`가 `Amount`의 부호·텍스트 병기 규약을 잇는다.

**Files:**
- Create: `src/components/ui/Card.tsx`, `src/components/ui/Card.module.css`, `src/components/ui/Card.test.tsx`
- Create: `src/components/ui/Badge.tsx`, `src/components/ui/Badge.module.css`, `src/components/ui/Badge.test.tsx`
- Create: `src/components/ui/ListItem.tsx`, `src/components/ui/ListItem.module.css`, `src/components/ui/ListItem.test.tsx`

**Interfaces:**
- Consumes: `cx` (`./cx`)
- Produces:
  - `Card({ raised?: boolean; padding?: 'tight' | 'none'; className?; children })` — `div` 속성·ref 전달
  - `BadgeTone = 'neutral' | 'expense' | 'income' | 'danger' | 'warning' | 'success' | 'info'`
  - `BadgeDirection = 'up' | 'down'`
  - `Badge({ tone?: BadgeTone; direction?: BadgeDirection; children })` — `span` 속성·ref 전달
  - `ListItem({ title: ReactNode; description?: ReactNode; leading?: ReactNode; trailing?: ReactNode; onClick?: () => void; className? })` — `li` 속성·ref 전달

### 설계 근거

**`Badge`의 방향 병기.** 토큰 주석이 지출·수입 두 색의 상호 대비가 `1.12`뿐이라고 못박았다. 색으로는 구분되지 않으므로 `direction`이 주어지면 `▲`/`▼` 기호와 낭독기용 '증가'/'감소' 텍스트를 **컴포넌트가 자동으로** 붙인다. 호출부가 매번 기억해야 한다면 언젠가 빠진다.

**기준 합계 0일 때 배지를 숨기는 것은 호출부 책임이다.** 제품 결정 #8의 규칙이며 `Badge`는 자기 데이터를 모른다. `Badge`에 "0이면 렌더하지 않는다" 같은 분기를 넣지 않는다.

**`ListItem`의 버튼 중첩 회피.** 목록 한 줄 전체를 `<button>`으로 감싸면 후행 액션(수정·삭제)이 버튼 안의 버튼이 된다. R1 §주간 목록의 "누를 수 있는 것은 **날짜뿐**" 원칙과도 맞으므로, `onClick`이 있을 때 `leading`·`title`·`description`만 `<button>`으로 감싸고 `trailing`은 버튼 **밖**에 둔다.

- [ ] **Step 1: `Card` 실패 테스트 작성**

`src/components/ui/Card.test.tsx`:

```tsx
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { Card } from './Card';

describe('Card', () => {
  it('자식을 그대로 렌더한다', () => {
    render(<Card>내용</Card>);
    expect(screen.getByText('내용')).toBeInTheDocument();
  });

  it('raised 는 data 속성으로 드러난다', () => {
    const { container } = render(<Card raised>내용</Card>);
    expect(container.firstElementChild).toHaveAttribute('data-raised', 'true');
  });

  it('raised 가 아니면 data 속성이 없다', () => {
    const { container } = render(<Card>내용</Card>);
    expect(container.firstElementChild).not.toHaveAttribute('data-raised');
  });

  it('padding="none" 을 data 속성으로 드러낸다', () => {
    const { container } = render(<Card padding="none">내용</Card>);
    expect(container.firstElementChild).toHaveAttribute('data-padding', 'none');
  });

  it('네이티브 속성과 className 을 전달한다', () => {
    const { container } = render(<Card id="summary" className="custom">내용</Card>);
    const el = container.firstElementChild!;
    expect(el).toHaveAttribute('id', 'summary');
    expect(el.className).toContain('custom');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<Card>내용</Card>);
    await expectNoA11yViolations(container);
  });
});
```

- [ ] **Step 2: 테스트가 실패하는 것을 확인**

Run: `npm test -- Card`
Expected: FAIL — `Failed to resolve import "./Card"`

- [ ] **Step 3: `Card` 구현**

`src/components/ui/Card.tsx`:

```tsx
import { forwardRef, type HTMLAttributes } from 'react';
import { cx } from './cx';
import styles from './Card.module.css';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** 주요 행동·선택 강조. 2px 보더 + 하드 섀도 (R1 §8) */
  raised?: boolean;
  /** 기본 tight = --space-3 (R1 §8 촘촘). 달력처럼 자식이 여백을 직접 다루면 none */
  padding?: 'tight' | 'none';
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { raised, padding = 'tight', className, ...rest },
  ref,
) {
  return (
    <div
      {...rest}
      ref={ref}
      className={cx(styles.card, className)}
      data-raised={raised || undefined}
      data-padding={padding === 'none' ? 'none' : undefined}
    />
  );
});
```

`src/components/ui/Card.module.css`:

```css
.card {
  background: var(--surface-raised);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: var(--space-3);
}

.card[data-padding='none'] {
  padding: var(--space-0);
}

/* 주요 행동·선택 강조. 블러 없이 하드 섀도만 쓴다 */
.card[data-raised='true'] {
  border-width: var(--bevel-width);
  border-color: var(--border-strong);
  box-shadow: var(--shadow-hard-sm);
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npm test -- Card`
Expected: PASS (6건)

- [ ] **Step 5: 커밋**

```bash
git add src/components/ui/Card.tsx src/components/ui/Card.module.css src/components/ui/Card.test.tsx
git commit -m "feat(ui): 구획 카드 Card 추가"
```

- [ ] **Step 6: `Badge` 실패 테스트 작성**

`src/components/ui/Badge.test.tsx`:

```tsx
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { Badge } from './Badge';

describe('Badge', () => {
  it('내용을 렌더한다', () => {
    render(<Badge>종료됨</Badge>);
    expect(screen.getByText('종료됨')).toBeInTheDocument();
  });

  it('direction="up" 이면 ▲ 기호와 증가 텍스트를 함께 낸다', () => {
    render(<Badge tone="expense" direction="up">12%</Badge>);
    const badge = screen.getByText(/12%/);
    expect(badge).toHaveTextContent('▲');
    expect(badge).toHaveTextContent('증가');
  });

  it('direction="down" 이면 ▼ 기호와 감소 텍스트를 함께 낸다', () => {
    render(<Badge tone="income" direction="down">8%</Badge>);
    const badge = screen.getByText(/8%/);
    expect(badge).toHaveTextContent('▼');
    expect(badge).toHaveTextContent('감소');
  });

  it('방향 기호는 낭독기에서 숨기고 텍스트만 읽힌다', () => {
    const { container } = render(<Badge direction="up">12%</Badge>);
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent('▲');
    expect(container.querySelector('.visually-hidden')).toHaveTextContent('증가');
  });

  it('direction 이 없으면 기호도 방향 텍스트도 넣지 않는다', () => {
    const { container } = render(<Badge tone="neutral">종료됨</Badge>);
    expect(container.textContent).toBe('종료됨');
  });

  it('tone 을 data 속성으로 드러낸다', () => {
    const { container } = render(<Badge tone="danger">초과</Badge>);
    expect(container.firstElementChild).toHaveAttribute('data-tone', 'danger');
  });

  it('tone 기본값은 neutral 이다', () => {
    const { container } = render(<Badge>종료됨</Badge>);
    expect(container.firstElementChild).toHaveAttribute('data-tone', 'neutral');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<Badge tone="expense" direction="up">12%</Badge>);
    await expectNoA11yViolations(container);
  });
});
```

- [ ] **Step 7: 테스트가 실패하는 것을 확인**

Run: `npm test -- Badge`
Expected: FAIL — `Failed to resolve import "./Badge"`

- [ ] **Step 8: `Badge` 구현**

`src/components/ui/Badge.tsx`:

```tsx
import { forwardRef, type HTMLAttributes } from 'react';
import { cx } from './cx';
import styles from './Badge.module.css';

export type BadgeTone =
  | 'neutral' | 'expense' | 'income'
  | 'danger' | 'warning' | 'success' | 'info';

export type BadgeDirection = 'up' | 'down';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  /** 증감 방향. 지출·수입 두 색의 상호 대비는 1.12 뿐이라
      색만으로는 구분되지 않는다. 기호와 텍스트를 함께 낸다 */
  direction?: BadgeDirection;
}

const MARK = { up: '▲', down: '▼' } as const;
const SPOKEN = { up: '증가', down: '감소' } as const;

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { tone = 'neutral', direction, className, children, ...rest },
  ref,
) {
  return (
    <span {...rest} ref={ref} className={cx(styles.badge, className)} data-tone={tone}>
      {direction && (
        <>
          <span aria-hidden="true" className={styles.mark}>{MARK[direction]}</span>
          <span className="visually-hidden">{SPOKEN[direction]}</span>
        </>
      )}
      {children}
    </span>
  );
});
```

`src/components/ui/Badge.module.css`:

```css
.badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-2);
  border: 1px solid currentcolor;
  border-radius: var(--radius-sm);
  font-size: var(--text-body-xs);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
  white-space: nowrap;
}

.mark {
  font-size: 0.85em;
}

.badge[data-tone='neutral'] { color: var(--data-neutral); background: var(--surface-sunken); }
.badge[data-tone='expense'] { color: var(--data-expense); background: var(--surface-sunken); }
.badge[data-tone='income']  { color: var(--data-income);  background: var(--surface-sunken); }
.badge[data-tone='danger']  { color: var(--danger);  background: var(--danger-surface); }
.badge[data-tone='warning'] { color: var(--warning); background: var(--warning-surface); }
.badge[data-tone='success'] { color: var(--success); background: var(--success-surface); }
.badge[data-tone='info']    { color: var(--info);    background: var(--info-surface); }

/* 데스크톱 최소 글자 14px (R1 §8) */
@media (min-width: 761px) {
  .badge { font-size: var(--text-body-sm); }
}
```

- [ ] **Step 9: 테스트 통과 확인**

Run: `npm test -- Badge`
Expected: PASS (8건)

- [ ] **Step 10: 커밋**

```bash
git add src/components/ui/Badge.tsx src/components/ui/Badge.module.css src/components/ui/Badge.test.tsx
git commit -m "feat(ui): 증감 방향을 기호·텍스트로 병기하는 Badge 추가"
```

- [ ] **Step 11: `ListItem` 실패 테스트 작성**

`src/components/ui/ListItem.test.tsx`:

```tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { ListItem } from './ListItem';

describe('ListItem', () => {
  it('li 로 렌더하고 제목·설명을 낸다', () => {
    render(<ul><ListItem title="식비" description="지출 12건" /></ul>);
    expect(screen.getByText('식비')).toBeInTheDocument();
    expect(screen.getByText('지출 12건')).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toBeInTheDocument();
  });

  it('onClick 이 없으면 버튼을 만들지 않는다', () => {
    render(<ul><ListItem title="식비" /></ul>);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('onClick 이 있으면 제목이 버튼이 되고 클릭이 전달된다', async () => {
    const onClick = vi.fn();
    render(<ul><ListItem title="식비" onClick={onClick} /></ul>);
    await userEvent.click(screen.getByRole('button', { name: /식비/ }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('trailing 액션은 본문 버튼 안에 들어가지 않는다', () => {
    render(
      <ul>
        <ListItem title="식비" onClick={vi.fn()} trailing={<button type="button">삭제</button>} />
      </ul>,
    );
    const main = screen.getByRole('button', { name: /식비/ });
    expect(main.querySelector('button')).toBeNull();
    expect(screen.getByRole('button', { name: '삭제' })).toBeInTheDocument();
  });

  it('leading 은 본문 버튼 안에 들어간다', () => {
    render(
      <ul>
        <ListItem title="식비" onClick={vi.fn()} leading={<span data-testid="icon" aria-hidden />} />
      </ul>,
    );
    expect(screen.getByRole('button').querySelector('[data-testid="icon"]')).not.toBeNull();
  });

  it('누를 수 있는 항목에 접근성 위반이 없다', async () => {
    const { container } = render(
      <ul>
        <ListItem title="식비" description="지출 12건" onClick={vi.fn()}
          trailing={<button type="button">삭제</button>} />
      </ul>,
    );
    await expectNoA11yViolations(container);
  });
});
```

- [ ] **Step 12: 테스트가 실패하는 것을 확인**

Run: `npm test -- ListItem`
Expected: FAIL — `Failed to resolve import "./ListItem"`

- [ ] **Step 13: `ListItem` 구현**

`src/components/ui/ListItem.tsx`:

```tsx
import { forwardRef, type LiHTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx';
import styles from './ListItem.module.css';

export interface ListItemProps extends Omit<LiHTMLAttributes<HTMLLIElement>, 'title' | 'onClick'> {
  title: ReactNode;
  description?: ReactNode;
  /** 본문 버튼 안에 들어간다. 아이콘 등 장식은 aria-hidden 을 호출부가 붙인다 */
  leading?: ReactNode;
  /** 본문 버튼 밖에 놓는다. 여기에 버튼을 넣어도 중첩되지 않는다 */
  trailing?: ReactNode;
  onClick?: () => void;
}

export const ListItem = forwardRef<HTMLLIElement, ListItemProps>(function ListItem(
  { title, description, leading, trailing, onClick, className, ...rest },
  ref,
) {
  const body = (
    <>
      {leading && <span className={styles.leading}>{leading}</span>}
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        {description && <span className={styles.description}>{description}</span>}
      </span>
    </>
  );

  return (
    <li {...rest} ref={ref} className={cx(styles.item, className)}>
      {onClick ? (
        <button type="button" className={styles.main} onClick={onClick}>
          {body}
        </button>
      ) : (
        <span className={styles.main}>{body}</span>
      )}
      {trailing && <span className={styles.trailing}>{trailing}</span>}
    </li>
  );
});
```

`src/components/ui/ListItem.module.css`:

```css
.item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: var(--space-2) var(--space-3);
  border-bottom: 1px solid var(--border-subtle);
}

/* 본문만 누를 수 있게 한다. 후행 액션은 이 밖에 있다 */
.main {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex: 1;
  min-width: 0;
  min-height: 44px;
  padding: var(--space-0);
  background: none;
  border: 0;
  font: inherit;
  color: inherit;
  text-align: start;
}

button.main { cursor: pointer; }

button.main:focus-visible {
  outline: var(--bevel-width) solid var(--focus-ring);
  outline-offset: calc(var(--space-bevel) * -1);
}

.leading { flex: none; display: inline-flex; }

.text {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.title {
  font-size: var(--text-body-md);
  color: var(--content);
  overflow-wrap: anywhere;
}

.description {
  font-size: var(--text-body-sm);
  color: var(--content-muted);
}

.trailing {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}
```

- [ ] **Step 14: 테스트 통과 확인**

Run: `npm test -- ListItem`
Expected: PASS (6건)

- [ ] **Step 15: 타입 검사·커밋**

```bash
npm run typecheck
git add src/components/ui/ListItem.tsx src/components/ui/ListItem.module.css src/components/ui/ListItem.test.tsx
git commit -m "feat(ui): 본문과 후행 액션을 분리한 ListItem 추가"
```

---

## Task 2: Chip · SegmentedControl

R1 필터 줄의 두 컨트롤. 둘 다 `aria-pressed`를 쓰고 `tablist`가 아니다.

**Files:**
- Create: `src/components/ui/Chip.tsx`, `Chip.module.css`, `Chip.test.tsx`
- Create: `src/components/ui/SegmentedControl.tsx`, `SegmentedControl.module.css`, `SegmentedControl.test.tsx`

**Interfaces:**
- Consumes: `cx` (`./cx`), `Labelled` (`./types`)
- Produces:
  - `Chip({ selected: boolean; onSelectedChange: (selected: boolean) => void; dense?: boolean; children })` — `button` 속성·ref 전달
  - `SegmentedOption<T> = { value: T; label: string }`
  - `SegmentedControl<T>({ options: readonly SegmentedOption<T>[]; value: T; onValueChange: (value: T) => void; dense?: boolean } & Labelled)` — ref는 `div`(그룹)

### 설계 근거

**`dense`가 왜 필요한가.** R1 §5-7이 좁은 화면에서 "기간 이동 · `필터 n` · 보기 전환이 한 줄에 들어가도록 컨트롤 높이를 44px → 40px로 낮추고 좌우 여백을 조여 360px 폭까지 버티게" 맞췄다고 확정했다. 44px 통일 규칙의 유일한 예외이므로 자유로운 `size`가 아니라 이 한 가지 예외만 표현하는 불리언으로 둔다.

**`SegmentedControl`은 제네릭이다.** 보기 전환 값이 `'month' | 'week'` 같은 리터럴 유니온이라 `string`으로 넓히면 호출부에서 좁히기를 다시 해야 한다.

**`Chip`에 `Labelled`를 쓰지 않는다.** 칩은 보이는 글자가 곧 이름이다. `SegmentedControl`은 그룹 자체에 이름이 필요하므로(`"보기 전환"`) `Labelled`를 받는다.

- [ ] **Step 1: `Chip` 실패 테스트 작성**

`src/components/ui/Chip.test.tsx`:

```tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Chip } from './Chip';

describe('Chip', () => {
  it('선택 상태를 aria-pressed 로 노출한다', () => {
    render(<Chip selected onSelectedChange={vi.fn()}>식비</Chip>);
    expect(screen.getByRole('button', { name: '식비', pressed: true })).toBeInTheDocument();
  });

  it('누르면 반대 값을 넘긴다', async () => {
    const onSelectedChange = vi.fn();
    render(<Chip selected={false} onSelectedChange={onSelectedChange}>식비</Chip>);
    await userEvent.click(screen.getByRole('button'));
    expect(onSelectedChange).toHaveBeenCalledWith(true);
  });

  it('선택된 칩을 누르면 false 를 넘긴다', async () => {
    const onSelectedChange = vi.fn();
    render(<Chip selected onSelectedChange={onSelectedChange}>식비</Chip>);
    await userEvent.click(screen.getByRole('button'));
    expect(onSelectedChange).toHaveBeenCalledWith(false);
  });

  it('type 기본값은 button 이라 폼을 제출하지 않는다', () => {
    render(<Chip selected={false} onSelectedChange={vi.fn()}>식비</Chip>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('dense 를 data 속성으로 드러낸다', () => {
    render(<Chip dense selected={false} onSelectedChange={vi.fn()}>식비</Chip>);
    expect(screen.getByRole('button')).toHaveAttribute('data-dense', 'true');
  });

  it('disabled 면 클릭이 전달되지 않는다', async () => {
    const onSelectedChange = vi.fn();
    render(<Chip disabled selected={false} onSelectedChange={onSelectedChange}>식비</Chip>);
    await userEvent.click(screen.getByRole('button'));
    expect(onSelectedChange).not.toHaveBeenCalled();
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<Chip selected onSelectedChange={vi.fn()}>식비</Chip>);
    await expectNoA11yViolations(container);
  });
});
```

- [ ] **Step 2: 테스트가 실패하는 것을 확인**

Run: `npm test -- Chip`
Expected: FAIL — `Failed to resolve import "./Chip"`

- [ ] **Step 3: `Chip` 구현**

`src/components/ui/Chip.tsx`:

```tsx
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cx } from './cx';
import styles from './Chip.module.css';

export interface ChipProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'aria-pressed'> {
  selected: boolean;
  onSelectedChange: (selected: boolean) => void;
  /** 좁은 화면 필터 줄 40px. 44px 통일 규칙의 유일한 예외 (R1 §5-7) */
  dense?: boolean;
}

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  { selected, onSelectedChange, dense, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={cx(styles.chip, className)}
      aria-pressed={selected}
      data-dense={dense || undefined}
      onClick={() => onSelectedChange(!selected)}
    />
  );
});
```

`src/components/ui/Chip.module.css`:

```css
.chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  height: 44px;
  padding-inline: var(--space-3);
  background: var(--surface-raised);
  color: var(--content);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-family: var(--font-body);
  font-size: var(--text-body-sm);
  line-height: var(--leading-tight);
  white-space: nowrap;
  cursor: pointer;
}

.chip[data-dense='true'] {
  height: 40px;
  padding-inline: var(--space-2);
}

/* 선택 강조는 2px 보더 + 하드 섀도 (R1 §8) */
.chip[aria-pressed='true'] {
  border-width: var(--bevel-width);
  border-color: var(--border-strong);
  background: var(--surface-tint);
  box-shadow: var(--shadow-hard-sm);
  font-weight: var(--weight-semibold);
}

.chip:hover:not(:disabled) { background: var(--interactive-hover); }
.chip:active:not(:disabled) { background: var(--interactive-press); }

.chip:disabled {
  color: var(--content-muted);
  border-color: var(--border-subtle);
  cursor: not-allowed;
}

.chip:focus-visible {
  outline: var(--bevel-width) solid var(--focus-ring);
  outline-offset: var(--space-bevel);
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npm test -- Chip`
Expected: PASS (7건)

- [ ] **Step 5: 커밋**

```bash
git add src/components/ui/Chip.tsx src/components/ui/Chip.module.css src/components/ui/Chip.test.tsx
git commit -m "feat(ui): 다중 선택 필터 Chip 추가"
```

- [ ] **Step 6: `SegmentedControl` 실패 테스트 작성**

`src/components/ui/SegmentedControl.test.tsx`:

```tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { SegmentedControl } from './SegmentedControl';

const VIEWS = [
  { value: 'month', label: '월간' },
  { value: 'week', label: '주간' },
] as const;

describe('SegmentedControl', () => {
  it('tablist 가 아니라 group 으로 노출된다', () => {
    render(<SegmentedControl label="보기 전환" options={VIEWS} value="month" onValueChange={vi.fn()} />);
    expect(screen.getByRole('group', { name: '보기 전환' })).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  });

  it('선택된 값만 aria-pressed 가 true 다', () => {
    render(<SegmentedControl label="보기 전환" options={VIEWS} value="month" onValueChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: '월간' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '주간' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('누르면 그 값을 넘긴다', async () => {
    const onValueChange = vi.fn();
    render(<SegmentedControl label="보기 전환" options={VIEWS} value="month" onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole('button', { name: '주간' }));
    expect(onValueChange).toHaveBeenCalledWith('week');
  });

  it('이미 선택된 값을 다시 눌러도 그 값을 넘긴다', async () => {
    const onValueChange = vi.fn();
    render(<SegmentedControl label="보기 전환" options={VIEWS} value="month" onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole('button', { name: '월간' }));
    expect(onValueChange).toHaveBeenCalledWith('month');
  });

  it('aria-label 로도 그룹 이름을 줄 수 있다', () => {
    render(<SegmentedControl aria-label="보기" options={VIEWS} value="week" onValueChange={vi.fn()} />);
    expect(screen.getByRole('group', { name: '보기' })).toBeInTheDocument();
  });

  it('dense 를 data 속성으로 드러낸다', () => {
    render(<SegmentedControl label="보기 전환" dense options={VIEWS} value="month" onValueChange={vi.fn()} />);
    expect(screen.getByRole('group')).toHaveAttribute('data-dense', 'true');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <SegmentedControl label="보기 전환" options={VIEWS} value="month" onValueChange={vi.fn()} />,
    );
    await expectNoA11yViolations(container);
  });
});
```

- [ ] **Step 7: 테스트가 실패하는 것을 확인**

Run: `npm test -- SegmentedControl`
Expected: FAIL — `Failed to resolve import "./SegmentedControl"`

- [ ] **Step 8: `SegmentedControl` 구현**

`src/components/ui/SegmentedControl.tsx`:

```tsx
import { forwardRef, type HTMLAttributes, type ReactElement, type Ref } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import styles from './SegmentedControl.module.css';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export type SegmentedControlProps<T extends string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  'onChange' | 'role' | 'aria-label'
> & Labelled & {
  options: readonly SegmentedOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /** 좁은 화면 필터 줄 40px (R1 §5-7) */
  dense?: boolean;
};

/** 보기 전환은 화면을 재조회하는 필터다. tablist 가 아니라 group + aria-pressed (R1 §12) */
function SegmentedControlInner<T extends string>(
  { label, options, value, onValueChange, dense, className, ...rest }: SegmentedControlProps<T>,
  ref: Ref<HTMLDivElement>,
) {
  return (
    <div
      {...rest}
      ref={ref}
      role="group"
      aria-label={label ?? rest['aria-label']}
      className={cx(styles.group, className)}
      data-dense={dense || undefined}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.segment}
          aria-pressed={option.value === value}
          onClick={() => onValueChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export const SegmentedControl = forwardRef(SegmentedControlInner) as <T extends string>(
  props: SegmentedControlProps<T> & { ref?: Ref<HTMLDivElement> },
) => ReactElement;
```

`src/components/ui/SegmentedControl.module.css`:

```css
.group {
  display: inline-flex;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.segment {
  height: 42px; /* 그룹 보더 1px × 2 를 더해 44px */
  padding-inline: var(--space-3);
  background: var(--surface-raised);
  color: var(--content);
  border: 0;
  border-inline-start: 1px solid var(--border);
  font-family: var(--font-body);
  font-size: var(--text-body-sm);
  line-height: var(--leading-tight);
  white-space: nowrap;
  cursor: pointer;
}

.segment:first-child { border-inline-start: 0; }

.group[data-dense='true'] .segment {
  height: 38px;
  padding-inline: var(--space-2);
}

.segment[aria-pressed='true'] {
  background: var(--interactive);
  color: var(--content-on-fill);
  font-weight: var(--weight-semibold);
}

.segment:hover[aria-pressed='false'] { background: var(--interactive-hover); }

.segment:focus-visible {
  outline: var(--bevel-width) solid var(--focus-ring);
  outline-offset: calc(var(--space-bevel) * -1);
}
```

- [ ] **Step 9: 테스트 통과 확인**

Run: `npm test -- SegmentedControl`
Expected: PASS (7건)

- [ ] **Step 10: 제네릭 좁히기를 타입으로 고정**

`src/components/ui/composites.typecheck.tsx` 생성:

```tsx
import { SegmentedControl } from './SegmentedControl';

type View = 'month' | 'week';

export function verifySegmentedGenerics() {
  // 값이 리터럴 유니온으로 좁혀져야 한다.
  const ok = (
    <SegmentedControl
      label="보기 전환"
      options={[{ value: 'month', label: '월간' }, { value: 'week', label: '주간' }] as const}
      value={'month' satisfies View}
      onValueChange={(next: View) => next}
    />
  );
  // @ts-expect-error options 에 없는 값을 value 로 줄 수 없다.
  const wrongValue = (
    <SegmentedControl
      label="보기 전환"
      options={[{ value: 'month', label: '월간' }] as const}
      value="year"
      onValueChange={() => {}}
    />
  );
  // @ts-expect-error 그룹 이름은 label·aria-label 중 하나만 받는다.
  const doubleLabel = (
    <SegmentedControl
      label="보기"
      aria-label="보기"
      options={[{ value: 'month', label: '월간' }] as const}
      value="month"
      onValueChange={() => {}}
    />
  );
  return [ok, wrongValue, doubleLabel];
}
```

- [ ] **Step 11: 타입 검사·커밋**

Run: `npm run typecheck`
Expected: 오류 없음 — `@ts-expect-error` 3건이 모두 실제 오류를 덮고 있어야 한다. "Unused '@ts-expect-error' directive" 가 나오면 타입이 느슨한 것이므로 `SegmentedControlProps` 를 고친다.

```bash
git add src/components/ui/SegmentedControl.tsx src/components/ui/SegmentedControl.module.css \
        src/components/ui/SegmentedControl.test.tsx src/components/ui/composites.typecheck.tsx
git commit -m "feat(ui): 보기 전환 SegmentedControl 추가 (group + aria-pressed)"
```

---

## Task 3: Tabs

카테고리 관리의 유형 탭(`role="tablist"`)과 M1 관리 대상 전환용. `SegmentedControl`과 달리 같은 자리의 패널을 바꾼다.

**Files:**
- Create: `src/components/ui/Tabs.tsx`, `Tabs.module.css`, `Tabs.test.tsx`
- Modify: `src/components/ui/composites.typecheck.tsx`

**Interfaces:**
- Consumes: `cx` (`./cx`), `Labelled` (`./types`)
- Produces:
  - `TabItem<T> = { value: T; label: string }`
  - `Tabs<T>({ items: readonly TabItem<T>[]; value: T; onValueChange: (value: T) => void; children: ReactNode } & Labelled)` — `children`은 현재 선택된 탭의 패널 내용

### 설계 근거

**로빙 tabindex + 자동 활성화.** WAI-ARIA 탭 패턴에서 탭 목록은 Tab 키로 **한 번만** 들어가고 방향키로 탭 사이를 옮긴다. 선택 탭만 `tabIndex=0`, 나머지는 `-1`이다. 패널 내용이 가벼우므로(목록 한 벌) 포커스 이동이 곧 선택인 자동 활성화를 쓴다. 무거운 패널이 생기면 그때 수동 활성화를 옵션으로 연다 — 지금 넣으면 YAGNI다.

**패널을 하나만 렌더한다.** 지출/수입 카테고리는 서로 다른 데이터를 부르므로 숨겨 두는 것이 아니라 언마운트한다. `children`이 곧 현재 패널이다.

- [ ] **Step 1: 실패 테스트 작성**

`src/components/ui/Tabs.test.tsx`:

```tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Tabs } from './Tabs';

const ITEMS = [
  { value: 'expense', label: '지출' },
  { value: 'income', label: '수입' },
] as const;

describe('Tabs', () => {
  it('tablist 와 tab 역할로 노출된다', () => {
    render(<Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={vi.fn()}>지출 목록</Tabs>);
    expect(screen.getByRole('tablist', { name: '카테고리 유형' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });

  it('선택된 탭만 aria-selected 가 true 다', () => {
    render(<Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={vi.fn()}>지출 목록</Tabs>);
    expect(screen.getByRole('tab', { name: '지출' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: '수입' })).toHaveAttribute('aria-selected', 'false');
  });

  it('선택된 탭만 Tab 키 순서에 남는다', () => {
    render(<Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={vi.fn()}>지출 목록</Tabs>);
    expect(screen.getByRole('tab', { name: '지출' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: '수입' })).toHaveAttribute('tabindex', '-1');
  });

  it('현재 패널만 렌더하고 탭과 서로 가리킨다', () => {
    render(<Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={vi.fn()}>지출 목록</Tabs>);
    const panel = screen.getByRole('tabpanel');
    const tab = screen.getByRole('tab', { name: '지출' });
    expect(panel).toHaveTextContent('지출 목록');
    expect(tab).toHaveAttribute('aria-controls', panel.id);
    expect(panel).toHaveAttribute('aria-labelledby', tab.id);
  });

  it('클릭하면 그 값을 넘긴다', async () => {
    const onValueChange = vi.fn();
    render(<Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={onValueChange}>지출 목록</Tabs>);
    await userEvent.click(screen.getByRole('tab', { name: '수입' }));
    expect(onValueChange).toHaveBeenCalledWith('income');
  });

  it('오른쪽 방향키로 다음 탭을 선택한다', async () => {
    const onValueChange = vi.fn();
    render(<Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={onValueChange}>지출 목록</Tabs>);
    screen.getByRole('tab', { name: '지출' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenCalledWith('income');
  });

  it('마지막 탭에서 오른쪽 방향키는 처음으로 돈다', async () => {
    const onValueChange = vi.fn();
    render(<Tabs label="카테고리 유형" items={ITEMS} value="income" onValueChange={onValueChange}>수입 목록</Tabs>);
    screen.getByRole('tab', { name: '수입' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenCalledWith('expense');
  });

  it('왼쪽 방향키는 첫 탭에서 마지막으로 돈다', async () => {
    const onValueChange = vi.fn();
    render(<Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={onValueChange}>지출 목록</Tabs>);
    screen.getByRole('tab', { name: '지출' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(onValueChange).toHaveBeenCalledWith('income');
  });

  it('Home·End 로 처음·마지막 탭을 선택한다', async () => {
    const onValueChange = vi.fn();
    render(<Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={onValueChange}>지출 목록</Tabs>);
    screen.getByRole('tab', { name: '지출' }).focus();
    await userEvent.keyboard('{End}');
    expect(onValueChange).toHaveBeenLastCalledWith('income');
    await userEvent.keyboard('{Home}');
    expect(onValueChange).toHaveBeenLastCalledWith('expense');
  });

  it('방향키 이동 뒤 새 탭으로 포커스가 따라간다', async () => {
    function Harness() {
      const [value, setValue] = React.useState<'expense' | 'income'>('expense');
      return <Tabs label="카테고리 유형" items={ITEMS} value={value} onValueChange={setValue}>본문</Tabs>;
    }
    render(<Harness />);
    screen.getByRole('tab', { name: '지출' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: '수입' })).toHaveFocus();
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={vi.fn()}>지출 목록</Tabs>,
    );
    await expectNoA11yViolations(container);
  });
});
```

파일 맨 위에 `import React from 'react';` 를 추가한다 — 마지막 두 테스트의 `Harness` 가 `React.useState` 를 쓴다.

- [ ] **Step 2: 테스트가 실패하는 것을 확인**

Run: `npm test -- Tabs`
Expected: FAIL — `Failed to resolve import "./Tabs"`

- [ ] **Step 3: `Tabs` 구현**

`src/components/ui/Tabs.tsx`:

```tsx
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import styles from './Tabs.module.css';

export interface TabItem<T extends string> {
  value: T;
  label: string;
}

export type TabsProps<T extends string> = Labelled & {
  items: readonly TabItem<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /** 현재 선택된 탭의 패널 내용. 선택되지 않은 패널은 렌더하지 않는다 */
  children: ReactNode;
  className?: string;
};

/** WAI-ARIA 탭 패턴. Tab 키로는 선택 탭 하나만 들어오고, 탭 사이는 방향키로 옮긴다 */
export function Tabs<T extends string>({
  label,
  'aria-label': ariaLabel,
  items,
  value,
  onValueChange,
  children,
  className,
}: TabsProps<T>) {
  const baseId = useId();
  const tabId = (v: string) => `${baseId}-tab-${v}`;
  const panelId = `${baseId}-panel-${value}`;

  const listRef = useRef<HTMLDivElement>(null);
  // 방향키로 옮긴 직후에만 포커스를 새 탭으로 따라가게 한다.
  // 클릭으로 바뀐 경우까지 포커스를 옮기면 마우스 사용자에게 포커스 링이 튄다
  const movedByKey = useRef(false);

  useEffect(() => {
    if (!movedByKey.current) return;
    movedByKey.current = false;
    listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(tabId(value))}`)?.focus();
  }, [value]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = items.findIndex((item) => item.value === value);
    if (index < 0) return;

    const next = {
      ArrowRight: (index + 1) % items.length,
      ArrowLeft: (index - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key];

    if (next === undefined) return;
    event.preventDefault();
    movedByKey.current = true;
    onValueChange(items[next].value);
  }

  return (
    <div className={cx(styles.tabs, className)}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={label ?? ariaLabel}
        className={styles.list}
        onKeyDown={handleKeyDown}
      >
        {items.map((item) => {
          const selected = item.value === value;
          return (
            <button
              key={item.value}
              id={tabId(item.value)}
              type="button"
              role="tab"
              className={styles.tab}
              aria-selected={selected}
              aria-controls={selected ? panelId : undefined}
              tabIndex={selected ? 0 : -1}
              onClick={() => onValueChange(item.value)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div id={panelId} role="tabpanel" aria-labelledby={tabId(value)} tabIndex={0} className={styles.panel}>
        {children}
      </div>
    </div>
  );
}
```

`src/components/ui/Tabs.module.css`:

```css
.list {
  display: flex;
  gap: var(--space-0);
  border-bottom: var(--bevel-width) solid var(--border-strong);
}

.tab {
  height: 44px;
  padding-inline: var(--space-4);
  background: var(--surface-sunken);
  color: var(--content-muted);
  border: var(--bevel-width) solid var(--border-strong);
  border-bottom: 0;
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  margin-inline-end: calc(var(--space-bevel) * -1);
  font-family: var(--font-body);
  font-size: var(--text-body-sm);
  line-height: var(--leading-tight);
  cursor: pointer;
}

/* 선택 탭의 밑변을 본문 색으로 덮어 패널과 이어져 보이게 한다 (R1 §3) */
.tab[aria-selected='true'] {
  background: var(--surface-raised);
  color: var(--content);
  font-weight: var(--weight-semibold);
  position: relative;
  margin-bottom: calc(var(--bevel-width) * -1);
  padding-bottom: var(--bevel-width);
}

.tab:focus-visible {
  outline: var(--bevel-width) solid var(--focus-ring);
  outline-offset: calc(var(--space-bevel) * -1);
}

.panel {
  background: var(--surface-raised);
  border: var(--bevel-width) solid var(--border-strong);
  border-top: 0;
  padding: var(--space-3);
}

.panel:focus-visible {
  outline: var(--bevel-width) solid var(--focus-ring);
  outline-offset: calc(var(--space-bevel) * -1);
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npm test -- Tabs`
Expected: PASS (11건)

`CSS.escape` 가 jsdom에 없어 실패하면 `tabId` 값이 `useId` 의 `:r0:` 형태 콜론을 포함하기 때문이다. 그 경우 `querySelector` 대신 다음으로 바꾼다:

```tsx
listRef.current
  ?.querySelectorAll<HTMLElement>('[role="tab"]')
  [items.findIndex((item) => item.value === value)]?.focus();
```

- [ ] **Step 5: 타입 검증 추가**

`src/components/ui/composites.typecheck.tsx` 에 추가:

```tsx
import { Tabs } from './Tabs';

export function verifyTabsLabels() {
  // @ts-expect-error 탭 목록에는 이름이 필요하다.
  const unnamed = (
    <Tabs items={[{ value: 'expense', label: '지출' }] as const} value="expense" onValueChange={() => {}}>
      본문
    </Tabs>
  );
  // @ts-expect-error items 에 없는 값을 value 로 줄 수 없다.
  const wrongValue = (
    <Tabs label="유형" items={[{ value: 'expense', label: '지출' }] as const} value="income" onValueChange={() => {}}>
      본문
    </Tabs>
  );
  return [unnamed, wrongValue];
}
```

- [ ] **Step 6: 타입 검사·커밋**

```bash
npm run typecheck
git add src/components/ui/Tabs.tsx src/components/ui/Tabs.module.css \
        src/components/ui/Tabs.test.tsx src/components/ui/composites.typecheck.tsx
git commit -m "feat(ui): 로빙 tabindex 탭 패턴 Tabs 추가"
```

---

## Task 4: Overlay · BottomSheet · Modal

오버레이 3종. `Overlay`가 공통 동작을 전부 맡고 나머지 둘은 틀만 다르다.

**Files:**
- Create: `src/components/ui/Overlay.tsx`, `Overlay.module.css`, `Overlay.test.tsx`
- Create: `src/components/ui/BottomSheet.tsx`, `BottomSheet.module.css`, `BottomSheet.test.tsx`
- Create: `src/components/ui/Modal.tsx`, `Modal.module.css`, `Modal.test.tsx`

**Interfaces:**
- Consumes: `cx` (`./cx`), `Labelled` (`./types`), `IconButton` (`./IconButton`)
- Produces:
  - `Overlay({ open: boolean; onClose: () => void; labelledBy: string; dismissOnScrim?: boolean; className?; children })` — **배럴에 내보내지 않는다**
  - `BottomSheet({ open; onClose; title: string; footer?: ReactNode; dismissOnScrim?: boolean; children })`
  - `Modal({ open; onClose; title: string; footer?: ReactNode; dismissOnScrim?: boolean; children })`

### 설계 근거

**네이티브 `<dialog>`를 쓰지 않는다.** `showModal()`이면 포커스 트랩·Esc·`::backdrop`·바깥 `inert`를 브라우저가 준다. 그러나 **이 저장소의 검증 경계는 jsdom**이고, jsdom 25.0.1의 `HTMLDialogElement` 지원 범위가 불확실하다. 검증할 수 없는 접근성 동작을 넣는 것은 계획 ②가 세운 기준(동작·접근성을 테스트로 고정한다)과 어긋난다. 따라서 `role="dialog"` + `aria-modal="true"` 로 직접 구현하고, 포커스 트랩·Esc·스크롤 잠금·포커스 복귀를 각각 테스트로 못박는다.

> Step 1에서 jsdom의 지원 여부를 **실제로 확인**한다. 지원된다면 이 결정을 계획 ⑤에서 재검토할 근거가 남는다.

**`aria-modal="true"`만으로는 바깥 요소가 낭독기에서 가려지지 않는 브라우저가 있다.** 다만 `inert`를 형제 요소에 일괄 적용하는 것은 포털이 붙는 위치·앱 루트 구조에 의존해 프리미티브가 앱 구조를 알아야 한다. 계획 ⑤에서 앱 셸을 정리할 때 `#root`에 `inert`를 거는 것으로 마무리하고, 여기서는 남은 항목으로 명시한다.

**스크림 클릭으로 닫기는 기본 켜짐이되 끌 수 있다.** F1 기록 작성은 "취소 시 원래 입력과 진입 화면 상태를 보존한다"(화면 구조 §3 F1)가 요구사항이라 실수로 닫히면 입력이 날아간다. 그 화면은 `dismissOnScrim={false}`로 쓴다.

- [ ] **Step 1: jsdom의 dialog 지원 여부를 확인**

Run:

```bash
node -e "const {JSDOM}=require('jsdom');const d=new JSDOM('<dialog id=d></dialog>');console.log('showModal:', typeof d.window.document.getElementById('d').showModal)"
```

결과를 이 계획 문서의 이 단계 아래에 한 줄로 기록한다.

> **실행 결과(2026-09-14): `showModal: undefined` · jsdom 25.0.1.** `close` 도 없다.
> 네이티브 `<dialog>` 를 썼다면 포커스 트랩·Esc·스크림을 브라우저에 맡기게 되는데,
> 이 저장소의 검증 환경에서는 그 동작을 **테스트로 고정할 수 없었다.**
> 직접 구현 결정이 유지된다. jsdom 이 지원하는 버전으로 올라가면 계획 ⑤에서 재검토한다. `function` 이면 계획 ⑤ 재검토 항목으로 남기고, `undefined` 면 직접 구현 결정의 근거가 된다. **어느 쪽이든 이번 구현은 직접 구현으로 진행한다** — 결정을 바꾸면 아래 모든 테스트를 다시 써야 한다.

- [ ] **Step 2: `Overlay` 실패 테스트 작성**

`src/components/ui/Overlay.test.tsx`:

```tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Overlay } from './Overlay';

function open(props: Partial<React.ComponentProps<typeof Overlay>> = {}) {
  return render(
    <Overlay open onClose={vi.fn()} labelledBy="t" {...props}>
      <h2 id="t">제목</h2>
      <button type="button">첫째</button>
      <button type="button">둘째</button>
    </Overlay>,
  );
}

describe('Overlay', () => {
  it('open 이 false 면 아무것도 렌더하지 않는다', () => {
    render(<Overlay open={false} onClose={vi.fn()} labelledBy="t"><h2 id="t">제목</h2></Overlay>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('aria-modal 인 dialog 로 노출되고 제목을 이름으로 쓴다', () => {
    open();
    expect(screen.getByRole('dialog', { name: '제목' })).toHaveAttribute('aria-modal', 'true');
  });

  it('열리면 안의 첫 포커스 대상으로 포커스를 옮긴다', () => {
    open();
    expect(screen.getByRole('button', { name: '첫째' })).toHaveFocus();
  });

  it('Esc 로 닫기를 요청한다', async () => {
    const onClose = vi.fn();
    open({ onClose });
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('스크림을 누르면 닫기를 요청한다', async () => {
    const onClose = vi.fn();
    open({ onClose });
    await userEvent.click(screen.getByTestId('overlay-scrim'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('dismissOnScrim=false 면 스크림 클릭으로 닫지 않는다', async () => {
    const onClose = vi.fn();
    open({ onClose, dismissOnScrim: false });
    await userEvent.click(screen.getByTestId('overlay-scrim'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('본문을 눌러도 닫히지 않는다', async () => {
    const onClose = vi.fn();
    open({ onClose });
    await userEvent.click(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Tab 이 마지막에서 첫 요소로 돈다', async () => {
    open();
    screen.getByRole('button', { name: '둘째' }).focus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: '첫째' })).toHaveFocus();
  });

  it('Shift+Tab 이 첫 요소에서 마지막으로 돈다', async () => {
    open();
    screen.getByRole('button', { name: '첫째' }).focus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: '둘째' })).toHaveFocus();
  });

  it('열려 있는 동안 배경 스크롤을 잠그고 닫으면 되돌린다', () => {
    const { rerender } = render(
      <Overlay open onClose={vi.fn()} labelledBy="t"><h2 id="t">제목</h2></Overlay>,
    );
    expect(document.body.style.overflow).toBe('hidden');
    rerender(<Overlay open={false} onClose={vi.fn()} labelledBy="t"><h2 id="t">제목</h2></Overlay>);
    expect(document.body.style.overflow).toBe('');
  });

  it('닫으면 열기 전 포커스로 돌아간다', async () => {
    function Harness() {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>열기</button>
          <Overlay open={open} onClose={() => setOpen(false)} labelledBy="t">
            <h2 id="t">제목</h2>
            <button type="button">안쪽</button>
          </Overlay>
        </>
      );
    }
    render(<Harness />);
    const trigger = screen.getByRole('button', { name: '열기' });
    await userEvent.click(trigger);
    await userEvent.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
  });

  it('접근성 위반이 없다', async () => {
    open();
    await expectNoA11yViolations(document.body);
  });
});
```

파일 맨 위에 `import React from 'react';` 를 추가한다.

- [ ] **Step 3: 테스트가 실패하는 것을 확인**

Run: `npm test -- Overlay`
Expected: FAIL — `Failed to resolve import "./Overlay"`

- [ ] **Step 4: `Overlay` 구현**

`src/components/ui/Overlay.tsx`:

```tsx
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx } from './cx';
import styles from './Overlay.module.css';

export interface OverlayProps {
  open: boolean;
  onClose: () => void;
  /** 이름이 될 제목 요소의 id. 호출부가 그 id 를 가진 제목을 children 에 넣는다 */
  labelledBy: string;
  /** 입력 중 실수로 닫히면 안 되는 폼은 false 로 끈다 */
  dismissOnScrim?: boolean;
  className?: string;
  children: ReactNode;
}

const FOCUSABLE = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled])',
  'select:not([disabled])', 'textarea:not([disabled])', '[tabindex]:not([tabindex="-1"])',
].join(',');

/** 내부 전용. 포털·스크림·포커스 트랩·Esc·스크롤 잠금·포커스 복귀를 한곳에 모은다.
    BottomSheet·Modal 은 이 위에 틀만 얹는다 */
export function Overlay({
  open, onClose, labelledBy, dismissOnScrim = true, className, children,
}: OverlayProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    restoreTo.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const first = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panelRef.current)?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      restoreTo.current?.focus();
    };
  }, [open]);

  if (!open) return null;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;

    const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) return;

    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return createPortal(
    <div className={styles.root} onKeyDown={handleKeyDown}>
      <div
        data-testid="overlay-scrim"
        className={styles.scrim}
        onClick={dismissOnScrim ? onClose : undefined}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={cx(styles.panel, className)}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
```

`src/components/ui/Overlay.module.css`:

```css
.root {
  position: fixed;
  inset: 0;
  z-index: var(--z-overlay);
  display: flex;
}

.scrim {
  position: absolute;
  inset: 0;
  background: var(--scrim);
}

.panel {
  position: relative;
  z-index: var(--z-sheet);
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--surface-raised);
  /* 블러 없이 하드 섀도만 (R1 §8) */
  border: var(--bevel-width) solid var(--border-strong);
  box-shadow: var(--shadow-hard-lg);
}

.panel:focus-visible {
  outline: var(--bevel-width) solid var(--focus-ring);
  outline-offset: calc(var(--space-bevel) * -1);
}
```

- [ ] **Step 5: 테스트 통과 확인**

Run: `npm test -- Overlay`
Expected: PASS (12건)

- [ ] **Step 6: 커밋**

```bash
git add src/components/ui/Overlay.tsx src/components/ui/Overlay.module.css src/components/ui/Overlay.test.tsx
git commit -m "feat(ui): 오버레이 공통 기반 Overlay 추가 (포커스 트랩·Esc·스크롤 잠금)"
```

- [ ] **Step 7: `BottomSheet`·`Modal` 실패 테스트 작성**

`src/components/ui/BottomSheet.test.tsx`:

```tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { BottomSheet } from './BottomSheet';

describe('BottomSheet', () => {
  it('제목을 dialog 의 이름으로 쓴다', () => {
    render(<BottomSheet open onClose={vi.fn()} title="카테고리 선택">본문</BottomSheet>);
    expect(screen.getByRole('dialog', { name: '카테고리 선택' })).toBeInTheDocument();
  });

  it('닫기 버튼이 onClose 를 부른다', async () => {
    const onClose = vi.fn();
    render(<BottomSheet open onClose={onClose} title="카테고리 선택">본문</BottomSheet>);
    await userEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('footer 를 본문 아래에 렌더한다', () => {
    render(
      <BottomSheet open onClose={vi.fn()} title="카테고리 선택" footer={<button type="button">적용</button>}>
        본문
      </BottomSheet>,
    );
    expect(screen.getByRole('button', { name: '적용' })).toBeInTheDocument();
  });

  it('open=false 면 렌더하지 않는다', () => {
    render(<BottomSheet open={false} onClose={vi.fn()} title="카테고리 선택">본문</BottomSheet>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('dismissOnScrim=false 를 Overlay 로 넘긴다', async () => {
    const onClose = vi.fn();
    render(<BottomSheet open onClose={onClose} title="기록 작성" dismissOnScrim={false}>본문</BottomSheet>);
    await userEvent.click(screen.getByTestId('overlay-scrim'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('접근성 위반이 없다', async () => {
    render(<BottomSheet open onClose={vi.fn()} title="카테고리 선택">본문</BottomSheet>);
    await expectNoA11yViolations(document.body);
  });
});
```

`src/components/ui/Modal.test.tsx` 는 위 6건에서 `BottomSheet` 를 `Modal` 로, `'카테고리 선택'` 을 `'카테고리 추가'` 로 바꾼 같은 내용으로 작성한다. 두 컴포넌트는 계약이 같고 틀만 다르므로 같은 보장을 각자 갖는다.

- [ ] **Step 8: 테스트가 실패하는 것을 확인**

Run: `npm test -- BottomSheet Modal`
Expected: FAIL — `Failed to resolve import "./BottomSheet"`

- [ ] **Step 9: `BottomSheet`·`Modal` 구현**

`src/components/ui/BottomSheet.tsx`:

```tsx
import { useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './IconButton';
import { Overlay } from './Overlay';
import styles from './BottomSheet.module.css';

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  footer?: ReactNode;
  dismissOnScrim?: boolean;
  children: ReactNode;
}

export function BottomSheet({
  open, onClose, title, footer, dismissOnScrim, children,
}: BottomSheetProps) {
  const titleId = useId();

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      dismissOnScrim={dismissOnScrim}
      className={styles.sheet}
    >
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>{title}</h2>
        <IconButton label="닫기" onClick={onClose}>
          <X size={20} aria-hidden />
        </IconButton>
      </header>

      <div className={styles.body}>{children}</div>
      {footer && <footer className={styles.footer}>{footer}</footer>}
    </Overlay>
  );
}
```

`src/components/ui/BottomSheet.module.css`:

```css
.sheet {
  margin-block-start: auto;
  inline-size: 100%;
  max-block-size: 90dvh;
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-3);
  border-bottom: 1px solid var(--border);
}

.title {
  margin: 0;
  font-size: var(--text-body-lg);
  font-weight: var(--weight-semibold);
  color: var(--content);
}

.body {
  padding: var(--space-3);
  overflow-y: auto;
}

.footer {
  display: flex;
  gap: var(--space-2);
  padding: var(--space-3);
  border-top: 1px solid var(--border);
}
```

`src/components/ui/Modal.tsx` 는 `BottomSheet` 와 같은 구조로 작성하되 `styles` 를 `./Modal.module.css` 에서 가져오고 타입 이름을 `ModalProps` 로 둔다. 본문은 다음과 같다:

```tsx
import { useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './IconButton';
import { Overlay } from './Overlay';
import styles from './Modal.module.css';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  footer?: ReactNode;
  dismissOnScrim?: boolean;
  children: ReactNode;
}

export function Modal({ open, onClose, title, footer, dismissOnScrim, children }: ModalProps) {
  const titleId = useId();

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      dismissOnScrim={dismissOnScrim}
      className={styles.modal}
    >
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>{title}</h2>
        <IconButton label="닫기" onClick={onClose}>
          <X size={20} aria-hidden />
        </IconButton>
      </header>

      <div className={styles.body}>{children}</div>
      {footer && <footer className={styles.footer}>{footer}</footer>}
    </Overlay>
  );
}
```

`src/components/ui/Modal.module.css` 는 `BottomSheet.module.css` 의 `.header`·`.title`·`.body`·`.footer` 를 그대로 두고 틀만 바꾼다:

```css
/* 기록 작성 설계서의 데스크톱 중앙 모달 고정 폭 480px */
.modal {
  margin: auto;
  inline-size: min(480px, calc(100% - var(--space-8)));
  max-block-size: 90dvh;
  border-radius: var(--radius-sm);
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-3);
  border-bottom: 1px solid var(--border);
}

.title {
  margin: 0;
  font-size: var(--text-body-lg);
  font-weight: var(--weight-semibold);
  color: var(--content);
}

.body {
  padding: var(--space-3);
  overflow-y: auto;
}

.footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  padding: var(--space-3);
  border-top: 1px solid var(--border);
}
```

- [ ] **Step 10: 테스트 통과 확인**

Run: `npm test -- BottomSheet Modal`
Expected: PASS (12건)

- [ ] **Step 11: 타입 검사·커밋**

```bash
npm run typecheck
git add src/components/ui/BottomSheet.tsx src/components/ui/BottomSheet.module.css src/components/ui/BottomSheet.test.tsx \
        src/components/ui/Modal.tsx src/components/ui/Modal.module.css src/components/ui/Modal.test.tsx
git commit -m "feat(ui): 하단 시트·중앙 모달 틀 추가"
```

---

## Task 5: Skeleton · EmptyState · ErrorRetry · 배럴·README

상태 3종과 공개 경로 정리. R1 §9가 요구하는 "각 영역이 자기 자리에서 바뀐다 · 독립 재시도"를 컴포넌트 단위로 만족시킨다.

**Files:**
- Create: `src/components/ui/Skeleton.tsx`, `Skeleton.module.css`, `Skeleton.test.tsx`
- Create: `src/components/ui/EmptyState.tsx`, `EmptyState.module.css`, `EmptyState.test.tsx`
- Create: `src/components/ui/ErrorRetry.tsx`, `ErrorRetry.module.css`, `ErrorRetry.test.tsx`
- Modify: `src/components/ui/index.ts`
- Modify: `src/components/ui/README.md`

**Interfaces:**
- Consumes: `cx` (`./cx`), `Button` (`./Button`)
- Produces:
  - `Skeleton({ lines?: number; variant?: 'block' | 'text'; label?: string; height?: string })`
  - `EmptyState({ title: string; description?: string; illustration?: ReactNode; action?: ReactNode })`
  - `ErrorRetry({ message: string; onRetry: () => void; retryLabel?: string })`

### 설계 근거

**`EmptyState`가 마스코트를 직접 그리지 않는다.** R1 §9는 빈 상태에 마스코트를 요구하지만, `ThemeMascot` 은 현재 테마 id를 받아야 하고 그 값은 `useThemeStore` 에 있다. 프리미티브가 스토어를 읽으면 "이 계획은 어떤 화면에도 연결하지 않는다"는 경계가 깨진다. `illustration` 슬롯만 두고 마스코트 주입은 호출부(계획 ⑤)가 맡는다.

**`EmptyState`의 `action` 은 선택이다.** R1 §7이 "빈 상태에도 점선 '이날 기록 추가' 버튼이 그대로 있으므로 빈 상태 카드 안에는 버튼을 넣지 않는다 — 같은 행동을 두 번 보여 주지 않는다"고 확정했다. 그러니 행동 버튼을 강제하면 안 된다.

**`Skeleton` 은 장식이고 알림은 감싸는 `role="status"` 가 한다.** 셔머 블록 자체를 낭독기가 읽으면 의미 없는 잡음이 된다. 블록은 `aria-hidden`, 같은 요소 안의 `.visually-hidden` 텍스트가 "불러오는 중"을 알린다.

**`ErrorRetry` 는 영역마다 하나씩 쓴다.** R1 §9의 "요약과 목록은 독립적으로 재시도할 수 있어야 한다"가 곧 이 컴포넌트가 페이지 단위가 아니라 영역 단위인 이유다.

- [ ] **Step 1: 세 컴포넌트의 실패 테스트 작성**

`src/components/ui/Skeleton.test.tsx`:

```tsx
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { Skeleton } from './Skeleton';

describe('Skeleton', () => {
  it('status 역할로 불러오는 중을 알린다', () => {
    render(<Skeleton />);
    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
  });

  it('label 로 문구를 바꾼다', () => {
    render(<Skeleton label="달력을 불러오는 중" />);
    expect(screen.getByRole('status')).toHaveTextContent('달력을 불러오는 중');
  });

  it('lines 만큼 블록을 그린다', () => {
    const { container } = render(<Skeleton lines={3} />);
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(3);
  });

  it('lines 기본값은 1 이다', () => {
    const { container } = render(<Skeleton />);
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
  });

  it('블록은 낭독기에서 숨긴다', () => {
    const { container } = render(<Skeleton lines={2} />);
    container.querySelectorAll('[aria-hidden="true"]').forEach((block) => {
      expect(block).toHaveTextContent('');
    });
  });

  it('height 를 인라인 스타일로 넘긴다', () => {
    const { container } = render(<Skeleton height="120px" />);
    expect(container.querySelector('[aria-hidden="true"]')).toHaveStyle({ height: '120px' });
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<Skeleton lines={3} />);
    await expectNoA11yViolations(container);
  });
});
```

`src/components/ui/EmptyState.test.tsx`:

```tsx
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('제목과 설명을 낸다', () => {
    render(<EmptyState title="이 날의 기록이 없어요" description="기록 없음은 무지출과 달라요" />);
    expect(screen.getByText('이 날의 기록이 없어요')).toBeInTheDocument();
    expect(screen.getByText('기록 없음은 무지출과 달라요')).toBeInTheDocument();
  });

  it('설명 없이도 렌더된다', () => {
    render(<EmptyState title="이 날의 기록이 없어요" />);
    expect(screen.getByText('이 날의 기록이 없어요')).toBeInTheDocument();
  });

  it('action 을 주면 렌더하고, 주지 않으면 버튼이 없다', () => {
    const { rerender } = render(<EmptyState title="비어 있어요" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    rerender(<EmptyState title="비어 있어요" action={<button type="button">추가</button>} />);
    expect(screen.getByRole('button', { name: '추가' })).toBeInTheDocument();
  });

  it('illustration 슬롯을 렌더한다', () => {
    render(<EmptyState title="비어 있어요" illustration={<span data-testid="mascot" aria-hidden />} />);
    expect(screen.getByTestId('mascot')).toBeInTheDocument();
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<EmptyState title="비어 있어요" description="설명" />);
    await expectNoA11yViolations(container);
  });
});
```

`src/components/ui/ErrorRetry.test.tsx`:

```tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { ErrorRetry } from './ErrorRetry';

describe('ErrorRetry', () => {
  it('alert 역할로 메시지를 알린다', () => {
    render(<ErrorRetry message="불러오지 못했어요" onRetry={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('불러오지 못했어요');
  });

  it('재시도 버튼이 onRetry 를 부른다', async () => {
    const onRetry = vi.fn();
    render(<ErrorRetry message="불러오지 못했어요" onRetry={onRetry} />);
    await userEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('retryLabel 로 버튼 문구를 바꾼다', () => {
    render(<ErrorRetry message="실패" onRetry={vi.fn()} retryLabel="새로고침" />);
    expect(screen.getByRole('button', { name: '새로고침' })).toBeInTheDocument();
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<ErrorRetry message="불러오지 못했어요" onRetry={vi.fn()} />);
    await expectNoA11yViolations(container);
  });
});
```

- [ ] **Step 2: 테스트가 실패하는 것을 확인**

Run: `npm test -- Skeleton EmptyState ErrorRetry`
Expected: FAIL — 세 모듈 모두 `Failed to resolve import`

- [ ] **Step 3: 세 컴포넌트 구현**

`src/components/ui/Skeleton.tsx`:

```tsx
import styles from './Skeleton.module.css';
import { cx } from './cx';

export interface SkeletonProps {
  /** 쌓을 블록 수. 목록 자리표시는 3~5 (R1 §9) */
  lines?: number;
  variant?: 'block' | 'text';
  /** 낭독기에 읽히는 문구. 영역마다 무엇을 기다리는지 밝힌다 */
  label?: string;
  height?: string;
  className?: string;
}

/** 셔머 블록은 장식이라 낭독기에서 숨기고, 알림은 감싸는 status 가 맡는다 */
export function Skeleton({
  lines = 1, variant = 'block', label = '불러오는 중', height, className,
}: SkeletonProps) {
  return (
    <div role="status" className={cx(styles.root, className)}>
      <span className="visually-hidden">{label}</span>
      {Array.from({ length: lines }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={styles.block}
          data-variant={variant}
          style={height ? { height } : undefined}
        />
      ))}
    </div>
  );
}
```

`src/components/ui/Skeleton.module.css`:

```css
.root {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.block {
  display: block;
  block-size: var(--space-8);
  background: var(--surface-sunken);
  border-radius: var(--radius-sm);
  animation: pulse 1.2s var(--ease-out) infinite;
}

.block[data-variant='text'] {
  block-size: var(--space-4);
  inline-size: 70%;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}

/* reset.css 의 전역 블록이 이미 막지만, 자체 keyframe 은 한 번 더 명시한다 */
@media (prefers-reduced-motion: reduce) {
  .block { animation: none; }
}
```

`src/components/ui/EmptyState.tsx`:

```tsx
import type { ReactNode } from 'react';
import { cx } from './cx';
import styles from './EmptyState.module.css';

export interface EmptyStateProps {
  title: string;
  description?: string;
  /** 마스코트 등 삽화. 현재 테마를 아는 호출부가 넣는다 */
  illustration?: ReactNode;
  /** 같은 행동 버튼이 화면에 이미 있으면 넣지 않는다 (R1 §7) */
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, illustration, action, className }: EmptyStateProps) {
  return (
    <div className={cx(styles.root, className)}>
      {illustration && <div className={styles.illustration}>{illustration}</div>}
      <p className={styles.title}>{title}</p>
      {description && <p className={styles.description}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
```

`src/components/ui/EmptyState.module.css`:

```css
.root {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-6) var(--space-3);
  text-align: center;
}

.illustration { display: inline-flex; }

.title {
  margin: 0;
  font-size: var(--text-body-md);
  font-weight: var(--weight-semibold);
  color: var(--content);
}

.description {
  margin: 0;
  font-size: var(--text-body-sm);
  color: var(--content-muted);
}

.action { margin-block-start: var(--space-2); }
```

`src/components/ui/ErrorRetry.tsx`:

```tsx
import { Button } from './Button';
import { cx } from './cx';
import styles from './ErrorRetry.module.css';

export interface ErrorRetryProps {
  message: string;
  onRetry: () => void;
  retryLabel?: string;
  className?: string;
}

/** 영역마다 하나씩 쓴다. 요약과 목록은 독립적으로 재시도할 수 있어야 한다 (R1 §9) */
export function ErrorRetry({ message, onRetry, retryLabel = '다시 시도', className }: ErrorRetryProps) {
  return (
    <div role="alert" className={cx(styles.root, className)}>
      <p className={styles.message}>{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>{retryLabel}</Button>
    </div>
  );
}
```

`src/components/ui/ErrorRetry.module.css`:

```css
.root {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-3);
  background: var(--danger-surface);
  border: 1px solid var(--danger);
  border-radius: var(--radius-sm);
}

.message {
  margin: 0;
  font-size: var(--text-body-sm);
  color: var(--danger);
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npm test -- Skeleton EmptyState ErrorRetry`
Expected: PASS (16건)

`ErrorRetry` 의 `size="sm"` 은 README의 "`sm` 은 리스트 내부 인라인 액션 전용. 호출부가 44×44px 터치 영역을 확보해야 한다"에 걸린다. `.root` 의 `padding: var(--space-3)` 이 36px 버튼 둘레에 12px 여백을 만들어 60px 영역을 확보하므로 조건을 만족한다. 이 근거를 README에 적는다(Step 6).

- [ ] **Step 5: 배럴 갱신**

`src/components/ui/index.ts` 끝에 추가한다. **`Overlay` 는 넣지 않는다** — 내부 전용이다.

```ts
export { Card } from './Card';
export type { CardProps } from './Card';
export { Badge } from './Badge';
export type { BadgeProps, BadgeTone, BadgeDirection } from './Badge';
export { ListItem } from './ListItem';
export type { ListItemProps } from './ListItem';

export { Chip } from './Chip';
export type { ChipProps } from './Chip';
export { SegmentedControl } from './SegmentedControl';
export type { SegmentedControlProps, SegmentedOption } from './SegmentedControl';
export { Tabs } from './Tabs';
export type { TabsProps, TabItem } from './Tabs';

export { BottomSheet } from './BottomSheet';
export type { BottomSheetProps } from './BottomSheet';
export { Modal } from './Modal';
export type { ModalProps } from './Modal';

export { Skeleton } from './Skeleton';
export type { SkeletonProps } from './Skeleton';
export { EmptyState } from './EmptyState';
export type { EmptyStateProps } from './EmptyState';
export { ErrorRetry } from './ErrorRetry';
export type { ErrorRetryProps } from './ErrorRetry';
```

- [ ] **Step 6: README 갱신**

`src/components/ui/README.md` 의 분류 표에 세 행을 더한다.

```markdown
| 조합 | `Card`, `Badge`, `ListItem`, `Chip`, `SegmentedControl`, `Tabs` |
| 오버레이 | `BottomSheet`, `Modal` |
| 상태 | `Skeleton`, `EmptyState`, `ErrorRetry` |
```

그리고 "## 검증 경계" 앞에 절을 추가한다.

```markdown
## 조합·선택

- 컨트롤 높이는 44px 로 통일한다. `Chip`·`SegmentedControl`의 `dense`(40px)는 좁은 화면 필터 줄 전용 예외다.
- **보기 전환은 `SegmentedControl`(`role="group"` + `aria-pressed`), 패널 전환은 `Tabs`(`tablist`)다.** 둘을 바꿔 쓰면 낭독기 안내가 틀린다.
- `Tabs` 는 선택된 패널만 렌더한다. 선택되지 않은 패널은 언마운트된다.
- `Badge` 는 `direction` 이 있으면 ▲▼ 기호와 '증가'/'감소' 텍스트를 자동 병기한다. 지출·수입 색의 상호 대비는 1.12 뿐이라 색만으로 구분되지 않는다.
- **기준 합계가 0일 때 비교 배지를 숨기는 것은 호출부 책임이다**(제품 결정 #8). `Badge` 는 자기 데이터를 모른다.
- `ListItem` 의 `onClick` 은 `leading`·`title`·`description` 만 버튼으로 감싼다. `trailing` 은 버튼 밖이라 액션 버튼을 넣어도 중첩되지 않는다.

## 오버레이

- `BottomSheet`·`Modal` 만 공개한다. `Overlay` 는 내부 전용이다.
- 두 컴포넌트가 포커스 트랩·Esc·배경 스크롤 잠금·닫은 뒤 포커스 복귀를 보장한다.
- 입력 중 실수로 닫히면 안 되는 폼은 `dismissOnScrim={false}` 로 스크림 닫기를 끈다.
- `title` 이 `aria-labelledby` 로 연결된다. 별도 `label` 을 받지 않는다.
- **남은 항목:** 오버레이가 열린 동안 배경 요소에 `inert` 를 걸어 낭독기에서 가리는 처리. 앱 루트 구조에 의존하므로 계획 ⑤에서 `#root` 에 적용한다.

## 상태

- 세 컴포넌트는 **영역 단위**다. 요약과 목록은 각자 자기 자리에서 로딩·에러·빈 상태가 되고 독립적으로 재시도한다.
- `Skeleton` 의 셔머 블록은 `aria-hidden` 이고 알림은 감싸는 `role="status"` 가 한다. `label` 로 무엇을 기다리는지 밝힌다.
- `EmptyState` 는 삽화를 그리지 않고 `illustration` 슬롯만 둔다. 마스코트는 현재 테마를 아는 호출부가 넣는다.
- 화면에 같은 행동 버튼이 이미 있으면 `EmptyState` 에 `action` 을 주지 않는다 — 같은 행동을 두 번 보여 주지 않는다.
- `ErrorRetry` 는 `role="alert"` 이며 `size="sm"` 재시도 버튼을 쓴다. `--space-3` 패딩이 36px 버튼 둘레에 여백을 만들어 44×44px 터치 영역을 확보한다.
```

- [ ] **Step 7: 전체 검증**

```bash
npm test
npm run typecheck
npm run build
```

Expected: 전부 통과. `npm test` 는 계획 ①·② 기존 테스트에 이번 79건이 더해진다.

- [ ] **Step 8: 커밋**

```bash
git add src/components/ui/
git commit -m "feat(ui): 상태 컴포넌트 3종 추가 및 조합 프리미티브 공개"
```

---

## 계획 ③의 완료 조건

- `npm test` 전부 통과 — 계획 ①·② 기존 테스트 + 이번 79건
- `npm run typecheck`·`npm run build` 통과
- `composites.typecheck.tsx` 의 `@ts-expect-error` 5건이 모두 **실제 오류를 덮고 있음** — "Unused directive" 경고가 하나도 없어야 한다
- `SegmentedControl` 테스트가 `tablist` 부재를 확인 — R1 §12의 역할 구분이 코드로 고정됨
- `Overlay` 테스트가 포커스 트랩 순환·Esc·스크롤 잠금·포커스 복귀 4가지를 각각 확인
- `Badge` 가 `direction` 에 대해 기호와 텍스트를 **둘 다** 내는 것을 확인 — 색만으로 구분하지 않는다는 PRD 5-4 요구가 코드로 고정됨
- `Overlay` 가 배럴에 없음
- 기존 5개 화면에 변경 없음 — 이 계획은 어떤 화면에도 연결하지 않는다

## 이 계획이 남기는 항목 (계획 ⑤로)

- [ ] 오버레이가 열린 동안 `#root` 에 `inert` 적용 — 앱 셸 구조에 의존
- [ ] 실제 브라우저에서 오버레이 포커스 트랩·터치 치수·5테마 시각 검증
- [ ] `Tabs` 의 수동 활성화 옵션 — 무거운 패널이 실제로 생기면
- [ ] 기존 3개 페이지(`SettingsPage`·`CategoriesPage`·`PaymentMethodsPage`)의 `isPending`·`isError`·빈 목록 분기를 `Skeleton`·`ErrorRetry`·`EmptyState` 로 교체
- [ ] jsdom의 `<dialog>` 지원 여부에 따른 `Overlay` 재검토 (Task 4 Step 1 결과)

---

## 자체 점검 결과

**범위 적용:** 로드맵 ③의 12종이 모두 태스크에 배정됐다 — Chip·SegmentedControl·Tabs(Task 2·3), Card·Badge·ListItem(Task 1), Overlay·BottomSheet·Modal(Task 4), Skeleton·EmptyState·ErrorRetry(Task 5). 로드맵의 의존 조건 두 가지(`Badge` 는 `Amount` 의 부호·텍스트 규약, `BottomSheet`·`Modal` 은 `Button` 사용)도 각각 Task 1 Step 8, Task 4 Step 9(`IconButton`)·Task 5 Step 3(`Button`)에서 충족된다.

**타입 일관성:** `SegmentedOption`/`TabItem` 은 둘 다 `{ value, label }` 이지만 서로 다른 이름으로 둔다. 합치면 역할 구분이 흐려지고, 이 계획의 핵심 판단이 그 구분이다. `BottomSheetProps`·`ModalProps` 는 필드가 같지만 별도 타입으로 둔다 — 한쪽에 시트 전용 프롭(스냅 포인트 등)이 생길 여지가 있다.

**미해결로 남긴 것:** Task 4 Step 1의 jsdom `<dialog>` 지원 여부는 실행 시점에 확인한다. 결과와 무관하게 이번 구현은 직접 구현으로 진행하며, 결과는 계획 ⑤의 재검토 근거로만 기록한다.
