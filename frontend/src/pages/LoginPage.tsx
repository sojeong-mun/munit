import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { MunitWordmark } from '@/components/brand/MunitWordmark';
import { ThemeMascot } from '@/components/brand/ThemeMascot';
import { useThemeStore } from '@/stores/themeStore';
import { Button, Input, SegmentedControl } from '@/components/ui';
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
  const theme = useThemeStore((s) => s.theme);
  const status = useAuthStore((s) => s.status);
  const setAccessToken = useAuthStore((s) => s.setAccessToken);
  const navigate = useNavigate();
  const location = useLocation();

  // ProtectedRoute 가 넘긴 원래 목적지로 돌려보낸다
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const {
    register,
    handleSubmit,
    clearErrors,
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

  const denied = Boolean(formError || errors.email || errors.password);

  return (
    <main className={styles.page}>
      <div className={styles.brand}>
        <h1 className={styles.title}>
          <span className="visually-hidden">머닛 — 내 소비 연구소</span>
          <MunitWordmark className={styles.wordmark} aria-hidden />
        </h1>
        <p className={styles.tagline}><b>머닛</b><span>내 소비 연구소</span></p>
      </div>

      <section className={styles.card} aria-labelledby="access-title">
        <div className={styles.cardHead}>
          <span>[ ACCESS ]</span>
          <span className={styles.dots} aria-hidden />
          <span className={styles.status} data-error={denied}>
            {isSubmitting ? 'AUTHENTICATING' : denied ? 'DENIED' : 'STANDBY'}
          </span>
        </div>
        <div className={styles.cardBody}>
          <div className={styles.welcome}>
            <ThemeMascot theme={theme} scale={3} aria-hidden />
            <div>
              <h2 id="access-title">{mode === 'login' ? '다시 만났네요' : '나만의 소비 연구소'}</h2>
              <p>{mode === 'login' ? '오늘의 기록을 이어가 볼까요?' : '작은 기록부터 시작해 보세요.'}</p>
            </div>
          </div>
          <SegmentedControl
            label="인증 방식"
            options={[{ value: 'login', label: '로그인' }, { value: 'signup', label: '회원가입' }]}
            value={mode}
            disabled={isSubmitting}
            onValueChange={(next) => {
              setMode(next as 'login' | 'signup');
              setFormError(null);
              clearErrors();
            }}
          />
          <form className={styles.form} onSubmit={onSubmit} noValidate>
            <Input
              label="이메일"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              disabled={isSubmitting}
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="비밀번호"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              hint={mode === 'signup' ? '8자 이상 입력해 주세요' : undefined}
              disabled={isSubmitting}
              error={errors.password?.message}
              {...register('password')}
            />
            {formError && <p role="alert" className={styles.error}>{formError}</p>}
            <Button type="submit" size="lg" loading={isSubmitting}>
              {mode === 'login' ? '로그인' : '가입하기'}
            </Button>
          </form>
        </div>
      </section>
      <p className={styles.footnote}>한 번의 소비, 하나의 발견.</p>
    </main>
  );
}
