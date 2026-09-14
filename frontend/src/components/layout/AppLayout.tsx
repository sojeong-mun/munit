import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Fab } from '@/components/ui';
import { useThemeStore } from '@/stores/themeStore';
import { AppHeader } from './AppHeader';
import styles from './AppLayout.module.css';

export function AppLayout() {
  const theme = useThemeStore((s) => s.theme);
  const [recordSheetOpen, setRecordSheetOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <div className={styles.shell}>
      <AppHeader />

      <main className={styles.content}>
        <Outlet />
      </main>

      {/* 헤더 자리를 테마 표시에 내주었으므로 넓은 화면에서도 FAB 를 띄운다 */}
      <Fab label="기록 추가" className={styles.fab} onClick={() => setRecordSheetOpen(true)}>
        <Plus size={24} aria-hidden />
      </Fab>

      {/* TODO: 기록 작성 바텀시트 연결 — 계획 ③의 BottomSheet 가 준비되면 교체한다 */}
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
