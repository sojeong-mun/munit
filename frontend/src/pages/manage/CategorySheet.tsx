import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Input, ResponsiveSheet } from '@/components/ui';
import { DiscardConfirm } from '@/components/common/DiscardConfirm';
import { categoryApi, type Category, type TransactionType } from '@/features/category/api';
import { CategoryIconPicker } from '@/features/category/CategoryIconPicker';
import { resolveCategoryIconSlug } from '@/features/category/categoryIconMaps';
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
  const [iconSlug, setIconSlug] = useState('etc');
  const [error, setError] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const queryClient = useQueryClient();

  const initialName = category?.name ?? '';
  const initialIconSlug = category ? resolveCategoryIconSlug(category.icon, category.type) : 'etc';

  useEffect(() => {
    if (!open) {
      return;
    }
    setName(category?.name ?? '');
    setIconSlug(initialIconSlug);
    setError(null);
    setConfirmClose(false);
  }, [open, category]);

  const save = useMutation({
    mutationFn: (value: { name: string; icon: string }) =>
      category
        ? categoryApi.update(category.id, value)
        : categoryApi.create({ type, ...value }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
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
    save.mutate({ name: trimmed, icon: iconSlug });
  }

  /**
   * 작성 중인 내용이 있으면 그냥 닫지 않는다. `RecordSheet` 와 같은 정책이다.
   *
   * <p>플래그 대신 처음 값과 비교한다 — 입력 필드가 하나뿐이라, 쳤다가 도로 지운 경우까지
   * "작성 중"으로 보고 물으면 성가시기만 하다.
   */
  function requestClose() {
    if ((name !== initialName || iconSlug !== initialIconSlug) && !save.isPending) {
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
      title={category ? '카테고리 수정' : '카테고리 추가'}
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
          hint={category ? undefined : type === 'EXPENSE' ? '지출 분류로 만들어요' : '수입 분류로 만들어요'}
          onChange={(event) => setName(event.target.value)}
        />
        <CategoryIconPicker label="아이콘" type={type} value={iconSlug} onChange={setIconSlug} />
        {/* TODO: 색 고르기 — color 컬럼을 실제로 쓰는 곳이 아직 없다(차트는 인덱스 순환). 쓰임이 생기면 붙인다 */}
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
