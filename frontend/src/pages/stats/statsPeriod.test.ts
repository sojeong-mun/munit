import { describe, expect, it } from 'vitest';
import { bucketLabel, compactPeriodLabel, isCurrentPeriod, periodLabel, shiftAnchor } from './statsPeriod';

describe('shiftAnchor', () => {
  it('일 단위는 하루씩 옮긴다', () => {
    expect(shiftAnchor('2026-09-21', 'DAY', -1)).toBe('2026-09-20');
    expect(shiftAnchor('2026-09-30', 'DAY', 1)).toBe('2026-10-01');
  });

  it('주 단위는 7일씩 옮긴다', () => {
    expect(shiftAnchor('2026-09-21', 'WEEK', 1)).toBe('2026-09-28');
    expect(shiftAnchor('2026-09-01', 'WEEK', -1)).toBe('2026-08-25');
  });

  // 1일로 고정하면 월 이동 뒤 [주]·[일]로 바꿀 때 오늘 대신 1일이 든 주가 열린다
  it('월 단위는 날짜를 지키며 옮긴다', () => {
    expect(shiftAnchor('2026-03-15', 'MONTH', -1)).toBe('2026-02-15');
    expect(shiftAnchor('2026-09-21', 'MONTH', 1)).toBe('2026-10-21');
  });

  // 그대로 두면 1/31 → 2/31 → 3/3 으로 달을 건너뛴다
  it('옮긴 달에 그 날짜가 없으면 말일로 맞춘다', () => {
    expect(shiftAnchor('2026-01-31', 'MONTH', 1)).toBe('2026-02-28');
    expect(shiftAnchor('2026-03-31', 'MONTH', -1)).toBe('2026-02-28');
    expect(shiftAnchor('2028-01-31', 'MONTH', 1)).toBe('2028-02-29');
  });
});

describe('periodLabel', () => {
  it('일 단위는 요일까지 낸다', () => {
    expect(periodLabel('2026-09-21', 'DAY')).toBe('2026년 9월 21일 (월)');
  });

  // 주는 일요일 시작이다. 서버 StatsPeriod.WEEK·R1 달력과 경계를 맞춘다
  it('주 단위는 일요일부터 토요일까지의 범위를 낸다', () => {
    expect(periodLabel('2026-09-24', 'WEEK')).toBe('9월 20일 ~ 9월 26일');
    expect(periodLabel('2026-09-20', 'WEEK')).toBe('9월 20일 ~ 9월 26일');
    expect(periodLabel('2026-09-19', 'WEEK')).toBe('9월 13일 ~ 9월 19일');
  });

  it('월 단위는 연월을 낸다', () => {
    expect(periodLabel('2026-09-21', 'MONTH')).toBe('2026년 9월');
  });
});

describe('bucketLabel', () => {
  it('시간 눈금은 시각을, 날짜 눈금은 월/일을 낸다', () => {
    expect(bucketLabel('2026-09-21T13:00:00', 'HOUR')).toBe('13시');
    expect(bucketLabel('2026-09-21T00:00:00', 'DAY')).toBe('9/21');
  });
});

describe('isCurrentPeriod', () => {
  const today = '2026-09-21'; // 월요일

  it('월은 같은 연·월이면 진행 중이다', () => {
    expect(isCurrentPeriod('2026-09-01', 'MONTH', today)).toBe(true);
    expect(isCurrentPeriod('2026-08-21', 'MONTH', today)).toBe(false);
    expect(isCurrentPeriod('2025-09-21', 'MONTH', today)).toBe(false);
  });

  // 주는 일요일 시작이다. 일요일 9/20·토요일 9/26 은 이번 주, 토요일 9/19·일요일 9/27 은 아니다
  it('주는 같은 주(일~토)이면 진행 중이다', () => {
    expect(isCurrentPeriod('2026-09-20', 'WEEK', today)).toBe(true);
    expect(isCurrentPeriod('2026-09-26', 'WEEK', today)).toBe(true);
    expect(isCurrentPeriod('2026-09-19', 'WEEK', today)).toBe(false);
    expect(isCurrentPeriod('2026-09-27', 'WEEK', today)).toBe(false);
  });

  it('일은 같은 날이어야 진행 중이다', () => {
    expect(isCurrentPeriod('2026-09-21', 'DAY', today)).toBe(true);
    expect(isCurrentPeriod('2026-09-20', 'DAY', today)).toBe(false);
  });
});

describe('compactPeriodLabel', () => {
  it('R1 과 같은 점 표기를 쓴다', () => {
    expect(compactPeriodLabel('2026-09-22', 'DAY')).toBe('09.22 (화)');
    expect(compactPeriodLabel('2026-09-22', 'WEEK')).toBe('09.20–09.26');
    expect(compactPeriodLabel('2026-09-22', 'MONTH')).toBe('2026.09');
  });
});
