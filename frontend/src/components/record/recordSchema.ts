import { z } from 'zod';

/** 서버 `@Max(999_999_999_999)` 와 `AmountInput` 의 12자리 제한에 맞춘 값 */
export const MAX_AMOUNT = 999_999_999_999;

/**
 * 거래와 반복 규칙이 공유하는 필드. 규칙은 "언제"만 다르다 —
 * 거래는 시각 한 점이고, 규칙은 주기와 기간이다.
 */
const ledger = z.object({
  type: z.enum(['EXPENSE', 'INCOME']),
  amount: z
    .number()
    .int()
    .positive('금액을 입력해주세요')
    .max(MAX_AMOUNT, '금액이 너무 커요'),
  // Select 가 문자열을 내므로 폼 값은 문자열이고, 저장 직전에 숫자로 바꾼다
  categoryId: z.string().min(1, '카테고리를 선택해주세요'),
  paymentMethodId: z.string(),
  memo: z.string().max(500, '메모는 500자까지 쓸 수 있어요'),
});

export const transactionSchema = ledger.extend({
  occurredAt: z
    .date({ message: '날짜와 시간을 확인해주세요' })
    .refine((value) => Number.isFinite(value.getTime()), '날짜와 시간을 확인해주세요'),
});

export const recurringSchema = ledger
  .extend({
    frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY']),
    /** 매일은 빈 값, 매주는 1~7(월~일), 매월은 1~31 */
    repeatDay: z.string(),
    startDate: z.string().min(1, '시작일을 입력해주세요'),
    endDate: z.string(),
  })
  /**
   * 주기와 반복일의 조합은 서버·DB 체크 제약과 같은 규칙이다. 여기서 먼저 막아
   * 제약 위반 대신 어느 칸이 문제인지 짚어 준다.
   */
  .refine((v) => v.frequency !== 'WEEKLY' || v.repeatDay !== '', {
    path: ['repeatDay'],
    message: '요일을 골라주세요',
  })
  .refine((v) => v.frequency !== 'MONTHLY' || v.repeatDay !== '', {
    path: ['repeatDay'],
    message: '반복할 날짜를 골라주세요',
  })
  .refine((v) => v.endDate === '' || v.endDate >= v.startDate, {
    path: ['endDate'],
    message: '종료일은 시작일보다 앞설 수 없어요',
  });

export type TransactionFormValues = z.infer<typeof transactionSchema>;
export type RecurringFormValues = z.infer<typeof recurringSchema>;

/** 빈 문자열은 "고르지 않음"이다. 서버에는 null 로 보낸다 */
export function optionalId(value: string): number | null {
  return value === '' ? null : Number(value);
}

export function optionalText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * zod 오류를 필드별 문구 하나로 줄인다. 한 칸에 여러 규칙이 걸려도
 * 화면에는 먼저 걸린 사유 하나만 보여 준다 — 두 줄이 동시에 뜨면 무엇부터
 * 고쳐야 할지 읽히지 않는다.
 */
export function toFieldErrors<K extends string>(
  issues: { path: PropertyKey[]; message: string }[],
): Partial<Record<K, string>> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? '');
    if (key && !(key in errors)) {
      errors[key] = issue.message;
    }
  }
  return errors as Partial<Record<K, string>>;
}
