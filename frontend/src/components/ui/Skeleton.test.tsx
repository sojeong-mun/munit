import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { Skeleton } from './Skeleton';

describe('Skeleton', () => {
  it('status 역할로 불러오는 중을 알린다', () => {
    render(<Skeleton />);
    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
  });

  it('label 로 무엇을 기다리는지 밝힌다', () => {
    render(<Skeleton label="달력을 불러오는 중" />);
    expect(screen.getByRole('status')).toHaveTextContent('달력을 불러오는 중');
  });

  it('lines 만큼 블록을 그린다', () => {
    const { container } = render(<Skeleton lines={3} />);
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(3);
  });

  it('lines 기본값은 1 이다', () => {
    const { container } = render(<Skeleton />);
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
  });

  it('블록 자체는 낭독기에서 숨긴다', () => {
    const { container } = render(<Skeleton lines={2} />);
    container.querySelectorAll('[aria-hidden="true"]').forEach((block) => {
      expect(block).toHaveTextContent('');
    });
  });

  it('height 를 인라인 스타일로 넘긴다', () => {
    const { container } = render(<Skeleton height="120px" />);
    expect(container.querySelector('[aria-hidden="true"]')).toHaveStyle({ height: '120px' });
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<Skeleton lines={3} />);
    await expectNoA11yViolations(container);
  });
});
