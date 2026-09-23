import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { Button, Card, ErrorRetry, ListItem, Modal, Skeleton } from '@/components/ui';
import { MascotNameEditor } from '@/components/settings/MascotNameEditor';
import { ThemePicker } from '@/components/settings/ThemePicker';
import { authApi } from '@/features/auth/api';
import { useAuthStore } from '@/stores/authStore';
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

  const queryClient = useQueryClient();
  const signOut = useAuthStore((s) => s.signOut);
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  // 서버가 리프레시 토큰을 폐기하지 못하면 새로고침 때 다시 로그인된다 — 실패하면 나가지 않고 알린다.
  // 캐시는 다음 계정이 이전 계정의 데이터를 잠깐이라도 보지 않도록 통째로 비운다.
  // 로그인 화면 이동은 ProtectedRoute 한 곳에서만 한다. 여기서도 navigate 하면 두 이동 중 늦은 쪽이 이긴다
  const logout = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      queryClient.clear();
      signOut({ byUser: true });
    },
  });

  function closeLogout() {
    setConfirmingLogout(false);
    logout.reset();
  }

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.title}>나의 연구소</h1>
        <p className={styles.description}>기록하는 방식도, 연구소의 모습도 나답게.</p>
      </header>

      {/* 내 정보는 자기 자리에서만 로딩·에러가 된다. 아래 메뉴와 테마는 그와 무관하게 쓸 수 있다 */}
      <Card>
        {isPending && <Skeleton label="내 정보를 불러오는 중" />}
        {isError && (
          <ErrorRetry message="내 정보를 불러오지 못했어요" onRetry={() => refetch()} />
        )}
        {me && <MascotNameEditor me={me} />}
      </Card>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>기록 관리</h2>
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
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Theme Lab</h2>
        <p className={styles.description}>마음에 드는 색과 함께 기록해요. 선택하면 바로 적용돼요.</p>
        <ThemePicker label="테마 선택" value={theme} onChange={setTheme} />
      </section>

      <section className={styles.account}>
        <h2 className={styles.sectionTitle}>계정</h2>
        <Button variant="outline" onClick={() => setConfirmingLogout(true)}>
          로그아웃
        </Button>
      </section>

      <Modal
        open={confirmingLogout}
        onClose={closeLogout}
        title="로그아웃할까요?"
        footer={
          <>
            <Button variant="outline" onClick={closeLogout}>
              취소
            </Button>
            <Button variant="danger" loading={logout.isPending} onClick={() => logout.mutate()}>
              로그아웃
            </Button>
          </>
        }
      >
        <p>다시 쓰려면 이메일과 비밀번호로 로그인해야 해요.</p>
        {logout.isError && (
          <p role="alert" className={styles.error}>
            로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.
          </p>
        )}
      </Modal>
    </div>
  );
}
