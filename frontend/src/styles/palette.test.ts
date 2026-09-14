import { describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { contrastRatio, relativeLuminance, readThemeBlocks } from '@/test/contrast';

// Vite가 `new URL('...', import.meta.url)` 리터럴 패턴을 정적 애셋 URL로 치환하므로
// import.meta.url을 변수에 담아 그 패턴 매칭을 피한다 (그렇지 않으면 dev 서버 오리진으로 잘못 해석된다)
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
  '--logo-1-hl',
  '--logo-1-shade',
  '--logo-2',
  '--logo-2-hl',
  '--logo-2-shade',
  '--logo-3',
  '--logo-3-hl',
  '--logo-3-shade',
  '--logo-border',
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
