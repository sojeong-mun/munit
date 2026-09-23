import { create } from 'zustand';

type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

interface AuthState {
  status: AuthStatus;
  /** 액세스 토큰은 메모리에만 둔다. localStorage에 넣으면 XSS로 탈취된다 */
  accessToken: string | null;
  /** 사용자가 직접 로그아웃했다. 만료와 달리 다시 로그인한 뒤 돌아갈 경로를 남기지 않는다 */
  signedOutByUser: boolean;
  setAccessToken: (token: string | null) => void;
  signOut: (options?: { byUser?: boolean }) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  accessToken: null,
  signedOutByUser: false,
  setAccessToken: (token) =>
    set({ accessToken: token, status: token ? 'authenticated' : 'anonymous', signedOutByUser: false }),
  signOut: (options) =>
    set({ accessToken: null, status: 'anonymous', signedOutByUser: options?.byUser ?? false }),
}));
