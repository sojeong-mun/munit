import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  DateTimeField,
  Input,
  ResponsiveSheet,
  Select,
  Switch,
} from '@/components/ui';
import { DiscardConfirm } from '@/components/common/DiscardConfirm';
import { attachmentApi, uploadAttachment, type Attachment } from '@/features/attachment/api';
import { resizeImage, RESIZED_MIME } from '@/features/attachment/resizeImage';
import { categoryApi, type TransactionType } from '@/features/category/api';
import { paymentMethodApi } from '@/features/paymentMethod/api';
import { recurringApi, type RecurringFrequency, type RecurringRule } from '@/features/recurring/api';
import { transactionApi, type Transaction } from '@/features/transaction/api';
import type { BudgetAlert } from '@/features/budget/api';
import { alertToastMessage } from '@/features/budget/budgetText';
import { ApiError } from '@/lib/apiClient';
import { useToastStore } from '@/stores/toastStore';
import { LedgerFields, type LedgerValues } from './LedgerFields';
import { MAX_PHOTOS, PhotoAttach, type StagedPhoto } from './PhotoAttach';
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
 * <p>사진 첨부(설계서 §4-1)는 반복 규칙에는 없다 — 규칙은 거래 id 가 없다. 새 기록은 거래 id 가
 * 저장 전에는 없어, 고른 사진을 바로 올리지 않고 저장할 때 함께 올린다(수정 모드도 같은 방식으로
 * 통일했다 — 옛 설계서의 "선택 즉시 업로드"보다 단순하고, RecordSheet 의 다른 필드들과도 같은
 * 모델이다). 저장 도중 사진 하나가 실패해도 거래 자체는 이미 저장돼 있으므로, 이미 올라간 사진은
 * 목록에서 지우고 남은 사진만 남겨 다시 저장을 누르면 이어서 시도된다.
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
  const [existingPhotos, setExistingPhotos] = useState<Attachment[]>([]);
  const [stagedPhotos, setStagedPhotos] = useState<StagedPhoto[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [removingPhotoId, setRemovingPhotoId] = useState<number | null>(null);
  // 새 기록 저장 중 사진 업로드가 실패해도 거래는 이미 만들어졌다. 다시 저장을 누를 때
  // 같은 거래를 또 만들지 않고 이어서 고치도록 그 id 를 들고 있는다
  const [createdTransactionId, setCreatedTransactionId] = useState<number | null>(null);
  // onError 는 클로저가 이전 렌더에서 잡힐 수 있어 state 대신 ref 로 "가계부는 이미 저장됐는지"를 즉시 읽는다
  const ledgerSavedIdRef = useRef<number | null>(null);
  // 예산 경고는 저장 전후 사용액 차이로 한 번만 온다. 뒤이은 사진 업로드가 실패해도 버리지 않도록
  // 거래 저장 직후 담아 두고 성공·실패 어느 쪽이든 알린다 — 같은 값으로 다시 저장하면 다시 오지 않는다
  const pendingAlertsRef = useRef<BudgetAlert[]>([]);
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);

  const applyLedgerSaved = () => {
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    queryClient.invalidateQueries({ queryKey: ['stats'] });
    queryClient.invalidateQueries({ queryKey: ['budgets'] });
    const message = alertToastMessage(pendingAlertsRef.current);
    pendingAlertsRef.current = [];
    if (message) showToast(message);
  };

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
    setExistingPhotos(transaction?.attachments ?? []);
    // 이전에 열었을 때 고르고 저장하지 않은 사진의 미리보기 URL을 정리한다 — 안 지우면 새다
    setStagedPhotos((previous) => {
      previous.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
      return [];
    });
    setPhotoError(null);
    setRemovingPhotoId(null);
    setCreatedTransactionId(null);
    ledgerSavedIdRef.current = null;
    pendingAlertsRef.current = [];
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
      const effectiveId = transaction?.id ?? createdTransactionId;
      const saved = effectiveId != null
        ? await transactionApi.update(effectiveId, input)
        : await transactionApi.create(input);
      if (effectiveId == null) {
        setCreatedTransactionId(saved.id);
      }
      ledgerSavedIdRef.current = saved.id;
      pendingAlertsRef.current = [...pendingAlertsRef.current, ...saved.budgetAlerts];

      // 저장할 때 함께 올린다(주석 참고) — 하나씩 순서대로, 끝난 것부터 화면에서 지운다.
      // 도중에 실패하면 예외가 던져져 나머지는 남은 채로 저장이 끝난다(다시 저장하면 이어진다)
      for (const photo of stagedPhotos) {
        const blob = await resizeImage(photo.file);
        await uploadAttachment(saved.id, blob, RESIZED_MIME);
        URL.revokeObjectURL(photo.previewUrl);
        setStagedPhotos((previous) => previous.filter((p) => p.localId !== photo.localId));
      }

      return saved;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurringRules'] });
      // 규칙 생성·수정은 recurring_rules 만 바꾼다. 거래는 자정 스케줄러가 만든다
      if (!recurringMode) {
        applyLedgerSaved();
      }
      onClose();
    },
    onError: (error) => {
      if (ledgerSavedIdRef.current != null) {
        applyLedgerSaved();
        setSubmitError('가계부는 저장됐지만 사진 업로드에 실패했어요. 다시 저장해서 이어서 올려주세요');
      } else {
        setSubmitError(error instanceof ApiError ? error.message : '저장하지 못했어요');
      }
    },
  });

  const removeExisting = useMutation({
    mutationFn: (id: number) => attachmentApi.remove(id),
    onMutate: (id: number) => setRemovingPhotoId(id),
    onSuccess: (_data, id) => {
      setExistingPhotos((previous) => previous.filter((a) => a.id !== id));
      setDirty(true);
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
    onError: (error) => {
      setPhotoError(error instanceof ApiError ? error.message : '사진을 지우지 못했어요');
    },
    onSettled: () => setRemovingPhotoId(null),
  });

  const remainingPhotoSlots = MAX_PHOTOS - existingPhotos.length - stagedPhotos.length;

  const ALLOWED_PHOTO_MIME = new Set(['image/jpeg', 'image/png']);

  function addPhotoFiles(files: File[]) {
    const accepted = files.filter((file) => ALLOWED_PHOTO_MIME.has(file.type));
    const rejectedMime = files.length - accepted.length;
    const toStage = accepted.slice(0, remainingPhotoSlots);
    const overLimit = accepted.length > remainingPhotoSlots;

    const errors: string[] = [];
    if (rejectedMime > 0) {
      errors.push('jpg·png 사진만 첨부할 수 있어요');
    }
    if (overLimit) {
      errors.push(`사진은 최대 ${MAX_PHOTOS}장까지 첨부할 수 있어요`);
    }
    setPhotoError(errors.length > 0 ? errors.join(' · ') : null);

    if (toStage.length === 0) {
      return;
    }
    setDirty(true);
    setStagedPhotos((previous) => [
      ...previous,
      ...toStage.map((file) => ({ localId: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) })),
    ]);
  }

  function removeStagedPhoto(localId: string) {
    setDirty(true);
    setStagedPhotos((previous) => {
      const target = previous.find((p) => p.localId === localId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return previous.filter((p) => p.localId !== localId);
    });
  }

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
    ledgerSavedIdRef.current = null;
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
            dateField={!recurringMode ? (
              <DateTimeField
                label="날짜와 시간"
                value={form.occurredAt}
                disabled={save.isPending}
                error={errors.occurredAt}
                onValueChange={(next) => change('occurredAt', next)}
              />
            ) : undefined}
          />

          {/* 반복 규칙에는 거래 id 가 없어 사진을 붙일 수 없다 */}
          {!recurringMode && (
            <PhotoAttach
              existing={existingPhotos}
              onRemoveExisting={(id) => removeExisting.mutate(id)}
              removingId={removingPhotoId}
              staged={stagedPhotos}
              onAddFiles={addPhotoFiles}
              onRemoveStaged={removeStagedPhoto}
              disabled={save.isPending}
              error={photoError ?? undefined}
            />
          )}

          {recurringMode && (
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
