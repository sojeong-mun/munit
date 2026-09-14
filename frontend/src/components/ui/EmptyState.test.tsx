import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('제목과 설명을 낸다', () => {
    render(<EmptyState title="이 날의 기록이 없어요" description="기록 없음은 무지출과 달라요" />);
    expect(screen.getByText('이 날의 기록이 없어요')).toBeInTheDocument();
    expect(screen.getByText('기록 없음은 무지출과 달라요')).toBeInTheDocument();
  });

  it('설명 없이도 렌더된다', () => {
    render(<EmptyState title="이 날의 기록이 없어요" />);
    expect(screen.getByText('이 날의 기록이 없어요')).toBeInTheDocument();
  });

  it('action 을 주면 렌더하고, 주지 않으면 버튼이 없다', () => {
    const { rerender } = render(<EmptyState title="비어 있어요" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    rerender(<EmptyState title="비어 있어요" action={<button type="button">추가</button>} />);
    expect(screen.getByRole('button', { name: '추가' })).toBeInTheDocument();
  });

  it('illustration 슬롯을 렌더한다', () => {
    render(<EmptyState title="비어 있어요" illustration={<span data-testid="mascot" aria-hidden />} />);
    expect(screen.getByTestId('mascot')).toBeInTheDocument();
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<EmptyState title="비어 있어요" description="설명" />);
    await expectNoA11yViolations(container);
  });
});
