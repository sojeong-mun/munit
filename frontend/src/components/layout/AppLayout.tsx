import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { BottomTabBar } from './BottomTabBar';
import { useThemeStore } from '@/stores/themeStore';

export function AppLayout() {
  const theme = useThemeStore((s) => s.theme);
  const [recordSheetOpen, setRecordSheetOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <div className="app-shell">
      <main className="app-shell__content">
        <Outlet />
      </main>
      <BottomTabBar onRecordClick={() => setRecordSheetOpen(true)} />
      {/* TODO: 기록 작성 바텀시트 연결 */}
      {recordSheetOpen && (
        <div role="dialog" aria-label="기록 작성">
          <button type="button" onClick={() => setRecordSheetOpen(false)}>
            닫기
          </button>
        </div>
      )}
    </div>
  );
}
