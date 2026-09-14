import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Chip } from './Chip';

describe('Chip', () => {
  it('선택 상태를 aria-pressed 로 노출한다', () => {
    render(
      <Chip selected onSelectedChange={vi.fn()}>
        식비
      </Chip>,
    );
    expect(screen.getByRole('button', { name: '식비', pressed: true })).toBeInTheDocument();
  });

  it('누르면 반대 값을 넘긴다', async () => {
    const onSelectedChange = vi.fn();
    render(
      <Chip selected={false} onSelectedChange={onSelectedChange}>
        식비
      </Chip>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onSelectedChange).toHaveBeenCalledWith(true);
  });

  it('선택된 칩을 누르면 false 를 넘긴다', async () => {
    const onSelectedChange = vi.fn();
    render(
      <Chip selected onSelectedChange={onSelectedChange}>
        식비
      </Chip>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onSelectedChange).toHaveBeenCalledWith(false);
  });

  it('type 기본값은 button 이라 폼을 제출하지 않는다', () => {
    render(
      <Chip selected={false} onSelectedChange={vi.fn()}>
        식비
      </Chip>,
    );
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('dense 를 data 속성으로 드러낸다', () => {
    render(
      <Chip dense selected={false} onSelectedChange={vi.fn()}>
        식비
      </Chip>,
    );
    expect(screen.getByRole('button')).toHaveAttribute('data-dense', 'true');
  });

  it('disabled 면 클릭이 전달되지 않는다', async () => {
    const onSelectedChange = vi.fn();
    render(
      <Chip disabled selected={false} onSelectedChange={onSelectedChange}>
        식비
      </Chip>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onSelectedChange).not.toHaveBeenCalled();
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <Chip selected onSelectedChange={vi.fn()}>
        식비
      </Chip>,
    );
    await expectNoA11yViolations(container);
  });
});
