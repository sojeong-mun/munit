import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const THEMES = ['original', 'sunny', 'celadon', 'sky', 'berry'] as const;
export type Theme = (typeof THEMES)[number];

/**
 * 아직 테마를 고른 적이 없는 사용자가 보는 테마. 로그인 화면도 이 값으로 시작한다 —
 * 가입 전이거나 기본 테마를 그대로 쓰는 사용자에게는 인증 화면도 MUNIT ORIGINAL 이다.
 */
export const DEFAULT_THEME: Theme = 'original';

/** 화면에 노출하는 이름. docs/munit-color-system.md 의 테마 명칭을 따른다 */
export const THEME_LABELS: Record<Theme, string> = {
  original: 'MUNIT ORIGINAL',
  sunny: 'SUNNY LAB',
  celadon: 'CELADON LAB',
  sky: 'SKY DATA',
  berry: 'BERRY NOTE',
};

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value);
}

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: DEFAULT_THEME,
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'munit-theme',
      /**
       * 저장값을 그대로 믿지 않는다. 테마 목록이 바뀐 뒤 남은 옛 값이 들어오면
       * 어떤 `[data-theme]` 팔레트 블록에도 걸리지 않아 화면은 기본색으로 보이는데
       * 설정 화면은 그 값을 선택 상태로 표시해 둘이 어긋난다.
       *
       * `index.html` 인라인 스크립트도 같은 목록으로 걸러 낸다. 첫 페인트와
       * 이후 렌더가 같은 판정을 쓰게 두 곳을 맞춰 둔다.
       */
      merge: (persisted, current) => {
        const saved = (persisted as Partial<ThemeState> | undefined)?.theme;
        return { ...current, theme: isTheme(saved) ? saved : DEFAULT_THEME };
      },
    },
  ),
);
