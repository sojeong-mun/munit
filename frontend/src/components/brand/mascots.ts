/**
 * 테마 모드 = 색 테마(data-theme) 1개 + 동반 마스코트 1종. 1:1 고정 (디자인 시스템 §5-4)
 *
 * 코니(Cony)는 브랜드 대표 심볼이라 여기에 없다. 앱 아이콘·파비콘 정적 자산으로만 존재하며
 * 테마와 무관하게 MUNIT ORIGINAL 색으로 고정된다.
 */

export type ThemeId = 'original' | 'sunny' | 'celadon' | 'sky' | 'berry';
export type MascotId = 'chibi' | 'fluffy' | 'slim' | 'mori' | 'cat';
/** --mascot-1/2/3 → --brand-1/2/3 대응 */
export type BrandSlot = 1 | 2 | 3;

export interface Mascot {
  id: MascotId;
  name: string;
  nameEn: string;
  /** 안테나·뿔·새싹 끝 색이 따라갈 브랜드 슬롯 */
  tip: BrandSlot;
  /**
   * 14×14 채움 영역. 아웃라인·드롭섀도는 PixelSprite가 계산한다.
   * P 바디 · A 끝 · F 얼굴 · E 눈 · M 입 · B 볼터치 · Q 패드 · S 스템
   */
  rows: readonly string[];
}

export interface ThemeMode {
  theme: ThemeId;
  /** 테마 표기명 (색 시스템 문서 기준) */
  label: string;
  mascot: MascotId;
}

export const MASCOTS: Readonly<Record<MascotId, Mascot>> = {
  chibi: {
    id: 'chibi', name: '쪼꼬미', nameEn: 'Chibi', tip: 1,
    rows: [
      '.AA........AA.', '.AA........AA.', '..S........S..', '...S......S...',
      '....PPPPPP....', '..PPPPPPPPPP..', '.PPFFFFFFFFPP.', '.PFFEFFFFEFFP.',
      'PPFFEFFFFEFFPP', 'PBBFMFMMFMFBBP', 'PPFFFMFFMFFFPP', 'PPPPPPPPPPPPPP',
      'PP.PP.PP.PP.PP', '..............',
    ],
  },
  fluffy: {
    id: 'fluffy', name: '포근', nameEn: 'Fluffy', tip: 2,
    rows: [
      '..............', '..............', '...PP.PP.PP...', '..PPPPPPPPPP..',
      'AAPPPPPPPPPPAA', 'A.PFFFFFFFFP.A', '..PFEFFFFEFP..', '.PPFEFFFFEFPP.',
      'PPPBMFMMFMBPPP', '.PPFFMFFMFFPP.', '..PPFFFFFFPP..', '...PP.PP.PP...',
      '..............', '..............',
    ],
  },
  slim: {
    id: 'slim', name: '슬림', nameEn: 'Slim', tip: 1,
    rows: [
      '...AA....AA...', '...AA....AA...', '....S....S....', '....S....S....',
      '...PPPPPPPP...', '..PPPPPPPPPP..', '..PFFFFFFFFP..', 'QQPFFFFFFFFPQQ',
      'QQPFEFFFFEFPQQ', 'QQPFEFFFFEFPQQ', 'QQPBMFMMFMBPQQ', '..PFFMFFMFFP..',
      '..PPFFFFFFPP..', '...PPPPPPPP...',
    ],
  },
  mori: {
    id: 'mori', name: '모리', nameEn: 'Mori', tip: 3,
    rows: [
      '..AA......AA..', '...AA....AA...', '.....S..S.....', '.....PPPP.....',
      '...PPPPPPPP...', '..PPPPPPPPPP..', '.PPPPPPPPPPPP.', '.PPFFFFFFFFPP.',
      'PPFFEFFFFEFFPP', 'PPFFEFFFFEFFPP', 'PPBFMFMMFMFBPP', 'PPFFFMFFMFFFPP',
      'PPPPPPPPPPPPPP', '.PP.PPPPPP.PP.',
    ],
  },
  cat: {
    id: 'cat', name: '고양이', nameEn: 'Cat', tip: 1,
    rows: [
      '..............', '.PP........PP.', '.PBP......PBP.', '.PBPPPPPPPPBP.',
      '.PPPPPPPPPPPP.', 'PPPPPPPPPPPPPP', 'PPPFFFFFFFFPPP', 'PPFFEFFFFEFFPP',
      'PPFFEFFFFEFFPP', 'PPBFMFMMFMFBPP', 'PPFFFMFFMFFFPP', '.PPPPPPPPPPPP.',
      '..PPPPPPPPPP..', '..............',
    ],
  },
};

/** 설정 화면 노출 순서. 첫 항목이 기본값 */
export const THEME_MODES: readonly ThemeMode[] = [
  { theme: 'original', label: 'MUNIT ORIGINAL', mascot: 'chibi' },
  { theme: 'sunny', label: 'SUNNY LAB', mascot: 'fluffy' },
  { theme: 'celadon', label: 'CELADON LAB', mascot: 'slim' },
  { theme: 'sky', label: 'SKY DATA', mascot: 'mori' },
  { theme: 'berry', label: 'BERRY NOTE', mascot: 'cat' },
];

export const DEFAULT_THEME: ThemeId = 'original';

// 테마 → 마스코트는 파생값. 스토어에 마스코트를 따로 저장하지 않는다.
const BY_THEME = Object.fromEntries(THEME_MODES.map((m) => [m.theme, m])) as Record<ThemeId, ThemeMode>;

export const themeModeOf = (theme: ThemeId): ThemeMode => BY_THEME[theme];
export const mascotOf = (theme: ThemeId): Mascot => MASCOTS[BY_THEME[theme].mascot];

export const isThemeId = (v: unknown): v is ThemeId =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(BY_THEME, v);
