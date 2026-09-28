import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AmountInput, Button, Modal, ResponsiveSheet, SegmentedControl, Select } from '@/components/ui';
import { budgetApi, type BudgetScope, type BudgetStatus } from '@/features/budget/api';
import { budgetTitle, unitLabel } from '@/features/budget/budgetText';
import { categoryApi } from '@/features/category/api';
import { paymentMethodApi } from '@/features/paymentMethod/api';
import type { StatsPeriod } from '@/features/stats/api';
import { ApiError } from '@/lib/apiClient';
import styles from './BudgetSheet.module.css';

export interface BudgetSheetProps {
  open: boolean;
  onClose: () => void;
  periodUnit: StatsPeriod;
  /** null 이면 새로 만든다 */
  existing: BudgetStatus | null;
  /** 같은 단위에 이미 있는 대상 — "SCOPE:targetId", 전체는 "TOTAL:" */
  takenKeys: Set<string>;
}

const SCOPE_OPTIONS: { value: BudgetScope; label: string }[] = [
  { value: 'TOTAL', label: '전체' },
  { value: 'CATEGORY', label: '카테고리' },
  { value: 'PAYMENT_METHOD', label: '결제수단' },
];

export function BudgetSheet({ open, onClose, periodUnit, existing, takenKeys }: BudgetSheetProps) {
  const queryClient = useQueryClient();
  const [scope, setScope] = useState<BudgetScope>('TOTAL');
  const [targetId, setTargetId] = useState('');
  const [amount, setAmount] = useState(0);
  const [amountError, setAmountError] = useState<string | null>(null);
  // 중복 대상·상한 같은 서버 거절은 금액과 무관하다 — 금액 칸에 붙이면 금액이 틀린 줄 안다
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [targetError, setTargetError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setScope(existing?.scope ?? 'TOTAL');
    setTargetId(existing?.target ? String(existing.target.id) : '');
    setAmount(existing?.amount ?? 0);
    setAmountError(null);
    setSubmitError(null);
    setTargetError(null);
    setConfirmingDelete(false);
  }, [open, existing]);

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'EXPENSE'],
    queryFn: () => categoryApi.list('EXPENSE'),
    enabled: open && !existing && scope === 'CATEGORY',
  });
  const paymentMethodsQuery = useQuery({
    queryKey: ['paymentMethods'],
    queryFn: paymentMethodApi.list,
    enabled: open && !existing && scope === 'PAYMENT_METHOD',
  });

  const done = () => {
    queryClient.invalidateQueries({ queryKey: ['budgets'] });
    onClose();
  };
  const fail = (e: unknown) => setSubmitError(e instanceof ApiError ? e.message : '저장하지 못했어요');

  const save = useMutation({
    mutationFn: () =>
      existing
        ? budgetApi.update(existing.id, amount)
        : budgetApi.create({
            scope,
            targetId: scope === 'TOTAL' ? undefined : Number(targetId),
            periodUnit,
            amount,
          }),
    onSuccess: done,
    onError: fail,
  });

  const remove = useMutation({
    mutationFn: () => budgetApi.remove(existing!.id),
    onSuccess: () => {
      setConfirmingDelete(false);
      done();
    },
  });

  const closeDelete = () => {
    setConfirmingDelete(false);
    remove.reset();
  };

  // 두 칸을 함께 검사한다 — 하나씩 끊어 검사하면 고친 칸의 이전 오류가 남거나 다음 오류가 한 번 더 눌러야 보인다
  const submit = () => {
    const nextTargetError = !existing && scope !== 'TOTAL' && targetId === '' ? '대상을 골라 주세요' : null;
    const nextAmountError = amount < 1 ? '금액을 입력해 주세요' : null;
    setTargetError(nextTargetError);
    setAmountError(nextAmountError);
    setSubmitError(null);
    if (nextTargetError || nextAmountError) return;
    save.mutate();
  };

  const targetOptions = (scope === 'CATEGORY' ? categoriesQuery.data ?? [] : paymentMethodsQuery.data ?? []).map(
    (item) => {
      const taken = takenKeys.has(`${scope}:${item.id}`);
      return { value: String(item.id), label: taken ? `${item.name} (이미 있음)` : item.name, disabled: taken };
    },
  );
  const totalTaken = !existing && scope === 'TOTAL' && takenKeys.has('TOTAL:');

  return (
    <>
      <ResponsiveSheet
        open={open}
        onClose={onClose}
        title={existing ? `${budgetTitle(existing)} 예산` : `${unitLabel(periodUnit)} 예산 추가`}
        dismissOnScrim={false}
        footer={
          <>
            {existing && (
              <Button variant="outline" onClick={() => setConfirmingDelete(true)} disabled={save.isPending}>
                삭제
              </Button>
            )}
            <Button variant="outline" onClick={onClose} disabled={save.isPending}>
              취소
            </Button>
            <Button loading={save.isPending} onClick={submit} disabled={totalTaken}>
              저장
            </Button>
          </>
        }
      >
        <div className={styles.panel}>
          {!existing && (
            <SegmentedControl label="범위" options={SCOPE_OPTIONS} value={scope} onValueChange={(next) => {
              setScope(next);
              setTargetId('');
            }} />
          )}
          {!existing && scope !== 'TOTAL' && (
            <Select
              label="대상"
              options={targetOptions}
              placeholder="고르기"
              value={targetId}
              onChange={(event) => {
                setTargetId(event.target.value);
                setTargetError(null);
              }}
              error={targetError ?? undefined}
              hint="이미 같은 단위 예산이 있는 대상은 고를 수 없어요"
            />
          )}
          {totalTaken && <p className={styles.note}>이 단위의 전체 예산이 이미 있어요</p>}
          <AmountInput label="금액" value={amount} onValueChange={setAmount} error={amountError ?? undefined} />
          {existing && (
            <p className={styles.note}>바꾼 금액은 진행률에 바로 반영되고, 이번 기간 판정은 기간 시작 금액으로 해요</p>
          )}
          {submitError && (
            <p role="alert" className={styles.submitError}>
              {submitError}
            </p>
          )}
        </div>
      </ResponsiveSheet>

      <Modal
        open={confirmingDelete}
        onClose={closeDelete}
        title="예산을 삭제할까요?"
        footer={
          <>
            <Button variant="outline" onClick={closeDelete}>
              취소
            </Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
              삭제하기
            </Button>
          </>
        }
      >
        <p>지난 결과는 남아요</p>
        {remove.isError && (
          <p role="alert" className={styles.error}>
            {remove.error instanceof ApiError ? remove.error.message : '삭제하지 못했어요. 잠시 후 다시 시도해 주세요.'}
          </p>
        )}
      </Modal>
    </>
  );
}
