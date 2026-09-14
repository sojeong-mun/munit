import { useQuery } from '@tanstack/react-query';
import { Badge, EmptyState, ErrorRetry, ListItem, Skeleton } from '@/components/ui';
import { paymentMethodApi, type PaymentMethodType } from '@/features/paymentMethod/api';
import styles from './ManagePage.module.css';

const TYPE_LABELS: Record<PaymentMethodType, string> = {
  CASH: '현금',
  CARD: '카드',
  ACCOUNT: '계좌',
  ETC: '기타',
};

export function PaymentMethodsPage() {
  const { data: paymentMethods, isPending, isError, refetch } = useQuery({
    queryKey: ['paymentMethods'],
    queryFn: paymentMethodApi.list,
  });

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>결제수단 관리</h1>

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
              trailing={
                method.isDefault ? (
                  <span className={styles.rowActions}>
                    <Badge tone="info">기본</Badge>
                  </span>
                ) : undefined
              }
            />
          ))}
        </ul>
      )}

      {/* TODO: 추가·수정 모달 */}
    </div>
  );
}
