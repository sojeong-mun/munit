import type { StatsPeriod } from '@/features/stats/api';
// 주 경계는 R1 과 같은 함수를 쓴다. 두 곳에 따로 두면 한쪽만 바뀌어 같은 '주'의 합계가 어긋난다
import { isoDate, monthLabel, parseIsoDate, startOfWeek, WEEKDAY_LABELS, weekLabel } from '../home/dateUtils';

/** 기간 단위별 기준일 이동. 주는 일요일 시작 — 서버 `StatsPeriod`·R1 달력과 같은 경계다 */
export function shiftAnchor(anchorIso: string, period: StatsPeriod, delta: number): string {
  const date = parseIsoDate(anchorIso);
  if (period === 'DAY') date.setDate(date.getDate() + delta);
  else if (period === 'WEEK') date.setDate(date.getDate() + delta * 7);
  else {
    // 달을 옮겨도 날짜는 지킨다. 1일로 고정하면 월 이동 뒤 [주]·[일]로 바꿀 때 1일이 든 주가
    // 열린다. 옮긴 달에 그날이 없으면(1/31 → 2월) 말일로 맞춘다 — 그대로 두면 3월로 넘어간다
    const day = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + delta);
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(day, lastDay));
  }
  return isoDate(date);
}


/**
 * 기준일이 속한 기간에 오늘이 들어 있는가 — 진행 중인 기간인가.
 *
 * <p>서버는 집계 구간의 끝을 현재 시각으로 자른다(#8). 진행 중인 기간이면 오늘 이후 날짜로 적은
 * 기록이 집계에서 빠지므로 화면이 그 사실을 알려야 한다(설계서 §10, §11 #7).
 */
export function isCurrentPeriod(anchorIso: string, period: StatsPeriod, todayIso: string): boolean {
  if (period === 'DAY') return anchorIso === todayIso;
  if (period === 'WEEK') {
    return (
      isoDate(startOfWeek(parseIsoDate(anchorIso))) ===
      isoDate(startOfWeek(parseIsoDate(todayIso)))
    );
  }
  return anchorIso.slice(0, 7) === todayIso.slice(0, 7);
}

/** 조건 줄에 거는 기간 이름. 주는 시작·끝 날짜를 함께 낸다 — "9월 3주"는 세는 방식이 사람마다 다르다 */
export function periodLabel(anchorIso: string, period: StatsPeriod): string {
  const date = parseIsoDate(anchorIso);
  if (period === 'DAY') {
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAY_LABELS[date.getDay()]})`;
  }
  if (period === 'WEEK') {
    const start = startOfWeek(date);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return `${start.getMonth() + 1}월 ${start.getDate()}일 ~ ${end.getMonth() + 1}월 ${end.getDate()}일`;
  }
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월`;
}

/**
 * 좁은 화면 조건 줄의 기간 이름. 기간 이동 · `필터 n` · 보기 전환이 360px 한 줄에 들어가야 해서
 * R1 과 같은 점 표기를 쓴다 — 주 "9월 20일 ~ 9월 26일" 은 그 폭을 넘는다
 */
export function compactPeriodLabel(anchorIso: string, period: StatsPeriod): string {
  const date = parseIsoDate(anchorIso);
  if (period === 'DAY') return `${anchorIso.slice(5).replace('-', '.')} (${WEEKDAY_LABELS[date.getDay()]})`;
  if (period === 'WEEK') return weekLabel(startOfWeek(date));
  return monthLabel(date);
}

/** 추이 눈금 라벨. 시간 단위(하루 보기)는 시각을, 일 단위는 날짜를 쓴다 */
export function bucketLabel(bucketStart: string, bucket: 'HOUR' | 'DAY'): string {
  const [datePart, timePart = '00:00'] = bucketStart.split('T');
  const [, month, day] = datePart.split('-');
  if (bucket === 'HOUR') return `${Number(timePart.slice(0, 2))}시`;
  return `${Number(month)}/${Number(day)}`;
}

/**
 * 사용자가 고른 날짜 구간(YYYY-MM-DD, 양끝 포함)을 서버가 받는 반개구간 [from, to) 으로 바꾼다.
 * 끝날을 그대로 보내면 그날 기록이 통째로 빠진다 — 하루를 더해 다음 날 0시로 닫는다.
 */
export function toInstantRange(fromIso: string, toIso: string): { from: string; to: string } {
  const start = parseIsoDate(fromIso);
  const end = parseIsoDate(toIso);
  end.setDate(end.getDate() + 1);
  return { from: start.toISOString(), to: end.toISOString() };
}
