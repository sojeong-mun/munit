import { useState } from 'react';
import {
  DateTimeField,
  FileInput,
  Input,
  RadioGroup,
  Select,
  Switch,
  Textarea,
  type RadioOption,
  type SelectOption,
} from '@/components/ui';
import { CategoryIconPicker } from '@/features/category/CategoryIconPicker';
import { Section, Specimen } from '../Section';

const CATEGORIES: SelectOption[] = [
  { value: 'food', label: '식비' },
  { value: 'transport', label: '교통' },
  { value: 'hobby', label: '취미', disabled: true },
];

const TYPES: RadioOption[] = [
  { value: 'expense', label: '지출' },
  { value: 'income', label: '수입' },
];

export function FormsSection() {
  const [memo, setMemo] = useState('');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState('expense');
  const [recurring, setRecurring] = useState(false);
  const [occurredAt, setOccurredAt] = useState<Date | null>(new Date('2026-09-15T09:30:00'));
  const [iconSlug, setIconSlug] = useState('food');

  return (
    <Section
      id="forms"
      title="폼"
      summary="8종 모두 label · aria-label 중 하나만 받는다. hint · error 는 외부 aria-describedby 에 병합되고, error 는 role=&quot;alert&quot; 로 읽힌다."
    >
      <Specimen name="Input — 기본 · 힌트 · 오류 · 비활성" stack>
        <Input label="메모" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="편의점 간식" />
        <Input label="가맹점" hint="영수증에 찍힌 이름 그대로 적어요" defaultValue="무니트 상점" />
        <Input label="필수 항목" error="값을 입력해 주세요" defaultValue="" />
        <Input label="변경 불가" defaultValue="자동 생성됨" disabled />
        <Input label="읽기 전용" defaultValue="2026-09" readOnly />
      </Specimen>

      <Specimen name="Textarea" note="기본 rows=3. 오류 문안과 검증 시점은 호출부 책임이다." stack>
        <Textarea label="상세 메모" value={note} onChange={(e) => setNote(e.target.value)} hint="최대 200자" />
        <Textarea label="상세 메모 (오류)" error="200자를 넘겼어요" defaultValue="" />
      </Specimen>

      <Specimen name="Select" note="네이티브 선택 메뉴다. placeholder 는 값이 빈 첫 옵션이다." stack>
        <Select
          label="카테고리"
          options={CATEGORIES}
          placeholder="선택 안 함"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
        <Select label="카테고리 (오류)" options={CATEGORIES} placeholder="선택 안 함" error="카테고리를 골라 주세요" />
        <Select label="카테고리 (비활성)" options={CATEGORIES} disabled />
      </Specimen>

      <Specimen name="Switch" note="네이티브 체크박스 + role=&quot;switch&quot;. 행 전체 클릭과 Space 로 전환된다." stack>
        <Switch
          label="반복 기록으로 만들기"
          description="매달 같은 날 자동으로 기록해요"
          checked={recurring}
          onCheckedChange={setRecurring}
        />
        <Switch label="알림 받기 (비활성)" checked={false} onCheckedChange={() => {}} disabled />
      </Specimen>

      <Specimen name="RadioGroup" note="대상은 fieldset 이다. 독립된 그룹끼리는 서로 다른 name 을 쓴다." stack>
        <RadioGroup label="유형" name="sg-type" options={TYPES} value={type} onValueChange={setType} />
        <RadioGroup
          label="유형 (오류)"
          name="sg-type-error"
          options={TYPES}
          value=""
          onValueChange={() => {}}
          error="유형을 골라 주세요"
        />
      </Specimen>

      <Specimen name="DateTimeField" note="Date | null 은 로컬 시간 기준이다. 빈 입력은 null 이며 UTC 문자열로 바꾸지 않는다." stack>
        <DateTimeField label="사용 일시" value={occurredAt} onValueChange={setOccurredAt} />
        <DateTimeField label="사용 일시 (비어 있음)" value={null} onValueChange={() => {}} hint="비우면 오늘로 저장돼요" />
        <DateTimeField label="사용 일시 (오류)" value={null} onValueChange={() => {}} error="일시를 입력해 주세요" />
      </Specimen>

      <Specimen name="FileInput" note="파일 크기·내용 검증과 업로드는 호출부 책임이다." stack>
        <FileInput label="영수증 사진" accept="image/*" hint="10MB 이하 이미지" />
        <FileInput label="영수증 사진 (오류)" accept="image/*" error="10MB를 넘는 파일이에요" />
      </Specimen>

      <Specimen
        name="CategoryIconPicker"
        note="ThemePicker 와 같은 네이티브 라디오 그룹. 지출 22종 · 수입 4종. 360px 에서 그리드가 줄바꿈으로만 버틴다(2026-09-22)."
        stack
      >
        <CategoryIconPicker label="아이콘 — 지출" type="EXPENSE" value={iconSlug} onChange={setIconSlug} />
      </Specimen>
    </Section>
  );
}
