import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Modal } from './Modal';

describe('Modal', () => {
  it('제목을 dialog 의 이름으로 쓴다', () => {
    render(
      <Modal open onClose={vi.fn()} title="카테고리 추가">
        본문
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: '카테고리 추가' })).toBeInTheDocument();
  });

  it('닫기 버튼이 onClose 를 부른다', async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="카테고리 추가">
        본문
      </Modal>,
    );
    await userEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('footer 를 본문 아래에 렌더한다', () => {
    render(
      <Modal
        open
        onClose={vi.fn()}
        title="카테고리 추가"
        footer={<button type="button">저장</button>}
      >
        본문
      </Modal>,
    );
    expect(screen.getByRole('button', { name: '저장' })).toBeInTheDocument();
  });

  it('open=false 면 렌더하지 않는다', () => {
    render(
      <Modal open={false} onClose={vi.fn()} title="카테고리 추가">
        본문
      </Modal>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('dismissOnScrim=false 를 Overlay 로 넘긴다', async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="카테고리 추가" dismissOnScrim={false}>
        본문
      </Modal>,
    );
    await userEvent.click(screen.getByTestId('overlay-scrim'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('접근성 위반이 없다', async () => {
    render(
      <Modal open onClose={vi.fn()} title="카테고리 추가">
        본문
      </Modal>,
    );
    await expectNoA11yViolations(document.body);
  });
});
