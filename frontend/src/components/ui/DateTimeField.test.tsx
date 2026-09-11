import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { DateTimeField, toLocalInputValue } from './DateTimeField';

describe('toLocalInputValue', () => {
  it('유효하지 않은 Date는 빈 값으로 처리한다', () => {
    expect(toLocalInputValue(new Date(NaN))).toBe('');
  });

  it('초와 밀리초가 있으면 보존한다', () => {
    expect(toLocalInputValue(new Date(2026, 8, 12, 9, 5, 7, 120))).toBe('2026-09-12T09:05:07.120');
  });
  it('로컬 시간대 기준으로 datetime-local 문자열을 만든다', () => {
    // toISOString 은 UTC 로 변환해 한국 시간에서 9시간 어긋난다
    const date = new Date(2026, 8, 12, 9, 5);
    expect(toLocalInputValue(date)).toBe('2026-09-12T09:05');
  });

  it('월·일·시·분을 두 자리로 채운다', () => {
    const date = new Date(2026, 0, 2, 3, 4);
    expect(toLocalInputValue(date)).toBe('2026-01-02T03:04');
  });

  it('자정을 00:00 으로 만든다', () => {
    const date = new Date(2026, 8, 12, 0, 0);
    expect(toLocalInputValue(date)).toBe('2026-09-12T00:00');
  });
});

describe('DateTimeField', () => {
  it('DST 중복 시각을 편집할 때 기존 UTC 오프셋을 유지한다', () => {
    vi.stubEnv('TZ', 'America/New_York');
    try {
      const onValueChange = vi.fn();
      render(
        <DateTimeField label="일시" value={new Date('2026-11-01T06:30:00Z')} onValueChange={onValueChange} />,
      );
      fireEvent.change(screen.getByLabelText('일시'), { target: { value: '2026-11-01T01:31' } });
      expect((onValueChange.mock.calls[0][0] as Date).toISOString()).toBe('2026-11-01T06:31:00.000Z');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('DST로 존재하지 않는 시각은 다음 시각으로 보정하지 않는다', () => {
    vi.stubEnv('TZ', 'America/New_York');
    try {
      const onValueChange = vi.fn();
      render(<DateTimeField label="일시" value={null} onValueChange={onValueChange} />);
      fireEvent.change(screen.getByLabelText('일시'), { target: { value: '2026-03-08T02:30' } });
      expect(onValueChange).toHaveBeenCalledWith(null);
    } finally {
      vi.unstubAllEnvs();
    }
  });
  it('초 단위 step 입력을 소실하지 않고 ref·네이티브 속성을 전달한다', () => {
    const ref = createRef<HTMLInputElement>();
    const onValueChange = vi.fn();
    render(<DateTimeField ref={ref} label="일시" value={null} onValueChange={onValueChange} step="0.001" min="2026-01-01T00:00" />);
    const input = screen.getByLabelText('일시');
    expect(ref.current).toBe(input);
    expect(input).toHaveAttribute('min', '2026-01-01T00:00');
    fireEvent.change(input, { target: { value: '2026-09-12T09:05:07.123' } });
    const passed = onValueChange.mock.calls[0][0] as Date;
    expect(passed.getSeconds()).toBe(7);
    expect(passed.getMilliseconds()).toBe(123);
  });

  it('100년 미만 연도를 1900년대로 바꾸지 않는다', () => {
    const onValueChange = vi.fn();
    render(<DateTimeField label="일시" value={null} onValueChange={onValueChange} />);
    fireEvent.change(screen.getByLabelText('일시'), { target: { value: '0099-01-02T03:04' } });
    const passed = onValueChange.mock.calls[0][0] as Date;
    expect(passed.getFullYear()).toBe(99);
    expect(toLocalInputValue(passed)).toBe('0099-01-02T03:04');
  });
  it('라벨로 찾을 수 있다', () => {
    render(<DateTimeField label="일시" value={null} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText('일시')).toBeInTheDocument();
  });

  it('type 이 datetime-local 이다', () => {
    render(<DateTimeField label="일시" value={null} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText('일시')).toHaveAttribute('type', 'datetime-local');
  });

  it('Date 를 로컬 시간 문자열로 보여준다', () => {
    render(
      <DateTimeField label="일시" value={new Date(2026, 8, 12, 9, 5)} onValueChange={vi.fn()} />,
    );
    expect(screen.getByLabelText('일시')).toHaveValue('2026-09-12T09:05');
  });

  it('value 가 null 이면 빈 칸이다', () => {
    render(<DateTimeField label="일시" value={null} onValueChange={vi.fn()} />);
    expect(screen.getByLabelText('일시')).toHaveValue('');
  });

  it('입력을 로컬 시간 Date 로 바꿔 넘긴다', () => {
    const onValueChange = vi.fn();
    render(<DateTimeField label="일시" value={null} onValueChange={onValueChange} />);
    // datetime-local 은 userEvent.type 으로 한 글자씩 넣기 까다롭다.
    // value 를 직접 대입하고 native event 를 쏘면 React 의 value tracker 가
    // 변화를 삼키므로, 그 처리를 해주는 fireEvent.change 를 쓴다
    fireEvent.change(screen.getByLabelText('일시'), { target: { value: '2026-09-12T09:05' } });

    expect(onValueChange).toHaveBeenCalledTimes(1);
    const passed = onValueChange.mock.calls[0][0] as Date;
    expect(passed.getFullYear()).toBe(2026);
    expect(passed.getMonth()).toBe(8);
    expect(passed.getDate()).toBe(12);
    expect(passed.getHours()).toBe(9);
    expect(passed.getMinutes()).toBe(5);
  });

  it('값을 지우면 null 을 넘긴다', () => {
    const onValueChange = vi.fn();
    render(
      <DateTimeField
        label="일시"
        value={new Date(2026, 8, 12, 9, 5)}
        onValueChange={onValueChange}
      />,
    );
    fireEvent.change(screen.getByLabelText('일시'), { target: { value: '' } });
    expect(onValueChange).toHaveBeenCalledWith(null);
  });

  it('error 를 aria-invalid 와 alert 로 연결한다', () => {
    render(
      <DateTimeField
        label="일시"
        value={null}
        onValueChange={vi.fn()}
        error="일시를 선택해주세요"
      />,
    );
    expect(screen.getByLabelText('일시')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('일시를 선택해주세요');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <DateTimeField label="일시" value={new Date(2026, 8, 12, 9, 5)} onValueChange={vi.fn()} />,
    );
    await expectNoA11yViolations(container);
  });
});
