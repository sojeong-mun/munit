import { apiFetch } from '@/lib/apiClient';

export interface TokenResponse {
  accessToken: string;
  expiresIn: number;
}

export interface Me {
  id: number;
  email: string;
  mascotName: string;
}

export const authApi = {
  signup: (email: string, password: string) =>
    apiFetch<TokenResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    apiFetch<TokenResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () => apiFetch<void>('/api/auth/logout', { method: 'POST' }),

  me: () => apiFetch<Me>('/api/users/me'),

  updateMascotName: (mascotName: string) =>
    apiFetch<Me>('/api/users/me', {
      method: 'PATCH',
      body: JSON.stringify({ mascotName }),
    }),
};
