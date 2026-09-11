import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { Input, Textarea, Select, AmountInput, Switch, RadioGroup, FileInput, DateTimeField } from './index';

const controls = [
  ['Input', <Input aria-label="항목"  />],
  ['Textarea', <Textarea aria-label="항목"  />],
  ['Select', <Select aria-label="항목" options={[]} />],
  ['AmountInput', <AmountInput aria-label="항목" value={0} onValueChange={() => {}} />],
  ['Switch', <Switch aria-label="항목" checked={false} onCheckedChange={() => {}} />],
  ['RadioGroup', <RadioGroup aria-label="항목" name="type" options={[]} value="" onValueChange={() => {}} />],
  ['FileInput', <FileInput aria-label="항목"  />],
  ['DateTimeField', <DateTimeField aria-label="항목" value={null} onValueChange={() => {}} />],
] as const;

describe('공개 폼의 aria-label 계약', () => {
  it.each(controls)('%s는 표시 라벨 없이 접근 가능한 이름을 제공한다', async (_, control) => {
    const { container } = render(control);
    expect(screen.getByLabelText('항목')).toHaveAccessibleName('항목');
    await expectNoA11yViolations(container);
  });
});
