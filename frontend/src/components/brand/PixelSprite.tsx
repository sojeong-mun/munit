import { forwardRef, memo, useMemo, type ComponentPropsWithoutRef } from 'react';
import type { BrandSlot } from './mascots';
import { buildPixelGrid } from './pixelGrid';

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

/**
 * 색은 전부 --mascot-* 역할 토큰 참조라 테마 전환은 CSS만으로 반영된다(재렌더 불필요).
 * 기본은 장식 그래픽(aria-hidden). 의미가 필요한 곳은 호출부에서 role/aria-label로 덮어쓴다.
 * 그리드 계산은 `pixelGrid.ts` 로 뺐다 — SealMark(실링왁스)가 같은 알고리즘을 --seal-* 로 재사용한다.
 */
export const PixelSprite = memo(
  forwardRef<SVGSVGElement, PixelSpriteProps>(function PixelSprite(
    { rows, tip = 1, scale = 4, shadow = true, ...rest },
    ref,
  ) {
    const { runs, W, H } = useMemo(() => buildPixelGrid(rows, tip, shadow, 'mascot'), [rows, tip, shadow]);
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
