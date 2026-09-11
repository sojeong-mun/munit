import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const THEMES = ['original', 'sunny', 'celadon', 'sky', 'berry'] as const;
export type Theme = (typeof THEMES)[number];

/** 화면에 노출하는 이름. docs/munit-color-system.md 의 테마 명칭을 따른다 */
export const THEME_LABELS: Record<Theme, string> = {
  original: 'MUNIT ORIGINAL',
  sunny: 'SUNNY LAB',
  celadon: 'CELADON LAB',
  sky: 'SKY DATA',
  berry: 'BERRY NOTE',
};

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'original',
      setTheme: (theme) => set({ theme }),
    }),
    { name: 'munit-theme' },
  ),
);
