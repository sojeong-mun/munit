import type { BrandSlot } from './mascots';

export interface PixelRun {
  x: number;
  y: number;
  w: number;
  fill: string;
}

export interface PixelGrid {
  runs: PixelRun[];
  W: number;
  H: number;
}

const NON_SOLID = new Set(['.', 'O', 'D', 'S']);
const BEVELED = new Set(['P', 'A']);

function tone(tokenPrefix: string, slot: BrandSlot, edge: 'top' | 'bottom' | null): string {
  const suffix = edge === 'top' ? '-hl' : edge === 'bottom' ? '-shade' : '';
  return `var(--${tokenPrefix}-${slot}${suffix})`;
}

/**
 * 아웃라인(4방향) → 드롭섀도 → 베벨(상단 1유닛 hl, 하단 1유닛 shade) 순으로 계산해 가로 런으로
 * 병합한다. `PixelSprite`(마스코트·로고)와 `SealMark`(실링왁스)가 같은 그리드 알고리즘을 쓰되
 * 색 토큰 접두사만 다르다 — `--mascot-*` 대 `--seal-*`(디자인 프롬프트 §마스코트/§SEAL).
 */
export function buildPixelGrid(
  rows: readonly string[],
  tip: BrandSlot,
  shadow: boolean,
  tokenPrefix: string = 'mascot',
): PixelGrid {
  const line = `var(--${tokenPrefix}-line)`;
  const h0 = rows.length;
  const w0 = Math.max(...rows.map((r) => r.length));
  const s = shadow ? 1 : 0;
  const W = w0 + 2 + s;
  const H = h0 + 2 + s;
  const g: string[][] = Array.from({ length: H }, () => Array<string>(W).fill('.'));
  rows.forEach((r, y) =>
    [...r].forEach((c, x) => {
      if (c !== '.') g[y + 1][x + 1] = c;
    }),
  );
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? '.' : g[y][x]);

  const edge: [number, number][] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (g[y][x] !== '.') continue;
      if ([at(x, y - 1), at(x + 1, y), at(x, y + 1), at(x - 1, y)].some((c) => c !== '.' && c !== 'S')) {
        edge.push([x, y]);
      }
    }
  }
  edge.forEach(([x, y]) => {
    g[y][x] = 'O';
  });

  if (s) {
    const occ: [number, number][] = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) if (g[y][x] !== '.') occ.push([x, y]);
    }
    occ.forEach(([x, y]) => {
      if (at(x + s, y + s) === '.') g[y + s][x + s] = 'D';
    });
  }

  const solid = (c: string) => !NON_SOLID.has(c);
  const fillAt = (x: number, y: number): string | null => {
    const c = g[y][x];
    switch (c) {
      case '.':
        return null;
      case 'F':
        return `var(--${tokenPrefix}-face)`;
      case 'B':
        return `var(--${tokenPrefix}-blush)`;
      case 'Q':
        return tone(tokenPrefix, 1, 'bottom');
      case 'O':
      case 'D':
      case 'S':
      case 'E':
      case 'M':
        return line;
    }
    if (!BEVELED.has(c)) return line;
    const top = !solid(at(x, y - 1));
    const bottom = !solid(at(x, y + 1));
    const slot: BrandSlot = c === 'A' ? tip : 1;
    return tone(tokenPrefix, slot, top && !bottom ? 'top' : bottom && !top ? 'bottom' : null);
  };

  const runs: PixelRun[] = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const fill = fillAt(x, y);
      if (!fill) {
        x++;
        continue;
      }
      let x2 = x + 1;
      while (x2 < W && fillAt(x2, y) === fill) x2++;
      runs.push({ x, y, w: x2 - x, fill });
      x = x2;
    }
  }
  return { runs, W, H };
}
