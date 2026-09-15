import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  DateTimeField,
  Input,
  Modal,
  ResponsiveSheet,
  Select,
  Switch,
} from '@/components/ui';
import { categoryApi, type TransactionType } from '@/features/category/api';
import { paymentMethodApi } from '@/features/paymentMethod/api';
import { recurringApi, type RecurringFrequency, type RecurringRule } from '@/features/recurring/api';
import { transactionApi, type Transaction } from '@/features/transaction/api';
import { ApiError } from '@/lib/apiClient';
import { LedgerFields, type LedgerValues } from './LedgerFields';
import {
  optionalId,
  optionalText,
  recurringSchema,
  toFieldErrors,
  transactionSchema,
} from './recordSchema';
import styles from './RecordSheet.module.css';

const FREQUENCY_OPTIONS = [
  { value: 'DAILY', label: '매일' },
  { value: 'WEEKLY', label: '매주' },
  { value: 'MONTHLY', label: '매월' },
];

const WEEKDAY_OPTIONS = ['월', '화', '수', '목', '금', '토', '일'].map((label, index) => ({
  value: String(index + 1),
  label: `${label}요일`,
}));

const MONTH_DAY_OPTIONS = Array.from({ length: 31 }, (_, index) => ({
  value: String(index + 1),
  label: `${index + 1}일`,
}));

interface FormState extends LedgerValues {
  occurredAt: Date | null;
  frequency: RecurringFrequency;
  repeatDay: string;
  startDate: string;
  endDate: string;
}

/** 로컬 날짜를 `<input type="date">` 가 요구하는 `YYYY-MM-DD` 로 만든다 */
function toDateInputValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function emptyState(initialDate?: Date | null): FormState {
  const now = initialDate ?? new Date();
  return {
    type: 'EXPENSE',
    amount: 0,
    categoryId: '',
    paymentMethodId: '',
    memo: '',
    occurredAt: now,
    frequency: 'MONTHLY',
    repeatDay: String(now.getDate()),
    startDate: toDateInputValue(now),
    endDate: '',
  };
}

function fromTransaction(transaction: Transaction): FormState {
  return {
    ...emptyState(),
    type: transaction.type,
    amount: transaction.amount,
    categoryId: transaction.category ? String(transaction.category.id) : '',
    paymentMethodId: transaction.paymentMethod ? String(transaction.paymentMethod.id) : '',
    memo: transaction.memo ?? '',
    occurredAt: new Date(transaction.occurredAt),
  };
}

function fromRule(rule: RecurringRule): FormState {
  return {
    ...emptyState(),
    type: rule.type,
    amount: rule.amount,
    categoryId: rule.category ? String(rule.category.id) : '',
    paymentMethodId: rule.paymentMethod ? String(rule.paymentMethod.id) : '',
    memo: rule.memo ?? '',
    frequency: rule.frequency,
    repeatDay: rule.repeatDay === undefined ? '' : String(rule.repeatDay),
    startDate: rule.startDate,
    endDate: rule.endDate ?? '',
  };
}

export interface RecordSheetProps {
  open: boolean;
  onClose: () => void;
  /** 수정할 거래. 없으면 새 기록이다 */
  transaction?: Transaction | null;
  /** 수정할 반복 규칙. 주면 반복 규칙 모드로 연다 */
  rule?: RecurringRule | null;
  /** 새로 만들 때 반복 규칙 모드로 시작할지 — M1 의 고정 거래 추가가 쓴다 */
  defaultRecurring?: boolean;
  /** 새 기록의 초기 날짜·시각. R1 일간 기록에서 "이날 기록 추가"를 누르면 그 날짜로 연다 */
  initialDate?: Date | null;
}

/**
 * 기록 작성·수정 (F1). 세 모드를 한 컴포넌트가 맡는다 — 기록 추가 / 거래 수정 /
 * 반복 규칙. 화면 구조 통합안이 M1 의 고정 거래 추가·수정도 이 화면으로 보낸다.
 *
 * <p>세 모드가 <b>유형·금액·분류·수단·메모</b>를 공유하고 "언제"만 다르다.
 * 거래는 시각 한 점, 규칙은 주기와 기간이다.
 *
 * <p>사진 첨부(설계서 §4 9)는 넣지 않았다. 사전 서명 URL 발급 API 가 아직 없다.
 */
export function RecordSheet({
  open,
  onClose,
  transaction,
  rule,
  defaultRecurring,
  initialDate,
}: RecordSheetProps) {
  const editing = transaction != null || rule != null;
  const [form, setForm] = useState<FormState>(emptyState);
  const [recurringMode, setRecurringMode] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const queryClient = useQueryClient();

  // 열릴 때마다 대상에 맞춰 초기화한다. 닫힌 동안 값을 남겨 두면
  // 다음에 다른 기록을 열었을 때 이전 입력이 비쳐 보인다
  useEffect(() => {
    if (!open) {
      return;
    }
    setForm(transaction ? fromTransaction(transaction) : rule ? fromRule(rule) : emptyState(initialDate));
    setRecurringMode(rule != null || (defaultRecurring ?? false));
    setErrors({});
    setSubmitError(null);
    setDirty(false);
    setConfirmClose(false);
  }, [open, transaction, rule, defaultRecurring, initialDate]);

  const categoriesQuery = useQuery({
    queryKey: ['categories', form.type],
    queryFn: () => categoryApi.list(form.type),
    enabled: open,
  });

  const paymentMethodsQuery = useQuery({
    queryKey: ['paymentMethods'],
    queryFn: paymentMethodApi.list,
    enabled: open,
  });

  const save = useMutation({
    mutationFn: async (state: FormState) => {
      const ledger = {
        type: state.type,
        amount: state.amount,
        categoryId: Number(state.categoryId),
        paymentMethodId: optionalId(state.paymentMethodId),
        memo: optionalText(state.memo),
      };

      if (recurringMode) {
        const input = {
          ...ledger,
          frequency: state.frequency,
          repeatDay: state.frequency === 'DAILY' ? null : Number(state.repeatDay),
          startDate: state.startDate,
          endDate: state.endDate === '' ? null : state.endDate,
        };
        return rule ? recurringApi.update(rule.id, input) : recurringApi.create(input);
      }

      const input = { ...ledger, occurredAt: state.occurredAt!.toISOString() };
      return transaction
        ? transactionApi.update(transaction.id, input)
        : transactionApi.create(input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['recurringRules'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      onClose();
    },
    onError: (error) => {
      setSubmitError(error instanceof ApiError ? error.message : '저장하지 못했어요');
    },
  });

  function change<K extends keyof FormState>(key: K, value: FormState[K]) {
    setDirty(true);
    setForm((previous) => {
      // 유형을 바꾸면 분류 목록이 통째로 바뀐다. 고른 분류를 들고 있으면
      // 다른 유형의 분류가 남아 서버에서 유형 불일치로 거절된다
      if (key === 'type') {
        return { ...previous, type: value as TransactionType, categoryId: '' };
      }
      // 주기를 바꾸면 반복일의 의미가 달라진다(요일 ↔ 날짜). 옛 값을 비운다
      if (key === 'frequency') {
        return { ...previous, frequency: value as RecurringFrequency, repeatDay: '' };
      }
      return { ...previous, [key]: value };
    });
  }

  /**
   * `LedgerFields` 는 자기가 다루는 다섯 칸만 안다. 그 좁은 키로 들어온 값을
   * 폼 전체를 아는 `change` 로 넘긴다 — `FormState` 가 `LedgerValues` 를 포함하므로
   * 키는 그대로 쓸 수 있고 값 타입만 넓혀 준다.
   */
  function changeLedger<K extends keyof LedgerValues>(key: K, value: LedgerValues[K]) {
    change(key, value as FormState[K]);
  }

  function submit() {
    setSubmitError(null);
    const result = recurringMode
      ? recurringSchema.safeParse({
          type: form.type,
          amount: form.amount,
          categoryId: form.categoryId,
          paymentMethodId: form.paymentMethodId,
          memo: form.memo,
          frequency: form.frequency,
          repeatDay: form.repeatDay,
          startDate: form.startDate,
          endDate: form.endDate,
        })
      : transactionSchema.safeParse({
          type: form.type,
          amount: form.amount,
          categoryId: form.categoryId,
          paymentMethodId: form.paymentMethodId,
          memo: form.memo,
          occurredAt: form.occurredAt,
        });

    if (!result.success) {
      setErrors(toFieldErrors(result.error.issues));
      return;
    }
    setErrors({});
    save.mutate(form);
  }

  /** 작성 중인 내용이 있으면 그냥 닫지 않는다 (설계서 §10) */
  function requestClose() {
    if (dirty && !save.isPending) {
      setConfirmClose(true);
      return;
    }
    onClose();
  }

  const title = recurringMode
    ? editing
      ? '고정 거래 수정'
      : '고정 거래 추가'
    : editing
      ? '기록 수정'
      : '기록 추가';

  const repeatDayOptions = form.frequency === 'WEEKLY' ? WEEKDAY_OPTIONS : MONTH_DAY_OPTIONS;

  const monthEndHint = useMemo(
    () =>
      form.frequency === 'MONTHLY' && Number(form.repeatDay) > 28
        ? '그 날짜가 없는 달에는 말일에 기록돼요'
        : undefined,
    [form.frequency, form.repeatDay],
  );

  return (
    <>
      <ResponsiveSheet
        open={open}
        onClose={requestClose}
        title={title}
        // 입력 중 스크림을 눌러 통째로 날아가는 일을 막는다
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
        <div className={styles.form}>
          {submitError && (
            <p role="alert" className={styles.alert}>
              {submitError}
            </p>
          )}

          <LedgerFields
            name="record"
            values={form}
            errors={errors}
            onChange={changeLedger}
            categories={categoriesQuery.data}
            paymentMethods={paymentMethodsQuery.data}
            disabled={save.isPending}
            categoriesUnavailable={categoriesQuery.isError}
          />

          {recurringMode ? (
            <>
              <Select
                label="반복 주기"
                options={FREQUENCY_OPTIONS}
                value={form.frequency}
                disabled={save.isPending}
                onChange={(event) => change('frequency', event.target.value as RecurringFrequency)}
              />

              {form.frequency !== 'DAILY' && (
                <Select
                  label={form.frequency === 'WEEKLY' ? '반복 요일' : '반복 날짜'}
                  placeholder="선택해주세요"
                  options={repeatDayOptions}
                  value={form.repeatDay}
                  disabled={save.isPending}
                  hint={monthEndHint}
                  error={errors.repeatDay}
                  onChange={(event) => change('repeatDay', event.target.value)}
                />
              )}

              <Input
                label="시작일"
                type="date"
                value={form.startDate}
                disabled={save.isPending}
                error={errors.startDate}
                onChange={(event) => change('startDate', event.target.value)}
              />

              <Input
                label="종료일"
                type="date"
                value={form.endDate}
                disabled={save.isPending}
                hint="비워 두면 계속 반복해요"
                error={errors.endDate}
                onChange={(event) => change('endDate', event.target.value)}
              />
            </>
          ) : (
            <DateTimeField
              label="날짜와 시간"
              value={form.occurredAt}
              disabled={save.isPending}
              error={errors.occurredAt}
              onValueChange={(next) => change('occurredAt', next)}
            />
          )}

          {/* 수정 중에는 거래와 규칙을 맞바꿀 수 없다. 서로 다른 자원이다 */}
          {!editing && (
            <Switch
              label="고정 거래로 만들기"
              description={
                recurringMode
                  ? '규칙만 등록돼요. 자동 기록은 다음 주기부터 시작해요'
                  : '월세·구독처럼 같은 금액이 주기마다 반복될 때 켜세요'
              }
              checked={recurringMode}
              disabled={save.isPending}
              onCheckedChange={(next) => {
                setRecurringMode(next);
                setErrors({});
                setDirty(true);
              }}
            />
          )}

          {/* TODO: 사진 첨부 — S3 사전 서명 URL 발급 API 가 들어오면 붙인다 (설계서 §4 9) */}
        </div>
      </ResponsiveSheet>

      <Modal
        open={confirmClose}
        onClose={() => setConfirmClose(false)}
        title="작성을 그만둘까요?"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmClose(false)}>
              계속 쓰기
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmClose(false);
                onClose();
              }}
            >
              그만두기
            </Button>
          </>
        }
      >
        <p>작성 중인 내용이 사라져요.</p>
      </Modal>
    </>
  );
}
