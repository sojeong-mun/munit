import { describe, expect, it } from 'vitest';
import { readRecordConditions, toRecordSearch } from './recordConditions';

const read = (search: string) => readRecordConditions(new URLSearchParams(search));

describe('toRecordSearch / readRecordConditions', () => {
  it('만든 조건을 그대로 다시 읽는다', () => {
    const search = toRecordSearch({
      view: 'week',
      date: '2026-09-22',
      type: 'EXPENSE',
      categoryIds: [1, 3],
      paymentMethodIds: [2],
    });

    expect(search).toBe('?view=week&date=2026-09-22&type=EXPENSE&categoryId=1&categoryId=3&paymentMethodId=2');
    expect(read(search)).toEqual({
      view: 'week',
      date: '2026-09-22',
      type: 'EXPENSE',
      categoryIds: [1, 3],
      paymentMethodIds: [2],
    });
  });

  it("유형 '전체'와 빈 필터는 싣지 않는다", () => {
    expect(toRecordSearch({ view: 'month', type: 'ALL', categoryIds: [], paymentMethodIds: [] })).toBe(
      '?view=month',
    );
    expect(toRecordSearch({})).toBe('');
  });

  // 사람이 손으로 고친 주소도 들어온다. 잘못된 값 하나로 화면이 깨지거나 빈 목록이 뜨면 안 된다
  it('모르는 값은 버린다', () => {
    expect(read('?view=day&type=ALL&categoryId=abc&categoryId=-1&categoryId=4&paymentMethodId=1.5')).toEqual({
      view: undefined,
      date: undefined,
      type: undefined,
      categoryIds: [4],
      paymentMethodIds: [],
    });
  });

  // 형식만 맞는 날짜는 Date 가 다음 달로 굴린다(2/31 → 3/3)
  it('형식은 맞지만 없는 날짜는 버린다', () => {
    expect(read('?date=2026-02-31').date).toBeUndefined();
    expect(read('?date=2026-9-1').date).toBeUndefined();
    expect(read('?date=2028-02-29').date).toBe('2028-02-29');
  });
});
