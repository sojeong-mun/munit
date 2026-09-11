import { Input, Textarea, Select, AmountInput, Switch, RadioGroup, FileInput, DateTimeField } from './index';

export function verifyFormLabels() {
  // @ts-expect-error Input은 접근 가능한 이름이 필수다.
  const unnamedInput = <Input  />;
  // @ts-expect-error 표시 라벨과 aria-label을 동시에 지정할 수 없다.
  const doubleInput = <Input label="항목" aria-label="항목"  />;
  // @ts-expect-error Textarea은 접근 가능한 이름이 필수다.
  const unnamedTextarea = <Textarea  />;
  // @ts-expect-error 표시 라벨과 aria-label을 동시에 지정할 수 없다.
  const doubleTextarea = <Textarea label="항목" aria-label="항목"  />;
  // @ts-expect-error Select은 접근 가능한 이름이 필수다.
  const unnamedSelect = <Select options={[]} />;
  // @ts-expect-error 표시 라벨과 aria-label을 동시에 지정할 수 없다.
  const doubleSelect = <Select label="항목" aria-label="항목" options={[]} />;
  // @ts-expect-error AmountInput은 접근 가능한 이름이 필수다.
  const unnamedAmountInput = <AmountInput value={0} onValueChange={() => {}} />;
  // @ts-expect-error 표시 라벨과 aria-label을 동시에 지정할 수 없다.
  const doubleAmountInput = <AmountInput label="항목" aria-label="항목" value={0} onValueChange={() => {}} />;
  // @ts-expect-error Switch은 접근 가능한 이름이 필수다.
  const unnamedSwitch = <Switch checked={false} onCheckedChange={() => {}} />;
  // @ts-expect-error 표시 라벨과 aria-label을 동시에 지정할 수 없다.
  const doubleSwitch = <Switch label="항목" aria-label="항목" checked={false} onCheckedChange={() => {}} />;
  // @ts-expect-error RadioGroup은 접근 가능한 이름이 필수다.
  const unnamedRadioGroup = <RadioGroup name="type" options={[]} value="" onValueChange={() => {}} />;
  // @ts-expect-error 표시 라벨과 aria-label을 동시에 지정할 수 없다.
  const doubleRadioGroup = <RadioGroup label="항목" aria-label="항목" name="type" options={[]} value="" onValueChange={() => {}} />;
  // @ts-expect-error FileInput은 접근 가능한 이름이 필수다.
  const unnamedFileInput = <FileInput  />;
  // @ts-expect-error 표시 라벨과 aria-label을 동시에 지정할 수 없다.
  const doubleFileInput = <FileInput label="항목" aria-label="항목"  />;
  // @ts-expect-error DateTimeField은 접근 가능한 이름이 필수다.
  const unnamedDateTimeField = <DateTimeField value={null} onValueChange={() => {}} />;
  // @ts-expect-error 표시 라벨과 aria-label을 동시에 지정할 수 없다.
  const doubleDateTimeField = <DateTimeField label="항목" aria-label="항목" value={null} onValueChange={() => {}} />;
  return [
    unnamedInput, doubleInput,
    <Input key="Input-visible" label="항목"  />,
    <Input key="Input-hidden" aria-label="항목"  />,
    unnamedTextarea, doubleTextarea,
    <Textarea key="Textarea-visible" label="항목"  />,
    <Textarea key="Textarea-hidden" aria-label="항목"  />,
    unnamedSelect, doubleSelect,
    <Select key="Select-visible" label="항목" options={[]} />,
    <Select key="Select-hidden" aria-label="항목" options={[]} />,
    unnamedAmountInput, doubleAmountInput,
    <AmountInput key="AmountInput-visible" label="항목" value={0} onValueChange={() => {}} />,
    <AmountInput key="AmountInput-hidden" aria-label="항목" value={0} onValueChange={() => {}} />,
    unnamedSwitch, doubleSwitch,
    <Switch key="Switch-visible" label="항목" checked={false} onCheckedChange={() => {}} />,
    <Switch key="Switch-hidden" aria-label="항목" checked={false} onCheckedChange={() => {}} />,
    unnamedRadioGroup, doubleRadioGroup,
    <RadioGroup key="RadioGroup-visible" label="항목" name="type" options={[]} value="" onValueChange={() => {}} />,
    <RadioGroup key="RadioGroup-hidden" aria-label="항목" name="type" options={[]} value="" onValueChange={() => {}} />,
    unnamedFileInput, doubleFileInput,
    <FileInput key="FileInput-visible" label="항목"  />,
    <FileInput key="FileInput-hidden" aria-label="항목"  />,
    unnamedDateTimeField, doubleDateTimeField,
    <DateTimeField key="DateTimeField-visible" label="항목" value={null} onValueChange={() => {}} />,
    <DateTimeField key="DateTimeField-hidden" aria-label="항목" value={null} onValueChange={() => {}} />,
  ];
}
