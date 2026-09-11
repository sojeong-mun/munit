import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { FileInput } from './FileInput';

describe('FileInput', () => {
  it('라벨로 찾을 수 있다', () => {
    render(<FileInput label="사진 첨부" />);
    expect(screen.getByLabelText('사진 첨부')).toBeInTheDocument();
  });

  it('type 이 file 이다', () => {
    render(<FileInput label="사진 첨부" />);
    expect(screen.getByLabelText('사진 첨부')).toHaveAttribute('type', 'file');
  });

  it('accept 를 그대로 전달한다', () => {
    render(<FileInput label="사진 첨부" accept="image/*" />);
    expect(screen.getByLabelText('사진 첨부')).toHaveAttribute('accept', 'image/*');
  });

  it('선택한 파일을 호출부에 전달한다', async () => {
    const onChange = vi.fn();
    render(<FileInput label="사진 첨부" accept="image/*" onChange={onChange} />);
    const file = new File(['x'], 'receipt.png', { type: 'image/png' });
    await userEvent.upload(screen.getByLabelText('사진 첨부'), file);
    expect(onChange).toHaveBeenCalled();
  });

  it('hint 를 설명으로 연결한다', () => {
    render(<FileInput label="사진 첨부" hint="10MB 이하 이미지만 올릴 수 있어요" />);
    expect(screen.getByLabelText('사진 첨부')).toHaveAccessibleDescription(
      '10MB 이하 이미지만 올릴 수 있어요',
    );
  });

  it('error 를 aria-invalid 와 alert 로 연결한다', () => {
    render(<FileInput label="사진 첨부" error="이미지 파일만 올릴 수 있어요" />);
    expect(screen.getByLabelText('사진 첨부')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('이미지 파일만 올릴 수 있어요');
  });

  it('ref 를 네이티브 input 으로 포워딩한다', () => {
    const ref = createRef<HTMLInputElement>();
    render(<FileInput label="사진 첨부" ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<FileInput label="사진 첨부" accept="image/*" />);
    await expectNoA11yViolations(container);
  });
});
