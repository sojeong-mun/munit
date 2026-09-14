import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Input, ResponsiveSheet } from '@/components/ui';
import { categoryApi, type Category, type TransactionType } from '@/features/category/api';
import { ApiError } from '@/lib/apiClient';
import styles from './ManagePage.module.css';

interface CategorySheetProps {
  open: boolean;
  onClose: () => void;
  /** 수정할 분류. 없으면 새로 만든다 */
  category?: Category | null;
  /** 새로 만들 때 어느 유형에 넣을지. 수정 중에는 유형을 바꾸지 않는다 */
  type: TransactionType;
}

export function CategorySheet({ open, onClose, category, type }: CategorySheetProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) {
      return;
    }
    setName(category?.name ?? '');
    setError(null);
  }, [open, category]);

  const save = useMutation({
    mutationFn: (value: string) =>
      category
        ? categoryApi.update(category.id, { name: value })
        : categoryApi.create({ type, name: value }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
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
    save.mutate(trimmed);
  }

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title={category ? '카테고리 수정' : '카테고리 추가'}
      dismissOnScrim={false}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={save.isPending}>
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
          hint={category ? undefined : type === 'EXPENSE' ? '지출 분류로 만들어요' : '수입 분류로 만들어요'}
          onChange={(event) => setName(event.target.value)}
        />
        {/* TODO: 아이콘·색 고르기 — 스키마에는 있으나 고르는 방법이 미결이다 (M1 설계서 §11 미결 2) */}
      </div>
    </ResponsiveSheet>
  );
}
