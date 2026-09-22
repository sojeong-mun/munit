import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConditionBar } from './ConditionBar';

function matchMediaStub(narrow: boolean) {
  return (query: string) =>
    ({
      matches: narrow,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList;
}

function renderBar(filterCount = 2) {
  return render(
    <ConditionBar
      filterCount={filterCount}
      period={(dense) => <span data-testid="period" data-dense={dense} />}
      filters={(dense) => (
        <button type="button" data-dense={dense}>
          식비
        </button>
      )}
      view={(dense) => <span data-testid="view" data-dense={dense} />}
    />,
  );
}

describe('ConditionBar', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('넓은 화면은 필터를 늘 보이고 접기 버튼이 없다', () => {
    vi.stubGlobal('matchMedia', matchMediaStub(false));
    renderBar();

    expect(screen.getByRole('button', { name: '식비' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /필터/ })).not.toBeInTheDocument();
    expect(screen.getByTestId('period')).toHaveAttribute('data-dense', 'false');
  });

  it('좁은 화면은 `필터 n` 아래로 접고, 누르면 펼친다', async () => {
    vi.stubGlobal('matchMedia', matchMediaStub(true));
    const user = userEvent.setup();
    renderBar(3);

    const toggle = screen.getByRole('button', { name: '필터 3' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: '식비' })).not.toBeInTheDocument();
    expect(screen.getByTestId('period')).toHaveAttribute('data-dense', 'true');
    expect(screen.getByTestId('view')).toHaveAttribute('data-dense', 'true');

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const panel = screen.getByRole('group', { name: '필터' });
    expect(toggle).toHaveAttribute('aria-controls', panel.id);
    expect(screen.getByRole('button', { name: '식비' })).toHaveAttribute('data-dense', 'true');

    await user.click(toggle);
    expect(screen.queryByRole('button', { name: '식비' })).not.toBeInTheDocument();
  });

  // 접힌 칩이 Tab 순서에 남으면 보이지 않는 곳으로 포커스가 간다
  it('접혀 있을 때 필터가 Tab 순서에 없다', async () => {
    vi.stubGlobal('matchMedia', matchMediaStub(true));
    const user = userEvent.setup();
    renderBar();

    await user.tab();
    expect(screen.getByRole('button', { name: '필터 2' })).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });
});
