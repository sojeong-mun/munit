import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useToastStore } from '@/stores/toastStore';
import { Toaster } from './Toaster';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  act(() => useToastStore.getState().dismiss());
});

describe('Toaster', () => {
  it('메시지를 status 영역에 알리고 5초 뒤 사라진다', () => {
    vi.useFakeTimers();
    try {
      render(<Toaster />);
      act(() => useToastStore.getState().show('식비 · 주 예산 82% 썼어요'));
      expect(screen.getByRole('status')).toHaveTextContent('식비 · 주 예산 82% 썼어요');
      act(() => vi.advanceTimersByTime(5000));
      expect(screen.getByRole('status')).toHaveTextContent('');
    } finally {
      vi.useRealTimers();
    }
  });

  it('닫기 버튼으로 바로 닫는다', async () => {
    render(<Toaster />);
    act(() => useToastStore.getState().show('전체 · 월 예산을 넘었어요'));
    await userEvent.click(screen.getByRole('button', { name: '알림 닫기' }));
    expect(screen.getByRole('status')).toHaveTextContent('');
  });
});
