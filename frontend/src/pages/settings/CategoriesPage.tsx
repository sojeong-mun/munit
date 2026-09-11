import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { categoryApi, type TransactionType } from '@/features/category/api';
import { ApiError } from '@/lib/apiClient';

export function CategoriesPage() {
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: categories, isPending, isError, refetch } = useQuery({
    queryKey: ['categories', type],
    queryFn: () => categoryApi.list(type),
  });

  const remove = useMutation({
    mutationFn: categoryApi.remove,
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['categories', type] });
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : '삭제하지 못했어요'),
  });

  const isLastOne = (categories?.length ?? 0) <= 1;

  return (
    <section>
      <h1>카테고리 관리</h1>

      {/* tablist 역할은 화살표 이동·tabpanel 연결을 함께 갖춰야 해서 쓰지 않는다 */}
      <div className="segmented" role="group" aria-label="카테고리 유형">
        {(['EXPENSE', 'INCOME'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={type === value}
            onClick={() => {
              setType(value);
              setError(null);
            }}
          >
            {value === 'EXPENSE' ? '지출' : '수입'}
          </button>
        ))}
      </div>

      {error && <p role="alert">{error}</p>}
      {isPending && <p role="status">불러오는 중…</p>}
      {isError && (
        <p role="alert">
          목록을 불러오지 못했어요{' '}
          <button type="button" onClick={() => refetch()}>
            다시 시도
          </button>
        </p>
      )}
      {categories?.length === 0 && <p>등록된 카테고리가 없어요. 추가해보세요</p>}

      <ul>
        {categories?.map((category) => (
          <li key={category.id}>
            <span>{category.name}</span>
            {category.isDefault && <span aria-label="기본 카테고리">기본</span>}
            <button
              type="button"
              aria-label={`${category.name} 삭제`}
              disabled={isLastOne || remove.isPending}
              title={isLastOne ? '카테고리는 유형별로 최소 1개가 필요해요' : undefined}
              onClick={() => remove.mutate(category.id)}
            >
              삭제
            </button>
          </li>
        ))}
      </ul>

      {/* TODO: 추가·수정 모달, 드래그 정렬(키보드 대체 수단 포함) */}
    </section>
  );
}
