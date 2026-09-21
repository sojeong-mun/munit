import { memo, useMemo } from 'react';
import type { TransactionType } from './api';
import { categoryIconRows, resolveCategoryIconKey } from './categoryIconMaps';

const N = 16;
const BEVELED = new Set(['1', '2', '3']);

/* 5테마 팔레트가 아직 안 붙었을 때(SSR·테스트)를 위한 original 테마 폴백 */
const FALLBACK: Record<string, string> = {
  '--icon-1': '#D95845',
  '--icon-1-hl': '#E7978C',
  '--icon-1-shade': '#B24839',
  '--icon-2': '#E5B34C',
  '--icon-2-hl': '#EFD090',
  '--icon-2-shade': '#BC933E',
  '--icon-3': '#7F9255',
  '--icon-3-hl': '#B0BB96',
  '--icon-3-shade': '#687846',
  '--icon-face': '#F9F4EC',
  '--icon-line': '#3C3730',
};

const DRAW_ORDER = [
  '--icon-line',
  '--icon-face',
  '--icon-1-hl',
  '--icon-1',
  '--icon-1-shade',
  '--icon-2-hl',
  '--icon-2',
  '--icon-2-shade',
  '--icon-3-hl',
  '--icon-3',
  '--icon-3-shade',
];

interface Run {
  token: string;
  x: number;
  y: number;
  w: number;
}

/** 픽셀맵 → (y,x) 셀별 색 토큰. 아웃라인 1유닛을 자동으로 채우고, 세로 런 기준으로 베벨(하이라이트/그림자)을 매긴다. */
function resolveCells(rows: readonly string[]): Map<string, string> {
  const cellToken = new Map<string, string>();

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (rows[y][x] !== '.') continue;
      const neighbors: Array<[number, number]> = [
        [y - 1, x],
        [y + 1, x],
        [y, x - 1],
        [y, x + 1],
      ];
      for (const [ny, nx] of neighbors) {
        if (ny >= 0 && ny < N && nx >= 0 && nx < N && rows[ny][nx] !== '.') {
          cellToken.set(`${y},${x}`, '--icon-line');
          break;
        }
      }
    }
  }

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const c = rows[y][x];
      if (c === '.') continue;
      if (c === 'L') cellToken.set(`${y},${x}`, '--icon-line');
      else if (c === 'F') cellToken.set(`${y},${x}`, '--icon-face');
      else cellToken.set(`${y},${x}`, `--icon-${c}`);
    }
  }

  for (let x = 0; x < N; x++) {
    let y = 0;
    while (y < N) {
      const c = rows[y][x];
      if (!BEVELED.has(c)) {
        y++;
        continue;
      }
      let y2 = y;
      while (y2 + 1 < N && rows[y2 + 1][x] === c) y2++;
      const run = y2 - y + 1;
      if (run >= 3) {
        cellToken.set(`${y},${x}`, `--icon-${c}-hl`);
        cellToken.set(`${y2},${x}`, `--icon-${c}-shade`);
      } else if (run === 2) {
        cellToken.set(`${y},${x}`, `--icon-${c}-hl`);
      }
      y = y2 + 1;
    }
  }

  return cellToken;
}

function buildRuns(cellToken: Map<string, string>): Run[] {
  const out: Run[] = [];
  for (let y = 0; y < N; y++) {
    let x = 0;
    while (x < N) {
      const token = cellToken.get(`${y},${x}`);
      if (token === undefined) {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < N && cellToken.get(`${y},${x + w}`) === token) w++;
      out.push({ token, x, y, w });
      x += w;
    }
  }
  return out;
}

export interface CategoryIconProps {
  /** 카테고리의 icon 필드(lucide 키). null 이면 유형별 "기타" 아이콘 */
  icon: string | null | undefined;
  type: TransactionType;
  className?: string;
}

/**
 * 카테고리 아이콘 — 16×16 다색 도트 아트를 `--icon-*` 역할 토큰으로 찍는다.
 * 토큰이 테마마다 바뀌므로(tokens.css) 테마 전환이 CSS 만으로 반영된다.
 * 장식이라 aria-hidden, 의미는 옆의 카테고리명 텍스트가 전달한다.
 */
export const CategoryIcon = memo(function CategoryIcon({ icon, type, className }: CategoryIconProps) {
  const key = resolveCategoryIconKey(icon, type);
  const rows = categoryIconRows(key);
  const groups = useMemo(() => {
    const runs = buildRuns(resolveCells(rows));
    return DRAW_ORDER.map((token) => runs.filter((r) => r.token === token)).filter(
      (items) => items.length > 0,
    );
  }, [rows]);

  return (
    <svg
      viewBox={`0 0 ${N} ${N}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {groups.map((items) => (
        <g key={items[0].token} fill={`var(${items[0].token}, ${FALLBACK[items[0].token]})`}>
          {items.map((r) => (
            <rect key={`${r.x}:${r.y}`} x={r.x} y={r.y} width={r.w} height={1} />
          ))}
        </g>
      ))}
    </svg>
  );
});
