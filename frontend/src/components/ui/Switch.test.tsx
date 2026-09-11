import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Switch } from './Switch';

describe('Switch', () => {
  it('행의 빈 영역을 클릭해도 토글되고 설명은 이름에 섞이지 않는다', async () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="고정 거래" description="매달 기록" checked={false} onCheckedChange={onCheckedChange} />);
    const control = screen.getByRole('switch', { name: '고정 거래' });
    await userEvent.click(control.closest('label')!);
    expect(onCheckedChange).toHaveBeenCalledOnce();
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(control).toHaveAccessibleDescription('매달 기록');
  });

  it('외부 설명을 내부 설명과 함께 연결한다', () => {
    render(<><p id="external">추가 설명</p><Switch label="고정 거래" description="매달 기록" aria-describedby="external" checked={false} onCheckedChange={vi.fn()} /></>);
    expect(screen.getByRole('switch')).toHaveAccessibleDescription('추가 설명 매달 기록');
  });
  it('switch 역할로 노출된다', () => {
    render(<Switch label="고정 거래로 등록" checked={false} onCheckedChange={vi.fn()} />);
    expect(screen.getByRole('switch', { name: '고정 거래로 등록' })).toBeInTheDocument();
  });

  it('checked 를 반영한다', () => {
    render(<Switch label="고정 거래로 등록" checked onCheckedChange={vi.fn()} />);
    expect(screen.getByRole('switch')).toBeChecked();
  });

  it('클릭하면 반대 값을 넘긴다', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch label="고정 거래로 등록" checked={false} onCheckedChange={onCheckedChange} />,
    );
    await userEvent.click(screen.getByRole('switch'));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('켜진 상태에서 클릭하면 false 를 넘긴다', async () => {
    const onCheckedChange = vi.fn();
    render(<Switch label="고정 거래로 등록" checked onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByRole('switch'));
    expect(onCheckedChange).toHaveBeenCalledWith(false);
  });

  it('라벨 클릭으로도 토글된다', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch label="고정 거래로 등록" checked={false} onCheckedChange={onCheckedChange} />,
    );
    await userEvent.click(screen.getByText('고정 거래로 등록'));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('키보드 스페이스로 토글된다', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch label="고정 거래로 등록" checked={false} onCheckedChange={onCheckedChange} />,
    );
    screen.getByRole('switch').focus();
    await userEvent.keyboard(' ');
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('description 을 설명으로 연결한다', () => {
    render(
      <Switch
        label="고정 거래로 등록"
        description="매달 같은 날에 자동으로 기록해요"
        checked={false}
        onCheckedChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('switch')).toHaveAccessibleDescription(
      '매달 같은 날에 자동으로 기록해요',
    );
  });

  it('disabled 를 반영하고 클릭이 전달되지 않는다', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="고정 거래로 등록"
        checked={false}
        onCheckedChange={onCheckedChange}
        disabled
      />,
    );
    expect(screen.getByRole('switch')).toBeDisabled();
    await userEvent.click(screen.getByRole('switch'));
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <Switch label="고정 거래로 등록" checked={false} onCheckedChange={vi.fn()} />,
    );
    await expectNoA11yViolations(container);
  });
});
