import { SegmentedControl } from './SegmentedControl';
import { Tabs } from './Tabs';

const VIEWS = [
  { value: 'month', label: '월간' },
  { value: 'week', label: '주간' },
] as const;

const MONTH_ONLY = [{ value: 'month', label: '월간' }] as const;

type View = 'month' | 'week';

export function verifySegmentedGenerics() {
  // 값이 리터럴 유니온으로 좁혀져야 한다.
  const ok = (
    <SegmentedControl
      label="보기 전환"
      options={VIEWS}
      value={'month' satisfies View}
      onValueChange={(next: View) => next}
    />
  );

  const wrongValue = (
    <SegmentedControl
      label="보기 전환"
      options={MONTH_ONLY}
      // @ts-expect-error options 에 없는 값을 value 로 줄 수 없다.
      value="year"
      onValueChange={() => {}}
    />
  );

  const doubleLabel = (
    // @ts-expect-error 그룹 이름은 label·aria-label 중 하나만 받는다.
    <SegmentedControl
      label="보기"
      aria-label="보기"
      options={MONTH_ONLY}
      value="month"
      onValueChange={() => {}}
    />
  );

  return [ok, wrongValue, doubleLabel];
}

const TYPES = [{ value: 'expense', label: '지출' }] as const;

export function verifyTabsContract() {
  const unnamed = (
    // @ts-expect-error 탭 목록에는 이름이 필요하다.
    <Tabs items={TYPES} value="expense" onValueChange={() => {}}>
      본문
    </Tabs>
  );

  const wrongValue = (
    <Tabs
      label="유형"
      items={TYPES}
      // @ts-expect-error items 에 없는 값을 value 로 줄 수 없다.
      value="income"
      onValueChange={() => {}}
    >
      본문
    </Tabs>
  );

  return [unnamed, wrongValue];
}
