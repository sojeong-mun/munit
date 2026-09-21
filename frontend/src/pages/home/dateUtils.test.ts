import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  combineDateWithNow,
  dayAriaLabel,
  dayLabel,
  isoDate,
  labCode,
  monthLabel,
  monthMatrix,
  netAmountText,
  netTypeOf,
  parseIsoDate,
  splitAtCommaForWrap,
  startOfWeek,
  weekLabel,
} from './dateUtils';

describe('isoDate / parseIsoDate', () => {
  it('로컬 자정 기준으로 왕복한다', () => {
    const date = new Date(2026, 8, 12); // 2026-09-12
    expect(isoDate(date)).toBe('2026-09-12');
    expect(isoDate(parseIsoDate('2026-09-12'))).toBe('2026-09-12');
  });
});

describe('dayLabel', () => {
  it('"M월 D일 (요일)" 형식이다', () => {
    // 2026-09-12 는 토요일이다
    expect(dayLabel('2026-09-12')).toBe('9월 12일 (토)');
  });
});

describe('monthLabel / labCode', () => {
  it('기간 이동 라벨은 YYYY.MM', () => {
    expect(monthLabel(new Date(2026, 8, 1))).toBe('2026.09');
  });

  it('LAB 코드는 연도 끝 두 자리 + 월 두 자리', () => {
    expect(labCode(new Date(2026, 8, 1))).toBe('2609');
  });
});

describe('addMonths', () => {
  it('항상 그 달 1일로 정규화한다', () => {
    const result = addMonths(new Date(2026, 8, 30), 1);
    expect(isoDate(result)).toBe('2026-10-01');
  });

  it('연도를 넘어가도 정확하다', () => {
    expect(isoDate(addMonths(new Date(2026, 0, 1), -1))).toBe('2025-12-01');
  });
});

describe('monthMatrix', () => {
  it('일요일 시작으로 주를 나눈다 (설계서 §5-7 확정)', () => {
    // 2026-09-01 은 화요일이다
    const weeks = monthMatrix(new Date(2026, 8, 1));
    expect(weeks[0][0]).toBeNull(); // 일
    expect(weeks[0][1]).toBeNull(); // 월
    expect(weeks[0][2]?.getDate()).toBe(1); // 화
  });

  it('모든 주가 7칸이고 이달 날짜 수만큼 채운다', () => {
    const weeks = monthMatrix(new Date(2026, 8, 1));
    weeks.forEach((week) => expect(week).toHaveLength(7));
    const filled = weeks.flat().filter((d) => d !== null);
    expect(filled).toHaveLength(30); // 9월은 30일까지
  });
});

describe('combineDateWithNow', () => {
  it('날짜는 선택일, 시각은 현재 시각을 쓴다', () => {
    const before = new Date();
    const result = combineDateWithNow('2026-01-01');
    expect(isoDate(result)).toBe('2026-01-01');
    expect(result.getHours()).toBe(before.getHours());
    expect(result.getMinutes()).toBe(before.getMinutes());
  });
});

describe('splitAtCommaForWrap', () => {
  it('콤마 뒤에만 줄바꿈 조각을 만든다', () => {
    expect(splitAtCommaForWrap('2,975,000')).toEqual(['2', ',975', ',000']);
  });

  it('콤마가 없으면 한 조각이다', () => {
    expect(splitAtCommaForWrap('500')).toEqual(['500']);
  });
});

describe('netAmountText / netTypeOf', () => {
  it('양수는 +, 음수는 −, 0 은 부호 없이 찍는다', () => {
    expect(netAmountText(1000)).toBe('+1,000');
    expect(netAmountText(-1000)).toBe('−1,000');
    expect(netAmountText(0)).toBe('0');
  });

  it('타입은 양수 income, 음수 expense, 0 neutral', () => {
    expect(netTypeOf(1)).toBe('income');
    expect(netTypeOf(-1)).toBe('expense');
    expect(netTypeOf(0)).toBe('neutral');
  });
});

describe('dayAriaLabel', () => {
  it('기록 없는 날은 "기록 없음"만 붙는다', () => {
    const label = dayAriaLabel({
      date: new Date(2026, 8, 12),
      empty: true,
      expense: 0,
      income: 0,
      flagged: false,
      isToday: false,
    });
    expect(label).toBe('2026년 9월 12일, 기록 없음');
  });

  it('합계·최다 지출일·오늘을 문장으로 담는다', () => {
    const label = dayAriaLabel({
      date: new Date(2026, 8, 12),
      empty: false,
      expense: 30850,
      income: 0,
      flagged: true,
      isToday: true,
    });
    expect(label).toBe(
      '2026년 9월 12일, 합계 마이너스 30,850원 (지출 30,850원), 이달 최다 지출일, 오늘',
    );
  });
});

describe('startOfWeek / addDays / weekLabel', () => {
  // 주는 일요일 시작이다(§5-7). 달력 한 줄·주간 보기·분석 [주] 가 같은 경계를 쓴다
  it('그 날이 든 주의 일요일을 낸다', () => {
    expect(isoDate(startOfWeek(new Date(2026, 8, 21)))).toBe('2026-09-20'); // 월 → 전날 일요일
    expect(isoDate(startOfWeek(new Date(2026, 8, 20)))).toBe('2026-09-20'); // 일요일은 자기 자신
    expect(isoDate(startOfWeek(new Date(2026, 8, 26)))).toBe('2026-09-20'); // 토요일은 같은 주
  });

  it('월과 해를 넘는 주도 일요일로 거슬러 간다', () => {
    expect(isoDate(startOfWeek(new Date(2026, 8, 2)))).toBe('2026-08-30');
    expect(isoDate(startOfWeek(new Date(2027, 0, 1)))).toBe('2026-12-27');
  });

  it('날짜를 더하고 뺀다', () => {
    expect(isoDate(addDays(new Date(2026, 8, 27), 7))).toBe('2026-10-04');
    expect(isoDate(addDays(new Date(2026, 8, 3), -7))).toBe('2026-08-27');
  });

  it('주 라벨은 일요일~토요일을 월.일로 낸다', () => {
    expect(weekLabel(new Date(2026, 8, 20))).toBe('09.20–09.26');
    expect(weekLabel(new Date(2026, 7, 30))).toBe('08.30–09.05');
  });
});
