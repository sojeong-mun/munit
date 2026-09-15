import { describe, expect, it } from 'vitest';
import { buildPixelGrid } from '@/components/brand/pixelGrid';
import { MASCOTS } from '@/components/brand/mascots';
import { computeStampGeometry } from './stampGeometry';

describe('computeStampGeometry', () => {
  const art = buildPixelGrid(MASCOTS.chibi.rows, MASCOTS.chibi.tip, false, 'mascot');

  it('네 모서리는 홈만큼 남겨 종이가 완전히 잘려 나가지 않는다 (설계서 §5-2)', () => {
    const geometry = computeStampGeometry(art, { narrow: false, hasPhoto: false, inset: 2 });
    const hasCorner = (x: number, y: number) =>
      geometry.paperRuns.some((r) => r.y === y && x >= r.x && x < r.x + r.w);
    // 종이는 아웃라인 1유닛 안쪽에서 시작한다
    expect(hasCorner(1, 1)).toBe(true);
    expect(hasCorner(geometry.width - 2, 1)).toBe(true);
  });

  it('좁은 화면은 넓은 화면보다 액면가 칸이 커 우표 전체 높이가 더 크다', () => {
    const wide = computeStampGeometry(art, { narrow: false, hasPhoto: false, inset: 2 });
    const narrow = computeStampGeometry(art, { narrow: true, hasPhoto: false, inset: 2 });
    expect(narrow.height).toBeGreaterThan(wide.height);
  });

  it('사진이 있는 날은 그림과 액면가 칸 사이 점선을 그리지 않는다', () => {
    const withPhoto = computeStampGeometry(art, { narrow: false, hasPhoto: true, inset: 0 });
    const withoutPhoto = computeStampGeometry(art, { narrow: false, hasPhoto: false, inset: 0 });
    expect(withPhoto.dashRuns).toHaveLength(0);
    expect(withoutPhoto.dashRuns.length).toBeGreaterThan(0);
  });

  it('액면가 칸의 안쪽 상자는 우표 안에 온전히 들어간다', () => {
    const geometry = computeStampGeometry(art, { narrow: false, hasPhoto: false, inset: 2 });
    const left = parseFloat(geometry.valueBoxStyle.left);
    const width = parseFloat(geometry.valueBoxStyle.width);
    const top = parseFloat(geometry.valueBoxStyle.top);
    const height = parseFloat(geometry.valueBoxStyle.height);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(left + width).toBeLessThanOrEqual(100);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(top + height).toBeLessThanOrEqual(100);
  });

  it('아웃라인은 --border 토큰을, 종이는 --surface-raised 를 쓴다', () => {
    const geometry = computeStampGeometry(art, { narrow: false, hasPhoto: false, inset: 2 });
    expect(geometry.outlineRuns.every((r) => r.fill === 'var(--border)')).toBe(true);
    expect(geometry.paperRuns.every((r) => r.fill === 'var(--surface-raised)')).toBe(true);
  });
});
