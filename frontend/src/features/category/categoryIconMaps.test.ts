import { describe, expect, it } from 'vitest';
import {
  CATEGORY_ICON_SLUG_LABELS,
  CATEGORY_ICON_SLUGS,
  CATEGORY_ICON_KEYS,
  categoryIconRows,
  resolveCategoryIconKey,
  resolveCategoryIconSlug,
} from './categoryIconMaps';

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

describe('CATEGORY_ICON_SLUGS — 아이콘 고르기용 슬러그 목록', () => {
  it('지출 22종 · 수입 4종이고 각각 "기타"로 끝난다', () => {
    expect(CATEGORY_ICON_SLUGS.EXPENSE).toHaveLength(22);
    expect(CATEGORY_ICON_SLUGS.EXPENSE.at(-1)).toBe('etc');
    expect(CATEGORY_ICON_SLUGS.INCOME).toHaveLength(4);
    expect(CATEGORY_ICON_SLUGS.INCOME.at(-1)).toBe('etc');
  });

  it('모든 슬러그에 한글 이름이 있다', () => {
    for (const slug of [...CATEGORY_ICON_SLUGS.EXPENSE, ...CATEGORY_ICON_SLUGS.INCOME]) {
      expect(CATEGORY_ICON_SLUG_LABELS[slug]).toBeTruthy();
    }
  });
});

describe('슬러그를 직접 저장한 값 (2026-09-22 아이콘 고르기)', () => {
  // 표를 거치는 기본 카테고리(utensils 등)와 달리, 고르기 UI는 슬러그를 그대로 저장한다
  it.each(['savings', 'insurance', 'invest', 'telecom'])(
    '지출 슬러그 %s 는 기본 lucide 표에 없어도 전용 그림으로 풀린다',
    (slug) => {
      expect(resolveCategoryIconKey(slug, 'EXPENSE')).toBe(`expense-${slug}`);
    },
  );

  it('수입 슬러그는 income- 그림으로 풀린다', () => {
    expect(resolveCategoryIconKey('bonus', 'INCOME')).toBe('income-bonus');
  });

  // 지출 전용 슬러그를 수입 카테고리에 잘못 넣으면(데이터 오염) "기타"로 떨어진다 — 다른 유형 그림을 빌리지 않는다
  it('그 유형에 없는 슬러그는 "기타"로 떨어진다', () => {
    expect(resolveCategoryIconKey('telecom', 'INCOME')).toBe('income-etc');
  });
});

describe('resolveCategoryIconSlug', () => {
  it('기본 카테고리의 lucide 이름을 슬러그로 되돌린다', () => {
    expect(resolveCategoryIconSlug('utensils', 'EXPENSE')).toBe('food');
    expect(resolveCategoryIconSlug('trending-up', 'INCOME')).toBe('invest');
  });

  it('고르기 UI 가 저장한 슬러그는 그대로 되돌린다', () => {
    expect(resolveCategoryIconSlug('savings', 'EXPENSE')).toBe('savings');
  });

  it('없거나 모르는 값은 "기타"다', () => {
    expect(resolveCategoryIconSlug(null, 'EXPENSE')).toBe('etc');
    expect(resolveCategoryIconSlug('not-a-slug', 'INCOME')).toBe('etc');
  });
});
