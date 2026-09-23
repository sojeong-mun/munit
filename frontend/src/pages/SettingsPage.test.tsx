import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { authApi } from '@/features/auth/api';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { withParticle } from '@/components/settings/MascotNameEditor';
import { SettingsPage } from './SettingsPage';

vi.mock('@/features/auth/api', () => ({
  authApi: {
    me: vi.fn(async () => ({ id: 1, email: 'a@munit.dev', mascotName: '쪼꼬미' })),
    logout: vi.fn(async () => undefined),
    updateMascotName: vi.fn(async (mascotName: string) => ({ id: 1, email: 'a@munit.dev', mascotName })),
  },
}));

function LoginProbe() {
  const location = useLocation();
  return (
    <>
      <p>로그인 화면</p>
      <p data-testid="login-state">{JSON.stringify(location.state)}</p>
    </>
  );
}

// 앱과 같은 데이터 라우터 + ProtectedRoute 구성이어야 로그아웃 이동을 그대로 재현한다
function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(['stats', 'leftover'], { count: 1 });
  const router = createMemoryRouter(
    [
      { path: '/login', element: <LoginProbe /> },
      { element: <ProtectedRoute />, children: [{ path: '/settings', element: <SettingsPage /> }] },
    ],
    { initialEntries: ['/settings'] },
  );
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { client, router };
}

describe('SettingsPage 로그아웃', () => {
  beforeEach(() => {
    vi.mocked(authApi.logout).mockReset().mockResolvedValue(undefined);
    useAuthStore.getState().setAccessToken('token');
  });

  it('확인 창을 거쳐야 로그아웃한다', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: '로그아웃' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: '취소' }));

    expect(authApi.logout).not.toHaveBeenCalled();
    expect(useAuthStore.getState().status).toBe('authenticated');
  });

  // 다른 계정으로 다시 들어왔을 때 이전 계정의 캐시가 잠깐이라도 보이면 안 된다
  it('확인하면 서버 로그아웃 후 캐시를 비우고 로그인 화면으로 간다', async () => {
    const user = userEvent.setup();
    const { client } = renderPage();

    await user.click(screen.getByRole('button', { name: '로그아웃' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: '로그아웃' }));

    expect(await screen.findByText('로그인 화면')).toBeInTheDocument();
    expect(authApi.logout).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('anonymous');
    expect(client.getQueryData(['stats', 'leftover'])).toBeUndefined();
  });

  // signOut 이 ProtectedRoute 의 리다이렉트(from: /settings)도 일으킨다. 로그아웃은 의도한 이동이라
  // 다시 로그인하면 설정이 아니라 첫 화면으로 가야 한다
  it('로그아웃 뒤 로그인 화면에 돌아갈 경로를 남기지 않는다', async () => {
    const user = userEvent.setup();
    const { router } = renderPage();

    await user.click(screen.getByRole('button', { name: '로그아웃' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: '로그아웃' }));

    expect(await screen.findByText('로그인 화면')).toBeInTheDocument();
    expect(screen.getByTestId('login-state')).toHaveTextContent('null');
    expect(router.state.location.pathname).toBe('/login');
  });

  // 만료는 사용자가 원한 이동이 아니다. 다시 로그인하면 보던 화면으로 돌아가야 한다
  it('세션 만료로 나가면 돌아갈 경로를 남긴다', async () => {
    renderPage();
    await screen.findByRole('button', { name: '로그아웃' });

    act(() => useAuthStore.getState().signOut());

    expect(await screen.findByText('로그인 화면')).toBeInTheDocument();
    expect(screen.getByTestId('login-state')).toHaveTextContent('{"from":"/settings"}');
  });

  // 리프레시 쿠키가 살아 있으면 새로고침에 다시 로그인된다. 실패를 숨기고 나가면 안 된다
  it('서버 로그아웃이 실패하면 머무르며 알린다', async () => {
    vi.mocked(authApi.logout).mockRejectedValue(new Error('boom'));
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: '로그아웃' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: '로그아웃' }));

    await waitFor(() => expect(within(dialog).getByRole('alert')).toHaveTextContent('로그아웃하지 못했어요'));
    expect(useAuthStore.getState().status).toBe('authenticated');
    expect(screen.queryByText('로그인 화면')).not.toBeInTheDocument();
  });
});

describe('SettingsPage 마스코트 이름', () => {
  beforeEach(() => {
    vi.mocked(authApi.updateMascotName)
      .mockReset()
      .mockImplementation(async (mascotName: string) => ({ id: 1, email: 'a@munit.dev', mascotName }));
    useAuthStore.getState().setAccessToken('token');
  });

  it('받침에 맞춰 조사를 붙인다', async () => {
    vi.mocked(authApi.me).mockResolvedValueOnce({ id: 1, email: 'a@munit.dev', mascotName: '머닛' });
    renderPage();

    expect(await screen.findByText('머닛과 함께하는 중')).toBeInTheDocument();
  });

  it.each([
    ['두부3', '두부3과'],
    ['두부2', '두부2와'],
    ['두부10', '두부10과'],
    ['Bob', 'Bob와(과)'],
  ])('숫자·영문으로 끝나는 이름에도 조사를 맞춘다 — %s', (name, expected) => {
    expect(withParticle(name)).toBe(expected);
  });

  it('이름을 바꿔 저장하면 바로 반영된다', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: '이름 바꾸기' }));
    const input = screen.getByRole('textbox', { name: '마스코트 이름' });
    expect(input).toHaveValue('쪼꼬미');
    await user.clear(input);
    await user.type(input, '두부{Enter}');

    expect(authApi.updateMascotName).toHaveBeenCalledWith('두부');
    expect(await screen.findByText('두부와 함께하는 중')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: '마스코트 이름' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '이름 바꾸기' })).toHaveFocus();
  });

  it('형식에 맞지 않으면 보내지 않고 이유를 알린다', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: '이름 바꾸기' }));
    const input = screen.getByRole('textbox', { name: '마스코트 이름' });

    await user.clear(input);
    await user.click(screen.getByRole('button', { name: '저장' }));
    expect(input).toHaveAccessibleDescription(/이름을 입력해 주세요/);

    await user.type(input, '두부!');
    await user.click(screen.getByRole('button', { name: '저장' }));
    expect(input).toHaveAccessibleDescription(/한글·영문·숫자만/);

    expect(authApi.updateMascotName).not.toHaveBeenCalled();
    expect(input).toHaveAttribute('maxLength', '20');
  });

  // 금지어는 서버만 안다
  it('서버가 거절하면 그 이유를 입력 칸에 띄우고 편집을 유지한다', async () => {
    vi.mocked(authApi.updateMascotName).mockRejectedValue(
      new ApiError(400, 'INVALID_MASCOT_NAME', '사용할 수 없는 이름이에요'),
    );
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: '이름 바꾸기' }));
    const input = screen.getByRole('textbox', { name: '마스코트 이름' });
    await user.clear(input);
    await user.type(input, '금지어{Enter}');

    await waitFor(() => expect(input).toHaveAccessibleDescription(/사용할 수 없는 이름이에요/));
    expect(screen.getByText('쪼꼬미와 함께하는 중')).toBeInTheDocument();
  });

  it('Esc 로 취소하면 원래 이름으로 돌아간다', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: '이름 바꾸기' }));
    await user.type(screen.getByRole('textbox', { name: '마스코트 이름' }), '추가{Escape}');

    expect(screen.queryByRole('textbox', { name: '마스코트 이름' })).not.toBeInTheDocument();
    expect(screen.getByText('쪼꼬미와 함께하는 중')).toBeInTheDocument();
    expect(authApi.updateMascotName).not.toHaveBeenCalled();
  });
});
