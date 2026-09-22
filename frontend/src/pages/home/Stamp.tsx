import { Fragment } from 'react';
import { splitAtCommaForWrap, netAmountText, netTypeOf } from './dateUtils';
import type { StampGeometry } from './stampGeometry';
import styles from './Stamp.module.css';

export interface StampProps {
  /** 달력 한 칸 전체가 같은 테마·화면 폭을 쓰므로 `MonthCalendar` 가 한 번만 계산해 내려준다 —
   * 칸마다 새로 계산하면 마스코트 픽셀 그리드를 날짜 수만큼(최대 42회) 중복 계산하게 된다 */
  geometry: StampGeometry;
  /** 그날의 수입 − 지출 */
  net: number;
  /** 기록 없는 날. 칸 높이를 맞추려고 자리는 차지하되 시각적으로는 숨긴다 */
  empty: boolean;
}

/**
 * 우표 — 월간 달력 한 칸의 그날 기록 요약. 픽셀 그리드 SVG 한 장으로 그린다.
 * `clip-path`는 `filter`보다 뒤에 적용되어 함께 걸면 윤곽선이 잘려 사라지므로(설계서 §5-2),
 * CSS 클리핑 대신 좌표를 직접 계산해 아웃라인·톱니를 한 SVG 안에 그린다.
 *
 * 사진 첨부 API 는 붙었지만(2026-09-22) 이 컴포넌트는 아직 항상 마스코트를 그린다 — 픽셀 아트
 * SVG 를 래스터 사진으로 바꿔 달력 우표 윤곽에 맞춰 클립하는 작업은 범위 밖으로 미뤘다(별도 작업,
 * R1 설계서 §8 참고). geometry 계산에 photo 그림 소스만 추가하면 이어 붙일 수 있는 구조다.
 */
export function Stamp({ geometry, net, empty }: StampProps) {
  const netType = netTypeOf(net);
  const parts = splitAtCommaForWrap(netAmountText(net));

  return (
    <span className={styles.stamp} data-empty={empty} style={{ aspectRatio: geometry.ratio }}>
      <svg
        viewBox={`0 0 ${geometry.width} ${geometry.height}`}
        shapeRendering="crispEdges"
        aria-hidden="true"
        focusable="false"
      >
        {geometry.outlineRuns.map((r) => (
          <rect key={`o${r.x}:${r.y}`} x={r.x} y={r.y} width={r.w} height={1} style={{ fill: r.fill }} />
        ))}
        {geometry.paperRuns.map((r) => (
          <rect key={`p${r.x}:${r.y}`} x={r.x} y={r.y} width={r.w} height={1} style={{ fill: r.fill }} />
        ))}
        {geometry.dashRuns.map((r) => (
          <rect key={`d${r.x}:${r.y}`} x={r.x} y={r.y} width={r.w} height={1} style={{ fill: r.fill }} />
        ))}
        <svg
          x={geometry.art.x}
          y={geometry.art.y}
          width={geometry.art.w}
          height={geometry.art.h}
          viewBox={geometry.art.viewBox}
          shapeRendering="crispEdges"
        >
          {geometry.art.runs.map((r) => (
            <rect key={`a${r.x}:${r.y}`} x={r.x} y={r.y} width={r.w} height={1} style={{ fill: r.fill }} />
          ))}
        </svg>
      </svg>

      <span className={styles.value} data-type={netType} style={geometry.valueBoxStyle} aria-hidden="true">
        {parts.map((part, index) => (
          <Fragment key={index}>
            {index > 0 && <wbr />}
            {part}
          </Fragment>
        ))}
      </span>
    </span>
  );
}
