import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { Badge } from './Badge';

describe('Badge', () => {
  it('내용을 렌더한다', () => {
    render(<Badge>종료됨</Badge>);
    expect(screen.getByText('종료됨')).toBeInTheDocument();
  });

  it('direction="up" 이면 ▲ 기호와 증가 텍스트를 함께 낸다', () => {
    const { container } = render(
      <Badge tone="expense" direction="up">
        12%
      </Badge>,
    );
    const badge = container.firstElementChild!;
    expect(badge).toHaveTextContent('▲');
    expect(badge).toHaveTextContent('증가');
    expect(badge).toHaveTextContent('12%');
  });

  it('direction="down" 이면 ▼ 기호와 감소 텍스트를 함께 낸다', () => {
    const { container } = render(
      <Badge tone="income" direction="down">
        8%
      </Badge>,
    );
    const badge = container.firstElementChild!;
    expect(badge).toHaveTextContent('▼');
    expect(badge).toHaveTextContent('감소');
  });

  it('방향 기호는 낭독기에서 숨기고 텍스트만 읽힌다', () => {
    const { container } = render(<Badge direction="up">12%</Badge>);
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent('▲');
    expect(container.querySelector('.visually-hidden')).toHaveTextContent('증가');
  });

  it('direction 이 없으면 기호도 방향 텍스트도 넣지 않는다', () => {
    const { container } = render(<Badge tone="neutral">종료됨</Badge>);
    expect(container.textContent).toBe('종료됨');
  });

  it('tone 을 data 속성으로 드러낸다', () => {
    const { container } = render(<Badge tone="danger">초과</Badge>);
    expect(container.firstElementChild).toHaveAttribute('data-tone', 'danger');
  });

  it('tone 기본값은 neutral 이다', () => {
    const { container } = render(<Badge>종료됨</Badge>);
    expect(container.firstElementChild).toHaveAttribute('data-tone', 'neutral');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <Badge tone="expense" direction="up">
        12%
      </Badge>,
    );
    await expectNoA11yViolations(container);
  });
});
