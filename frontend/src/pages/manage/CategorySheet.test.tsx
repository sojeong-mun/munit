import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CategorySheet } from './CategorySheet';

vi.mock('@/features/category/api', () => ({
  categoryApi: { create: vi.fn(), update: vi.fn() },
}));

function renderSheet(props: Partial<Parameters<typeof CategorySheet>[0]> = {}) {
  const onClose = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CategorySheet open onClose={onClose} type="EXPENSE" {...props} />
    </QueryClientProvider>,
  );
  return { onClose };
}

describe('CategorySheet 닫힘 정책', () => {
  it('입력이 없으면 취소가 바로 닫는다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('작성을 그만둘까요?')).not.toBeInTheDocument();
  });

  it('작성 중이면 취소가 확인을 먼저 띄운다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.type(screen.getByLabelText('이름'), '식비');
    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(screen.getByText('작성을 그만둘까요?')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('계속 쓰기를 누르면 시트가 남고 입력도 남는다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.type(screen.getByLabelText('이름'), '식비');
    await user.click(screen.getByRole('button', { name: '취소' }));
    await user.click(screen.getByRole('button', { name: '계속 쓰기' }));

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText('이름')).toHaveValue('식비');
  });

  it('그만두기를 누르면 닫는다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.type(screen.getByLabelText('이름'), '식비');
    await user.click(screen.getByRole('button', { name: '취소' }));
    await user.click(screen.getByRole('button', { name: '그만두기' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Esc 로 닫을 때도 확인을 거친다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.type(screen.getByLabelText('이름'), '식비');
    await user.keyboard('{Escape}');

    expect(screen.getByText('작성을 그만둘까요?')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  // 입력 필드가 하나뿐이라 쳤다가 도로 지운 경우까지 물으면 성가시다
  it('원래 값으로 되돌리면 묻지 않는다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet({
      category: { id: 1, type: 'EXPENSE', name: '식비' } as never,
    });

    const input = screen.getByLabelText('이름');
    await user.type(input, '추가');
    await user.clear(input);
    await user.type(input, '식비');
    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('CategorySheet 아이콘 고르기', () => {
  it('유형별로 그림 개수가 다르다 — 지출 22종 · 수입 4종', () => {
    renderSheet();
    expect(screen.getAllByRole('radio')).toHaveLength(22);
  });

  it('수입 카테고리는 4종만 보인다', () => {
    renderSheet({ type: 'INCOME' });
    expect(screen.getAllByRole('radio')).toHaveLength(4);
  });

  it('기본값은 "기타"가 선택돼 있다', () => {
    renderSheet();
    expect(screen.getByRole('radio', { name: '기타' })).toBeChecked();
  });

  it('수정 중인 카테고리는 기존 아이콘(lucide 이름)을 슬러그로 되돌려 선택해 둔다', () => {
    renderSheet({ category: { id: 1, type: 'EXPENSE', name: '식비', icon: 'utensils' } as never });
    expect(screen.getByRole('radio', { name: '식비' })).toBeChecked();
  });

  it('저장하면 고른 아이콘의 슬러그를 함께 보낸다', async () => {
    const user = userEvent.setup();
    const { categoryApi } = await import('@/features/category/api');
    renderSheet();

    await user.type(screen.getByLabelText('이름'), '주방용품');
    await user.click(screen.getByRole('radio', { name: '주방·욕실' }));
    await user.click(screen.getByRole('button', { name: '저장' }));

    expect(categoryApi.create).toHaveBeenCalledWith({
      type: 'EXPENSE',
      name: '주방용품',
      icon: 'kitchenbath',
    });
  });

  it('이름은 그대로 두고 아이콘만 바꿔도 취소는 확인을 먼저 띄운다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet({
      category: { id: 1, type: 'EXPENSE', name: '식비', icon: 'utensils' } as never,
    });

    await user.click(screen.getByRole('radio', { name: '여행' }));
    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(screen.getByText('작성을 그만둘까요?')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('아이콘을 원래 값으로 되돌리면 묻지 않는다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet({
      category: { id: 1, type: 'EXPENSE', name: '식비', icon: 'utensils' } as never,
    });

    await user.click(screen.getByRole('radio', { name: '여행' }));
    await user.click(screen.getByRole('radio', { name: '식비' }));
    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
