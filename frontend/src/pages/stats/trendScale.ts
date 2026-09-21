import type { StatsPeriod, StatsTrend, TrendPoint } from '@/features/stats/api';

export interface TrendCell {
  /** 서버가 준 눈금이면 그 `bucketStart`, 채워 넣은 칸이면 계산한 지역 시각 */
  bucketStart: string;
  value: number;
  /** 아직 오지 않은 눈금. 서버가 `to` 를 현재 시각으로 자르므로(#8) 화면이 채운다 */
  future: boolean;
}

/** 기간 단위별 눈금 개수. 월은 달 길이를 따른다 */
export function tickCount(period: StatsPeriod, anchorIso: string): number {
  if (period === 'DAY') return 24;
  if (period === 'WEEK') return 7;
  const [year, month] = anchorIso.split('-').map(Number);
  return new Date(year, month, 0).getDate();
}

function addBucket(bucketStart: string, bucket: 'HOUR' | 'DAY', steps: number): string {
  const [datePart, timePart = '00:00:00'] = bucketStart.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  const moment = new Date(year, month - 1, day, hour, minute);
  if (bucket === 'HOUR') moment.setHours(moment.getHours() + steps);
  else moment.setDate(moment.getDate() + steps);
  const pad = (value: number) => String(value).padStart(2, '0');
  return (
    `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}` +
    `T${pad(moment.getHours())}:${pad(moment.getMinutes())}:00`
  );
}

/**
 * 서버 눈금 뒤에 아직 오지 않은 눈금을 채운다.
 *
 * <p>진행 중인 기간이면 서버는 오늘까지만 보낸다. 그대로 그리면 스트립이 날마다 길어져
 * "이 달의 며칠이 지났나"가 사라지고, 남은 날이 "0원 쓴 날"과 뒤섞인다.
 */
export function toCells(trend: StatsTrend, type: 'EXPENSE' | 'INCOME', expected: number): TrendCell[] {
  const valueOf = (point: TrendPoint) => (type === 'EXPENSE' ? point.expense : point.income);
  const cells: TrendCell[] = trend.points.map((point) => ({
    bucketStart: point.bucketStart,
    value: valueOf(point),
    future: false,
  }));
  if (cells.length === 0 || cells.length >= expected) return cells;

  const last = cells[cells.length - 1].bucketStart;
  for (let step = 1; cells.length < expected; step += 1) {
    cells.push({ bucketStart: addBucket(last, trend.bucket, step), value: 0, future: true });
  }
  return cells;
}

/**
 * 농도 단계의 경계. 기록이 있는 눈금만 정렬해 20·40·60·80 분위로 끊는다.
 *
 * <p>최대값을 5등분하면 큰 하루 하나가 나머지를 전부 1단계로 뭉갠다. 대신 기준이 기간마다
 * 달라져 <b>기간 간 농도 비교는 성립하지 않는다</b>(2026-09-21 확정, 설계서 §11 #10).
 * 그래서 범례가 각 단계의 금액 구간을 항상 함께 내고, 기간 간 비교는 위층 누적 곡선이 맡는다.
 */
export function quantileEdges(values: number[]): number[] {
  const spent = values.filter((value) => value > 0).sort((a, b) => a - b);
  if (spent.length === 0) return [0, 0, 0, 0];
  // 분위 위치를 length 가 아니라 length - 1 로 잡는다. length 로 잡으면 80 분위가 최대값이 돼
  // 가장 진한 5단계를 아무도 못 쓴다(경계와 같은 값은 아래 단계에 남으므로)
  return [0.2, 0.4, 0.6, 0.8].map((q) => spent[Math.floor((spent.length - 1) * q)]);
}

/** 0 은 단계가 없다 — "기록 없음"은 색이 아니라 빈 칸으로 낸다 */
export function levelOf(value: number, edges: number[]): number {
  if (value <= 0) return 0;
  return edges.reduce((level, edge) => (value > edge ? level + 1 : level), 1);
}

/** 누적 합계. 누적은 단조증가하는 연속량이라 선으로 이어도 없는 값을 지어내지 않는다 */
export function cumulative(values: number[]): number[] {
  let running = 0;
  return values.map((value) => {
    running += value;
    return running;
  });
}
