import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, EmptyState, ErrorRetry, ListItem, Skeleton, Tabs } from '@/components/ui';
import { categoryApi, type TransactionType } from '@/features/category/api';
import { ApiError } from '@/lib/apiClient';
import styles from './ManagePage.module.css';

const TYPE_TABS = [
  { value: 'EXPENSE', label: '지출' },
  { value: 'INCOME', label: '수입' },
] as const;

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
    <div className={styles.page}>
      <h1 className={styles.title}>카테고리 관리</h1>

      {/* 같은 자리의 목록을 갈아 끼우는 패널 전환이라 tablist 를 쓴다. 재조회 필터라면 SegmentedControl 이다 */}
      <Tabs
        label="카테고리 유형"
        items={TYPE_TABS}
        value={type}
        onValueChange={(next) => {
          setType(next);
          setError(null);
        }}
      >
        {/* 삭제 실패는 목록 조회 실패와 다르다. 목록은 그대로 두고 사유만 알린다 */}
        {error && (
          <p role="alert" className={styles.alert}>
            {error}
          </p>
        )}

        {isPending && <Skeleton lines={4} label="카테고리를 불러오는 중" />}

        {isError && (
          <ErrorRetry message="목록을 불러오지 못했어요" onRetry={() => refetch()} />
        )}

        {categories?.length === 0 && (
          <EmptyState title="등록된 카테고리가 없어요" description="자주 쓰는 분류를 추가해보세요" />
        )}

        {categories && categories.length > 0 && (
          <ul className={styles.list}>
            {categories.map((category) => (
              <ListItem
                key={category.id}
                title={category.name}
                trailing={
                  <span className={styles.rowActions}>
                    {category.isDefault && <Badge tone="info">기본</Badge>}
                    <Button
                      variant="danger"
                      size="sm"
                      aria-label={`${category.name} 삭제`}
                      disabled={isLastOne}
                      loading={remove.isPending && remove.variables === category.id}
                      title={isLastOne ? '카테고리는 유형별로 최소 1개가 필요해요' : undefined}
                      onClick={() => remove.mutate(category.id)}
                    >
                      삭제
                    </Button>
                  </span>
                }
              />
            ))}
          </ul>
        )}
      </Tabs>

      {/* TODO: 추가·수정 모달, 드래그 정렬(키보드 대체 수단 포함) */}
    </div>
  );
}
