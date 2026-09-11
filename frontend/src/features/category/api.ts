import { apiFetch } from '@/lib/apiClient';

export type TransactionType = 'EXPENSE' | 'INCOME';

export interface Category {
  id: number;
  type: TransactionType;
  name: string;
  icon: string | null;
  color: string | null;
  sortOrder: number;
  isDefault: boolean;
  deleted: boolean;
}

export interface CategoryInput {
  name: string;
  icon?: string;
  color?: string;
}

export const categoryApi = {
  list: (type?: TransactionType) =>
    apiFetch<Category[]>(`/api/categories${type ? `?type=${type}` : ''}`),

  create: (input: CategoryInput & { type: TransactionType }) =>
    apiFetch<Category>('/api/categories', { method: 'POST', body: JSON.stringify(input) }),

  update: (id: number, input: CategoryInput) =>
    apiFetch<Category>(`/api/categories/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),

  remove: (id: number) => apiFetch<void>(`/api/categories/${id}`, { method: 'DELETE' }),

  reorder: (type: TransactionType, categoryIds: number[]) =>
    apiFetch<Category[]>('/api/categories/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ type, categoryIds }),
    }),
};
