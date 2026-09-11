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

/** `[data-theme='x'] { ... }` 블록들을 { 테마: { 토큰: HEX } } 로 읽는다
 *  중첩 at-rule 안의 블록은 파싱하지 못한다. 다크 팔레트를 @media 로 넣을 때
 *  중괄호 균형 파싱으로 바꿔야 한다 */
export function readThemeBlocks(cssPath: string): Record<string, Record<string, string>> {
  const css = readFileSync(cssPath, 'utf8');
  const blocks: Record<string, Record<string, string>> = {};
  for (const [, theme, body] of css.matchAll(/\[data-theme='([a-z]+)'\][^{]*\{([^}]*)\}/g)) {
    if (theme in blocks) {
      throw new Error(`[data-theme='${theme}'] 블록이 중복 선언됐다. 파서가 조용히 덮어써 잘못된 값을 검증하게 된다`);
    }
    blocks[theme] = collectHexVars(body);
  }
  return blocks;
}

/** `:root { ... }` 블록의 리터럴 HEX 선언만 읽는다. var() 참조는 무시된다
 *  중첩 at-rule 안의 블록은 파싱하지 못한다. 다크 팔레트를 @media 로 넣을 때
 *  중괄호 균형 파싱으로 바꿔야 한다 */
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
