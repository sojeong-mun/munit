import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Input, ResponsiveSheet, Select } from '@/components/ui';
import { DiscardConfirm } from '@/components/common/DiscardConfirm';
import {
  paymentMethodApi,
  type PaymentMethod,
  type PaymentMethodType,
} from '@/features/paymentMethod/api';
import { ApiError } from '@/lib/apiClient';
import styles from './ManagePage.module.css';

const TYPE_OPTIONS: { value: PaymentMethodType; label: string }[] = [
  { value: 'CASH', label: '현금' },
  { value: 'CARD', label: '카드' },
  { value: 'ACCOUNT', label: '계좌' },
  { value: 'ETC', label: '기타' },
];

interface PaymentMethodSheetProps {
  open: boolean;
  onClose: () => void;
  /** 수정할 결제수단. 없으면 새로 만든다 */
  paymentMethod?: PaymentMethod | null;
}

export function PaymentMethodSheet({ open, onClose, paymentMethod }: PaymentMethodSheetProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<PaymentMethodType>('CARD');
  const [error, setError] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const queryClient = useQueryClient();

  const initialName = paymentMethod?.name ?? '';
  const initialType = paymentMethod?.type ?? 'CARD';

  useEffect(() => {
    if (!open) {
      return;
    }
    setName(paymentMethod?.name ?? '');
    setType(paymentMethod?.type ?? 'CARD');
    setError(null);
    setConfirmClose(false);
  }, [open, paymentMethod]);

  const save = useMutation({
    mutationFn: (input: { name: string; type: PaymentMethodType }) =>
      paymentMethod
        ? paymentMethodApi.update(paymentMethod.id, input)
        : paymentMethodApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['paymentMethods'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      onClose();
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : '저장하지 못했어요'),
  });

  function submit() {
    const trimmed = name.trim();
    if (trimmed === '') {
      setError('이름을 입력해주세요');
      return;
    }
    setError(null);
    save.mutate({ name: trimmed, type });
  }

  /** 작성 중인 내용이 있으면 그냥 닫지 않는다. `RecordSheet` 와 같은 정책이다 */
  function requestClose() {
    if ((name !== initialName || type !== initialType) && !save.isPending) {
      setConfirmClose(true);
      return;
    }
    onClose();
  }

  return (
    <>
    <ResponsiveSheet
      open={open}
      onClose={requestClose}
      title={paymentMethod ? '결제수단 수정' : '결제수단 추가'}
      dismissOnScrim={false}
      footer={
        <>
          <Button variant="outline" onClick={requestClose} disabled={save.isPending}>
            취소
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            저장
          </Button>
        </>
      }
    >
      <div className={styles.panel}>
        <Input
          label="이름"
          value={name}
          maxLength={20}
          disabled={save.isPending}
          error={error ?? undefined}
          onChange={(event) => setName(event.target.value)}
        />
        <Select
          label="유형"
          options={TYPE_OPTIONS}
          value={type}
          disabled={save.isPending}
          onChange={(event) => setType(event.target.value as PaymentMethodType)}
        />
      </div>
    </ResponsiveSheet>

    <DiscardConfirm
      open={confirmClose}
      onKeepWriting={() => setConfirmClose(false)}
      onDiscard={() => {
        setConfirmClose(false);
        onClose();
      }}
    />
    </>
  );
}
