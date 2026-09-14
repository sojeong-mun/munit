import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Amount,
  Badge,
  Button,
  EmptyState,
  ErrorRetry,
  ListItem,
  Modal,
  Skeleton,
  Switch,
  Tabs,
} from '@/components/ui';
import type { BadgeTone } from '@/components/ui';
import { recurringApi, type RecurringRule } from '@/features/recurring/api';
import type { TransactionType } from '@/features/category/api';
import { ApiError } from '@/lib/apiClient';
import styles from './ManagePage.module.css';

const TYPE_TABS = [
  { value: 'EXPENSE', label: '지출' },
  { value: 'INCOME', label: '수입' },
] as const;

const STATUS_LABELS: Record<RecurringRule['status'], string> = {
  ACTIVE: '자동 기록 중',
  PAUSED: '중지됨',
  ENDED: '종료됨',
};

const STATUS_TONES: Record<RecurringRule['status'], BadgeTone> = {
  ACTIVE: 'success',
  PAUSED: 'warning',
  ENDED: 'neutral',
};

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

/** "매주 수요일 · 다음 10월 1일"처럼 한 줄로 읽히게 만든다 */
function describe(rule: RecurringRule): string {
  const cycle = (() => {
    switch (rule.frequency) {
      case 'DAILY':
        return '매일';
      case 'WEEKLY':
        return `매주 ${WEEKDAYS[(rule.repeatDay ?? 1) - 1]}요일`;
      case 'MONTHLY':
        return `매월 ${rule.repeatDay}일`;
    }
  })();

  if (!rule.nextOccurrenceDate) {
    return cycle;
  }
  const [, month, day] = rule.nextOccurrenceDate.split('-');
  return `${cycle} · 다음 ${Number(month)}월 ${Number(day)}일`;
}

export function RecurringPage() {
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [includeEnded, setIncludeEnded] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<RecurringRule | null>(null);
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const queryKey = ['recurringRules', type, includeEnded] as const;
  const { data: rules, isPending, isError, refetch } = useQuery({
    queryKey,
    queryFn: () => recurringApi.list({ type, includeEnded }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['recurringRules'] });

  const toggleActive = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      recurringApi.changeActive(id, active),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    // 낙관적 갱신을 하지 않아 실패하면 스위치가 저절로 원래 자리로 돌아온다
    onError: (e) => setError(e instanceof ApiError ? e.message : '상태를 바꾸지 못했어요'),
  });

  const remove = useMutation({
    mutationFn: recurringApi.remove,
    onSuccess: () => {
      setError(null);
      setPendingDelete(null);
      invalidate();
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : '삭제하지 못했어요'),
  });

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>고정 거래 관리</h1>

      <Tabs
        label="고정 거래 유형"
        items={TYPE_TABS}
        value={type}
        onValueChange={(next) => {
          setType(next);
          setError(null);
        }}
      >
        <div className={styles.filter}>
          <Switch
            label="종료된 규칙도 보기"
            checked={includeEnded}
            onCheckedChange={setIncludeEnded}
          />
        </div>

        {error && (
          <p role="alert" className={styles.alert}>
            {error}
          </p>
        )}

        {isPending && <Skeleton lines={3} label="고정 거래를 불러오는 중" />}

        {isError && <ErrorRetry message="목록을 불러오지 못했어요" onRetry={() => refetch()} />}

        {rules?.length === 0 && (
          <EmptyState
            title="등록된 고정 거래가 없어요"
            description={
              includeEnded
                ? '월세·구독처럼 매번 같은 금액이 나가는 기록을 규칙으로 만들어두세요'
                : '종료된 규칙은 위 스위치로 함께 볼 수 있어요'
            }
          />
        )}

        {rules && rules.length > 0 && (
          <ul className={styles.list}>
            {rules.map((rule) => (
              <ListItem
                key={rule.id}
                title={
                  <>
                    {rule.category?.name ?? '분류 없음'}{' '}
                    <Amount value={rule.amount} type={rule.type === 'EXPENSE' ? 'expense' : 'income'} size="sm" />
                  </>
                }
                description={
                  <span className={styles.meta}>
                    <Badge tone={STATUS_TONES[rule.status]}>{STATUS_LABELS[rule.status]}</Badge>
                    {describe(rule)}
                  </span>
                }
                trailing={
                  <span className={styles.rowActions}>
                    {/* 종료된 규칙은 켜도 아무것도 생성되지 않는다. 켤 수 있게 두면 켠 뒤에도
                        아무 일이 없어 고장으로 읽힌다 */}
                    <Switch
                      aria-label={`${rule.category?.name ?? '고정 거래'} 자동 기록`}
                      checked={rule.active}
                      disabled={rule.status === 'ENDED' || toggleActive.isPending}
                      title={rule.status === 'ENDED' ? '종료된 규칙이에요' : undefined}
                      onCheckedChange={(active) => toggleActive.mutate({ id: rule.id, active })}
                    />
                    <Button
                      variant="danger"
                      size="sm"
                      aria-label={`${rule.category?.name ?? '고정 거래'} 삭제`}
                      onClick={() => setPendingDelete(rule)}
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

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="고정 거래를 삭제할까요?"
        footer={
          <>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              취소
            </Button>
            <Button
              variant="danger"
              loading={remove.isPending}
              onClick={() => pendingDelete && remove.mutate(pendingDelete.id)}
            >
              삭제
            </Button>
          </>
        }
      >
        <p>삭제하면 향후 자동 기록이 중단돼요. 이미 만들어진 기록은 그대로 남아요.</p>
      </Modal>

      {/* TODO: 추가·수정 폼 — 기록 작성 화면(F1)의 반복 규칙 모드와 입력 항목을 공유한다 */}
    </div>
  );
}
