import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ResponsiveSheet } from './ResponsiveSheet';

/** setup.ts 의 matchMedia 목을 이 테스트 동안만 폭 조건에 반응하게 바꾼다 */
function setViewport(wide: boolean) {
  vi.mocked(window.matchMedia).mockImplementation(
    (query: string) =>
      ({
        matches: wide,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );
}

function renderSheet() {
  return render(
    <ResponsiveSheet open onClose={vi.fn()} title="기록 추가" footer={<button type="button">저장</button>}>
      <p>본문</p>
    </ResponsiveSheet>,
  );
}

describe('ResponsiveSheet', () => {
  it('좁은 화면에서는 바텀시트로 낸다', () => {
    setViewport(false);
    renderSheet();
    // 두 표현 모두 dialog 라 역할로는 구분되지 않는다. 패널 클래스로 가른다
    const dialog = screen.getByRole('dialog', { name: '기록 추가' });
    expect(dialog.className).toContain('sheet');
  });

  it('넓은 화면에서는 중앙 모달로 낸다', () => {
    setViewport(true);
    renderSheet();
    const dialog = screen.getByRole('dialog', { name: '기록 추가' });
    expect(dialog.className).toContain('modal');
  });

  it('어느 쪽이든 제목이 이름이 되고 본문과 푸터를 그대로 낸다', () => {
    setViewport(true);
    renderSheet();
    expect(screen.getByRole('dialog', { name: '기록 추가' })).toBeInTheDocument();
    expect(screen.getByText('본문')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '저장' })).toBeInTheDocument();
  });

  it('닫혀 있으면 아무것도 렌더하지 않는다', () => {
    setViewport(false);
    render(
      <ResponsiveSheet open={false} onClose={vi.fn()} title="기록 추가">
        <p>본문</p>
      </ResponsiveSheet>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
