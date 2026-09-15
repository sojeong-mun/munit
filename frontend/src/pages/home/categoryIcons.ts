/**
 * 카테고리 아이콘 — 12×12 픽셀 아트. 이모지를 쓰지 않는다(디자인 프롬프트 "아이콘 방향").
 *
 * 확인 필요: 백엔드 카테고리의 `icon` 필드는 lucide-react 아이콘명이다
 * (`V2__seed_default_templates.sql` 주석 "아이콘명은 lucide-react 기준"). 디자인 시스템은
 * 영수증 위 카테고리 아이콘을 12×12 단색 픽셀 아트로 확정했는데, lucide 키 전부(사용자가
 * 커스텀 카테고리에 임의로 넣는 값 포함)에 대응하는 픽셀 자산은 아직 없다. 이번 착수분은
 * 시안 초안(`munit-r1-home-draft`)이 그려 둔 6종 픽셀 아트를 기본 카테고리 11+5종의 의미에
 * 맞춰 매핑하고, 매핑에 없는 아이콘은 범용 자리표시 아이콘으로 대체한다.
 * 전체 lucide→픽셀 매핑표는 디자인 검토 후 별도로 채워야 한다.
 */
const FOOD = [
  '............',
  '............',
  '...XXXXXX...',
  '..X......X..',
  '.X........X.',
  '.X........X.',
  'XXXXXXXXXXXX',
  '.XXXXXXXXXX.',
  '..XXXXXXXX..',
  '...XXXXXX...',
  '............',
  '............',
] as const;

const CAFE = [
  '............',
  '..XXXXXXX...',
  '..X.....X...',
  '..X.....XXX.',
  '..X.....X.X.',
  '..X.....XXX.',
  '..X.....X...',
  '..XXXXXXX...',
  '...XXXXX....',
  '............',
  '.XXXXXXXXX..',
  '............',
] as const;

const TRANSIT = [
  '............',
  '..XXXXXXXX..',
  '.X........X.',
  '.X.XX..XX.X.',
  '.X.XX..XX.X.',
  '.X........X.',
  '.X........X.',
  '.XXXXXXXXXX.',
  '.X.X....X.X.',
  '..XX....XX..',
  '............',
  '............',
] as const;

const LIVING = [
  '............',
  '............',
  '...XX..XX...',
  '...XX..XX...',
  '..XXXXXXXX..',
  '..X......X..',
  '..X......X..',
  '..X......X..',
  '..X......X..',
  '..XXXXXXXX..',
  '............',
  '............',
] as const;

const CULTURE = [
  '............',
  '............',
  '.XXXXXXXXXX.',
  '.X........X.',
  'XX........XX',
  'X..........X',
  'XX........XX',
  '.X........X.',
  '.XXXXXXXXXX.',
  '............',
  '............',
  '............',
] as const;

const SALARY = [
  '............',
  '............',
  '..XXXXXXXX..',
  '.X........X.',
  '.X..XXXX..X.',
  '.X.X....X.X.',
  '.X.X....X.X.',
  '.X..XXXX..X.',
  '.X........X.',
  '..XXXXXXXX..',
  '............',
  '............',
] as const;

/** 매핑표에 없는 아이콘의 범용 자리표시 — 채워진 사각 배지 */
const MISC = [
  '............',
  '............',
  '..XXXXXXXX..',
  '.XXXXXXXXXX.',
  'XXXXXXXXXXXX',
  'XXXXXXXXXXXX',
  'XXXXXXXXXXXX',
  'XXXXXXXXXXXX',
  '.XXXXXXXXXX.',
  '..XXXXXXXX..',
  '............',
  '............',
] as const;

export const CATEGORY_ICON_SETS = {
  food: FOOD,
  cafe: CAFE,
  transit: TRANSIT,
  living: LIVING,
  culture: CULTURE,
  salary: SALARY,
  misc: MISC,
} as const;

type CategoryIconKey = keyof typeof CATEGORY_ICON_SETS;

/** 기본 카테고리 템플릿의 lucide 아이콘명 → 위 6종 중 의미가 가장 가까운 픽셀 아트 */
const LUCIDE_TO_PIXEL: Record<string, CategoryIconKey> = {
  utensils: 'food',
  coffee: 'cafe',
  bus: 'transit',
  house: 'living',
  package: 'living',
  'heart-pulse': 'misc',
  film: 'culture',
  shirt: 'misc',
  'book-open': 'culture',
  gift: 'culture',
  ellipsis: 'misc',
  wallet: 'salary',
  'hand-coins': 'salary',
  briefcase: 'salary',
  'trending-up': 'salary',
};

export function categoryIconRows(icon: string | null | undefined): readonly string[] {
  if (!icon) return CATEGORY_ICON_SETS.misc;
  return CATEGORY_ICON_SETS[LUCIDE_TO_PIXEL[icon]] ?? CATEGORY_ICON_SETS.misc;
}
