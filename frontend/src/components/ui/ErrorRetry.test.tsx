import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { ErrorRetry } from './ErrorRetry';

describe('ErrorRetry', () => {
  it('alert 역할로 메시지를 알린다', () => {
    render(<ErrorRetry message="불러오지 못했어요" onRetry={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('불러오지 못했어요');
  });

  it('재시도 버튼이 onRetry 를 부른다', async () => {
    const onRetry = vi.fn();
    render(<ErrorRetry message="불러오지 못했어요" onRetry={onRetry} />);
    await userEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('retryLabel 로 버튼 문구를 바꾼다', () => {
    render(<ErrorRetry message="실패" onRetry={vi.fn()} retryLabel="새로고침" />);
    expect(screen.getByRole('button', { name: '새로고침' })).toBeInTheDocument();
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<ErrorRetry message="불러오지 못했어요" onRetry={vi.fn()} />);
    await expectNoA11yViolations(container);
  });
});
