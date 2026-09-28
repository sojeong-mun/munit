import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastRatio, readRootBlock, readRootVarNames, readThemeBlocks } from '@/test/contrast';

// Vite 는 `new URL('상대경로', import.meta.url)` 리터럴 패턴을 소스 변환 단계에서
// 정적 애셋 URL 로 치환한다. 테스트 파일도 같은 파이프라인을 타므로 그대로 쓰면
// dev 서버 오리진(http://localhost/...)으로 해석돼 fileURLToPath 가 던진다.
// import.meta.url 을 변수에 담아 그 패턴 매칭을 피한다
const testFileUrl = import.meta.url;
const TOKENS_PATH = fileURLToPath(new URL('./tokens.css', testFileUrl));
const PALETTE_PATH = fileURLToPath(new URL('./palette.css', testFileUrl));
const RESET_PATH = fileURLToPath(new URL('./reset.css', testFileUrl));
const FONTS_CSS_PATH = fileURLToPath(new URL('./fonts.css', testFileUrl));
const STYLES_DIR = dirname(TOKENS_PATH);
const FONT_LICENSE_DIR = join(STYLES_DIR, '../../public/fonts/LICENSE');

const AA_TEXT = 4.5;

const tokensSource = readFileSync(TOKENS_PATH, 'utf8');
const tokens = readRootBlock(TOKENS_PATH);
const tokenNames = readRootVarNames(TOKENS_PATH);
const palette = readThemeBlocks(PALETTE_PATH);

/** 5테마 × 4표면. 테마 무관 고정색은 이 전부에서 읽혀야 한다 */
const BACKGROUNDS = Object.entries(palette).flatMap(([theme, vars]) => [
  [`${theme}/base`, vars['--base']] as const,
  [`${theme}/raised`, vars['--raised']] as const,
  [`${theme}/sunken`, vars['--sunken']] as const,
  [`${theme}/tint`, vars['--tint']] as const,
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
  '--mascot-1',
  '--mascot-1-hl',
  '--mascot-1-shade',
  '--mascot-2',
  '--mascot-2-hl',
  '--mascot-2-shade',
  '--mascot-3',
  '--mascot-3-hl',
  '--mascot-3-shade',
  '--mascot-face',
  '--mascot-line',
  '--mascot-blush',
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
  '--content-max-width',
  '--fab-size',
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

  // 분류 타일(A1 §4-12)은 차트 색을 면으로 깔고 그 위에 --content-on-fill 글자를 얹는다.
  // 면 위 글자라 색을 바꾸면 이 보장이 깨진다 — 타일 구현이 이 테스트에 기대고 있다
  it.each(chartTokens)('%s 면 위에서 --content-on-fill 글자가 읽힌다', (token) => {
    for (const [theme, vars] of Object.entries(palette)) {
      const ratio = contrastRatio(tokens[token], vars['--base']);
      expect(ratio, `${token} 위 ${theme}/base 글자`).toBeGreaterThanOrEqual(AA_TEXT);
    }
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

describe('tokens.css — var() 참조 무결성', () => {
  it('tokens.css 의 모든 var() 참조가 실제로 선언돼 있다', () => {
    const referenced = [...tokensSource.matchAll(/var\(\s*(--[a-z0-9-]+)\s*[,)]/g)].map((m) => m[1]);
    const declared = new Set([...Object.keys(palette.original), ...tokenNames]);
    const dangling = [...new Set(referenced)].filter((name) => !declared.has(name));
    expect(dangling).toEqual([]);
  });

  it('폴백 인수가 있는 var() 참조도 찾는다', () => {
    // 정규식은 var(--x, y)도 잡아 토큰 누락을 방지한다.
    const sample = 'a: var(--known); b: var(--unknown-token, 1rem);';
    const names = [...sample.matchAll(/var\(\s*(--[a-z0-9-]+)\s*[,)]/g)].map((m) => m[1]);
    expect(names).toEqual(['--known', '--unknown-token']);
  });
});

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

describe('Global Constraint 점검', () => {
  it('styles/ 아래 모든 CSS 에 color-mix() 가 없다', () => {
    const cssFiles = readdirSync(STYLES_DIR).filter((name) => name.endsWith('.css'));
    for (const file of cssFiles) {
      const source = readFileSync(join(STYLES_DIR, file), 'utf8');
      expect(source, file).not.toContain('color-mix(');
    }
  });

  it('reset.css 에 prefers-reduced-motion 블록이 있다', () => {
    const source = readFileSync(RESET_PATH, 'utf8');
    expect(source).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  });

  it('폰트 라이선스 전문 6개가 모두 존재한다', () => {
    const required = [
      'mona.txt',
      'ark-pixel.txt',
      'k8x12.txt',
      'mplus.txt',
      'noto-emoji.txt',
      'pretendard.txt',
    ];
    for (const file of required) {
      expect(existsSync(join(FONT_LICENSE_DIR, file)), file).toBe(true);
    }
  });

  it('fonts.css 의 unicode-range 가 원화·마이너스·픽셀 장식 문자 범위를 포함한다', () => {
    const source = readFileSync(FONTS_CSS_PATH, 'utf8');
    expect(source).toContain('U+20A9');
    expect(source).toContain('U+2200-22FF');
    expect(source).toContain('U+2700-27BF');
  });
});
