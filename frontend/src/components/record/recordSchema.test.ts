import { describe, expect, it } from 'vitest';
import {
  optionalId,
  optionalText,
  recurringSchema,
  toFieldErrors,
  transactionSchema,
} from './recordSchema';

const ledger = {
  type: 'EXPENSE' as const,
  amount: 12000,
  categoryId: '3',
  paymentMethodId: '',
  memo: '',
};

const rule = {
  ...ledger,
  frequency: 'MONTHLY' as const,
  repeatDay: '25',
  startDate: '2026-09-01',
  endDate: '',
};

function errorsOf(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) {
  return result.success ? {} : toFieldErrors(result.error!.issues);
}

describe('거래 폼 검증', () => {
  it('필수 값이 채워지면 통과한다', () => {
    expect(transactionSchema.safeParse({ ...ledger, occurredAt: new Date() }).success).toBe(true);
  });

  it('금액 0 은 거절한다 — 0원짜리 기록은 의미가 없다', () => {
    const result = transactionSchema.safeParse({ ...ledger, amount: 0, occurredAt: new Date() });
    expect(errorsOf(result).amount).toBe('금액을 입력해주세요');
  });

  it('분류를 고르지 않으면 거절한다', () => {
    const result = transactionSchema.safeParse({
      ...ledger,
      categoryId: '',
      occurredAt: new Date(),
    });
    expect(errorsOf(result).categoryId).toBe('카테고리를 선택해주세요');
  });

  it('결제수단과 메모는 비워도 된다', () => {
    const result = transactionSchema.safeParse({
      ...ledger,
      paymentMethodId: '',
      memo: '',
      occurredAt: new Date(),
    });
    expect(result.success).toBe(true);
  });

  it('날짜가 비면 거절한다 — DateTimeField 는 잘못된 입력을 null 로 낸다', () => {
    const result = transactionSchema.safeParse({ ...ledger, occurredAt: null });
    expect(errorsOf(result).occurredAt).toBe('날짜와 시간을 확인해주세요');
  });

  it('미래 날짜는 막지 않는다 (제품 결정 #2)', () => {
    const future = new Date(Date.now() + 30 * 86_400_000);
    expect(transactionSchema.safeParse({ ...ledger, occurredAt: future }).success).toBe(true);
  });
});

describe('반복 규칙 폼 검증', () => {
  it('매월 규칙에 반복일이 있으면 통과한다', () => {
    expect(recurringSchema.safeParse(rule).success).toBe(true);
  });

  it('매주인데 요일을 고르지 않으면 거절한다', () => {
    const result = recurringSchema.safeParse({ ...rule, frequency: 'WEEKLY', repeatDay: '' });
    expect(errorsOf(result).repeatDay).toBe('요일을 골라주세요');
  });

  it('매월인데 날짜를 고르지 않으면 거절한다', () => {
    const result = recurringSchema.safeParse({ ...rule, repeatDay: '' });
    expect(errorsOf(result).repeatDay).toBe('반복할 날짜를 골라주세요');
  });

  it('매일은 반복일이 없어도 통과한다', () => {
    expect(recurringSchema.safeParse({ ...rule, frequency: 'DAILY', repeatDay: '' }).success).toBe(
      true,
    );
  });

  it('종료일이 시작일보다 앞서면 거절한다', () => {
    const result = recurringSchema.safeParse({ ...rule, endDate: '2026-08-31' });
    expect(errorsOf(result).endDate).toBe('종료일은 시작일보다 앞설 수 없어요');
  });

  it('종료일이 시작일과 같으면 통과한다 — 하루짜리 규칙도 유효하다', () => {
    expect(recurringSchema.safeParse({ ...rule, endDate: rule.startDate }).success).toBe(true);
  });

  it('종료일은 비워도 된다', () => {
    expect(recurringSchema.safeParse({ ...rule, endDate: '' }).success).toBe(true);
  });
});

describe('저장 직전 값 변환', () => {
  it('고르지 않은 id 는 null 이 된다', () => {
    expect(optionalId('')).toBeNull();
    expect(optionalId('7')).toBe(7);
  });

  it('공백뿐인 메모는 null 이 된다', () => {
    expect(optionalText('   ')).toBeNull();
    expect(optionalText(' 점심 ')).toBe('점심');
  });
});

describe('toFieldErrors', () => {
  it('한 칸에 여러 사유가 걸려도 먼저 걸린 하나만 남긴다', () => {
    const errors = toFieldErrors([
      { path: ['amount'], message: '먼저' },
      { path: ['amount'], message: '나중' },
    ]);
    expect(errors.amount).toBe('먼저');
  });
});
