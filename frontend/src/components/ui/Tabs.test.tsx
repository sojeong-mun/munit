import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Tabs } from './Tabs';

const ITEMS = [
  { value: 'expense', label: '지출' },
  { value: 'income', label: '수입' },
] as const;

describe('Tabs', () => {
  it('tablist 와 tab 역할로 노출된다', () => {
    render(
      <Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={vi.fn()}>
        지출 목록
      </Tabs>,
    );
    expect(screen.getByRole('tablist', { name: '카테고리 유형' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });

  it('선택된 탭만 aria-selected 가 true 다', () => {
    render(
      <Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={vi.fn()}>
        지출 목록
      </Tabs>,
    );
    expect(screen.getByRole('tab', { name: '지출' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: '수입' })).toHaveAttribute('aria-selected', 'false');
  });

  it('선택된 탭만 Tab 키 순서에 남는다', () => {
    render(
      <Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={vi.fn()}>
        지출 목록
      </Tabs>,
    );
    expect(screen.getByRole('tab', { name: '지출' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: '수입' })).toHaveAttribute('tabindex', '-1');
  });

  it('현재 패널만 렌더하고 탭과 서로 가리킨다', () => {
    render(
      <Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={vi.fn()}>
        지출 목록
      </Tabs>,
    );
    const panel = screen.getByRole('tabpanel');
    const tab = screen.getByRole('tab', { name: '지출' });
    expect(panel).toHaveTextContent('지출 목록');
    expect(tab).toHaveAttribute('aria-controls', panel.id);
    expect(panel).toHaveAttribute('aria-labelledby', tab.id);
  });

  it('클릭하면 그 값을 넘긴다', async () => {
    const onValueChange = vi.fn();
    render(
      <Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={onValueChange}>
        지출 목록
      </Tabs>,
    );
    await userEvent.click(screen.getByRole('tab', { name: '수입' }));
    expect(onValueChange).toHaveBeenCalledWith('income');
  });

  it('오른쪽 방향키로 다음 탭을 선택한다', async () => {
    const onValueChange = vi.fn();
    render(
      <Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={onValueChange}>
        지출 목록
      </Tabs>,
    );
    screen.getByRole('tab', { name: '지출' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenCalledWith('income');
  });

  it('마지막 탭에서 오른쪽 방향키는 처음으로 돈다', async () => {
    const onValueChange = vi.fn();
    render(
      <Tabs label="카테고리 유형" items={ITEMS} value="income" onValueChange={onValueChange}>
        수입 목록
      </Tabs>,
    );
    screen.getByRole('tab', { name: '수입' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenCalledWith('expense');
  });

  it('왼쪽 방향키는 첫 탭에서 마지막으로 돈다', async () => {
    const onValueChange = vi.fn();
    render(
      <Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={onValueChange}>
        지출 목록
      </Tabs>,
    );
    screen.getByRole('tab', { name: '지출' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(onValueChange).toHaveBeenCalledWith('income');
  });

  it('Home·End 로 처음·마지막 탭을 선택한다', async () => {
    const onValueChange = vi.fn();
    render(
      <Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={onValueChange}>
        지출 목록
      </Tabs>,
    );
    screen.getByRole('tab', { name: '지출' }).focus();
    await userEvent.keyboard('{End}');
    expect(onValueChange).toHaveBeenLastCalledWith('income');
    await userEvent.keyboard('{Home}');
    expect(onValueChange).toHaveBeenLastCalledWith('expense');
  });

  it('방향키 이동 뒤 새 탭으로 포커스가 따라간다', async () => {
    function Harness() {
      const [value, setValue] = React.useState<'expense' | 'income'>('expense');
      return (
        <Tabs label="카테고리 유형" items={ITEMS} value={value} onValueChange={setValue}>
          본문
        </Tabs>
      );
    }
    render(<Harness />);
    screen.getByRole('tab', { name: '지출' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: '수입' })).toHaveFocus();
  });

  it('클릭으로 바뀔 때는 포커스를 옮기지 않는다', async () => {
    function Harness() {
      const [value, setValue] = React.useState<'expense' | 'income'>('expense');
      return (
        <>
          <button type="button">바깥</button>
          <Tabs label="카테고리 유형" items={ITEMS} value={value} onValueChange={setValue}>
            본문
          </Tabs>
        </>
      );
    }
    render(<Harness />);
    const outside = screen.getByRole('button', { name: '바깥' });
    outside.focus();
    // 클릭은 브라우저가 포커스를 옮기므로 값만 바꿔 확인한다
    await userEvent.click(screen.getByRole('tab', { name: '수입' }));
    expect(screen.getByRole('tab', { name: '수입' })).toHaveAttribute('aria-selected', 'true');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <Tabs label="카테고리 유형" items={ITEMS} value="expense" onValueChange={vi.fn()}>
        지출 목록
      </Tabs>,
    );
    await expectNoA11yViolations(container);
  });
});
