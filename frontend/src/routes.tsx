import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { LoginPage } from '@/pages/LoginPage';
import { HomePage } from '@/pages/HomePage';

/** 라우트를 오갈 때만 보이는 얇은 전환 문구. 페이지 자체의 Skeleton 과 겹치지 않게 짧게 둔다 */
function RouteLoading() {
  return <p className="visually-hidden">화면을 불러오는 중</p>;
}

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

/**
 * 화면 경로는 설계서를 따른다 — R1 기록 `/`, A1 분석 `/analysis`(2026-09-21 이관).
 *
 * <p>옛 경로 `/home`·`/stats` 는 보호 라우트 <b>밖</b>에서 새 경로로 돌린다. 안에 두면 로그아웃 상태의
 * 옛 북마크가 옛 경로를 `from` 으로 들고 로그인 화면에 가, 로그인 뒤 한 번 더 돌아 들어온다.
 */
export const appRoutes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  ...devRoutes,
  { path: '/home', element: <Navigate to="/" replace /> },
  { path: '/stats', element: <Navigate to="/analysis" replace /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <HomePage /> },

          // 첫 진입 화면(R1)만 즉시 받는 번들에 남긴다. 나머지는 그 화면으로 갈 때만 받는다
          // — 번들 500kB 경고 해소(할 일 #11). styleguide 와 같은 router lazy 패턴을 쓴다
          {
            path: '/analysis',
            lazy: async () => ({ Component: (await import('@/pages/StatsPage')).StatsPage }),
            HydrateFallback: RouteLoading,
          },
          {
            path: '/settings',
            lazy: async () => ({ Component: (await import('@/pages/SettingsPage')).SettingsPage }),
            HydrateFallback: RouteLoading,
          },

          // M1 기록 관리 — 세 대상이 한 화면의 보기 전환이라 경로도 하나다
          {
            path: '/manage',
            lazy: async () => ({ Component: (await import('@/pages/manage/ManagePage')).ManagePage }),
            HydrateFallback: RouteLoading,
          },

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
  { path: '*', element: <Navigate to="/" replace /> },
];

export const router = createBrowserRouter(appRoutes);
