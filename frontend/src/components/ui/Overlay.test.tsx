import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Overlay } from './Overlay';

function openOverlay(props: Partial<React.ComponentProps<typeof Overlay>> = {}) {
  return render(
    <Overlay open onClose={vi.fn()} labelledBy="overlay-title" {...props}>
      <h2 id="overlay-title">제목</h2>
      <button type="button">첫째</button>
      <button type="button">둘째</button>
    </Overlay>,
  );
}

describe('Overlay', () => {
  it('open 이 false 면 아무것도 렌더하지 않는다', () => {
    render(
      <Overlay open={false} onClose={vi.fn()} labelledBy="t">
        <h2 id="t">제목</h2>
      </Overlay>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('aria-modal 인 dialog 로 노출되고 제목을 이름으로 쓴다', () => {
    openOverlay();
    expect(screen.getByRole('dialog', { name: '제목' })).toHaveAttribute('aria-modal', 'true');
  });

  it('열리면 안의 첫 포커스 대상으로 포커스를 옮긴다', () => {
    openOverlay();
    expect(screen.getByRole('button', { name: '첫째' })).toHaveFocus();
  });

  it('Esc 로 닫기를 요청한다', async () => {
    const onClose = vi.fn();
    openOverlay({ onClose });
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('스크림을 누르면 닫기를 요청한다', async () => {
    const onClose = vi.fn();
    openOverlay({ onClose });
    await userEvent.click(screen.getByTestId('overlay-scrim'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('dismissOnScrim=false 면 스크림 클릭으로 닫지 않는다', async () => {
    const onClose = vi.fn();
    openOverlay({ onClose, dismissOnScrim: false });
    await userEvent.click(screen.getByTestId('overlay-scrim'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('본문을 눌러도 닫히지 않는다', async () => {
    const onClose = vi.fn();
    openOverlay({ onClose });
    await userEvent.click(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Tab 이 마지막에서 첫 요소로 돈다', async () => {
    openOverlay();
    screen.getByRole('button', { name: '둘째' }).focus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: '첫째' })).toHaveFocus();
  });

  it('Shift+Tab 이 첫 요소에서 마지막으로 돈다', async () => {
    openOverlay();
    screen.getByRole('button', { name: '첫째' }).focus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: '둘째' })).toHaveFocus();
  });

  it('열려 있는 동안 배경 스크롤을 잠그고 닫으면 되돌린다', () => {
    const { rerender } = render(
      <Overlay open onClose={vi.fn()} labelledBy="t">
        <h2 id="t">제목</h2>
      </Overlay>,
    );
    expect(document.body.style.overflow).toBe('hidden');

    rerender(
      <Overlay open={false} onClose={vi.fn()} labelledBy="t">
        <h2 id="t">제목</h2>
      </Overlay>,
    );
    expect(document.body.style.overflow).toBe('');
  });

  it('열려 있는 동안 앱 루트를 inert 로 가리고 닫으면 되돌린다', () => {
    const root = document.createElement('div');
    root.id = 'root';
    document.body.append(root);

    try {
      const { rerender } = render(
        <Overlay open onClose={vi.fn()} labelledBy="t">
          <h2 id="t">제목</h2>
        </Overlay>,
      );
      expect(root).toHaveAttribute('inert');

      rerender(
        <Overlay open={false} onClose={vi.fn()} labelledBy="t">
          <h2 id="t">제목</h2>
        </Overlay>,
      );
      expect(root).not.toHaveAttribute('inert');
    } finally {
      root.remove();
    }
  });

  it('겹쳐 열린 오버레이 중 하나만 닫혀도 배경은 계속 가려진다', () => {
    const root = document.createElement('div');
    root.id = 'root';
    document.body.append(root);

    try {
      render(
        <Overlay open onClose={vi.fn()} labelledBy="base">
          <h2 id="base">아래</h2>
        </Overlay>,
      );
      const top = render(
        <Overlay open onClose={vi.fn()} labelledBy="top">
          <h2 id="top">위</h2>
        </Overlay>,
      );

      top.unmount();
      expect(root).toHaveAttribute('inert');
    } finally {
      root.remove();
    }
  });

  it('닫으면 열기 전 포커스로 돌아간다', async () => {
    function Harness() {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            열기
          </button>
          <Overlay open={open} onClose={() => setOpen(false)} labelledBy="t">
            <h2 id="t">제목</h2>
            <button type="button">안쪽</button>
          </Overlay>
        </>
      );
    }
    render(<Harness />);
    const trigger = screen.getByRole('button', { name: '열기' });
    await userEvent.click(trigger);
    expect(screen.getByRole('button', { name: '안쪽' })).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
  });

  it('접근성 위반이 없다', async () => {
    openOverlay();
    await expectNoA11yViolations(document.body);
  });
});
