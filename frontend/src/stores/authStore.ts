import { create } from 'zustand';

type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

interface AuthState {
  status: AuthStatus;
  /** 액세스 토큰은 메모리에만 둔다. localStorage에 넣으면 XSS로 탈취된다 */
  accessToken: string | null;
  setAccessToken: (token: string | null) => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  accessToken: null,
  setAccessToken: (token) =>
    set({ accessToken: token, status: token ? 'authenticated' : 'anonymous' }),
  signOut: () => set({ accessToken: null, status: 'anonymous' }),
}));
