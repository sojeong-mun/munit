import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Transaction } from '@/features/transaction/api';
import { MonthCalendar } from './MonthCalendar';

// 한 달 최대 42칸 × 우표 SVG 렌더링은 jsdom 에서 다른 테스트보다 무겁다.
// 병렬 실행 중 CPU 를 나눠 쓰면 기본 5000ms 를 넘기기 쉬워 넉넉히 잡는다
const TEST_TIMEOUT = 20000;

function makeTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 1,
    type: 'EXPENSE',
    amount: 10000,
    category: null,
    occurredAt: '2026-09-12T10:00:00.000Z',
    recurring: false,
    ...overrides,
  };
}

const MONTH = new Date(2026, 8, 1);

describe('MonthCalendar', () => {
  it(
    '일요일 시작 요일 헤더 7개를 낸다',
    () => {
      render(
        <MonthCalendar
          month={MONTH}
          byDate={new Map()}
          today="2026-09-12"
          selectedDate="2026-09-12"
          theme="original"
          narrow={false}
          peakDate={null}
          onSelect={vi.fn()}
        />,
      );
      const headers = screen.getAllByRole('columnheader');
      expect(headers.map((h) => h.textContent)).toEqual(['일', '월', '화', '수', '목', '금', '토']);
    },
    TEST_TIMEOUT,
  );

  it(
    '칸을 누르면 그 날짜로 onSelect 를 부른다',
    async () => {
      const onSelect = vi.fn();
      render(
        <MonthCalendar
          month={MONTH}
          byDate={new Map()}
          today="2026-09-12"
          selectedDate="2026-09-01"
          theme="original"
          narrow={false}
          peakDate={null}
          onSelect={onSelect}
        />,
      );
      await userEvent.click(screen.getByRole('button', { name: /9월 12일/ }));
      expect(onSelect).toHaveBeenCalledWith('2026-09-12');
    },
    TEST_TIMEOUT,
  );

  it(
    '선택된 날만 aria-pressed 가 true 다',
    () => {
      render(
        <MonthCalendar
          month={MONTH}
          byDate={new Map()}
          today="2026-09-12"
          selectedDate="2026-09-12"
          theme="original"
          narrow={false}
          peakDate={null}
          onSelect={vi.fn()}
        />,
      );
      expect(screen.getByRole('button', { name: /9월 12일/, pressed: true })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /9월 1일/, pressed: false })).toBeInTheDocument();
    },
    TEST_TIMEOUT,
  );

  it(
    '기록이 있는 날은 합계를, 없는 날은 "기록 없음"을 aria-label 에 담는다',
    () => {
      const byDate = new Map([['2026-09-12', [makeTransaction({ amount: 24500 })]]]);
      render(
        <MonthCalendar
          month={MONTH}
          byDate={byDate}
          today="2026-09-12"
          selectedDate="2026-09-12"
          theme="original"
          narrow={false}
          peakDate={null}
          onSelect={vi.fn()}
        />,
      );
      expect(screen.getByRole('button', { name: /9월 12일.*합계/ })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /9월 1일.*기록 없음/ })).toBeInTheDocument();
    },
    TEST_TIMEOUT,
  );

  it(
    '최다 지출일은 aria-label 에 "이달 최다 지출일"을 담는다',
    () => {
      const byDate = new Map([['2026-09-12', [makeTransaction({ amount: 100000 })]]]);
      render(
        <MonthCalendar
          month={MONTH}
          byDate={byDate}
          today="2026-09-01"
          selectedDate="2026-09-01"
          theme="original"
          narrow={false}
          peakDate="2026-09-12"
          onSelect={vi.fn()}
        />,
      );
      expect(screen.getByRole('button', { name: /9월 12일.*이달 최다 지출일/ })).toBeInTheDocument();
    },
    TEST_TIMEOUT,
  );
});
