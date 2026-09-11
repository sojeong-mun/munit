import { apiFetch } from '@/lib/apiClient';

export type PaymentMethodType = 'CASH' | 'CARD' | 'ACCOUNT' | 'ETC';

export interface PaymentMethod {
  id: number;
  name: string;
  type: PaymentMethodType;
  sortOrder: number;
  isDefault: boolean;
  deleted: boolean;
}

export interface PaymentMethodInput {
  name: string;
  type: PaymentMethodType;
}

export const paymentMethodApi = {
  list: () => apiFetch<PaymentMethod[]>('/api/payment-methods'),

  create: (input: PaymentMethodInput) =>
    apiFetch<PaymentMethod>('/api/payment-methods', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  update: (id: number, input: PaymentMethodInput) =>
    apiFetch<PaymentMethod>(`/api/payment-methods/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  remove: (id: number) => apiFetch<void>(`/api/payment-methods/${id}`, { method: 'DELETE' }),
};
