import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { Card, ErrorRetry, ListItem, Skeleton } from '@/components/ui';
import { ThemePicker } from '@/components/settings/ThemePicker';
import { authApi } from '@/features/auth/api';
import { useThemeStore } from '@/stores/themeStore';
import styles from './SettingsPage.module.css';

/* 세 항목 모두 M1 한 화면의 보기다. 설정에서 바로 그 보기로 들어간다 */
const MENU = [
  { to: '/manage?view=categories', label: '카테고리 관리' },
  { to: '/manage?view=payment-methods', label: '결제수단 관리' },
  { to: '/manage?view=recurring', label: '고정 거래 관리' },
] as const;

export function SettingsPage() {
  const navigate = useNavigate();
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);

  const { data: me, isPending, isError, refetch } = useQuery({
    queryKey: ['me'],
    queryFn: authApi.me,
  });

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>설정</h1>

      {/* 내 정보는 자기 자리에서만 로딩·에러가 된다. 아래 메뉴와 테마는 그와 무관하게 쓸 수 있다 */}
      <Card>
        {isPending && <Skeleton label="내 정보를 불러오는 중" />}
        {isError && (
          <ErrorRetry message="내 정보를 불러오지 못했어요" onRetry={() => refetch()} />
        )}
        {me && <p className={styles.greeting}>{`${me.mascotName}와 함께하는 중`}</p>}
      </Card>

      <nav aria-label="관리 메뉴">
        <ul className={styles.menu}>
          {MENU.map(({ to, label }) => (
            <ListItem
              key={to}
              title={label}
              trailing={<ChevronRight size={20} aria-hidden />}
              onClick={() => navigate(to)}
            />
          ))}
        </ul>
      </nav>

      <section>
        <h2 className={styles.sectionTitle}>테마</h2>
        <ThemePicker label="테마 선택" value={theme} onChange={setTheme} />
      </section>
    </div>
  );
}
