import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Attachment } from '@/features/attachment/api';
import { attachmentApi, uploadAttachment } from '@/features/attachment/api';
import { resizeImage } from '@/features/attachment/resizeImage';
import type { Category } from '@/features/category/api';
import { recurringApi, type RecurringRule } from '@/features/recurring/api';
import { transactionApi, type Transaction } from '@/features/transaction/api';
import { useToastStore } from '@/stores/toastStore';
import { RecordSheet } from './RecordSheet';

const CATEGORY: Category = {
  id: 1,
  type: 'EXPENSE',
  name: '식비',
  icon: 'utensils',
  color: null,
  sortOrder: 0,
  isDefault: true,
  deleted: false,
};

vi.mock('@/features/category/api', () => ({
  categoryApi: { list: vi.fn(async () => [CATEGORY]) },
}));
vi.mock('@/features/paymentMethod/api', () => ({
  paymentMethodApi: { list: vi.fn(async () => []) },
}));
vi.mock('@/features/recurring/api', () => ({
  recurringApi: { create: vi.fn(), update: vi.fn() },
}));
vi.mock('@/features/transaction/api', () => ({
  transactionApi: { create: vi.fn(), update: vi.fn() },
}));
vi.mock('@/features/attachment/api', () => ({
  attachmentApi: { remove: vi.fn() },
  uploadAttachment: vi.fn(),
}));
// jsdom 에는 createImageBitmap·canvas 가 없다. 실제 리사이즈는 resizeImage.test.ts 가 맡는다
vi.mock('@/features/attachment/resizeImage', () => ({
  resizeImage: vi.fn(async (file: File) => new Blob([file], { type: 'image/jpeg' })),
  RESIZED_MIME: 'image/jpeg',
}));

const RULE: RecurringRule = {
  id: 10,
  type: 'EXPENSE',
  amount: 50000,
  category: CATEGORY,
  frequency: 'MONTHLY',
  repeatDay: 25,
  startDate: '2026-09-01',
  active: true,
  status: 'ACTIVE',
};

const TRANSACTION: Transaction = {
  id: 20,
  type: 'EXPENSE',
  amount: 12000,
  category: CATEGORY,
  occurredAt: '2026-09-20T03:00:00Z',
  recurring: false,
};

function renderSheet(props: Partial<Parameters<typeof RecordSheet>[0]>) {
  const onClose = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  render(
    <QueryClientProvider client={client}>
      <RecordSheet open onClose={onClose} {...props} />
    </QueryClientProvider>,
  );
  const invalidatedKeys = () => invalidate.mock.calls.map(([filters]) => filters?.queryKey?.[0]);
  return { onClose, invalidatedKeys };
}

describe('RecordSheet 저장 후 쿼리 무효화', () => {
  beforeEach(() => {
    vi.mocked(recurringApi.update).mockResolvedValue(RULE);
    vi.mocked(transactionApi.update).mockResolvedValue({ ...TRANSACTION, budgetAlerts: [] });
  });

  it('반복 규칙 저장은 규칙 목록만 다시 불러온다', async () => {
    const user = userEvent.setup();
    const { onClose, invalidatedKeys } = renderSheet({ rule: RULE });

    await user.click(await screen.findByRole('button', { name: '저장' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(recurringApi.update).toHaveBeenCalledTimes(1);
    expect(invalidatedKeys()).toEqual(['recurringRules']);
  });

  it('거래 저장은 거래·통계도 다시 불러온다', async () => {
    const user = userEvent.setup();
    const { onClose, invalidatedKeys } = renderSheet({ transaction: TRANSACTION });

    await user.click(await screen.findByRole('button', { name: '저장' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(transactionApi.update).toHaveBeenCalledTimes(1);
    expect(invalidatedKeys()).toEqual(
      expect.arrayContaining(['transactions', 'stats', 'recurringRules']),
    );
  });
});


function attachment(id: number): Attachment {
  return { id, viewUrl: `/view/${id}`, mime: 'image/jpeg', width: 10, height: 10, sortOrder: 0 };
}

async function fillNewExpense(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('금액'), '5000');
  await user.selectOptions(screen.getByLabelText('카테고리'), '1');
}

function pickPhoto(name = 'photo.jpg') {
  return new File(['x'], name, { type: 'image/jpeg' });
}

describe('RecordSheet 사진 첨부', () => {
  beforeEach(() => {
    // 이 블록의 여러 테스트가 같은 목(transactionApi.create 등)의 호출 횟수를 확인한다 —
    // restoreMocks 가 구현은 되돌려도 호출 기록까지 지운다는 보장이 없어 직접 비운다
    vi.clearAllMocks();
    vi.mocked(transactionApi.create).mockResolvedValue({ ...TRANSACTION, id: 99, budgetAlerts: [] });
    vi.mocked(transactionApi.update).mockResolvedValue({ ...TRANSACTION, budgetAlerts: [] });
    vi.mocked(uploadAttachment).mockResolvedValue(attachment(1));
    vi.mocked(attachmentApi.remove).mockResolvedValue(undefined);
  });

  it('반복 규칙 모드에는 사진 첨부 칸이 없다', async () => {
    renderSheet({ rule: RULE });

    expect(await screen.findByRole('button', { name: '저장' })).toBeInTheDocument();
    expect(screen.queryByText(/사진 첨부 \(/)).not.toBeInTheDocument();
  });

  it('새 기록: 고른 사진을 리사이즈해 거래가 만들어진 뒤 순서대로 올린다', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet({});

    await fillNewExpense(user);
    await user.upload(screen.getByLabelText('사진 첨부하기'), [pickPhoto('a.jpg'), pickPhoto('b.jpg')]);
    expect(screen.getByText('사진 첨부 (2/3)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '저장' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(transactionApi.create).toHaveBeenCalledTimes(1);
    expect(resizeImage).toHaveBeenCalledTimes(2);
    expect(uploadAttachment).toHaveBeenNthCalledWith(1, 99, expect.any(Blob), 'image/jpeg');
    expect(uploadAttachment).toHaveBeenNthCalledWith(2, 99, expect.any(Blob), 'image/jpeg');
  });

  it('사진 업로드가 도중에 실패하면 거래는 남고, 다시 저장하면 새로 만들지 않고 이어간다', async () => {
    const user = userEvent.setup();
    vi.mocked(uploadAttachment).mockRejectedValueOnce(new Error('network'));
    const { onClose } = renderSheet({});

    await fillNewExpense(user);
    await user.upload(screen.getByLabelText('사진 첨부하기'), [pickPhoto('a.jpg'), pickPhoto('b.jpg')]);
    await user.click(screen.getByRole('button', { name: '저장' }));

    // 거래는 만들어졌지만 사진 업로드 실패로 시트는 안 닫힌다
    await screen.findByRole('alert');
    expect(onClose).not.toHaveBeenCalled();
    expect(transactionApi.create).toHaveBeenCalledTimes(1);
    // 첫 장에서 실패해 둘째 장은 시도조차 못 했다 — 둘 다 그대로 남아 다시 저장하면 이어진다
    expect(screen.getByText('사진 첨부 (2/3)')).toBeInTheDocument();

    vi.mocked(uploadAttachment).mockResolvedValue(attachment(2));
    await user.click(screen.getByRole('button', { name: '저장' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    // 두 번째 저장은 새로 만들지 않고 이미 만들어진 거래를 그대로 고친다
    expect(transactionApi.create).toHaveBeenCalledTimes(1);
    expect(transactionApi.update).toHaveBeenCalledWith(99, expect.anything());
  });

  it('3장을 넘겨 고르면 남는 자리만큼만 담고 안내한다', async () => {
    const user = userEvent.setup();
    renderSheet({});

    await user.upload(screen.getByLabelText('사진 첨부하기'), [
      pickPhoto('a.jpg'),
      pickPhoto('b.jpg'),
      pickPhoto('c.jpg'),
      pickPhoto('d.jpg'),
    ]);

    expect(screen.getByText('사진 첨부 (3/3)')).toBeInTheDocument();
    expect(screen.getByText('사진은 최대 3장까지 첨부할 수 있어요')).toBeInTheDocument();
  });

  it('gif 같은 허용하지 않는 형식은 담지 않고 안내한다', async () => {
    const user = userEvent.setup();
    renderSheet({});

    await user.upload(
      screen.getByLabelText('사진 첨부하기'),
      new File(['x'], 'a.gif', { type: 'image/gif' }),
    );

    expect(screen.getByText('사진 첨부 (0/3)')).toBeInTheDocument();
    expect(screen.getByText('jpg·png 사진만 첨부할 수 있어요')).toBeInTheDocument();
  });

  it('수정 모드: 기존 사진 삭제 버튼을 누르면 바로 지워진다', async () => {
    const user = userEvent.setup();
    const withPhoto: Transaction = { ...TRANSACTION, attachments: [attachment(5)] };
    renderSheet({ transaction: withPhoto });

    expect(await screen.findByText('사진 첨부 (1/3)')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '1번째 사진 삭제' }));

    await waitFor(() => expect(attachmentApi.remove).toHaveBeenCalledWith(5));
    await waitFor(() => expect(screen.getByText('사진 첨부 (0/3)')).toBeInTheDocument());
  });
});

describe('RecordSheet 저장 후 예산 경고 토스트', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useToastStore.getState().dismiss();
  });

  it('저장 응답에 예산 경고가 있으면 토스트로 알린다', async () => {
    const user = userEvent.setup();
    vi.mocked(transactionApi.create).mockResolvedValue({
      ...TRANSACTION,
      id: 99,
      budgetAlerts: [{ budgetId: 1, label: '식비 · 주 예산', threshold: 80, usageRate: 0.826 }],
    });
    const { onClose } = renderSheet({});

    await fillNewExpense(user);
    await user.click(screen.getByRole('button', { name: '저장' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(useToastStore.getState().message).toBe('식비 · 주 예산 82% 썼어요'));
  });

  it('거래 저장 뒤 사진 업로드가 실패해도 경고를 알리고 예산을 다시 불러온다', async () => {
    const user = userEvent.setup();
    vi.mocked(transactionApi.create).mockResolvedValue({
      ...TRANSACTION,
      id: 99,
      budgetAlerts: [{ budgetId: 1, label: '식비 · 주 예산', threshold: 100, usageRate: 1.1 }],
    });
    vi.mocked(uploadAttachment).mockRejectedValueOnce(new Error('network'));
    const { onClose, invalidatedKeys } = renderSheet({});

    await fillNewExpense(user);
    await user.upload(screen.getByLabelText('사진 첨부하기'), pickPhoto());
    await user.click(screen.getByRole('button', { name: '저장' }));

    await screen.findByRole('alert');
    expect(onClose).not.toHaveBeenCalled();
    expect(useToastStore.getState().message).toBe('식비 · 주 예산을 넘었어요');
    expect(invalidatedKeys()).toEqual(expect.arrayContaining(['transactions', 'stats', 'budgets']));
  });

  it('경고가 없으면 토스트를 띄우지 않는다', async () => {
    const user = userEvent.setup();
    vi.mocked(transactionApi.create).mockResolvedValue({ ...TRANSACTION, id: 99, budgetAlerts: [] });
    const { onClose } = renderSheet({});

    await fillNewExpense(user);
    await user.click(screen.getByRole('button', { name: '저장' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(useToastStore.getState().message).toBeNull();
  });
});
