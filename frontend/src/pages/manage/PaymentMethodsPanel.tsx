import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, EmptyState, ErrorRetry, ListItem, Skeleton } from '@/components/ui';
import {
  paymentMethodApi,
  type PaymentMethod,
  type PaymentMethodType,
} from '@/features/paymentMethod/api';
import { ApiError } from '@/lib/apiClient';
import { PaymentMethodSheet } from './PaymentMethodSheet';
import styles from './ManagePage.module.css';

const TYPE_LABELS: Record<PaymentMethodType, string> = {
  CASH: '현금',
  CARD: '카드',
  ACCOUNT: '계좌',
  ETC: '기타',
};

export function PaymentMethodsPanel() {
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  // null 이면 추가, 값이 있으면 그 수단을 수정한다
  const [editing, setEditing] = useState<PaymentMethod | null>(null);
  const queryClient = useQueryClient();

  function openSheet(paymentMethod: PaymentMethod | null) {
    setEditing(paymentMethod);
    setSheetOpen(true);
  }

  const { data: paymentMethods, isPending, isError, refetch } = useQuery({
    queryKey: ['paymentMethods'],
    queryFn: paymentMethodApi.list,
  });

  const remove = useMutation({
    mutationFn: paymentMethodApi.remove,
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['paymentMethods'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : '삭제하지 못했어요'),
  });

  return (
    <div className={styles.panel}>
      {/* 삭제 실패는 목록 조회 실패와 다르다. 목록은 그대로 두고 사유만 알린다 */}
      {error && (
        <p role="alert" className={styles.alert}>
          {error}
        </p>
      )}

      {isPending && <Skeleton lines={4} label="결제수단을 불러오는 중" />}

      {isError && <ErrorRetry message="목록을 불러오지 못했어요" onRetry={() => refetch()} />}

      {paymentMethods?.length === 0 && (
        <EmptyState title="등록된 결제수단이 없어요" description="자주 쓰는 결제수단을 추가해보세요" />
      )}

      {paymentMethods && paymentMethods.length > 0 && (
        <ul className={styles.list}>
          {paymentMethods.map((method) => (
            <ListItem
              key={method.id}
              title={method.name}
              description={TYPE_LABELS[method.type]}
              onClick={() => openSheet(method)}
              trailing={
                <span className={styles.rowActions}>
                  {method.isDefault && <Badge tone="info">기본</Badge>}
                  <Button
                    variant="danger"
                    size="sm"
                    aria-label={`${method.name} 삭제`}
                    loading={remove.isPending && remove.variables === method.id}
                    onClick={() => remove.mutate(method.id)}
                  >
                    삭제
                  </Button>
                </span>
              }
            />
          ))}
        </ul>
      )}

      <Button variant="outline" onClick={() => openSheet(null)}>
        결제수단 추가
      </Button>

      <PaymentMethodSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        paymentMethod={editing}
      />
    </div>
  );
}
