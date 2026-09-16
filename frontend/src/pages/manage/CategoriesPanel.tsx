import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  EmptyState,
  ErrorRetry,
  ListItem,
  SegmentedControl,
  Skeleton,
} from '@/components/ui';
import { categoryApi, type Category, type TransactionType } from '@/features/category/api';
import { CategoryIcon } from '@/features/category/CategoryIcon';
import { ApiError } from '@/lib/apiClient';
import { CategorySheet } from './CategorySheet';
import styles from './ManagePage.module.css';

const TYPE_OPTIONS = [
  { value: 'EXPENSE', label: '지출' },
  { value: 'INCOME', label: '수입' },
] as const;

export function CategoriesPanel() {
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  // null 이면 추가, 값이 있으면 그 분류를 수정한다
  const [editing, setEditing] = useState<Category | null>(null);
  const queryClient = useQueryClient();

  function openSheet(category: Category | null) {
    setEditing(category);
    setSheetOpen(true);
  }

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
    <div className={styles.panel}>
      {/* 유형을 바꾸면 같은 종류의 목록을 조건만 바꿔 서버에서 다시 읽는다.
          재조회 필터는 tablist 가 아니라 group + aria-pressed 다 (기록 설계서 §12) */}
      <SegmentedControl
        label="카테고리 유형"
        options={TYPE_OPTIONS}
        value={type}
        onValueChange={(next) => {
          setType(next);
          setError(null);
        }}
      />

      {/* 삭제 실패는 목록 조회 실패와 다르다. 목록은 그대로 두고 사유만 알린다 */}
      {error && (
        <p role="alert" className={styles.alert}>
          {error}
        </p>
      )}

      {isPending && <Skeleton lines={4} label="카테고리를 불러오는 중" />}

      {isError && <ErrorRetry message="목록을 불러오지 못했어요" onRetry={() => refetch()} />}

      {categories?.length === 0 && (
        <EmptyState title="등록된 카테고리가 없어요" description="자주 쓰는 분류를 추가해보세요" />
      )}

      {categories && categories.length > 0 && (
        <ul className={styles.list}>
          {categories.map((category) => (
            <ListItem
              key={category.id}
              title={category.name}
              leading={
                <span className={styles.icon}>
                  <CategoryIcon icon={category.icon} type={category.type} />
                </span>
              }
              onClick={() => openSheet(category)}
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

      {/* 빈 상태에 CTA 를 넣지 않는다 — 같은 행동 버튼이 바로 아래 있다 */}
      <Button variant="outline" onClick={() => openSheet(null)}>
        카테고리 추가
      </Button>

      <CategorySheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        category={editing}
        type={type}
      />

      {/* TODO: 드래그 정렬 — 키보드 대체 수단과 함께 붙인다 (M1 설계서 §11 미결 3) */}
    </div>
  );
}
