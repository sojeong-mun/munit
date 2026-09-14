import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { ListItem } from './ListItem';

describe('ListItem', () => {
  it('li 로 렌더하고 제목·설명을 낸다', () => {
    render(
      <ul>
        <ListItem title="식비" description="지출 12건" />
      </ul>,
    );
    expect(screen.getByText('식비')).toBeInTheDocument();
    expect(screen.getByText('지출 12건')).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toBeInTheDocument();
  });

  it('onClick 이 없으면 버튼을 만들지 않는다', () => {
    render(
      <ul>
        <ListItem title="식비" />
      </ul>,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('onClick 이 있으면 제목이 버튼이 되고 클릭이 전달된다', async () => {
    const onClick = vi.fn();
    render(
      <ul>
        <ListItem title="식비" onClick={onClick} />
      </ul>,
    );
    await userEvent.click(screen.getByRole('button', { name: /식비/ }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('trailing 액션은 본문 버튼 안에 들어가지 않는다', () => {
    render(
      <ul>
        <ListItem title="식비" onClick={vi.fn()} trailing={<button type="button">삭제</button>} />
      </ul>,
    );
    const main = screen.getByRole('button', { name: /식비/ });
    expect(main.querySelector('button')).toBeNull();
    expect(screen.getByRole('button', { name: '삭제' })).toBeInTheDocument();
  });

  it('leading 은 본문 버튼 안에 들어간다', () => {
    render(
      <ul>
        <ListItem title="식비" onClick={vi.fn()} leading={<span data-testid="icon" aria-hidden />} />
      </ul>,
    );
    expect(screen.getByRole('button').querySelector('[data-testid="icon"]')).not.toBeNull();
  });

  it('누를 수 있는 항목에 접근성 위반이 없다', async () => {
    const { container } = render(
      <ul>
        <ListItem
          title="식비"
          description="지출 12건"
          onClick={vi.fn()}
          trailing={<button type="button">삭제</button>}
        />
      </ul>,
    );
    await expectNoA11yViolations(container);
  });
});
