import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PaymentMethodSheet } from './PaymentMethodSheet';

vi.mock('@/features/paymentMethod/api', () => ({
  paymentMethodApi: { create: vi.fn(), update: vi.fn() },
}));

function renderSheet(props: Partial<Parameters<typeof PaymentMethodSheet>[0]> = {}) {
  const onClose = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <PaymentMethodSheet open onClose={onClose} {...props} />
    </QueryClientProvider>,
  );
  return { onClose };
}

describe('PaymentMethodSheet 닫힘 정책', () => {
  it('입력이 없으면 취소가 바로 닫는다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('이름을 쓰면 취소가 확인을 먼저 띄운다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.type(screen.getByLabelText('이름'), '국민카드');
    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(screen.getByText('작성을 그만둘까요?')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  // 이름만 보면 유형만 바꾼 경우를 놓친다
  it('유형만 바꿔도 확인을 띄운다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.selectOptions(screen.getByLabelText('유형'), 'CASH');
    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(screen.getByText('작성을 그만둘까요?')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('그만두기를 누르면 닫는다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.type(screen.getByLabelText('이름'), '국민카드');
    await user.click(screen.getByRole('button', { name: '취소' }));
    await user.click(screen.getByRole('button', { name: '그만두기' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Esc 로 닫을 때도 확인을 거친다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.type(screen.getByLabelText('이름'), '국민카드');
    await user.keyboard('{Escape}');

    expect(screen.getByText('작성을 그만둘까요?')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});
