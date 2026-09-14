import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button, Input } from '@/components/ui';
import { authApi } from '@/features/auth/api';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import styles from './LoginPage.module.css';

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
    <main className={styles.page}>
      <div className={styles.brand}>
        <h1 className={styles.title}>MUNIT</h1>
        <p className={styles.tagline}>내 소비 연구소</p>
      </div>

      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <Input
          label="이메일"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="비밀번호"
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          error={errors.password?.message}
          {...register('password')}
        />

        {/* 필드 오류가 아니라 제출 실패다. 재시도 버튼이 곧 제출 버튼이라 ErrorRetry 를 쓰지 않는다 */}
        {formError && (
          <p role="alert" className={styles.error}>
            {formError}
          </p>
        )}

        <Button type="submit" size="lg" loading={isSubmitting}>
          {mode === 'login' ? '로그인' : '가입하기'}
        </Button>
      </form>

      <Button
        variant="ghost"
        className={styles.switchMode}
        onClick={() => {
          setMode(mode === 'login' ? 'signup' : 'login');
          setFormError(null);
        }}
      >
        {mode === 'login' ? '계정이 없으신가요? 가입하기' : '이미 계정이 있어요'}
      </Button>
    </main>
  );
}
