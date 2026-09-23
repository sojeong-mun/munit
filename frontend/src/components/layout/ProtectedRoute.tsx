import { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { restoreSession } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';

/**
 * 액세스 토큰은 메모리에만 있어 새로고침하면 사라진다.
 * 부팅 시 리프레시 쿠키로 세션을 한 번 복구해 본 뒤 로그인 여부를 판단한다.
 */
export function ProtectedRoute() {
  const status = useAuthStore((s) => s.status);
  const setAccessToken = useAuthStore((s) => s.setAccessToken);
  const signedOutByUser = useAuthStore((s) => s.signedOutByUser);
  const location = useLocation();
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current || status !== 'loading') {
      return;
    }
    attempted.current = true;

    restoreSession()
      .then((accessToken) => setAccessToken(accessToken))
      .catch(() => setAccessToken(null));
  }, [status, setAccessToken]);

  if (status === 'loading') {
    return <p role="status">불러오는 중…</p>;
  }
  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={signedOutByUser ? null : { from: location.pathname }} />;
  }
  return <Outlet />;
}
