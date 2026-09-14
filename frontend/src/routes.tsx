import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { LoginPage } from '@/pages/LoginPage';
import { HomePage } from '@/pages/HomePage';
import { StatsPage } from '@/pages/StatsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ManagePage } from '@/pages/manage/ManagePage';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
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
