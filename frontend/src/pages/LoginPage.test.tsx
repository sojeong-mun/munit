import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '@/features/auth/api';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { LoginPage } from './LoginPage';

vi.mock('@/features/auth/api', () => ({ authApi: { login: vi.fn(), signup: vi.fn() } }));

function start() {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: '/analysis' } }]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/analysis" element={<p>분석 목적지</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

function fillCredentials() {
  fireEvent.change(screen.getByLabelText('이메일'), { target: { value: 'test@example.com' } });
  fireEvent.change(screen.getByLabelText('비밀번호'), { target: { value: 'example-password' } });
}

describe('인증 화면 전환', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    useAuthStore.setState({ status: 'anonymous', accessToken: null });
  });

  it('요청 중 모드 전환과 재제출을 막고 원래 목적지로 복귀한다', async () => {
    let resolve!: (value: { accessToken: string; expiresIn: number }) => void;
    vi.mocked(authApi.login).mockReturnValue(new Promise((done) => { resolve = done; }));
    start();
    fillCredentials();
    const submit = screen.getAllByRole('button', { name: '로그인' }).find((button) => button.getAttribute('type') === 'submit')!;
    fireEvent.click(submit);
    await waitFor(() => expect(submit).toBeDisabled());
    expect(screen.getByRole('button', { name: '회원가입' })).toBeDisabled();
    fireEvent.click(submit);
    expect(authApi.login).toHaveBeenCalledTimes(1);
    await act(async () => resolve({ accessToken: 'test-token', expiresIn: 900 }));
    expect(await screen.findByText('분석 목적지')).toBeInTheDocument();
  });

  it('회원가입 전환 시 필드 오류를 지우고 입력값은 보존한다', async () => {
    const user = userEvent.setup();
    start();
    fireEvent.change(screen.getByLabelText('이메일'), { target: { value: 'bad-email' } });
    fireEvent.click(screen.getAllByRole('button', { name: '로그인' }).find((button) => button.getAttribute('type') === 'submit')!);
    expect(await screen.findAllByRole('alert')).toHaveLength(2);
    await user.click(within(screen.getByRole('group', { name: '인증 방식' })).getByRole('button', { name: '회원가입' }));
    expect(screen.queryAllByRole('alert')).toHaveLength(0);
    expect(screen.getByLabelText('이메일')).toHaveValue('bad-email');
    expect(screen.getByLabelText('비밀번호')).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByRole('button', { name: '가입하기' })).toBeInTheDocument();
  });

  it('서버 실패 후 같은 폼에서 다시 제출할 수 있다', async () => {
    vi.mocked(authApi.login).mockRejectedValue(new ApiError(401, 'INVALID', '이메일 또는 비밀번호를 확인해 주세요'));
    start();
    fillCredentials();
    const submit = screen.getAllByRole('button', { name: '로그인' }).find((button) => button.getAttribute('type') === 'submit')!;
    fireEvent.click(submit);
    expect(await screen.findByRole('alert')).toHaveTextContent('이메일 또는 비밀번호를 확인해 주세요');
    expect(submit).toBeEnabled();
    expect(screen.getByText('DENIED')).toBeInTheDocument();
  });
});
