import { create } from 'zustand';

interface ToastState {
  message: string | null;
  /** 같은 문구를 연달아 띄워도 타이머가 다시 시작되도록 매번 바뀐다 */
  key: number;
  show: (message: string) => void;
  dismiss: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  key: 0,
  show: (message) => set((s) => ({ message, key: s.key + 1 })),
  dismiss: () => set({ message: null }),
}));
