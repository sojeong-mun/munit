import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { Card } from './Card';

describe('Card', () => {
  it('자식을 그대로 렌더한다', () => {
    render(<Card>내용</Card>);
    expect(screen.getByText('내용')).toBeInTheDocument();
  });

  it('raised 는 data 속성으로 드러난다', () => {
    const { container } = render(<Card raised>내용</Card>);
    expect(container.firstElementChild).toHaveAttribute('data-raised', 'true');
  });

  it('raised 가 아니면 data 속성이 없다', () => {
    const { container } = render(<Card>내용</Card>);
    expect(container.firstElementChild).not.toHaveAttribute('data-raised');
  });

  it('padding="none" 을 data 속성으로 드러낸다', () => {
    const { container } = render(<Card padding="none">내용</Card>);
    expect(container.firstElementChild).toHaveAttribute('data-padding', 'none');
  });

  it('네이티브 속성과 className 을 전달한다', () => {
    const { container } = render(
      <Card id="summary" className="custom">
        내용
      </Card>,
    );
    const el = container.firstElementChild!;
    expect(el).toHaveAttribute('id', 'summary');
    expect(el.className).toContain('custom');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<Card>내용</Card>);
    await expectNoA11yViolations(container);
  });
});
