import type { ReactNode } from 'react';
import { AmountInput, RadioGroup, Select, Textarea } from '@/components/ui';
import type { Category, TransactionType } from '@/features/category/api';
import type { PaymentMethod } from '@/features/paymentMethod/api';

/**
 * 거래 폼과 반복 규칙 폼이 공유하는 값. 둘 다 이 다섯 개를 갖는다.
 *
 * <p>id 를 문자열로 두는 것은 `Select` 가 문자열을 내기 때문이다. 빈 문자열이
 * "고르지 않음"이고, 숫자로 바꾸는 것은 저장 직전 한 곳에서만 한다.
 */
export interface LedgerValues {
  type: TransactionType;
  amount: number;
  categoryId: string;
  paymentMethodId: string;
  memo: string;
}

export type LedgerErrors = Partial<Record<keyof LedgerValues, string>>;

const TYPE_OPTIONS = [
  { value: 'EXPENSE', label: '지출' },
  { value: 'INCOME', label: '수입' },
];

interface LedgerFieldsProps {
  /** 라디오 name 은 한 화면에 두 폼이 떠도 섞이지 않도록 호출부가 준다 */
  name: string;
  values: LedgerValues;
  errors: LedgerErrors;
  onChange: <K extends keyof LedgerValues>(key: K, value: LedgerValues[K]) => void;
  categories: Category[] | undefined;
  paymentMethods: PaymentMethod[] | undefined;
  disabled?: boolean;
  dateField?: ReactNode;
  /** 분류 목록을 읽지 못했을 때 고를 수 없게 막고 사유를 자리표시자로 밝힌다 */
  categoriesUnavailable?: boolean;
}

/**
 * 유형·금액·분류·수단·메모. 기록 작성 설계서 §4 의 3~6·8 이다.
 *
 * <p>날짜는 여기 없다 — 거래는 시각 한 점이고 반복 규칙은 주기와 기간이라
 * "언제"만 두 폼이 다르다. 그 차이만 각 폼이 따로 그린다.
 */
export function LedgerFields({
  name,
  values,
  errors,
  onChange,
  categories,
  paymentMethods,
  disabled,
  dateField,
  categoriesUnavailable,
}: LedgerFieldsProps) {
  const categoryOptions = (categories ?? []).map((category) => ({
    value: String(category.id),
    label: category.name,
  }));

  const paymentMethodOptions = (paymentMethods ?? []).map((method) => ({
    value: String(method.id),
    label: method.name,
  }));

  return (
    <>
      <RadioGroup
        label="유형"
        name={`${name}-type`}
        options={TYPE_OPTIONS}
        value={values.type}
        disabled={disabled}
        onValueChange={(next) => onChange('type', next as TransactionType)}
      />

      <AmountInput
        label="금액"
        value={values.amount}
        disabled={disabled}
        error={errors.amount}
        onValueChange={(next) => onChange('amount', next)}
      />

      <Select
        label="카테고리"
        placeholder={categoriesUnavailable ? '분류를 불러오지 못했어요' : '선택해주세요'}
        options={categoryOptions}
        value={values.categoryId}
        disabled={disabled || categoriesUnavailable}
        error={errors.categoryId}
        onChange={(event) => onChange('categoryId', event.target.value)}
      />

      {dateField}

      <Select
        label="결제수단"
        placeholder="선택 안 함"
        options={paymentMethodOptions}
        value={values.paymentMethodId}
        disabled={disabled}
        hint="비워 두어도 기록할 수 있어요"
        error={errors.paymentMethodId}
        onChange={(event) => onChange('paymentMethodId', event.target.value)}
      />

      <Textarea
        label="메모"
        maxLength={500}
        rows={2}
        value={values.memo}
        disabled={disabled}
        error={errors.memo}
        onChange={(event) => onChange('memo', event.target.value)}
      />
    </>
  );
}
