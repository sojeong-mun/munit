import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Input } from './Input';
import { Textarea } from './Textarea';

describe.each([['Input', Input], ['Textarea', Textarea]] as const)('%s ARIA 속성', (_, Control) => {
  it('외부 설명과 검증 상태를 보존하고 내부 오류를 우선한다', () => {
    const { rerender } = render(
      <><p id="external">추가 설명</p><Control label="항목" hint="힌트" aria-describedby="external" aria-invalid="grammar" /></>,
    );
    expect(screen.getByLabelText('항목')).toHaveAccessibleDescription('추가 설명 힌트');
    expect(screen.getByLabelText('항목')).toHaveAttribute('aria-invalid', 'grammar');
    rerender(<Control label="항목" error="필수 항목" aria-invalid={false} />);
    expect(screen.getByLabelText('항목')).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('Input', () => {
  it('라벨로 찾을 수 있다', () => {
    render(<Input label="이메일" />);
    expect(screen.getByLabelText('이메일')).toBeInTheDocument();
  });

  it('입력을 호출부에 전달한다', async () => {
    const onChange = vi.fn();
    render(<Input label="이메일" onChange={onChange} />);
    await userEvent.type(screen.getByLabelText('이메일'), 'a');
    expect(onChange).toHaveBeenCalled();
  });

  it('hint 를 설명으로 연결한다', () => {
    render(<Input label="이메일" hint="회사 메일을 써주세요" />);
    expect(screen.getByLabelText('이메일')).toHaveAccessibleDescription('회사 메일을 써주세요');
  });

  it('error 를 설명·aria-invalid·alert 로 연결한다', () => {
    render(<Input label="이메일" error="형식이 올바르지 않아요" />);
    expect(screen.getByLabelText('이메일')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('형식이 올바르지 않아요');
  });

  it('rest 속성을 네이티브 input 에 전달한다', () => {
    render(<Input label="이메일" type="email" autoComplete="email" />);
    const input = screen.getByLabelText('이메일');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('autoComplete', 'email');
  });

  it('ref 를 네이티브 input 으로 포워딩한다', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input label="이메일" ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it('disabled 를 반영한다', () => {
    render(<Input label="이메일" disabled />);
    expect(screen.getByLabelText('이메일')).toBeDisabled();
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<Input label="이메일" hint="회사 메일을 써주세요" />);
    await expectNoA11yViolations(container);
  });
});

describe('Textarea', () => {
  it('라벨로 찾을 수 있다', () => {
    render(<Textarea label="메모" />);
    expect(screen.getByLabelText('메모')).toBeInTheDocument();
  });

  it('입력을 호출부에 전달한다', async () => {
    const onChange = vi.fn();
    render(<Textarea label="메모" onChange={onChange} />);
    await userEvent.type(screen.getByLabelText('메모'), 'a');
    expect(onChange).toHaveBeenCalled();
  });

  it('error 를 aria-invalid 와 alert 로 연결한다', () => {
    render(<Textarea label="메모" error="200자 이내로 써주세요" />);
    expect(screen.getByLabelText('메모')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('200자 이내로 써주세요');
  });

  it('rest 속성을 네이티브 textarea 에 전달한다', () => {
    render(<Textarea label="메모" rows={5} maxLength={200} />);
    const textarea = screen.getByLabelText('메모');
    expect(textarea).toHaveAttribute('rows', '5');
    expect(textarea).toHaveAttribute('maxLength', '200');
  });

  it('ref 를 네이티브 textarea 로 포워딩한다', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea label="메모" ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement);
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<Textarea label="메모" />);
    await expectNoA11yViolations(container);
  });
});
