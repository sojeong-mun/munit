import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const THEMES = ['original', 'sunny', 'celadon', 'sky', 'berry'] as const;
export type Theme = (typeof THEMES)[number];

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
