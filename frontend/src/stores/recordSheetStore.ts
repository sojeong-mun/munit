import { create } from 'zustand';
import type { Transaction } from '@/features/transaction/api';

/**
 * F1(RecordSheet)은 `AppLayout`에 한 번만 마운트된 공통 시트다. 화면마다 자기 상태로
 * 열고 닫으면 같은 시트가 라우트 수만큼 중복 마운트된다. R1(달력·일간 기록)에서
 * "기록 추가"(FAB·이날 기록 추가)·"수정"(영수증)을 누르면 이 스토어를 거쳐 그 한 장의
 * 시트를 연다. M1(RecurringPanel)의 반복 규칙 시트는 그 화면 로컬 상태를 그대로 쓴다 —
 * 관리 목록 안에서만 여닫히고 다른 화면과 공유할 이유가 없다.
 */
interface RecordSheetState {
  open: boolean;
  /** 수정 대상. 없으면 새 기록이다 */
  transaction: Transaction | null;
  /** 새 기록의 초기 날짜. 일간 기록에서 "이날 기록 추가"를 누르면 그 날짜로 연다 */
  initialDate: Date | null;
  openCreate: (initialDate?: Date) => void;
  openEdit: (transaction: Transaction) => void;
  close: () => void;
}

export const useRecordSheetStore = create<RecordSheetState>((set) => ({
  open: false,
  transaction: null,
  initialDate: null,
  openCreate: (initialDate) => set({ open: true, transaction: null, initialDate: initialDate ?? null }),
  openEdit: (transaction) => set({ open: true, transaction, initialDate: null }),
  close: () => set({ open: false }),
}));
