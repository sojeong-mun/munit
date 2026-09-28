import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Category } from '@/features/category/api';
import type { PaymentMethod } from '@/features/paymentMethod/api';
import { StatsFilterBar } from './StatsFilterBar';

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

function renderBar(categoryIds: number[], methodIds: number[], dataFiltersHidden = false) {
  return render(
    <StatsFilterBar
      anchorIso="2026-09-22"
      period="MONTH"
      onPeriodChange={vi.fn()}
      onShift={vi.fn()}
      type="EXPENSE"
      onTypeChange={vi.fn()}
      view="summary"
      onViewChange={vi.fn()}
      categories={[CATEGORY]}
      selectedCategoryIds={categoryIds}
      onToggleCategory={vi.fn()}
      paymentMethods={[METHOD]}
      selectedPaymentMethodIds={methodIds}
      onTogglePaymentMethod={vi.fn()}
      dataFiltersHidden={dataFiltersHidden}
    />,
  );
}

describe('StatsFilterBar — 좁은 화면', () => {
  afterEach(() => vi.unstubAllGlobals());

  // A1 유형에는 '전체'가 없어 늘 하나가 걸려 있다 — 세면 n 이 0 이 되는 일이 없다
  it('n 은 카테고리 수 + 결제수단 수이고 유형은 세지 않는다', () => {
    narrowScreen();
    renderBar([1], [2]);

    expect(screen.getByRole('button', { name: '필터 2' })).toBeInTheDocument();
  });

  it('기간 단위·유형·칩은 펼쳤을 때만 보인다', async () => {
    narrowScreen();
    const user = userEvent.setup();
    renderBar([], []);

    expect(screen.queryByRole('group', { name: '기간 단위' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '필터 0' }));

    expect(screen.getByRole('group', { name: '기간 단위' })).toHaveAttribute('data-dense', 'true');
    expect(screen.getByRole('group', { name: '거래 유형' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '식비' })).toBeInTheDocument();
  });
});

describe('StatsFilterBar — dataFiltersHidden', () => {
  afterEach(() => vi.unstubAllGlobals());

  // 예산 보기는 예산마다 대상이 정해져 있어 유형·카테고리·결제수단 필터가 의미 없다
  it('true 면 유형·카테고리·결제수단 필터를 숨기고 필터 수를 0으로 본다', () => {
    renderBar([1], [2], true);

    expect(screen.queryByRole('group', { name: '거래 유형' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: '카테고리 필터' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: '결제수단 필터' })).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: '기간 단위' })).toBeInTheDocument();
  });

  it('좁은 화면에서는 카테고리·결제수단이 선택돼 있어도 필터 0 토글로 접힌다', () => {
    narrowScreen();
    renderBar([1], [2], true);

    expect(screen.getByRole('button', { name: '필터 0' })).toBeInTheDocument();
  });
});
