import { memo, useMemo } from 'react';
import { buildPixelGrid } from './pixelGrid';

/**
 * 실링왁스 — 이달 최다 지출일 표기 (기록 설계서 §5-4).
 * 녹은 밀랍 덩어리 + 흘러내린 줄기 + 음각 `!`. 마스코트와 같은 베벨 규칙(P: 위 하이라이트·
 * 아래 음영)을 쓰되 `--seal-*` 토큰을 참조한다. 한 달에 한 곳만 찍는 장식이라 aria-hidden —
 * 의미는 달력 칸의 aria-label(§12)이 "이달 최다 지출일"로 전달한다.
 */
const SEAL_ROWS: readonly string[] = [
  '.....PPPP.....',
  '...PPPPPPPP...',
  '..PPPPPPPPPPP.',
  '.PPPPPPPPPPPPP',
  'PPPPPPEEPPPPPP',
  'PPPPPPEEPPPPPP',
  'PPPPPPEEPPPPPP',
  'PPPPPPEEPPPPP.',
  'PPPPPPPPPPPPP.',
  'PPPPPPEEPPPPP.',
  '.PPPPPPPPPPPP.',
  '.PPPPPPPPPPP..',
  '..PPPPPPPPP...',
  '...PP...PP....',
  '...PP....P....',
  '....P.........',
];

export interface SealMarkProps {
  /** 정수 배율만 (PixelSprite 와 같은 제약) */
  scale?: 1 | 2 | 3 | 4 | 5 | 6 | 8;
  className?: string;
}

export const SealMark = memo(function SealMark({ scale = 1, className }: SealMarkProps) {
  const { runs, W, H } = useMemo(() => buildPixelGrid(SEAL_ROWS, 1, true, 'seal'), []);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W * scale}
      height={H * scale}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {runs.map((r) => (
        <rect key={`${r.x}:${r.y}`} x={r.x} y={r.y} width={r.w} height={1} style={{ fill: r.fill }} />
      ))}
    </svg>
  );
});
