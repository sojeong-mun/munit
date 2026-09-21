import { beforeEach, describe, expect, it } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { appRoutes } from './routes';
import { useAuthStore } from './stores/authStore';

function start(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

/** 로그인 화면에 도착했을 때 ProtectedRoute 가 넘긴 원래 목적지 */
const fromOf = (router: ReturnType<typeof start>) =>
  (router.state.location.state as { from?: string } | null)?.from;

describe('라우트 — R1 `/` · A1 `/analysis` 이관 (2026-09-21)', () => {
  beforeEach(() => {
    useAuthStore.setState({ status: 'anonymous', accessToken: null });
  });

  // 옛 북마크가 옛 경로를 from 으로 들고 가면 로그인 뒤 한 번 더 돌아 들어온다
  it.each([
    ['/stats', '/analysis'],
    ['/home', '/'],
  ])('옛 경로 %s 는 로그인 전에 새 경로 %s 로 바뀐다', async (legacy, next) => {
    const router = start(legacy);

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(fromOf(router)).toBe(next);
  });

  it('새 경로는 그대로 목적지가 된다', async () => {
    const router = start('/analysis');

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(fromOf(router)).toBe('/analysis');
  });

  it('모르는 경로는 기록 화면으로 보낸다', async () => {
    const router = start('/no-such-page');

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(fromOf(router)).toBe('/');
  });
});
