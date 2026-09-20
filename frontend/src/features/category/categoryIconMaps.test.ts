import { describe, expect, it } from 'vitest';
import { CATEGORY_ICON_KEYS, categoryIconRows, resolveCategoryIconKey } from './categoryIconMaps';

describe('ICON_MAPS 데이터', () => {
  it('26종이 모두 등록돼 있다', () => {
    expect(CATEGORY_ICON_KEYS).toHaveLength(26);
  });

  // 행 길이가 어긋나면 CategoryIcon 이 크래시 없이 빈 칸을 그리므로 데이터에서 막는다
  it.each(CATEGORY_ICON_KEYS)('%s 는 16×16 이고 허용 문자(.123LF)만 쓴다', (key) => {
    const rows = categoryIconRows(key);
    expect(rows).toHaveLength(16);
    rows.forEach((row) => expect(row).toMatch(/^[.123LF]{16}$/));
  });
});

describe('resolveCategoryIconKey', () => {
  // 매핑 표의 슬러그 오타는 `as CategoryIconKey` 캐스팅에 가려져 조용히 "기타"로 떨어진다
  it.each([
    'utensils',
    'coffee',
    'bus',
    'house',
    'package',
    'heart-pulse',
    'film',
    'shirt',
    'book-open',
    'gift',
  ])('지출 기본 아이콘 %s 는 "기타"가 아닌 전용 그림으로 풀린다', (icon) => {
    const key = resolveCategoryIconKey(icon, 'EXPENSE');
    expect(key).not.toBe('expense-etc');
    expect(CATEGORY_ICON_KEYS).toContain(key);
  });

  it.each(['wallet', 'hand-coins', 'briefcase', 'trending-up'])(
    '수입 기본 아이콘 %s 는 "기타"가 아닌 전용 그림으로 풀린다',
    (icon) => {
      const key = resolveCategoryIconKey(icon, 'INCOME');
      expect(key).not.toBe('income-etc');
      expect(CATEGORY_ICON_KEYS).toContain(key);
    },
  );

  it('ellipsis 는 유형별 "기타"로 나뉜다', () => {
    expect(resolveCategoryIconKey('ellipsis', 'EXPENSE')).toBe('expense-etc');
    expect(resolveCategoryIconKey('ellipsis', 'INCOME')).toBe('income-etc');
  });

  it('아이콘이 없거나 매핑에 없는 이름이면 유형별 "기타"로 폴백한다', () => {
    expect(resolveCategoryIconKey(null, 'EXPENSE')).toBe('expense-etc');
    expect(resolveCategoryIconKey(undefined, 'INCOME')).toBe('income-etc');
    expect(resolveCategoryIconKey('not-a-lucide-icon', 'EXPENSE')).toBe('expense-etc');
  });
});
