import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { LoginPage } from '@/pages/LoginPage';
import { HomePage } from '@/pages/HomePage';
import { StatsPage } from '@/pages/StatsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ManagePage } from '@/pages/manage/ManagePage';

/**
 * 디자인 시스템 쇼케이스는 개발 빌드에만 둔다.
 *
 * <p>`import.meta.env.DEV` 가 운영 빌드에서 `false` 로 치환되며 이 배열 전체가 죽은 코드가 되고,
 * 동적 import 도 함께 사라진다 — 쇼케이스는 운영 번들에 들어가지 않는다.
 *
 * <p>인증 밖에 둔다. 로컬에 PostgreSQL 이 없어도 실제 브라우저에서 테마·키보드·확대·터치 치수를
 * 확인할 수 있어야 하는 것이 이 화면의 존재 이유다.
 */
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/styleguide',
        lazy: async () => ({
          Component: (await import('@/pages/styleguide/StyleguidePage')).StyleguidePage,
        }),
        // lazy 라우트로 직접 들어오면 청크를 받는 동안 그릴 것이 필요하다. 없으면 라우터가 경고한다
        HydrateFallback: () => <p className="visually-hidden">쇼케이스를 불러오는 중</p>,
      },
    ]
  : [];

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  ...devRoutes,
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/home" replace /> },
          { path: '/home', element: <HomePage /> },
          { path: '/stats', element: <StatsPage /> },
          { path: '/settings', element: <SettingsPage /> },

          // M1 기록 관리 — 세 대상이 한 화면의 보기 전환이라 경로도 하나다
          { path: '/manage', element: <ManagePage /> },

          // 옛 경로. 온보딩·도움말이 아직 가리킬 수 있어 남긴다.
          // 참조가 없다고 확인되면 제거한다 (M1 설계서 §2-1)
          {
            path: '/settings/categories',
            element: <Navigate to="/manage?view=categories" replace />,
          },
          {
            path: '/settings/payment-methods',
            element: <Navigate to="/manage?view=payment-methods" replace />,
          },
          {
            path: '/settings/recurring',
            element: <Navigate to="/manage?view=recurring" replace />,
          },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/home" replace /> },
]);
