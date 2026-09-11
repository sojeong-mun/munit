import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { authApi } from '@/features/auth/api';
import { THEMES, THEME_LABELS, useThemeStore } from '@/stores/themeStore';

const MENU = [
  { to: '/settings/categories', label: '카테고리 관리' },
  { to: '/settings/payment-methods', label: '결제수단 관리' },
  { to: '/settings/recurring', label: '고정 거래 관리' },
];

export function SettingsPage() {
  const { data: me, isPending, isError, refetch } = useQuery({
    queryKey: ['me'],
    queryFn: authApi.me,
  });
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);

  return (
    <section>
      <h1>설정</h1>

      {isPending && <p role="status">불러오는 중…</p>}
      {isError && (
        <p role="alert">
          내 정보를 불러오지 못했어요{' '}
          <button type="button" onClick={() => refetch()}>
            다시 시도
          </button>
        </p>
      )}
      {me && <p>{`${me.mascotName}와 함께하는 중`}</p>}

      <ul>
        {MENU.map(({ to, label }) => (
          <li key={to}>
            <Link to={to}>{label}</Link>
          </li>
        ))}
      </ul>

      <h2>테마</h2>
      {/* radiogroup 역할은 화살표 이동·roving tabindex 를 함께 갖춰야 해서 쓰지 않는다 */}
      <div className="theme-picker" role="group" aria-label="테마 선택">
        {THEMES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={theme === value}
            onClick={() => setTheme(value)}
          >
            {THEME_LABELS[value]}
          </button>
        ))}
      </div>
    </section>
  );
}
