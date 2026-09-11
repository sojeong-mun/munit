import { forwardRef, memo, useMemo, type ComponentPropsWithoutRef } from 'react';
import type { BrandSlot } from './mascots';

export interface PixelSpriteProps extends Omit<ComponentPropsWithoutRef<'svg'>, 'children'> {
  /** 채움 영역 행. 코드 정의는 mascots.ts 참조 */
  rows: readonly string[];
  /** A(끝) 코드가 따라갈 브랜드 슬롯 */
  tip?: BrandSlot;
  /** 정수 배율만. 픽셀 선명도를 위해 소수 배율을 받지 않는다 */
  scale?: 1 | 2 | 3 | 4 | 5 | 6 | 8;
  /** 드롭섀도 (1,1). 16px 이하 사용처에서는 끈다 */
  shadow?: boolean;
}

type Run = { x: number; y: number; w: number; fill: string };

const LINE = 'var(--mascot-line)';
const NON_SOLID = new Set(['.', 'O', 'D', 'S']);
const BEVELED = new Set(['P', 'A']);

function tone(slot: BrandSlot, edge: 'top' | 'bottom' | null) {
  const suffix = edge === 'top' ? '-hl' : edge === 'bottom' ? '-shade' : '';
  return `var(--mascot-${slot}${suffix})`;
}

/** 아웃라인(4방향) → 드롭섀도 → 베벨(상단 1유닛 hl, 하단 1유닛 shade) 순으로 계산해 가로 런으로 병합 */
function build(rows: readonly string[], tip: BrandSlot, shadow: boolean) {
  const h0 = rows.length;
  const w0 = Math.max(...rows.map((r) => r.length));
  const s = shadow ? 1 : 0;
  const W = w0 + 2 + s;
  const H = h0 + 2 + s;
  const g: string[][] = Array.from({ length: H }, () => Array<string>(W).fill('.'));
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') g[y + 1][x + 1] = c; }));
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? '.' : g[y][x]);

  const edge: [number, number][] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] !== '.') continue;
    if ([at(x, y - 1), at(x + 1, y), at(x, y + 1), at(x - 1, y)].some((c) => c !== '.' && c !== 'S')) edge.push([x, y]);
  }
  edge.forEach(([x, y]) => { g[y][x] = 'O'; });

  if (s) {
    const occ: [number, number][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] !== '.') occ.push([x, y]);
    occ.forEach(([x, y]) => { if (at(x + s, y + s) === '.') g[y + s][x + s] = 'D'; });
  }

  const solid = (c: string) => !NON_SOLID.has(c);
  const fillAt = (x: number, y: number): string | null => {
    const c = g[y][x];
    switch (c) {
      case '.': return null;
      case 'F': return 'var(--mascot-face)';
      case 'B': return 'var(--mascot-blush)';
      case 'Q': return tone(1, 'bottom');
      case 'O': case 'D': case 'S': case 'E': case 'M': return LINE;
    }
    if (!BEVELED.has(c)) return LINE;
    const top = !solid(at(x, y - 1));
    const bottom = !solid(at(x, y + 1));
    const slot: BrandSlot = c === 'A' ? tip : 1;
    return tone(slot, top && !bottom ? 'top' : bottom && !top ? 'bottom' : null);
  };

  const runs: Run[] = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const fill = fillAt(x, y);
      if (!fill) { x++; continue; }
      let x2 = x + 1;
      while (x2 < W && fillAt(x2, y) === fill) x2++;
      runs.push({ x, y, w: x2 - x, fill });
      x = x2;
    }
  }
  return { runs, W, H };
}

/**
 * 색은 전부 --mascot-* 역할 토큰 참조라 테마 전환은 CSS만으로 반영된다(재렌더 불필요).
 * 기본은 장식 그래픽(aria-hidden). 의미가 필요한 곳은 호출부에서 role/aria-label로 덮어쓴다.
 */
export const PixelSprite = memo(
  forwardRef<SVGSVGElement, PixelSpriteProps>(function PixelSprite(
    { rows, tip = 1, scale = 4, shadow = true, ...rest },
    ref,
  ) {
    const { runs, W, H } = useMemo(() => build(rows, tip, shadow), [rows, tip, shadow]);
    return (
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        width={W * scale}
        height={H * scale}
        shapeRendering="crispEdges"
        aria-hidden="true"
        focusable="false"
        {...rest}
      >
        {runs.map((r) => (
          <rect key={`${r.x}:${r.y}`} x={r.x} y={r.y} width={r.w} height={1} style={{ fill: r.fill }} />
        ))}
      </svg>
    );
  }),
);
