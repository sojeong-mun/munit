import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { BottomSheet } from './BottomSheet';

describe('BottomSheet', () => {
  it('제목을 dialog 의 이름으로 쓴다', () => {
    render(
      <BottomSheet open onClose={vi.fn()} title="카테고리 선택">
        본문
      </BottomSheet>,
    );
    expect(screen.getByRole('dialog', { name: '카테고리 선택' })).toBeInTheDocument();
  });

  it('닫기 버튼이 onClose 를 부른다', async () => {
    const onClose = vi.fn();
    render(
      <BottomSheet open onClose={onClose} title="카테고리 선택">
        본문
      </BottomSheet>,
    );
    await userEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('footer 를 본문 아래에 렌더한다', () => {
    render(
      <BottomSheet
        open
        onClose={vi.fn()}
        title="카테고리 선택"
        footer={<button type="button">적용</button>}
      >
        본문
      </BottomSheet>,
    );
    expect(screen.getByRole('button', { name: '적용' })).toBeInTheDocument();
  });

  it('open=false 면 렌더하지 않는다', () => {
    render(
      <BottomSheet open={false} onClose={vi.fn()} title="카테고리 선택">
        본문
      </BottomSheet>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('dismissOnScrim=false 를 Overlay 로 넘긴다', async () => {
    const onClose = vi.fn();
    render(
      <BottomSheet open onClose={onClose} title="기록 작성" dismissOnScrim={false}>
        본문
      </BottomSheet>,
    );
    await userEvent.click(screen.getByTestId('overlay-scrim'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('접근성 위반이 없다', async () => {
    render(
      <BottomSheet open onClose={vi.fn()} title="카테고리 선택">
        본문
      </BottomSheet>,
    );
    await expectNoA11yViolations(document.body);
  });
});
