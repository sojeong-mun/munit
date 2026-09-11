import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { authApi } from '@/features/auth/api';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';

const schema = z.object({
  email: z.string().min(1, '이메일을 입력해주세요').email('이메일 형식이 올바르지 않아요'),
  password: z.string().min(8, '비밀번호는 8자 이상이에요'),
});

type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [formError, setFormError] = useState<string | null>(null);
  const status = useAuthStore((s) => s.status);
  const setAccessToken = useAuthStore((s) => s.setAccessToken);
  const navigate = useNavigate();
  const location = useLocation();

  // ProtectedRoute 가 넘긴 원래 목적지로 돌려보낸다
  const from = (location.state as { from?: string } | null)?.from ?? '/home';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  if (status === 'authenticated') {
    return <Navigate to={from} replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result =
        mode === 'login'
          ? await authApi.login(values.email, values.password)
          : await authApi.signup(values.email, values.password);
      setAccessToken(result.accessToken);
      navigate(from, { replace: true });
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : '잠시 후 다시 시도해주세요');
    }
  });

  return (
    <main className="auth-page">
      <h1>MUNIT</h1>
      <p>내 소비 연구소</p>

      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="email">이메일</label>
        <input id="email" type="email" autoComplete="email" {...register('email')} />
        {errors.email && <p role="alert">{errors.email.message}</p>}

        <label htmlFor="password">비밀번호</label>
        <input
          id="password"
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          {...register('password')}
        />
        {errors.password && <p role="alert">{errors.password.message}</p>}

        {formError && <p role="alert">{formError}</p>}

        <button type="submit" disabled={isSubmitting}>
          {mode === 'login' ? '로그인' : '가입하기'}
        </button>
      </form>

      <button type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
        {mode === 'login' ? '계정이 없으신가요? 가입하기' : '이미 계정이 있어요'}
      </button>
    </main>
  );
}
