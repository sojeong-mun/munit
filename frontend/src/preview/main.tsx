import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ThemeRoot } from '@/components/layout/ThemeRoot';
import { HomePage } from '@/pages/HomePage';
import { StatsPage } from '@/pages/StatsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ManagePage } from '@/pages/manage/ManagePage';
import { LoginPage } from '@/pages/LoginPage';
import { useThemeStore } from '@/stores/themeStore';
import { useAuthStore } from '@/stores/authStore';
import '@/styles/index.css';
import './preview.css';

function PreviewTools() {
  const navigate = useNavigate();
  return (
    <aside className="preview-tools" aria-label="화면 미리보기 도구">
      <span><b>화면 미리보기</b> · 예시 데이터 · 저장되지 않음</span>
      <div>
        <button type="button" onClick={() => {
          useAuthStore.setState({ status: 'authenticated', accessToken: null });
          navigate('/');
        }}>기록 화면</button>
        <button type="button" onClick={() => {
          useAuthStore.setState({ status: 'anonymous', accessToken: null });
          navigate('/login');
        }}>인증 화면</button>
      </div>
    </aside>
  );
}

// 이 진입점은 개발 서버 전용이며 운영 index.html에서는 가져오지 않는다.
if (import.meta.env.DEV) {
  const { installPreviewData } = await import('./previewData');
  installPreviewData();
  useThemeStore.persist.setOptions({
    storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  useAuthStore.setState({ status: 'authenticated', accessToken: null });
  createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={client}>
      <ThemeRoot>
        <MemoryRouter>
          <PreviewTools />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<AppLayout />}>
              <Route index element={<HomePage />} />
              <Route path="/analysis" element={<StatsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/manage" element={<ManagePage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </ThemeRoot>
    </QueryClientProvider>,
  );
}
