import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { RadioGroup } from './RadioGroup';

const OPTIONS = [
  { value: 'EXPENSE', label: '지출' },
  { value: 'INCOME', label: '수입' },
];

describe('RadioGroup', () => {
  it('fieldset 속성·ref를 전달하고 전체 비활성화를 적용한다', async () => {
    const ref = createRef<HTMLFieldSetElement>();
    const onValueChange = vi.fn();
    render(<RadioGroup ref={ref} label="유형" name="type" options={OPTIONS} value="EXPENSE" onValueChange={onValueChange} disabled data-testid="group" />);
    expect(ref.current).toBe(screen.getByTestId('group'));
    for (const radio of screen.getAllByRole('radio')) expect(radio).toBeDisabled();
    await userEvent.click(screen.getByRole('radio', { name: '수입' }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('외부 form의 제출값에 선택한 라디오를 포함한다', () => {
    render(<><form id="entry" data-testid="form" /><RadioGroup label="유형" name="type" form="entry" options={OPTIONS} value="INCOME" onValueChange={vi.fn()} /></>);
    const data = new FormData(screen.getByTestId('form') as HTMLFormElement);
    expect(data.get('type')).toBe('INCOME');
  });
  it('그룹 이름을 legend 로 노출한다', () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('group', { name: '유형' })).toBeInTheDocument();
  });

  it('옵션마다 라디오를 만든다', () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('현재 값을 선택 상태로 표시한다', () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('radio', { name: '지출' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '수입' })).not.toBeChecked();
  });

  it('선택을 호출부에 전달한다', async () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('radio', { name: '수입' }));
    expect(onValueChange).toHaveBeenCalledWith('INCOME');
  });

  it('같은 name 으로 묶여 하나만 선택된다', () => {
    // 화살표 키 이동은 네이티브 라디오 그룹이 name 으로 묶였을 때만 동작한다.
    // jsdom 이 UA 의 화살표 이동을 구현하지 않으므로 여기서는 묶임 자체를 검증하고,
    // 실제 키보드 이동은 계획 ⑤ 의 브라우저 검증에서 확인한다
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    const names = screen.getAllByRole('radio').map((radio) => radio.getAttribute('name'));
    expect(new Set(names).size).toBe(1);
    expect(screen.getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked))
      .toHaveLength(1);
  });

  it('disabled 옵션을 비활성으로 렌더한다', () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={[...OPTIONS, { value: 'TRANSFER', label: '이체', disabled: true }]}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('radio', { name: '이체' })).toBeDisabled();
  });

  it('error 를 alert 로 알리고 그룹 설명에 연결한다', () => {
    render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value=""
        onValueChange={vi.fn()}
        error="유형을 선택해주세요"
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('유형을 선택해주세요');
    expect(screen.getByRole('group', { name: '유형' })).toHaveAccessibleDescription(
      '유형을 선택해주세요',
    );
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <RadioGroup
        label="유형"
        name="type"
        options={OPTIONS}
        value="EXPENSE"
        onValueChange={vi.fn()}
      />,
    );
    await expectNoA11yViolations(container);
  });
});
