import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CategoryIconPicker } from './CategoryIconPicker';

describe('CategoryIconPicker', () => {
  it('legend 로 그룹 이름을 밝히고 네이티브 라디오로 고른다', () => {
    render(<CategoryIconPicker label="아이콘" type="EXPENSE" value="food" onChange={vi.fn()} />);

    expect(screen.getByRole('group', { name: '아이콘' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '식비' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '여행' })).not.toBeChecked();
  });

  it('고르면 슬러그로 onChange 를 부른다', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<CategoryIconPicker label="아이콘" type="EXPENSE" value="food" onChange={onChange} />);

    await user.click(screen.getByRole('radio', { name: '통신' }));

    expect(onChange).toHaveBeenCalledWith('telecom');
  });

  // 라디오 그룹이라 이름이 같아야 화살표 키가 한 묶음으로 움직인다
  it('한 fieldset 안의 모든 라디오가 같은 name 을 공유한다', () => {
    render(<CategoryIconPicker label="아이콘" type="INCOME" value="etc" onChange={vi.fn()} />);

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(4);
    const names = new Set(radios.map((r) => (r as HTMLInputElement).name));
    expect(names.size).toBe(1);
  });
});
