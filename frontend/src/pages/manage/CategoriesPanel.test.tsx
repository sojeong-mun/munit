import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { categoryApi, type Category } from '@/features/category/api';
import { ApiError } from '@/lib/apiClient';
import { CategoriesPanel } from './CategoriesPanel';

vi.mock('@/features/category/api', () => ({
  categoryApi: { list: vi.fn(), reorder: vi.fn(), remove: vi.fn(), create: vi.fn(), update: vi.fn() },
}));

function category(id: number, name: string): Category {
  return { id, type: 'EXPENSE', name, icon: null, color: null, sortOrder: id, isDefault: false, deleted: false };
}

const LIST = [category(1, '식비'), category(2, '교통'), category(3, '쇼핑')];

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CategoriesPanel />
    </QueryClientProvider>,
  );
}

const names = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map((item) => within(item).getAllByRole('button')[0].textContent);

describe('CategoriesPanel 순서 변경', () => {
  beforeEach(() => {
    vi.mocked(categoryApi.list).mockReset().mockResolvedValue(LIST);
    vi.mocked(categoryApi.reorder).mockReset().mockImplementation(async (_type, ids) =>
      ids.map((id) => LIST.find((c) => c.id === id)!),
    );
  });

  it('위로를 누르면 바로 자리를 바꾸고 전체 id 목록을 보낸다', async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(await screen.findByRole('button', { name: '교통 위로' }));

    expect(names()).toEqual(['교통', '식비', '쇼핑']);
    await waitFor(() => expect(categoryApi.reorder).toHaveBeenCalledWith('EXPENSE', [2, 1, 3]));
  });

  it('옮긴 결과를 낭독기에 알린다', async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(await screen.findByRole('button', { name: '식비 아래로' }));

    expect(screen.getByText('식비, 3개 중 2번째로 옮겼어요')).toHaveAttribute('aria-live', 'polite');
  });

  it('첫 항목의 위로·마지막 항목의 아래로는 누를 수 없다', async () => {
    renderPanel();

    expect(await screen.findByRole('button', { name: '식비 위로' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '쇼핑 아래로' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '식비 아래로' })).toBeEnabled();
  });

  // 누른 버튼이 비활성이 되면 포커스가 문서 처음으로 튀어 키보드 사용자가 자리를 잃는다
  it('키보드로 끝까지 옮기면 포커스가 같은 항목의 반대쪽 버튼으로 간다', async () => {
    const user = userEvent.setup();
    renderPanel();

    (await screen.findByRole('button', { name: '교통 위로' })).focus();
    await user.keyboard('{Enter}');

    expect(names()).toEqual(['교통', '식비', '쇼핑']);
    await waitFor(() => expect(screen.getByRole('button', { name: '교통 아래로' })).toHaveFocus());
  });

  it('저장에 실패하면 사유를 알리고 서버 순서를 다시 읽는다', async () => {
    vi.mocked(categoryApi.reorder).mockRejectedValue(
      new ApiError(400, 'CATEGORY_REORDER_MISMATCH', '순서 정보가 최신이 아니에요. 새로고침 후 다시 시도해주세요'),
    );
    const user = userEvent.setup();
    renderPanel();

    await user.click(await screen.findByRole('button', { name: '교통 위로' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('순서 정보가 최신이 아니에요');
    await waitFor(() => expect(names()).toEqual(['식비', '교통', '쇼핑']));
    expect(categoryApi.list).toHaveBeenCalledTimes(2);
  });

  it('연달아 누르면 요청을 누른 순서대로 하나씩 보낸다', async () => {
    let release!: () => void;
    vi.mocked(categoryApi.reorder).mockImplementationOnce(
      (_type, ids) =>
        new Promise((resolve) => {
          release = () => resolve(ids.map((id) => LIST.find((c) => c.id === id)!));
        }),
    );
    const user = userEvent.setup();
    renderPanel();

    await user.click(await screen.findByRole('button', { name: '쇼핑 위로' }));
    await user.click(screen.getByRole('button', { name: '쇼핑 위로' }));

    expect(names()).toEqual(['쇼핑', '식비', '교통']);
    expect(categoryApi.reorder).toHaveBeenCalledTimes(1);

    release();
    await waitFor(() => expect(categoryApi.reorder).toHaveBeenCalledTimes(2));
    expect(vi.mocked(categoryApi.reorder).mock.calls.map((call) => call[1])).toEqual([
      [1, 3, 2],
      [3, 1, 2],
    ]);
  });
});
