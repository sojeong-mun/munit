import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { ThemeRoot } from './ThemeRoot';
import { DEFAULT_THEME, useThemeStore } from '@/stores/themeStore';

const STORAGE_KEY = 'munit-theme';

/** zustand persist 는 저장소 생성 시점에 한 번 읽는다. 값을 바꾸려면 모듈을 다시 평가해야 한다 */
async function freshStore(saved: string | null) {
  if (saved === null) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, saved);
  }
  vi.resetModules();
  return import('@/stores/themeStore');
}

describe('ThemeRoot', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-theme');
    useThemeStore.setState({ theme: DEFAULT_THEME });
  });

  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
    localStorage.removeItem(STORAGE_KEY);
    useThemeStore.setState({ theme: DEFAULT_THEME });
  });

  it('고른 테마를 문서 루트에 건다', () => {
    useThemeStore.setState({ theme: 'berry' });
    render(<ThemeRoot>본문</ThemeRoot>);
    expect(document.documentElement).toHaveAttribute('data-theme', 'berry');
  });

  it('테마를 바꾸면 문서 루트가 따라간다', () => {
    render(<ThemeRoot>본문</ThemeRoot>);
    expect(document.documentElement).toHaveAttribute('data-theme', DEFAULT_THEME);

    // 스토어 갱신을 act 로 감싸야 리렌더와 효과가 이 문장 안에서 끝난다
    act(() => useThemeStore.getState().setTheme('sky'));
    expect(document.documentElement).toHaveAttribute('data-theme', 'sky');
  });

  it('자식을 그대로 렌더한다', () => {
    const { getByText } = render(<ThemeRoot>로그인 화면</ThemeRoot>);
    expect(getByText('로그인 화면')).toBeInTheDocument();
  });
});

describe('themeStore 저장값 복원', () => {
  afterEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it('고른 적이 없으면 기본 테마다 — 로그인 화면이 여기에 걸린다', async () => {
    const { useThemeStore: store, DEFAULT_THEME: fallback } = await freshStore(null);
    expect(store.getState().theme).toBe(fallback);
    expect(fallback).toBe('original');
  });

  it('한 번 고른 테마는 로그아웃 뒤에도 남는다', async () => {
    const { useThemeStore: store } = await freshStore(
      JSON.stringify({ state: { theme: 'celadon' }, version: 0 }),
    );
    expect(store.getState().theme).toBe('celadon');
  });

  it('목록에 없는 저장값은 기본 테마로 되돌린다', async () => {
    const { useThemeStore: store } = await freshStore(
      JSON.stringify({ state: { theme: 'neon' }, version: 0 }),
    );
    expect(store.getState().theme).toBe('original');
  });
});
