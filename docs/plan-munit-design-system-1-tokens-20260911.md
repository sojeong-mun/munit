# 디자인 시스템 구현 계획 ① 토큰 레이어

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 5테마 색 팔레트와 역할 토큰, 서체, 리셋을 CSS 레이어로 구축하고, 스펙이 보장한 대비 수치를 실행 가능한 회귀 테스트로 고정한다.

**Architecture:** `palette.css`(테마별 원시 값) → `tokens.css`(테마 무관 역할 토큰) 2계층. 파생값은 `color-mix()` 없이 전부 리터럴이므로 CSS 파일을 텍스트로 파싱해 WCAG 대비를 계산하는 순수 Node 테스트로 검증할 수 있다. 새 토큰 이름(`--brand-*`, `--surface` 등)은 기존 `--color-*`와 겹치지 않지만 **파일 경로 `styles/tokens.css`가 겹친다.** 기존 파일을 덮기 전에 `global.css`가 쓰는 레거시 토큰 6개를 그쪽으로 이관해, 이 계획이 끝난 시점에도 현재 5개 화면이 그대로 동작하게 한다. `global.css` 해체는 계획 ③에서 한다.

**Tech Stack:** Vite 6, React 19, TypeScript 5.6, CSS Modules, Vitest, jsdom, @testing-library/react, @testing-library/jest-dom, axe-core

**Spec:** `docs/munit-design-system.md` (§3 레이어, §4 서체, §5 팔레트, §6 역할 토큰, §7 타이포·간격·고도·모션)

**선행 문서:** `docs/munit-color-system.md`, `docs/munit-logo-system.md`

## Global Constraints

스펙 전반의 제약이다. **모든 태스크의 요구사항에 암묵적으로 포함된다.**

- **런타임 의존성 추가 금지.** 이 계획에서 추가하는 것은 `devDependencies`의 테스트 도구뿐이다. Tailwind·CSS-in-JS·Storybook·dialog 폴리필 라이브러리를 넣지 않는다.
- **`color-mix()` 사용 금지.** 모든 파생값은 리터럴 HEX로 적는다. 값이 코드에서 눈으로 확인되지 않으면 대비 검증을 반복할 수 없다.
- **블러 그림자 금지.** `filter: blur()`를 쓰지 않고, `box-shadow`의 blur radius는 항상 `0`이다. 허용 형태는 `Npx Npx 0 var(--border)`뿐이다. (로고 문서 7절)
- **원색 `--brand-1/2/3` 위에 텍스트를 올리지 않는다.** 텍스트·아이콘·채워진 면은 `-strong` 계열을 쓴다.
- **픽셀 서체 크기는 `--text-pixel-*`(정수 px)만.** 본문·폼·오류 메시지는 `--text-body-*`(rem).
- **MonaS를 서브셋하지 않는다.** OFL의 Reserved Font Name 조항 때문에 파생물이 되면 family name에 `Mona`를 쓸 수 없다.
- **`frontend/public/fonts/LICENSE/`를 삭제하거나 이동하지 않는다.** 웹 서빙도 OFL상 재배포에 해당한다.
- **테스트에서 CSS 클래스명을 단정하지 않는다.** Vitest는 `css: false`이므로 CSS Modules 클래스명이 빌드와 다르다. ARIA·DOM 구조·동작으로 검증한다.
- **`reduced-motion` 대응은 필수.** 반복 점멸은 광민감성 발작 위험이 있다.
- **한국어 문안은 기존 톤을 따른다.** "불러오지 못했어요", "다시 시도" 등 현재 페이지의 어투를 유지한다.
- **주석은 `CLAUDE.md` 주석 정책을 따른다.** 코드를 그대로 옮기는 주석을 달지 않고, 코드만 봐서는 알 수 없는 맥락에만 단다.
- **작업 브랜치는 `design-system`.** 새 브랜치를 만들지 않는다.

---

## File Structure

| 파일 | 책임 |
| --- | --- |
| `frontend/vite.config.ts` *(수정)* | Vitest `test` 블록 추가 |
| `frontend/package.json` *(수정)* | 테스트 devDependencies·스크립트 |
| `frontend/tsconfig.json` *(확인만)* | `include: ["src"]` 이라 테스트 파일이 이미 타입 검사 대상이다. 수정 불필요 |
| `frontend/src/test/setup.ts` *(신규)* | jest-dom 등록, jsdom 미구현 API 스텁 |
| `frontend/src/test/contrast.ts` *(신규)* | WCAG 대비 계산 + CSS 커스텀 프로퍼티 파서. **앱 코드에서 import 금지** (`node:fs` 의존) |
| `frontend/src/styles/palette.css` *(신규)* | Layer 1. `[data-theme]` 5블록의 원시 값 |
| `frontend/src/styles/palette.test.ts` *(신규)* | 팔레트 대비·토큰 집합 일치·명도 불변식 |
| `frontend/src/styles/tokens.css` *(내용 교체)* | Layer 2. 역할 토큰 + 타이포·간격·반경·고도·모션·z·레이아웃. **기존 `--color-*` 체계를 덮어쓰므로 먼저 `global.css`로 이관해야 한다** |
| `frontend/src/styles/global.css` *(수정)* | 레거시 `--color-*`·`--font-sans/mono` 6종을 흡수. 계획 ③에서 파일 전체 제거 |
| `frontend/src/styles/tokens.test.ts` *(신규)* | 데이터·상태·차트 색 대비, 역할 토큰 전수 존재 |
| `frontend/src/styles/reset.css` *(신규)* | 박스사이징·마진·포커스 링·`visually-hidden` |
| `frontend/src/styles/fonts.css` *(신규)* | `@font-face` 4종 |
| `frontend/src/styles/index.css` *(신규)* | 위 파일을 순서대로 `@import` |
| `frontend/index.html` *(수정)* | Pretendard Regular preload |
| `frontend/src/main.tsx` *(수정)* | `index.css` import 배선 |

`graphics.css`는 브랜드 그래픽 컴포넌트와 함께 쓰이므로 계획 ②에서 만든다. 지금 만들면 쓰는 곳이 없다.

---

## Task 1: 테스트 인프라 + 팔레트 레이어

**Files:**
- Modify: `frontend/package.json`
- Modify: `frontend/vite.config.ts`
- Create: `frontend/src/test/setup.ts`
- Create: `frontend/src/test/contrast.ts`
- Create: `frontend/src/styles/palette.css`
- Test: `frontend/src/styles/palette.test.ts`

**Interfaces:**
- Consumes: 없음 (첫 태스크)
- Produces:
  - `contrast.ts`: `parseHex(hex: string): Rgb`, `relativeLuminance(hex: string): number`, `contrastRatio(a: string, b: string): number`, `readThemeBlocks(cssPath: string): Record<string, Record<string, string>>`, `readRootBlock(cssPath: string): Record<string, string>`, `readRootVarNames(cssPath: string): string[]`
  - `palette.css`: `[data-theme]` 5블록. 블록당 토큰 25개 — `--brand-{1,2,3}`, `--brand-{1,2,3}-strong`, `--brand-{1,2,3}-hl`, `--brand-{1,2,3}-shade`, `--base`, `--ink`, `--line`, `--raised`, `--sunken`, `--tint`, `--muted`, `--subtle`, `--hover`, `--press`, `--logo-{1,2,3}`
  - npm 스크립트 `test`, `test:watch`

---

- [ ] **Step 1: 테스트 의존성 설치**

**버전을 정확히 고정한다.** 이 환경의 Node는 `v20.10.0`이고, 레지스트리 최신인 `vitest@5` / `jsdom@30`은 Node `>=22.12`를 요구해 워커가 `ERR_REQUIRE_ESM`으로 기동조차 못 한다(실행 중 확인됨). Node를 올리는 것은 이 저장소 밖의 시스템 전역 변경이라 이 계획의 범위가 아니다.

Node 20의 `engines` 요구와 Vite 6의 peer 요구를 **동시에** 만족하는 조합을 찾아 설치한다. `vitest@4` + `jsdom@25`가 출발점이다.

```bash
cd frontend && npm i -D --save-exact vitest@4 jsdom@25 @testing-library/react @testing-library/user-event @testing-library/jest-dom axe-core
```

`^` 대신 `--save-exact`를 쓰는 이유: Node 20에 묶여 있어 캐럿을 두면 다음 `npm i`가 다시 엔진 미달 버전을 끌어온다.

`--force`·`--legacy-peer-deps`를 쓰지 않는다. peer 충돌을 숨기면 런타임에 더 비싼 실패가 된다.

설치 후 세 가지를 확인한다. 하나라도 실패하면 멈추고 보고한다.

```bash
cd frontend && npm ls --depth=0 && npx vitest --version
```

기대: unmet peer·invalid 없음, 버전 정상 출력. 세 번째 확인은 Step 7에서 한다 — RED 실패가 환경 오류가 아니라 `palette.css` 부재로 인한 `ENOENT`여야 한다.

임의로 Vite를 다운그레이드하지 않는다 — 앱 빌드 설정을 테스트 도구 때문에 되돌리는 것은 이 태스크의 권한 밖이다.

- [ ] **Step 2: npm 스크립트 추가**

`frontend/package.json`의 `scripts`에 두 줄을 더한다. 기존 `dev`·`build`·`preview`·`typecheck`는 그대로 둔다.

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 3: Vitest 설정 추가**

`frontend/vite.config.ts`를 수정한다. `defineConfig`의 import 출처가 `vite` → `vitest/config`로 바뀐다. 기존 주석·`resolve.alias`·`server.proxy`는 건드리지 않는다.

```ts
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// 리프레시 쿠키가 SameSite=Strict라 크로스 사이트 요청에는 실리지 않는다.
// 개발 중에도 동일 출처를 유지하려고 /api를 백엔드로 프록시한다.
export default defineConfig({
  plugins: [react()],
  resolve: {
    // tsconfig의 paths는 타입 검사에만 적용된다. 번들러 해석은 여기서 따로 맞춰야 한다
    // (이 파일은 Vite 설정 로더가 별도 경로로 읽어 애셋 URL 치환을 타지 않는다.
    //  테스트 파일에서는 같은 관용구가 오작동하므로 그쪽은 변수 경유로 쓴다)
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: false,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    // CSS를 처리하지 않는다. 클래스명이 빌드와 달라지므로 테스트는 ARIA·DOM으로만 검증한다
    css: false,
  },
});
```

- [ ] **Step 4: 테스트 셋업 파일 작성**

`frontend/src/test/setup.ts`를 만든다.

```ts
import '@testing-library/jest-dom/vitest';

// jsdom은 matchMedia를 구현하지 않는다. reduced-motion 분기를 타는 컴포넌트가 있어 스텁이 필요하다
window.matchMedia = (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList;

// jsdom의 showModal/close는 미구현이거나 호출 시 예외를 던진다.
// Overlay 계열 테스트가 여기에 의존하므로 결과가 일정하도록 항상 덮어쓴다
if (window.HTMLDialogElement) {
  window.HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  window.HTMLDialogElement.prototype.show = function show(this: HTMLDialogElement) {
    this.open = true;
  };
  window.HTMLDialogElement.prototype.close = function close(
    this: HTMLDialogElement,
    returnValue?: string,
  ) {
    this.open = false;
    if (returnValue !== undefined) {
      this.returnValue = returnValue;
    }
    this.dispatchEvent(new Event('close'));
  };
}
```

- [ ] **Step 5: 대비 계산·CSS 파서 유틸 작성**

`frontend/src/test/contrast.ts`를 만든다. `node:fs`를 쓰므로 **앱 코드에서 import하면 브라우저 빌드가 깨진다.** 테스트에서만 쓴다.

```ts
import { readFileSync } from 'node:fs';

export type Rgb = [number, number, number];

export function parseHex(hex: string): Rgb {
  const body = hex.trim().replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(body)) {
    throw new Error(`6자리 HEX가 아니다: ${hex}`);
  }
  return [0, 2, 4].map((i) => parseInt(body.slice(i, i + 2), 16)) as Rgb;
}

export function relativeLuminance(hex: string): number {
  const linear = parseHex(hex)
    .map((channel) => channel / 255)
    .map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastRatio(a: string, b: string): number {
  const [high, low] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const HEX_DECLARATION = /(--[a-z0-9-]+)\s*:\s*(#[0-9A-Fa-f]{6})/g;

function collectHexVars(body: string): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [, name, value] of body.matchAll(HEX_DECLARATION)) {
    vars[name] = value.toUpperCase();
  }
  return vars;
}

/** `[data-theme='x'] { ... }` 블록들을 { 테마: { 토큰: HEX } } 로 읽는다 */
export function readThemeBlocks(cssPath: string): Record<string, Record<string, string>> {
  const css = readFileSync(cssPath, 'utf8');
  const blocks: Record<string, Record<string, string>> = {};
  for (const [, theme, body] of css.matchAll(/\[data-theme='([a-z]+)'\][^{]*\{([^}]*)\}/g)) {
    blocks[theme] = collectHexVars(body);
  }
  return blocks;
}

/** `:root { ... }` 블록의 리터럴 HEX 선언만 읽는다. var() 참조는 무시된다 */
export function readRootBlock(cssPath: string): Record<string, string> {
  const css = readFileSync(cssPath, 'utf8');
  const merged: Record<string, string> = {};
  for (const [, body] of css.matchAll(/(?:^|\n)\s*:root\s*\{([^}]*)\}/g)) {
    Object.assign(merged, collectHexVars(body));
  }
  return merged;
}

/** `:root { ... }` 블록에 선언된 모든 커스텀 프로퍼티 이름 (var() 참조 포함) */
export function readRootVarNames(cssPath: string): string[] {
  const css = readFileSync(cssPath, 'utf8');
  const names: string[] = [];
  for (const [, body] of css.matchAll(/(?:^|\n)\s*:root\s*\{([^}]*)\}/g)) {
    for (const [, name] of body.matchAll(/(--[a-z0-9-]+)\s*:/g)) {
      names.push(name);
    }
  }
  return names;
}
```

- [ ] **Step 6: 실패하는 팔레트 테스트 작성**

`frontend/src/styles/palette.test.ts`를 만든다.

```ts
import { describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { contrastRatio, relativeLuminance, readThemeBlocks } from '@/test/contrast';

// Vite 는 `new URL('상대경로', import.meta.url)` 리터럴 패턴을 소스 변환 단계에서
// 정적 애셋 URL 로 치환한다. 테스트 파일도 같은 파이프라인을 타므로 그대로 쓰면
// dev 서버 오리진(http://localhost/...)으로 해석돼 fileURLToPath 가 던진다.
// import.meta.url 을 변수에 담아 그 패턴 매칭을 피한다
const testFileUrl = import.meta.url;
const PALETTE_PATH = fileURLToPath(new URL('./palette.css', testFileUrl));
const THEMES = ['original', 'sunny', 'celadon', 'sky', 'berry'] as const;

/** 본문 텍스트 기준 (WCAG AA) */
const AA_TEXT = 4.5;
/** 비텍스트 경계 기준 (WCAG 1.4.11) */
const AA_NON_TEXT = 3;

const REQUIRED_TOKENS = [
  '--brand-1',
  '--brand-1-strong',
  '--brand-1-hl',
  '--brand-1-shade',
  '--brand-2',
  '--brand-2-strong',
  '--brand-2-hl',
  '--brand-2-shade',
  '--brand-3',
  '--brand-3-strong',
  '--brand-3-hl',
  '--brand-3-shade',
  '--base',
  '--ink',
  '--line',
  '--raised',
  '--sunken',
  '--tint',
  '--muted',
  '--subtle',
  '--hover',
  '--press',
  '--logo-1',
  '--logo-2',
  '--logo-3',
];

const palette = readThemeBlocks(PALETTE_PATH);

describe('palette.css 구조', () => {
  it('5개 테마 블록이 모두 있다', () => {
    expect(Object.keys(palette).sort()).toEqual([...THEMES].sort());
  });

  it.each(THEMES)('%s 테마가 필수 토큰을 모두 선언한다', (theme) => {
    const missing = REQUIRED_TOKENS.filter((token) => !(token in palette[theme]));
    expect(missing).toEqual([]);
  });

  it('모든 테마가 동일한 토큰 집합을 선언한다', () => {
    const [first, ...rest] = THEMES.map((theme) => Object.keys(palette[theme]).sort());
    for (const other of rest) {
      expect(other).toEqual(first);
    }
  });
});

describe('palette.css 대비 — 본문 텍스트 (AA 4.5:1)', () => {
  it.each(THEMES)('%s: --ink 가 --base 위에서 읽힌다', (theme) => {
    const { ink, base } = { ink: palette[theme]['--ink'], base: palette[theme]['--base'] };
    expect(contrastRatio(ink, base)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(THEMES)('%s: --muted 가 --base 위에서 읽힌다', (theme) => {
    expect(contrastRatio(palette[theme]['--muted'], palette[theme]['--base'])).toBeGreaterThanOrEqual(
      AA_TEXT,
    );
  });

  it.each(THEMES)('%s: --muted 가 --raised 위에서도 읽힌다', (theme) => {
    expect(
      contrastRatio(palette[theme]['--muted'], palette[theme]['--raised']),
    ).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(THEMES)('%s: brand -strong 3종이 --base 위에서 읽힌다', (theme) => {
    for (const token of ['--brand-1-strong', '--brand-2-strong', '--brand-3-strong']) {
      expect(contrastRatio(palette[theme][token], palette[theme]['--base'])).toBeGreaterThanOrEqual(
        AA_TEXT,
      );
    }
  });
});

describe('palette.css 대비 — 채워진 면 위 글자', () => {
  // 스펙 §6-1 규칙 1. 원색이 아니라 -strong 을 면으로 쓰고 --base(크림) 글자를 얹는다
  it.each(THEMES)('%s: --base 글자가 --brand-1-strong 면 위에서 읽힌다', (theme) => {
    expect(
      contrastRatio(palette[theme]['--base'], palette[theme]['--brand-1-strong']),
    ).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(THEMES)('%s: --base 글자가 --hover / --press 면 위에서도 읽힌다', (theme) => {
    for (const token of ['--hover', '--press']) {
      expect(contrastRatio(palette[theme]['--base'], palette[theme][token])).toBeGreaterThanOrEqual(
        AA_TEXT,
      );
    }
  });
});

describe('palette.css 대비 — 경계 (비텍스트 3:1)', () => {
  it.each(THEMES)('%s: --line 이 --base 와 구분된다', (theme) => {
    expect(contrastRatio(palette[theme]['--line'], palette[theme]['--base'])).toBeGreaterThanOrEqual(
      AA_NON_TEXT,
    );
  });
});

describe('palette.css 명도 불변식', () => {
  // 값이 바뀌거나 뒤바뀐 경우를 잡는다. -strong 은 항상 원색보다 어둡다
  it.each(THEMES)('%s: 원색이 -strong 보다 밝다', (theme) => {
    for (const index of [1, 2, 3]) {
      const base = relativeLuminance(palette[theme][`--brand-${index}`]);
      const strong = relativeLuminance(palette[theme][`--brand-${index}-strong`]);
      expect(base).toBeGreaterThanOrEqual(strong);
    }
  });

  it.each(THEMES)('%s: -hl > 원색 > -shade 순으로 어두워진다', (theme) => {
    for (const index of [1, 2, 3]) {
      const highlight = relativeLuminance(palette[theme][`--brand-${index}-hl`]);
      const base = relativeLuminance(palette[theme][`--brand-${index}`]);
      const shade = relativeLuminance(palette[theme][`--brand-${index}-shade`]);
      expect(highlight).toBeGreaterThan(base);
      expect(base).toBeGreaterThan(shade);
    }
  });

  it.each(THEMES)('%s: --raised > --base > --sunken 순으로 어두워진다', (theme) => {
    const raised = relativeLuminance(palette[theme]['--raised']);
    const base = relativeLuminance(palette[theme]['--base']);
    const sunken = relativeLuminance(palette[theme]['--sunken']);
    expect(raised).toBeGreaterThan(base);
    expect(base).toBeGreaterThan(sunken);
  });

  it.each(THEMES)('%s: --press 가 --hover 보다 어둡다', (theme) => {
    expect(relativeLuminance(palette[theme]['--press'])).toBeLessThan(
      relativeLuminance(palette[theme]['--hover']),
    );
  });
});
```

- [ ] **Step 7: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/styles/palette.test.ts
```

기대: `palette.css` 파일이 없어 `readThemeBlocks`의 `readFileSync`가 `ENOENT`로 던지며 전체 스위트 실패.

**실패의 종류를 반드시 확인한다.** `ENOENT`가 아닌 오류 — 특히 `ERR_REQUIRE_ESM`이나 워커 기동 실패 — 는 RED가 아니라 환경이 깨진 것이다. 그 경우 Step 8로 넘어가지 말고 Step 1의 버전 조합으로 돌아간다. 파일이 없어서 실패한 것과 러너가 못 뜨는 것을 구분하지 않으면 TDD의 RED가 아무것도 증명하지 못한다.

- [ ] **Step 8: palette.css 작성**

`frontend/src/styles/palette.css`를 만든다. 값은 스펙 §5-2 그대로다. 임의로 바꾸지 않는다 — 바꾸면 Step 6의 팔레트 테스트가 잡는다.

`:root`에 `original`을 함께 얹는 이유: 로그인 화면은 `AppLayout` 밖이라 `data-theme` 속성이 붙지 않으므로 기본 테마가 적용될 곳이 필요하다.

```css
/* Layer 1 — 원시 팔레트. 색 변경은 이 파일만 고친다.
   -hl = base + 38% white, -shade = base − 18% (munit-logo-system.md §3-2)
   -strong = base 에 16% 감광을 배경 대비 4.5:1 달성까지 반복 (munit-design-system.md §5-1)
   --logo-* 는 로고 전용 대비 보정값이라 --brand-* 와 다르다 (munit-logo-system.md §6) */

:root,
[data-theme='original'] {
  --brand-1: #D95845;
  --brand-1-strong: #993E31;
  --brand-1-hl: #E7978C;
  --brand-1-shade: #B24839;
  --brand-2: #E5B34C;
  --brand-2-strong: #725926;
  --brand-2-hl: #EFD090;
  --brand-2-shade: #BC933E;
  --brand-3: #7F9255;
  --brand-3-strong: #5A673C;
  --brand-3-hl: #B0BB96;
  --brand-3-shade: #687846;

  --base: #F5EDDF;
  --ink: #24211D;
  --line: #3C3730;
  --raised: #F9F4EC;
  --sunken: #E8E1D3;
  --tint: #F1D8C9;
  --muted: #5F5A53;
  --subtle: #BAB4A9;
  --hover: #8B3B2F;
  --press: #7D372C;

  --logo-1: #D95845;
  --logo-2: #C09640;
  --logo-3: #7F9255;
}

[data-theme='sunny'] {
  --brand-1: #E5B83F;
  --brand-1-strong: #725C1F;
  --brand-1-hl: #EFD388;
  --brand-1-shade: #BC9734;
  --brand-2: #E87545;
  --brand-2-strong: #A45331;
  --brand-2-hl: #F1A98C;
  --brand-2-shade: #BE6039;
  --brand-3: #5F784D;
  --brand-3-strong: #506541;
  --brand-3-hl: #9CAB91;
  --brand-3-shade: #4E623F;

  --base: #FFF2D2;
  --ink: #29251E;
  --line: #3E3729;
  --raised: #FFF7E4;
  --sunken: #F2E6C7;
  --tint: #FBEABD;
  --muted: #655E50;
  --subtle: #C3B9A0;
  --hover: #69551F;
  --press: #604F1F;

  --logo-1: #C09B35;
  --logo-2: #E87545;
  --logo-3: #5F784D;
}

[data-theme='celadon'] {
  --brand-1: #78A978;
  --brand-1-strong: #476447;
  --brand-1-hl: #ABCAAB;
  --brand-1-shade: #628B62;
  --brand-2: #A34C67;
  --brand-2-strong: #A34C67;
  --brand-2-hl: #C690A1;
  --brand-2-shade: #863E54;
  --brand-3: #D3A74A;
  --brand-3-strong: #7D632C;
  --brand-3-hl: #E4C88F;
  --brand-3-shade: #AD893D;

  --base: #EEF0DF;
  --ink: #29302A;
  --line: #37402F;
  --raised: #F5F6EC;
  --sunken: #E2E4D4;
  --tint: #DDE6D1;
  --muted: #60665D;
  --subtle: #B7BAAC;
  --hover: #435E44;
  --press: #405840;

  --logo-1: #78A978;
  --logo-2: #A34C67;
  --logo-3: #B18C3E;
}

[data-theme='sky'] {
  --brand-1: #69ADD0;
  --brand-1-strong: #3E677B;
  --brand-1-hl: #A2CCE2;
  --brand-1-shade: #568EAB;
  --brand-2: #D85B49;
  --brand-2-strong: #984034;
  --brand-2-hl: #E7998E;
  --brand-2-shade: #B14B3C;
  --brand-3: #D1A94A;
  --brand-3-strong: #7C642C;
  --brand-3-hl: #E2CA8F;
  --brand-3-shade: #AB8B3D;

  --base: #EEF0E8;
  --ink: #262827;
  --line: #2F3A3E;
  --raised: #F5F6F1;
  --sunken: #E2E4DC;
  --tint: #DBE7E5;
  --muted: #5E605D;
  --subtle: #B6B8B2;
  --hover: #3B5F71;
  --press: #385867;

  --logo-1: #5891AF;
  --logo-2: #D85B49;
  --logo-3: #B08E3E;
}

[data-theme='berry'] {
  --brand-1: #B94769;
  --brand-1-strong: #9B3C58;
  --brand-1-hl: #D48DA2;
  --brand-1-shade: #983A56;
  --brand-2: #C69BCA;
  --brand-2-strong: #755C78;
  --brand-2-hl: #DCC1DE;
  --brand-2-shade: #A27FA6;
  --brand-3: #7B9270;
  --brand-3-strong: #57674F;
  --brand-3-hl: #ADBBA6;
  --brand-3-shade: #65785C;

  --base: #F0E7D9;
  --ink: #292329;
  --line: #3B2C36;
  --raised: #F6F1E8;
  --sunken: #E4DBCE;
  --tint: #E8D1C9;
  --muted: #615A5A;
  --subtle: #B8B0A8;
  --hover: #8D3952;
  --press: #80364D;

  --logo-1: #B94769;
  --logo-2: #A682AA;
  --logo-3: #7B9270;
}
```

- [ ] **Step 9: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/styles/palette.test.ts
```

기대: 전부 PASS.

`berry`의 `--brand-1-shade`(`#983A56`)와 `--brand-1-strong`(`#9B3C58`)이 거의 같은 값이라는 점을 확인해 두자. 역할이 다르고(음영 vs 텍스트) 명도 불변식 테스트도 `>=`가 아닌 방향으로 걸려 있지 않으므로 통과한다. **실패하면 값을 고치지 말고 보고한다** — 스펙의 계산이 틀린 것이므로 스펙부터 수정해야 한다.

- [ ] **Step 10: 타입 검사**

```bash
cd frontend && npm run typecheck
```

기대: 에러 없음. `noUnusedLocals`가 켜져 있어 테스트의 미사용 import를 잡는다. `palette.test.ts`의 구조 분해에서 쓰지 않는 변수를 만들지 않도록 주의한다.

- [ ] **Step 11: 커밋**

```bash
cd .. && git add frontend/package.json frontend/package-lock.json frontend/vite.config.ts frontend/src/test frontend/src/styles/palette.css frontend/src/styles/palette.test.ts && git commit -m "test: Vitest 도입 및 5테마 팔레트 대비 회귀 테스트

palette.css 를 텍스트로 파싱해 WCAG 대비를 계산한다. 파생값을 color-mix 없이
리터럴로 둔 덕분에 브라우저 없이 검증할 수 있다.

- 5테마 × 25토큰 집합 일치 검사 — 한 테마에만 토큰이 빠지는 사고를 잡는다
- 본문·muted·brand-strong 의 AA(4.5:1), 경계의 3:1 검증
- 채워진 면 위 크림 글자 대비 검증 (스펙 §6-1 규칙 1)
- 명도 불변식 — hl > 원색 > shade, raised > base > sunken, press < hover

설치된 테스트 도구 버전은 package.json 참조.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

## Task 2: 역할 토큰 + 리셋 + 서체 배선

**Files:**
- Modify: `frontend/src/styles/global.css:1` (레거시 토큰 이관)
- Replace: `frontend/src/styles/tokens.css` (기존 `--color-*` 체계 → 새 역할 토큰)
- Create: `frontend/src/styles/reset.css`
- Create: `frontend/src/styles/fonts.css`
- Create: `frontend/src/styles/index.css`
- Test: `frontend/src/styles/tokens.test.ts`
- Modify: `frontend/index.html`
- Modify: `frontend/src/main.tsx:9`

**Interfaces:**
- Consumes: Task 1의 `contrast.ts`(`contrastRatio`, `readThemeBlocks`, `readRootBlock`, `readRootVarNames`), `palette.css`의 `--base`·`--raised`
- Produces:
  - `tokens.css` 역할 토큰 — `--surface`, `--surface-raised`, `--surface-sunken`, `--surface-tint`, `--scrim`, `--content`, `--content-muted`, `--content-on-fill`, `--content-link`, `--border`, `--border-strong`, `--border-subtle`, `--interactive`, `--interactive-hover`, `--interactive-press`, `--focus-ring`, `--data-expense`, `--data-income`, `--data-neutral`, `--chart-1`…`--chart-5`, `--danger`/`--warning`/`--success`/`--info` (+ 각 `-surface`)
  - 타이포·간격·반경·고도·모션·z·레이아웃 토큰 (스펙 §7)
  - 전역 클래스 `.visually-hidden`
  - `index.css` — 계획 ②③의 모든 컴포넌트가 이 파일을 진입점으로 삼는다

---

- [ ] **Step 1: 실패하는 토큰 테스트 작성**

`frontend/src/styles/tokens.test.ts`를 만든다.

```ts
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contrastRatio, readRootBlock, readRootVarNames, readThemeBlocks } from '@/test/contrast';

// Vite 는 `new URL('상대경로', import.meta.url)` 리터럴 패턴을 소스 변환 단계에서
// 정적 애셋 URL 로 치환한다. 테스트 파일도 같은 파이프라인을 타므로 그대로 쓰면
// dev 서버 오리진(http://localhost/...)으로 해석돼 fileURLToPath 가 던진다.
// import.meta.url 을 변수에 담아 그 패턴 매칭을 피한다
const testFileUrl = import.meta.url;
const TOKENS_PATH = fileURLToPath(new URL('./tokens.css', testFileUrl));
const PALETTE_PATH = fileURLToPath(new URL('./palette.css', testFileUrl));

const AA_TEXT = 4.5;

const tokensSource = readFileSync(TOKENS_PATH, 'utf8');
const tokens = readRootBlock(TOKENS_PATH);
const tokenNames = readRootVarNames(TOKENS_PATH);
const palette = readThemeBlocks(PALETTE_PATH);

/** 5테마의 배경 계열. 테마 무관 고정색은 이 전부에서 읽혀야 한다 */
const BACKGROUNDS = Object.entries(palette).flatMap(([theme, vars]) => [
  [`${theme}/base`, vars['--base']] as const,
  [`${theme}/raised`, vars['--raised']] as const,
]);

const REQUIRED_ROLE_TOKENS = [
  '--surface',
  '--surface-raised',
  '--surface-sunken',
  '--surface-tint',
  '--scrim',
  '--content',
  '--content-muted',
  '--content-on-fill',
  '--content-link',
  '--border',
  '--border-strong',
  '--border-subtle',
  '--interactive',
  '--interactive-hover',
  '--interactive-press',
  '--focus-ring',
  '--data-expense',
  '--data-income',
  '--data-neutral',
  '--chart-1',
  '--chart-2',
  '--chart-3',
  '--chart-4',
  '--chart-5',
  '--danger',
  '--danger-surface',
  '--warning',
  '--warning-surface',
  '--success',
  '--success-surface',
  '--info',
  '--info-surface',
  '--font-display',
  '--font-body',
  '--font-amount',
  '--text-pixel-sm',
  '--text-pixel-md',
  '--text-pixel-lg',
  '--text-body-xs',
  '--text-body-sm',
  '--text-body-md',
  '--text-body-lg',
  '--text-body-xl',
  '--leading-tight',
  '--leading-normal',
  '--weight-regular',
  '--weight-semibold',
  '--weight-bold',
  '--space-1',
  '--space-2',
  '--space-3',
  '--space-4',
  '--space-5',
  '--space-6',
  '--space-8',
  '--space-10',
  '--space-12',
  '--space-bevel',
  '--radius-none',
  '--radius-sm',
  '--radius-md',
  '--radius-lg',
  '--radius-pill',
  '--radius-appicon',
  '--bevel-width',
  '--shadow-hard-sm',
  '--shadow-hard-md',
  '--shadow-hard-lg',
  '--duration-fast',
  '--duration-normal',
  '--duration-slow',
  '--ease-step',
  '--ease-out',
  '--z-base',
  '--z-sticky',
  '--z-overlay',
  '--z-sheet',
  '--tabbar-height',
  '--content-max-width',
];

describe('tokens.css 구조', () => {
  it('필수 역할 토큰을 모두 선언한다', () => {
    const missing = REQUIRED_ROLE_TOKENS.filter((token) => !tokenNames.includes(token));
    expect(missing).toEqual([]);
  });
});

describe('tokens.css — 데이터 색은 5테마 전 배경에서 읽힌다', () => {
  const dataTokens = ['--data-expense', '--data-income', '--data-neutral'] as const;

  it.each(dataTokens)('%s', (token) => {
    for (const [label, background] of BACKGROUNDS) {
      const ratio = contrastRatio(tokens[token], background);
      expect(ratio, `${token} on ${label}`).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it('지출과 수입은 서로 다른 색이다', () => {
    expect(tokens['--data-expense']).not.toBe(tokens['--data-income']);
  });
});

describe('tokens.css — 차트 색은 5테마 전 배경에서 읽힌다', () => {
  const chartTokens = ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5'] as const;

  it.each(chartTokens)('%s', (token) => {
    for (const [label, background] of BACKGROUNDS) {
      const ratio = contrastRatio(tokens[token], background);
      expect(ratio, `${token} on ${label}`).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it('5색이 서로 중복되지 않는다', () => {
    const values = chartTokens.map((token) => tokens[token]);
    expect(new Set(values).size).toBe(values.length);
  });
});

describe('tokens.css — 상태 색', () => {
  const statusTokens = ['--danger', '--warning', '--success', '--info'] as const;

  it.each(statusTokens)('%s 가 5테마 전 배경에서 읽힌다', (token) => {
    for (const [label, background] of BACKGROUNDS) {
      const ratio = contrastRatio(tokens[token], background);
      expect(ratio, `${token} on ${label}`).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it.each(statusTokens)('%s 가 자신의 -surface 틴트 위에서 읽힌다', (token) => {
    const ratio = contrastRatio(tokens[token], tokens[`${token}-surface`]);
    expect(ratio, `${token} on ${token}-surface`).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(statusTokens)('%s-surface 는 배경처럼 밝다', (token) => {
    // 틴트가 실수로 진한 색으로 바뀌면 위 테스트만으로는 못 잡는다
    const ratio = contrastRatio(tokens[`${token}-surface`], '#FFFFFF');
    expect(ratio, `${token}-surface vs white`).toBeLessThan(2);
  });
});

function rawDeclaration(token: string): string {
  const match = tokensSource.match(new RegExp(`${token}\\s*:\\s*([^;]+);`));
  if (!match) {
    throw new Error(`${token} 선언을 찾지 못했다`);
  }
  return match[1].trim();
}

describe('tokens.css — 고도·타이포 형식', () => {
  // munit-logo-system.md 7절: 그라디언트·블러·외곽 글로우 금지
  it.each(['--shadow-hard-sm', '--shadow-hard-md', '--shadow-hard-lg'])(
    '%s 의 blur 가 0이다',
    (token) => {
      expect(rawDeclaration(token)).toMatch(/^-?\d+px\s+-?\d+px\s+0\s+var\(--border\)$/);
    },
  );

  it('픽셀 타이포 스케일은 정수 px 이다', () => {
    for (const token of ['--text-pixel-sm', '--text-pixel-md', '--text-pixel-lg']) {
      expect(rawDeclaration(token), token).toMatch(/^\d+px$/);
    }
  });

  it('본문 타이포 스케일은 rem 이다', () => {
    for (const token of [
      '--text-body-xs',
      '--text-body-sm',
      '--text-body-md',
      '--text-body-lg',
      '--text-body-xl',
    ]) {
      expect(rawDeclaration(token), token).toMatch(/rem$/);
    }
  });
});
```

- [ ] **Step 2: 테스트 실행해서 실패를 확인**

```bash
cd frontend && npm test -- src/styles/tokens.test.ts
```

기대: 실패. `tokens.css`는 이미 존재하지만 `--color-*` 체계라서 `readRootBlock`이 HEX를 못 찾고, `tokens['--data-expense']`가 `undefined`가 되어 `parseHex`가 던진다. 필수 역할 토큰 테스트도 전부 실패한다.

- [ ] **Step 3: 기존 tokens.css 의 레거시 토큰을 global.css 로 이관**

**이 단계를 건너뛰면 현재 5개 화면이 전부 깨진다.** `frontend/src/styles/tokens.css`는 이미 존재하고, `global.css`가 첫 줄에서 `@import './tokens.css'`로 이 파일의 `--color-*`를 받아 쓰고 있다. Step 4에서 같은 경로에 새 파일을 쓰면 그 정의가 사라진다.

`global.css`가 실제로 소비하는 레거시 토큰은 `--color-background`, `--color-border`, `--color-primary`, `--color-text`, `--font-sans`, `--font-mono` 6개다. 나머지(`--space-*`, `--radius-md`, `--tabbar-height`, `--content-max-width`)는 새 `tokens.css`가 **동일한 값으로** 다시 선언하므로 옮기지 않는다.

`global.css`의 첫 줄 `@import './tokens.css';`를 지우고, 그 자리에 아래를 넣는다.

```css
/* 계획 ③에서 이 블록과 함께 global.css 전체를 제거한다.
   과도기 동안만 기존 화면을 살려 두기 위한 것으로, 새 컴포넌트는 절대 참조하지 않는다 */
:root,
[data-theme='original'] {
  --color-primary: #d95845;
  --color-background: #f5eddf;
  --color-text: #24211d;
  --color-border: #3c3730;
}

[data-theme='sunny'] {
  --color-primary: #e5b83f;
  --color-background: #fff2d2;
  --color-text: #29251e;
  --color-border: #3c3730;
}

[data-theme='celadon'] {
  --color-primary: #78a978;
  --color-background: #eef0df;
  --color-text: #29302a;
  --color-border: #343b34;
}

[data-theme='sky'] {
  --color-primary: #69add0;
  --color-background: #eef0e8;
  --color-text: #262827;
  --color-border: #333533;
}

[data-theme='berry'] {
  --color-primary: #b94769;
  --color-background: #f0e7d9;
  --color-text: #292329;
  --color-border: #352d35;
}

:root {
  --font-sans: 'Pretendard', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  --font-mono: 'D2Coding', 'SFMono-Regular', Consolas, monospace;
}
```

값은 **현재 `tokens.css`에서 그대로 복사**한다. 위 HEX는 현재 파일의 값을 옮겨 적은 것이며, `celadon`·`sky`·`berry`의 `--color-border`가 팔레트의 `--line`과 다른 것은 오래된 값이 남아 있기 때문이다. **고치지 않는다** — 과도기 동안 기존 화면의 겉모습을 바꾸지 않는 것이 이 단계의 목적이고, 새 컴포넌트는 `--border`(즉 `--line`)를 쓴다.

`--color-secondary`·`--color-accent`는 어디에서도 참조되지 않으므로 옮기지 않는다.

이관 후 기존 화면이 그대로인지 확인한다.

```bash
cd frontend && npm run build
```

기대: 빌드 성공. 이 시점에 `tokens.css`는 아직 옛 내용이고 `global.css`가 자급자족하게 된 상태다.

- [ ] **Step 4: tokens.css 를 새 역할 토큰 레이어로 교체**

`frontend/src/styles/tokens.css`의 **내용을 전부 지우고** 아래로 바꾼다. 색 값은 스펙 §6, 나머지는 §7 그대로다.

```css
/* Layer 2 — 역할 토큰. 테마와 무관하게 고정한다.
   테마 의존값은 palette.css 의 변수를 가리키고, 테마 무관 고정색은 리터럴로 적는다.
   다크 팔레트를 넣을 때도 이 파일은 고치지 않는다 */

:root {
  /* 표면 */
  --surface: var(--base);
  --surface-raised: var(--raised);
  --surface-sunken: var(--sunken);
  --surface-tint: var(--tint);
  --scrim: rgb(0 0 0 / 55%);

  /* 내용 */
  --content: var(--ink);
  --content-muted: var(--muted);
  /* 채워진 면 위 글자는 전 테마 크림 고정. 원색 면에 올리면 AA 미달이라
     면 자체를 --interactive(-strong 단계)로 쓴다 */
  --content-on-fill: var(--base);
  --content-link: var(--brand-1-strong);

  /* 경계 */
  --border: var(--line);
  --border-strong: var(--ink);
  --border-subtle: var(--subtle);

  /* 상호작용 */
  --interactive: var(--brand-1-strong);
  --interactive-hover: var(--hover);
  --interactive-press: var(--press);
  --focus-ring: var(--brand-1-strong);

  /* 데이터 — 테마 무관 고정.
     테마를 바꿨더니 지출 색이 수입 색으로 보이는 사고를 구조로 막는다.
     두 색의 상호 대비는 1.14 뿐이라 색만으로는 구분되지 않는다.
     구분은 Amount·Badge 가 부호와 텍스트를 병기해서 만든다 */
  --data-expense: #A8402F;
  --data-income: #37624A;
  --data-neutral: #6B6257;

  /* 차트 5색 = 5테마의 대표색. 상호 대비는 1.0 이므로
     조각 스트로크와 라벨이 필수다 (스펙 §6-1 규칙 4) */
  --chart-1: #993E31;
  --chart-2: #725C1F;
  --chart-3: #476447;
  --chart-4: #3E677B;
  --chart-5: #9B3C58;

  /* 상태 — 테마 무관 고정. 에러가 테마에 따라 초록으로 보이면 안 된다.
     -surface 는 해당 색 8% 틴트. 12%면 그 위 글자가 4.41로 AA 미달이다 */
  --danger: #B02A22;
  --danger-surface: #EFDDD0;
  --warning: #7A5A16;
  --warning-surface: #EBE1CF;
  --success: #2F6B45;
  --success-surface: #E5E3D3;
  --info: #33607F;
  --info-surface: #E5E2D7;

  /* 타이포 */
  --font-display: 'MonaS10x12', ui-monospace, SFMono-Regular, monospace;
  --font-body: 'Pretendard', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  --font-amount: var(--font-display);

  /* 픽셀 서체는 설계 크기의 정수배에서만 선명해 px 정수로 고정한다 */
  --text-pixel-sm: 12px;
  --text-pixel-md: 24px;
  --text-pixel-lg: 36px;

  --text-body-xs: 0.75rem;
  --text-body-sm: 0.875rem;
  --text-body-md: 1rem;
  --text-body-lg: 1.125rem;
  --text-body-xl: 1.5rem;

  --leading-tight: 1.2;
  --leading-normal: 1.6;

  --weight-regular: 400;
  --weight-semibold: 600;
  --weight-bold: 700;

  /* 간격 — 4px 그리드 */
  --space-0: 0;
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-10: 2.5rem;
  --space-12: 3rem;
  /* 그리드 예외. 보더·섀도 오프셋과 정렬해야 하는 여백에만 쓴다 */
  --space-bevel: 2px;

  --radius-none: 0;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 999px;
  --radius-appicon: 25%;

  /* 고도 — 블러를 쓰지 않는다. 로고의 (+2,+2) 드롭섀도를 UI 전체 언어로 승격 */
  --bevel-width: 2px;
  --shadow-hard-sm: 2px 2px 0 var(--border);
  --shadow-hard-md: 4px 4px 0 var(--border);
  --shadow-hard-lg: 6px 6px 0 var(--border);

  --duration-fast: 80ms;
  --duration-normal: 160ms;
  --duration-slow: 240ms;
  --ease-step: steps(4, end);
  --ease-out: cubic-bezier(0.2, 0.8, 0.3, 1);

  --z-base: 0;
  --z-sticky: 10;
  --z-overlay: 100;
  --z-sheet: 110;

  /* 레이아웃 — global.css 에서 쓰던 값을 그대로 옮긴다 */
  --tabbar-height: 60px;
  --content-max-width: 720px;
}
```

- [ ] **Step 5: 테스트 실행해서 통과를 확인**

```bash
cd frontend && npm test -- src/styles/tokens.test.ts
```

기대: 전부 PASS.

- [ ] **Step 6: reset.css 작성**

`frontend/src/styles/reset.css`를 만든다. 내용은 현재 `global.css` 상단부를 토큰 이름만 바꿔 옮긴 것이다. 포커스 링 색이 `--color-primary`(원색) → `--focus-ring`(-strong 단계)로 교정되는 것이 유일한 동작 변경이다.

```css
*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body,
#root {
  height: 100%;
  margin: 0;
}

body {
  font-family: var(--font-body);
  font-size: var(--text-body-md);
  line-height: var(--leading-normal);
  background: var(--surface);
  color: var(--content);
  -webkit-font-smoothing: antialiased;
}

button {
  font: inherit;
  color: inherit;
  cursor: pointer;
}

:focus-visible {
  outline: var(--bevel-width) solid var(--focus-ring);
  outline-offset: var(--space-bevel);
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

`clip: rect(0 0 0 0)`을 `clip-path: inset(50%)`로 바꾼 이유: `clip`은 폐지된 속성이고, `clip-path`가 같은 효과를 내면서 일부 브라우저의 텍스트 선택·낭독 순서 문제를 덜 일으킨다.

`prefers-reduced-motion` 전역 차단을 여기 두는 이유: 컴포넌트마다 개별 대응하면 빠뜨리는 곳이 생긴다. 전역에서 먼저 막고, 개별 컴포넌트는 필요한 경우에만 추가 처리한다.

- [ ] **Step 7: fonts.css 작성**

`frontend/src/styles/fonts.css`를 만든다.

```css
/* MonaS 에 unicode-range 를 거는 이유: 한글이 픽셀 서체로 새는 것을 서체 레이어에서
   원천 차단한다. 호출부가 --font-display 를 한글에 잘못 적용해도 Pretendard 로 폴백된다.
   범위에는 브랜드 그래픽이 쓰는 −(U+2212) ₩(U+20A9) ●▲▼(U+25xx) ✦(U+2726) 이 포함된다.
   MonaS 는 OFL 의 Reserved Font Name 대상이라 서브셋하면 이름을 바꿔야 한다. 원본을 그대로 쓴다 */
@font-face {
  font-family: 'MonaS10x12';
  src: url('/fonts/MonaS10x12.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  /* swap 이면 비례폭 폴백 → 픽셀 등폭 전환에서 금액 레이아웃이 튄다.
     block 은 최대 3초 비표시 구간이 생기므로 Step 12 실측 후 확정한다 */
  font-display: block;
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20A9, U+2190-21FF,
    U+2200-22FF, U+2460-24FF, U+25A0-25FF, U+2600-26FF, U+2700-27BF;
}

@font-face {
  font-family: 'Pretendard';
  src: url('/fonts/Pretendard-Regular.subset.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'Pretendard';
  src: url('/fonts/Pretendard-SemiBold.subset.woff2') format('woff2');
  font-weight: 600;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'Pretendard';
  src: url('/fonts/Pretendard-Bold.subset.woff2') format('woff2');
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
```

- [ ] **Step 8: index.css 작성**

`frontend/src/styles/index.css`를 만든다. `@import` 순서가 의미를 갖는다 — `palette`가 `tokens`보다 먼저 와야 `var()` 참조가 해석된다.

```css
@import './fonts.css';
@import './palette.css';
@import './tokens.css';
@import './reset.css';
```

- [ ] **Step 9: Pretendard Regular preload 추가**

`frontend/index.html`의 `<head>`에 한 줄 넣는다. 본문 서체가 첫 페인트에 늦으면 화면 전체가 폴백으로 한 번 그려졌다 바뀐다.

```html
<link
  rel="preload"
  href="/fonts/Pretendard-Regular.subset.woff2"
  as="font"
  type="font/woff2"
  crossorigin
/>
```

MonaS는 preload하지 않는다. 라벨·금액에만 쓰여 첫 페인트의 임계 경로가 아니고, 167KB를 초기 로드에 밀어 넣을 이유가 없다.

- [ ] **Step 10: main.tsx 에 index.css 배선**

`frontend/src/main.tsx:9`의 import 한 줄을 두 줄로 바꾼다.

```ts
import '@/styles/index.css';
import '@/styles/global.css';
```

`global.css`를 **아직 지우지 않는다.** 기존 화면이 `--color-*` 토큰과 `.tabbar`·`.auth-page` 클래스에 의존하고 있어, 지우면 이 계획의 범위를 넘어 화면이 깨진다. 해체는 계획 ③에서 한다.

순서상 `global.css`가 뒤에 와서 `:focus-visible`을 다시 `--color-primary`로 덮는다. 과도기 동안은 기존 동작이 유지되고, 계획 ③에서 `global.css`가 사라지면 `reset.css`의 교정된 포커스 링이 적용된다. **이건 의도된 과도 상태다.**

- [ ] **Step 11: 전체 테스트·타입·빌드 확인**

```bash
cd frontend && npm test && npm run typecheck && npm run build
```

기대: 테스트 전부 PASS, 타입 에러 없음, 빌드 성공.

빌드 후 폰트가 산출물에 들어갔는지 확인한다. `public/`은 그대로 복사되므로 경로가 유지되어야 한다.

```bash
cd frontend && ls dist/fonts && ls dist/fonts/LICENSE
```

기대: `woff2` 4개와 `LICENSE/` 6개 파일. **`LICENSE/`가 없으면 멈추고 보고한다** — OFL 위반 상태로 배포될 수 있다.

- [ ] **Step 12: 브라우저 실측 — 서체 확인 (스펙 §12-3, R2 해소)**

`.claude/launch.json`에 정의된 dev 서버를 Browser pane으로 띄우고 확인한다. `mcp__Claude_Browser__preview_start`를 쓴다. Bash로 서버를 돌리지 않는다.

확인 항목:

1. **본문이 Pretendard로 렌더되는지** — Network에서 `Pretendard-Regular.subset.woff2`가 200으로 로드되는지 확인
2. **MonaS 글리프가 실제로 있는지** — 콘솔에서 아래를 실행해 각 문자의 렌더 폭을 재고, 두부(tofu) 판정을 한다

```js
(() => {
  const chars = ['0','9','A','Z','[',']','_','+','−','₩','●','▲','▼','▪','▫','✦'];
  const c = document.createElement('canvas').getContext('2d');
  const measure = (font) => chars.map((ch) => { c.font = font; return c.measureText(ch).width; });
  const mona = measure('12px MonaS10x12');
  const fallback = measure('12px monospace');
  return chars.map((ch, i) => ({ ch, mona: mona[i], fallback: fallback[i], same: mona[i] === fallback[i] }));
})()
```

`same: true`가 나오는 문자는 MonaS에 글리프가 없어 폴백으로 떨어졌을 가능성이 있다. 등폭 서체끼리 폭이 우연히 같을 수도 있으니, 해당 문자는 화면에 크게 띄워 눈으로 두부 여부를 확인한다.

3. **12 / 24 / 36px에서 픽셀이 선명한지** — 세 크기로 `₩82,400`을 렌더해 스크린샷을 찍고 확대해 확인한다. 흐려지면 그 크기는 MonaS의 설계 크기 정수배가 아니므로 `--text-pixel-*` 값을 조정한다
4. **`font-display: block`과 `swap` 비교** — 네트워크를 Slow 3G로 조절해 두 값에서 각각 새로고침하고, 금액 영역의 레이아웃 흔들림과 비표시 구간 길이를 비교한다

- [ ] **Step 13: 실측 결과를 스펙에 반영**

Step 12의 결과로 아래를 갱신한다.

- `--text-pixel-sm/md/lg` 값이 바뀌면 `tokens.css`와 스펙 §7-1 표를 함께 고친다
- `font-display`를 `swap`으로 바꾸면 `fonts.css`와 스펙 §4-2를 함께 고친다
- `unicode-range`에서 글리프가 없는 것이 확인된 범위는 제거한다. 그대로 두면 해당 문자가 두부로 렌더된다
- `docs/munit-design-system.md` §13의 R2 행을 실측 결과로 갱신한다. 문제가 없으면 해소 처리하고, 남은 문제가 있으면 내용을 구체화한다

값이 바뀌었으면 `npm test`를 다시 돌려 픽셀 스케일 형식 테스트(`/^\d+px$/`)가 여전히 통과하는지 확인한다.

- [ ] **Step 14: 커밋**

```bash
cd .. && git add frontend/src/styles frontend/index.html frontend/src/main.tsx docs/munit-design-system.md && git commit -m "feat: 디자인 시스템 토큰 레이어 구축

palette.css(테마별 원시값) → tokens.css(역할 토큰) 2계층과 reset·fonts·index
레이어를 추가했다. 기존 global.css 와 토큰 이름이 겹치지 않아 현재 화면은
그대로 동작한다. global.css 해체는 계획 3에서 한다.

- 역할 토큰 80종 + 데이터·차트·상태 색 대비 회귀 테스트
- 고도는 하드 섀도만 — 테스트가 box-shadow 의 blur 가 0인지 검사한다
- 픽셀/본문 타이포 스케일 단위(px/rem)를 테스트로 고정
- MonaS 에 unicode-range 를 걸어 한글이 픽셀 서체로 새는 것을 차단
- reduced-motion 전역 차단을 reset 에 배치
- Pretendard Regular preload, MonaS 는 preload 하지 않음

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
```

---

## 계획 ①의 완료 조건

- `npm test` 전부 통과 — 팔레트·토큰 대비 회귀 테스트가 스펙 §5·§6의 보증을 코드로 고정
- `npm run typecheck`·`npm run build` 통과
- `dist/fonts/`에 woff2 4개와 `LICENSE/` 6개가 들어감
- 브라우저에서 Pretendard·MonaS가 실제로 로드되고, MonaS 글리프 두부가 없음
- 기존 5개 화면이 이전과 동일하게 동작 (회귀 없음)
- 스펙 §13의 R2가 실측 결과로 갱신됨

## 다음 계획

**계획 ② 프리미티브** — `docs/plan-munit-design-system-2-primitives-*.md`
Amount·AmountInput → Button·IconButton·Fab → Labelled 타입 + 폼 7종 → Chip·SegmentedControl·Tabs → Card·Badge·ListItem → Overlay·BottomSheet·Modal → Skeleton·EmptyState·ErrorRetry → 브랜드 그래픽 + graphics.css → ChartTheme

계획 ①이 끝난 뒤에 쓴다. 컴포넌트 CSS가 참조할 토큰 이름이 Step 12~13의 실측으로 바뀔 수 있어, 확정 전에 계획을 쓰면 태스크마다 값이 어긋난다.

**계획 ③ 쇼케이스·마이그레이션** — `/styleguide` 라우트(DEV 가드 + lazy), `global.css` 해체, 기존 5개 화면의 손으로 쓴 로딩·에러·빈 마크업 교체, 스펙 §12 전체 검증.

마이그레이션에서 걸릴 지점을 미리 적어 둔다: `BottomTabBar`가 `NavLink className`을 문자열로 주고 있어 react-router가 `active` 클래스를 덧붙인다. CSS Modules로 옮기면 모듈이 `.active`를 해싱하는데 DOM에 붙는 클래스는 해싱되지 않아 선택자가 어긋난다. `className={({ isActive }) => ...}` 함수 형태로 바꿔 `styles.active`를 직접 합쳐야 한다.
