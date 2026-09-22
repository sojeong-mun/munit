import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import type { Transaction } from '@/features/transaction/api';
import { Receipt } from './Receipt';

function makeTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 82,
    type: 'EXPENSE',
    amount: 24500,
    category: { id: 1, type: 'EXPENSE', name: '식비', icon: 'utensils', color: null, sortOrder: 1, isDefault: true, deleted: false },
    paymentMethod: { id: 1, name: '신한 체크', type: 'CARD', sortOrder: 1, isDefault: true, deleted: false },
    occurredAt: '2026-09-12T10:20:00.000Z',
    memo: '팀 회식 정산',
    recurring: false,
    ...overrides,
  };
}

describe('Receipt', () => {
  it('접힘 상태에서는 카테고리명·금액만 보인다', () => {
    render(
      <Receipt
        transaction={makeTransaction()}
        expanded={false}
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText('식비')).toBeInTheDocument();
    // hidden 속성으로 접혀 있을 뿐 DOM 에서 사라지진 않는다 — 보이는지로 검증한다
    expect(screen.getByText('수정')).not.toBeVisible();
    expect(screen.getByRole('button', { expanded: false })).toBeInTheDocument();
  });

  it('펼치면 절취선 아래 상세와 수정·삭제가 나온다', () => {
    render(
      <Receipt
        transaction={makeTransaction()}
        expanded
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText('신한 체크')).toBeInTheDocument();
    expect(screen.getByText('팀 회식 정산')).toBeInTheDocument();
    expect(screen.getByText('DATA_082')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '수정' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '삭제' })).toBeInTheDocument();
  });

  it('메모가 없으면 메모 항목을 만들지 않는다', () => {
    render(
      <Receipt
        transaction={makeTransaction({ memo: undefined })}
        expanded
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.queryByText('메모')).not.toBeInTheDocument();
  });

  it('요약 줄을 누르면 onToggle 이 불린다', async () => {
    const onToggle = vi.fn();
    render(
      <Receipt
        transaction={makeTransaction()}
        expanded={false}
        onToggle={onToggle}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByRole('button', { expanded: false }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('수정·삭제 버튼이 각자의 콜백을 호출한다', async () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <Receipt
        transaction={makeTransaction()}
        expanded
        onToggle={vi.fn()}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: '수정' }));
    await userEvent.click(screen.getByRole('button', { name: '삭제' }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('삭제 중에는 삭제 버튼을 비활성화한다', () => {
    render(
      <Receipt
        transaction={makeTransaction()}
        expanded
        deleting
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: '삭제' })).toBeDisabled();
  });

  it('카테고리·결제수단이 없어도 자리표시 문구로 채운다', () => {
    render(
      <Receipt
        transaction={makeTransaction({ category: null, paymentMethod: undefined })}
        expanded
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText('카테고리 없음')).toBeInTheDocument();
    expect(screen.getByText('결제수단 없음')).toBeInTheDocument();
  });

  it('사진이 있으면 펼쳤을 때 절취선 바로 아래에 보인다', () => {
    // 장식 사진이라 alt="" 다 — role="img" 로는 안 잡히니(빈 alt는 presentation 역할) DOM 으로 확인한다
    const { container } = render(
      <Receipt
        transaction={makeTransaction({
          attachments: [
            { id: 1, viewUrl: '/view/1', mime: 'image/jpeg', width: 100, height: 100, sortOrder: 0 },
            { id: 2, viewUrl: '/view/2', mime: 'image/jpeg', width: 100, height: 100, sortOrder: 1 },
          ],
        })}
        expanded
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    const images = container.querySelectorAll('img');
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute('src', '/view/1');
  });

  it('사진이 없으면 자리를 만들지 않는다', () => {
    const { container } = render(
      <Receipt
        transaction={makeTransaction({ attachments: [] })}
        expanded
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(container.querySelectorAll('img')).toHaveLength(0);
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <Receipt
        transaction={makeTransaction()}
        expanded
        onToggle={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    await expectNoA11yViolations(container);
  });
});
