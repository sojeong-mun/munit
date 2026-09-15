import { memo, useMemo } from 'react';
import { categoryIconRows } from './categoryIcons';

interface Run {
  x: number;
  y: number;
  w: number;
}

function buildRuns(rows: readonly string[]): { runs: Run[]; w: number; h: number } {
  const w = rows[0]?.length ?? 0;
  const h = rows.length;
  const runs: Run[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < w) {
      if (row[x] !== 'X') {
        x++;
        continue;
      }
      let x2 = x + 1;
      while (x2 < w && row[x2] === 'X') x2++;
      runs.push({ x, y, w: x2 - x });
      x = x2;
    }
  });
  return { runs, w, h };
}

export interface CategoryPixelIconProps {
  /** 카테고리의 icon 필드(lucide 키). null 이면 자리표시 아이콘 */
  icon: string | null | undefined;
  className?: string;
}

/**
 * 영수증·주간 목록의 카테고리 아이콘. 12×12 픽셀 아트를 `currentColor` 단색으로 찍는다 —
 * 이모지를 쓰지 않는다(디자인 프롬프트 "아이콘 방향"). 장식이라 aria-hidden, 의미는
 * 옆의 카테고리명 텍스트가 전달한다.
 */
export const CategoryPixelIcon = memo(function CategoryPixelIcon({
  icon,
  className,
}: CategoryPixelIconProps) {
  const rows = categoryIconRows(icon);
  const { runs, w, h } = useMemo(() => buildRuns(rows), [rows]);

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {runs.map((r) => (
        <rect key={`${r.x}:${r.y}`} x={r.x} y={r.y} width={r.w} height={1} />
      ))}
    </svg>
  );
});
