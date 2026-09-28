import { useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  EmptyState,
  ErrorRetry,
  IconButton,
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

type Direction = 'up' | 'down';

function moved(list: Category[], index: number, direction: Direction): Category[] {
  const target = direction === 'up' ? index - 1 : index + 1;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function CategoriesPanel() {
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  // null 이면 추가, 값이 있으면 그 분류를 수정한다
  const [editing, setEditing] = useState<Category | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const moveButtons = useRef(new Map<string, HTMLButtonElement>());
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
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : '삭제하지 못했어요'),
  });

  // 순서는 버튼으로만 바꾼다 — 키보드·터치·낭독기가 모두 같은 수단을 쓴다(M1 §11 #3, 2026-09-22 결정).
  // 연달아 누르면 요청이 겹친다. scope 로 줄 세워 서버에 도착하는 순서를 누른 순서와 맞춘다
  const reorder = useMutation({
    scope: { id: 'category-reorder' },
    mutationFn: (ids: number[]) => categoryApi.reorder(type, ids),
    onSuccess: () => {
      // 이 목록은 이미 낙관적으로 바꿔 뒀다. 순서를 보여 주는 다른 곳(기록 폼·필터 칩)만 다시 읽힌다
      queryClient.invalidateQueries({
        queryKey: ['categories'],
        predicate: (query) => query.queryKey[1] !== type,
      });
    },
    onError: (e) => {
      // 겹친 요청 중 하나만 실패해도 되돌릴 기준이 모호하다 — 서버 순서를 다시 읽는 것이 가장 확실하다
      queryClient.invalidateQueries({ queryKey: ['categories', type] });
      setAnnouncement('');
      setError(e instanceof ApiError ? e.message : '순서를 저장하지 못했어요');
    },
  });

  function move(index: number, direction: Direction) {
    if (!categories) return;
    const next = moved(categories, index, direction);
    const category = categories[index];
    const position = direction === 'up' ? index : index + 2;
    // 진행 중인 조회가 끝나며 옛 순서로 덮어쓰지 않게 먼저 끊는다
    void queryClient.cancelQueries({ queryKey: ['categories', type] });
    queryClient.setQueryData(['categories', type], next);
    setError(null);
    setAnnouncement(`${category.name}, ${next.length}개 중 ${position}번째로 옮겼어요`);
    reorder.mutate(next.map((c) => c.id));

    // 끝에 닿으면 누른 버튼이 비활성이 돼 포커스가 문서 처음으로 튄다 — 같은 항목의 반대쪽 버튼으로 옮긴다
    const atEdge = position === 1 || position === next.length;
    if (atEdge) {
      const other: Direction = direction === 'up' ? 'down' : 'up';
      requestAnimationFrame(() => moveButtons.current.get(`${category.id}-${other}`)?.focus());
    }
  }

  function moveButtonRef(key: string) {
    return (el: HTMLButtonElement | null) => {
      if (el) moveButtons.current.set(key, el);
      else moveButtons.current.delete(key);
    };
  }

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
          setAnnouncement('');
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
          {categories.map((category, index) => (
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
                  <IconButton
                    ref={moveButtonRef(`${category.id}-up`)}
                    size="sm"
                    label={`${category.name} 위로`}
                    disabled={index === 0}
                    onClick={() => move(index, 'up')}
                  >
                    <ChevronUp size={18} aria-hidden />
                  </IconButton>
                  <IconButton
                    ref={moveButtonRef(`${category.id}-down`)}
                    size="sm"
                    label={`${category.name} 아래로`}
                    disabled={index === categories.length - 1}
                    onClick={() => move(index, 'down')}
                  >
                    <ChevronDown size={18} aria-hidden />
                  </IconButton>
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

      <p className="visually-hidden" aria-live="polite">
        {announcement}
      </p>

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

    </div>
  );
}
