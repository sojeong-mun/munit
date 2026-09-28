import { Outlet } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Fab, Toaster } from '@/components/ui';
import { RecordSheet } from '@/components/record/RecordSheet';
import { useRecordSheetStore } from '@/stores/recordSheetStore';
import { AppHeader } from './AppHeader';
import styles from './AppLayout.module.css';

// 테마를 문서 루트에 거는 일은 ThemeRoot 가 라우터 바깥에서 맡는다 —
// 여기 두면 로그인 화면이 테마 변경을 따라가지 못한다
export function AppLayout() {
  // F1 은 이 자리에 한 번만 마운트된다. R1 의 "기록 추가"·"수정"은
  // recordSheetStore 를 거쳐 같은 시트를 연다 (기록 설계서 §10)
  const { open, transaction, initialDate, close } = useRecordSheetStore();
  const openCreate = useRecordSheetStore((s) => s.openCreate);

  return (
    <div className={styles.shell}>
      <AppHeader />

      <main className={styles.content}>
        <Outlet />
      </main>

      {/* 헤더 자리를 테마 표시에 내주었으므로 넓은 화면에서도 FAB 를 띄운다 */}
      <Fab label="기록 추가" className={styles.fab} onClick={() => openCreate()}>
        <Plus size={24} aria-hidden />
      </Fab>

      <RecordSheet open={open} onClose={close} transaction={transaction} initialDate={initialDate} />
      <Toaster />
    </div>
  );
}
