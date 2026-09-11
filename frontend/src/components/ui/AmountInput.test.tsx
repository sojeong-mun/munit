import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { AmountInput } from './AmountInput';

/** 제어 컴포넌트라 부모가 값을 되돌려줘야 키 입력이 누적된다 */
function Harness({ initial = 0 }: { initial?: number }) {
  const [value, setValue] = useState(initial);
  return <AmountInput label="금액" value={value} onValueChange={setValue} />;
}

describe('AmountInput', () => {
  it('외부 설명·검증 상태·ref·자동 완성 설정을 보존한다', () => {
    const ref = createRef<HTMLInputElement>();
    render(<><p id="external">추가 설명</p><AmountInput ref={ref} label="금액" value={1} onValueChange={vi.fn()} aria-describedby="external" aria-invalid="true" autoComplete="transaction-amount" /></>);
    const input = screen.getByLabelText('금액');
    expect(ref.current).toBe(input);
    expect(input).toHaveAccessibleDescription('추가 설명 원');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('autocomplete', 'transaction-amount');
  });

  it('disabled와 readOnly 상태에서는 값을 바꾸지 않는다', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<AmountInput label="금액" value={1} onValueChange={onValueChange} disabled />);
    await userEvent.type(screen.getByLabelText('금액'), '2');
    rerender(<AmountInput label="금액" value={1} onValueChange={onValueChange} readOnly />);
    await userEvent.type(screen.getByLabelText('금액'), '2');
    expect(onValueChange).not.toHaveBeenCalled();
  });
  it('라벨로 찾을 수 있다', () => {
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText(/금액/)).toBeInTheDocument();
  });

  it('type 은 text, inputMode 는 numeric 이다', () => {
    // type="number" 는 휠 스크롤로 값이 바뀌고 콤마가 섞이면 valueAsNumber 가 NaN 이 된다
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    const input = screen.getByLabelText(/금액/);
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveAttribute('inputMode', 'numeric');
  });

  it('숫자를 입력하면 정수로 넘긴다', async () => {
    const onValueChange = vi.fn();
    render(<AmountInput label="금액" value={0} onValueChange={onValueChange} />);
    await userEvent.type(screen.getByLabelText(/금액/), '8');
    expect(onValueChange).toHaveBeenLastCalledWith(8);
  });

  it('입력값을 천 단위로 끊어 보여준다', async () => {
    render(<Harness />);
    await userEvent.type(screen.getByLabelText(/금액/), '82400');
    expect(screen.getByLabelText(/금액/)).toHaveValue('82,400');
  });

  it('콤마·문자가 섞인 입력에서 숫자만 남긴다', async () => {
    // 부모가 값을 되돌려주지 않으면 키 입력이 누적되지 않아 Harness 가 필요하다
    render(<Harness />);
    await userEvent.type(screen.getByLabelText(/금액/), 'a8,2b4');
    expect(screen.getByLabelText(/금액/)).toHaveValue('824');
  });

  it('전부 지우면 0 을 넘긴다', async () => {
    const onValueChange = vi.fn();
    render(<AmountInput label="금액" value={824} onValueChange={onValueChange} />);
    await userEvent.clear(screen.getByLabelText(/금액/));
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it('값이 0 이면 빈 칸으로 둔다', () => {
    // 0 을 표시하면 사용자가 지우고 입력해야 한다
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText(/금액/)).toHaveValue('');
  });

  it('12자리를 넘는 입력을 자른다', async () => {
    render(<Harness />);
    await userEvent.type(screen.getByLabelText(/금액/), '12345678901234');
    expect(screen.getByLabelText(/금액/)).toHaveValue('123,456,789,012');
  });

  it('단위를 접근 가능한 설명으로 연결한다', () => {
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText(/금액/)).toHaveAccessibleDescription(/원/);
  });

  it('error 가 있으면 aria-invalid 와 alert 를 붙인다', () => {
    render(
      <AmountInput label="금액" value={0} onValueChange={vi.fn()} error="금액을 입력해주세요" />,
    );
    expect(screen.getByLabelText(/금액/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('금액을 입력해주세요');
  });

  it('error 를 접근 가능한 설명으로 연결한다', () => {
    render(
      <AmountInput label="금액" value={0} onValueChange={vi.fn()} error="금액을 입력해주세요" />,
    );
    expect(screen.getByLabelText(/금액/)).toHaveAccessibleDescription(/금액을 입력해주세요/);
  });

  it('error 가 없으면 aria-invalid 를 붙이지 않는다', () => {
    render(<AmountInput label="금액" value={0} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText(/금액/)).not.toHaveAttribute('aria-invalid');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <AmountInput label="금액" value={82400} onValueChange={vi.fn()} />,
    );
    await expectNoA11yViolations(container);
  });
});
