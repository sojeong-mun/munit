import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { SegmentedControl } from './SegmentedControl';

const VIEWS = [
  { value: 'month', label: '월간' },
  { value: 'week', label: '주간' },
] as const;

describe('SegmentedControl', () => {
  it('tablist 가 아니라 group 으로 노출된다', () => {
    render(
      <SegmentedControl label="보기 전환" options={VIEWS} value="month" onValueChange={vi.fn()} />,
    );
    expect(screen.getByRole('group', { name: '보기 전환' })).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  });

  it('선택된 값만 aria-pressed 가 true 다', () => {
    render(
      <SegmentedControl label="보기 전환" options={VIEWS} value="month" onValueChange={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: '월간' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '주간' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('누르면 그 값을 넘긴다', async () => {
    const onValueChange = vi.fn();
    render(
      <SegmentedControl
        label="보기 전환"
        options={VIEWS}
        value="month"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: '주간' }));
    expect(onValueChange).toHaveBeenCalledWith('week');
  });

  it('이미 선택된 값을 다시 눌러도 그 값을 넘긴다', async () => {
    const onValueChange = vi.fn();
    render(
      <SegmentedControl
        label="보기 전환"
        options={VIEWS}
        value="month"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: '월간' }));
    expect(onValueChange).toHaveBeenCalledWith('month');
  });

  it('aria-label 로도 그룹 이름을 줄 수 있다', () => {
    render(
      <SegmentedControl aria-label="보기" options={VIEWS} value="week" onValueChange={vi.fn()} />,
    );
    expect(screen.getByRole('group', { name: '보기' })).toBeInTheDocument();
  });

  it('dense 를 data 속성으로 드러낸다', () => {
    render(
      <SegmentedControl
        label="보기 전환"
        dense
        options={VIEWS}
        value="month"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('group')).toHaveAttribute('data-dense', 'true');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <SegmentedControl label="보기 전환" options={VIEWS} value="month" onValueChange={vi.fn()} />,
    );
    await expectNoA11yViolations(container);
  });
});
