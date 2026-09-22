import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { Category } from '@/features/category/api';
import type { PaymentMethod } from '@/features/paymentMethod/api';
import { FilterBar, type TypeFilter } from './FilterBar';

const CATEGORY: Category = {
  id: 1,
  type: 'EXPENSE',
  name: '식비',
  icon: null,
  color: null,
  sortOrder: 1,
  isDefault: true,
  deleted: false,
};
const METHOD: PaymentMethod = { id: 2, name: '현금', type: 'CASH', sortOrder: 1, isDefault: true, deleted: false };

function narrowScreen() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

function renderBar(type: TypeFilter, categoryIds: number[], methodIds: number[]) {
  return render(
    <FilterBar
      periodText="2026.09"
      periodUnit="달"
      onPrev={vi.fn()}
      onNext={vi.fn()}
      view="month"
      onViewChange={vi.fn()}
      type={type}
      onTypeChange={vi.fn()}
      categories={[CATEGORY]}
      selectedCategoryIds={categoryIds}
      onToggleCategory={vi.fn()}
      paymentMethods={[METHOD]}
      selectedPaymentMethodIds={methodIds}
      onTogglePaymentMethod={vi.fn()}
    />,
  );
}

describe('FilterBar — 좁은 화면', () => {
  afterEach(() => vi.unstubAllGlobals());

  it("n 은 유형('전체' 아님) + 카테고리 수 + 결제수단 수다", () => {
    narrowScreen();
    renderBar('EXPENSE', [1], [2]);

    expect(screen.getByRole('button', { name: '필터 3' })).toBeInTheDocument();
  });

  it("유형 '전체'는 세지 않는다", () => {
    narrowScreen();
    renderBar('ALL', [], []);

    expect(screen.getByRole('button', { name: '필터 0' })).toBeInTheDocument();
  });

  it('기간 이동과 보기 전환은 접히지 않는다', () => {
    narrowScreen();
    renderBar('ALL', [], []);

    expect(screen.getByRole('button', { name: '이전 달' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: '보기 전환' })).toHaveAttribute('data-dense', 'true');
    expect(screen.queryByRole('group', { name: '유형' })).not.toBeInTheDocument();
  });
});
