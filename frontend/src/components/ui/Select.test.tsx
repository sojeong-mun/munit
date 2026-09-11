import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Select } from './Select';

const OPTIONS = [
  { value: 'card', label: '카드' },
  { value: 'cash', label: '현금' },
  { value: 'transfer', label: '계좌이체', disabled: true },
];

describe('Select', () => {
  it('라벨로 찾을 수 있다', () => {
    render(<Select label="결제수단" options={OPTIONS} value="card" onChange={vi.fn()} />);
    expect(screen.getByLabelText('결제수단')).toBeInTheDocument();
  });

  it('옵션을 전부 렌더한다', () => {
    render(<Select label="결제수단" options={OPTIONS} value="card" onChange={vi.fn()} />);
    expect(screen.getAllByRole('option')).toHaveLength(3);
  });

  it('선택을 호출부에 전달한다', async () => {
    const onChange = vi.fn();
    render(<Select label="결제수단" options={OPTIONS} value="card" onChange={onChange} />);
    await userEvent.selectOptions(screen.getByLabelText('결제수단'), 'cash');
    expect(onChange).toHaveBeenCalled();
  });

  it('disabled 옵션을 비활성으로 렌더한다', () => {
    render(<Select label="결제수단" options={OPTIONS} value="card" onChange={vi.fn()} />);
    expect(screen.getByRole('option', { name: '계좌이체' })).toBeDisabled();
  });

  it('placeholder 를 값 없는 첫 옵션으로 넣는다', () => {
    render(
      <Select
        label="결제수단"
        options={OPTIONS}
        placeholder="선택해주세요"
        value=""
        onChange={vi.fn()}
      />,
    );
    const placeholder = screen.getByRole('option', { name: '선택해주세요' });
    expect(placeholder).toHaveValue('');
    expect(screen.getAllByRole('option')[0]).toBe(placeholder);
  });

  it('error 를 aria-invalid 와 alert 로 연결한다', () => {
    render(
      <Select
        label="결제수단"
        options={OPTIONS}
        value=""
        onChange={vi.fn()}
        error="결제수단을 선택해주세요"
      />,
    );
    expect(screen.getByLabelText('결제수단')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('결제수단을 선택해주세요');
  });

  it('ref 를 네이티브 select 로 포워딩한다', () => {
    const ref = createRef<HTMLSelectElement>();
    render(
      <Select label="결제수단" options={OPTIONS} value="card" onChange={vi.fn()} ref={ref} />,
    );
    expect(ref.current).toBeInstanceOf(HTMLSelectElement);
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <Select label="결제수단" options={OPTIONS} value="card" onChange={vi.fn()} />,
    );
    await expectNoA11yViolations(container);
  });
});
