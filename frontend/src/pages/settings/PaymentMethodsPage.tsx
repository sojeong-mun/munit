import { useQuery } from '@tanstack/react-query';
import { paymentMethodApi } from '@/features/paymentMethod/api';

export function PaymentMethodsPage() {
  const { data: paymentMethods, isPending, isError, refetch } = useQuery({
    queryKey: ['paymentMethods'],
    queryFn: paymentMethodApi.list,
  });

  return (
    <section>
      <h1>결제수단 관리</h1>
      {isPending && <p role="status">불러오는 중…</p>}
      {isError && (
        <p role="alert">
          목록을 불러오지 못했어요{' '}
          <button type="button" onClick={() => refetch()}>
            다시 시도
          </button>
        </p>
      )}
      {paymentMethods?.length === 0 && <p>등록된 결제수단이 없어요. 추가해보세요</p>}
      <ul>
        {paymentMethods?.map((method) => (
          <li key={method.id}>
            {method.name} ({method.type})
          </li>
        ))}
      </ul>
      {/* TODO: 추가·수정 모달 */}
    </section>
  );
}
