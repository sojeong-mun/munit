import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { authApi } from '@/features/auth/api';
import { THEMES, useThemeStore } from '@/stores/themeStore';

const MENU = [
  { to: '/settings/categories', label: '카테고리 관리' },
  { to: '/settings/payment-methods', label: '결제수단 관리' },
  { to: '/settings/recurring', label: '고정 거래 관리' },
];

export function SettingsPage() {
  const { data: me } = useQuery({ queryKey: ['me'], queryFn: authApi.me });
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);

  return (
    <section>
      <h1>설정</h1>
      <p>{me ? `${me.mascotName}와 함께하는 중` : '불러오는 중…'}</p>

      <ul>
        {MENU.map(({ to, label }) => (
          <li key={to}>
            <Link to={to}>{label}</Link>
          </li>
        ))}
      </ul>

      <h2>테마</h2>
      <div role="radiogroup" aria-label="테마 선택">
        {THEMES.map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={theme === value}
            onClick={() => setTheme(value)}
          >
            {value}
          </button>
        ))}
      </div>
    </section>
  );
}
