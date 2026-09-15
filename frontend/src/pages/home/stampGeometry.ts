import type { PixelGrid, PixelRun } from '@/components/brand/pixelGrid';

/**
 * 우표(STAMP) 픽셀 그리드 — 기록 설계서 §5-2, 디자인 프롬프트 "STAMP" 절의 수치를 그대로
 * 옮긴다. 순서는 바깥부터: 1유닛 아웃라인 → 톱니 가장자리로 파낸 종이 → 안쪽 그림(마스코트/
 * 사진, 중첩 SVG) → 액면가 칸(테두리 없음, 사진 없는 날만 점선으로 그림과 구분).
 *
 * 그림을 2배 그리드로 옮겨(ART_SCALE) 캔버스 유닛 수를 두 배로 만든다 — 톱니·아웃라인은
 * 1유닛이 최소라 두께를 직접 줄일 수 없고, 유닛이 절반이 되면 두께도 절반이 된다.
 */
const ART_SCALE = 2;
const STAMP_VALUE_H_WIDE = 10;
const STAMP_VALUE_H_NARROW = 27;
const OFF = 1;

export interface StampGeometry {
  /** CSS `aspect-ratio` 값 */
  ratio: string;
  width: number;
  height: number;
  outlineRuns: PixelRun[];
  paperRuns: PixelRun[];
  /** 사진이 없는 날만: 그림과 액면가 칸 사이를 끊는 점선 */
  dashRuns: PixelRun[];
  art: {
    x: number;
    y: number;
    w: number;
    h: number;
    viewBox: string;
    runs: PixelRun[];
  };
  /** 액면가 칸 안쪽(테두리 제외)을 우표 전체에 대한 퍼센트로 넘긴다 — 우표가 커지고 줄어도 따라간다 */
  valueBoxStyle: { left: string; width: string; top: string; height: string };
}

function scaleRuns(art: PixelGrid, k: number): PixelGrid {
  const runs: PixelRun[] = [];
  art.runs.forEach((r) => {
    for (let dy = 0; dy < k; dy++) runs.push({ x: r.x * k, y: r.y * k + dy, w: r.w * k, fill: r.fill });
  });
  return { runs, W: art.W * k, H: art.H * k };
}

function paperRowRuns(paper: boolean[][], PW: number, PH: number, fill: string): PixelRun[] {
  const runs: PixelRun[] = [];
  for (let y = 0; y < PH; y++) {
    let x = 0;
    while (x < PW) {
      if (!paper[y][x]) {
        x++;
        continue;
      }
      let x2 = x + 1;
      while (x2 < PW && paper[y][x2]) x2++;
      runs.push({ x: x + OFF, y: y + OFF, w: x2 - x, fill });
      x = x2;
    }
  }
  return runs;
}

function mergeXRuns(cells: { x: number; y: number }[], fill: string): PixelRun[] {
  const byRow = new Map<number, number[]>();
  cells.forEach((c) => {
    const arr = byRow.get(c.y) ?? [];
    arr.push(c.x);
    byRow.set(c.y, arr);
  });
  const runs: PixelRun[] = [];
  byRow.forEach((xsUnsorted, y) => {
    const xs = [...xsUnsorted].sort((a, b) => a - b);
    let i = 0;
    while (i < xs.length) {
      let j = i + 1;
      while (j < xs.length && xs[j] === xs[j - 1] + 1) j++;
      runs.push({ x: xs[i], y, w: xs[j - 1] - xs[i] + 1, fill });
      i = j;
    }
  });
  return runs;
}

export interface StampGeometryOptions {
  /** 620px 이하 — 톱니·액면가 칸 높이가 이 구간에서 달라진다 */
  narrow: boolean;
  /** 사진이 있는 날만 그림과 액면가 칸 사이 점선을 끈다 */
  hasPhoto: boolean;
  /** 그림을 우표보다 한 단계 작게 앉히는 여백. 마스코트 2, 사진 0 */
  inset: number;
}

export function computeStampGeometry(art: PixelGrid, options: StampGeometryOptions): StampGeometry {
  const scaled = scaleRuns(art, ART_SCALE);
  const insetScaled = options.inset * ART_SCALE;
  const PAD = options.narrow ? 6 : 5;
  const PW = scaled.W + PAD * 2;
  const VALUE_H = options.narrow ? STAMP_VALUE_H_NARROW : STAMP_VALUE_H_WIDE;
  const PH = scaled.H + PAD * 2 + VALUE_H;
  const W = PW + OFF * 2;
  const H = PH + OFF * 2;

  // 종이 실루엣 — 가장자리를 NOTCH 유닛짜리 네모로 파내 톱니를 만든다. 양 끝 NOTCH 유닛은
  // 남겨 네 모서리가 떨어져 나가지 않게 한다
  const NOTCH = options.narrow ? 3 : 2;
  const PERIOD = NOTCH * 2;
  const cut = (i: number, len: number) => i >= NOTCH && i <= len - 1 - NOTCH && (i - NOTCH) % PERIOD < NOTCH;

  const paper: boolean[][] = Array.from({ length: PH }, () => new Array<boolean>(PW).fill(true));
  for (let x = 0; x < PW; x++) {
    if (!cut(x, PW)) continue;
    for (let d = 0; d < NOTCH; d++) {
      paper[d][x] = false;
      paper[PH - 1 - d][x] = false;
    }
  }
  for (let y = 0; y < PH; y++) {
    if (!cut(y, PH)) continue;
    for (let d = 0; d < NOTCH; d++) {
      paper[y][d] = false;
      paper[y][PW - 1 - d] = false;
    }
  }
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= PW || y >= PH ? false : paper[y][x]);

  // 아웃라인 — 채워진 칸의 4방향 빈 이웃
  const outlineSeen = new Set<string>();
  const outlineCells: { x: number; y: number }[] = [];
  for (let y = 0; y < PH; y++) {
    for (let x = 0; x < PW; x++) {
      if (!paper[y][x]) continue;
      ([
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ] as const).forEach(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;
        if (at(nx, ny)) return;
        const key = `${nx}:${ny}`;
        if (outlineSeen.has(key)) return;
        outlineSeen.add(key);
        outlineCells.push({ x: nx + OFF, y: ny + OFF });
      });
    }
  }

  // 액면가 칸 — 테두리는 두지 않는다. 위치만 잡아 HTML 글자를 얹는다
  const bx0 = 1;
  const bx1 = PW - 2;
  const by0 = PAD + scaled.H + 1;
  const by1 = PH - 3;

  const dashCells: { x: number; y: number }[] = [];
  if (!options.hasPhoto) {
    for (let x = bx0; x <= bx1; x++) {
      if ((x + bx0) % 2 === 0) dashCells.push({ x: x + OFF, y: PAD + scaled.H + OFF });
    }
  }

  const ix = bx0 + OFF + 1;
  const iy = by0 + OFF + 1;
  const iw = bx1 - bx0 - 1;
  const ih = by1 - by0 - 1;

  return {
    ratio: `${W} / ${H}`,
    width: W,
    height: H,
    outlineRuns: mergeXRuns(outlineCells, 'var(--border)'),
    paperRuns: paperRowRuns(paper, PW, PH, 'var(--surface-raised)'),
    dashRuns: dashCells.map((c) => ({ x: c.x, y: c.y, w: 1, fill: 'var(--border-subtle)' })),
    art: {
      x: PAD + OFF + insetScaled,
      y: PAD + OFF + insetScaled,
      w: scaled.W - insetScaled * 2,
      h: scaled.H - insetScaled * 2,
      viewBox: `0 0 ${scaled.W} ${scaled.H}`,
      runs: scaled.runs,
    },
    valueBoxStyle: {
      left: `${((ix / W) * 100).toFixed(2)}%`,
      width: `${((iw / W) * 100).toFixed(2)}%`,
      top: `${((iy / H) * 100).toFixed(2)}%`,
      height: `${((ih / H) * 100).toFixed(2)}%`,
    },
  };
}
