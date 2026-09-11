import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { Fab } from './Fab';

describe('Button', () => {
  it('기본 type 이 button 이다', () => {
    // 폼 안에서 의도치 않은 submit 을 막는 기본값이다
    render(<Button>저장</Button>);
    expect(screen.getByRole('button', { name: '저장' })).toHaveAttribute('type', 'button');
  });

  it('type 을 넘기면 그대로 쓴다', () => {
    render(<Button type="submit">저장</Button>);
    expect(screen.getByRole('button', { name: '저장' })).toHaveAttribute('type', 'submit');
  });

  it('클릭을 호출부에 전달한다', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>저장</Button>);
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('loading 이면 disabled + aria-busy 이고 라벨을 유지한다', () => {
    // 라벨을 스피너로 바꾸면 버튼 너비가 튄다
    render(<Button loading>저장</Button>);
    const button = screen.getByRole('button', { name: '저장' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('loading 이 아니면 aria-busy 를 붙이지 않는다', () => {
    render(<Button>저장</Button>);
    expect(screen.getByRole('button', { name: '저장' })).not.toHaveAttribute('aria-busy');
  });

  it('loading 이면 클릭이 전달되지 않는다', async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        저장
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('disabled 를 그대로 반영한다', () => {
    render(<Button disabled>저장</Button>);
    expect(screen.getByRole('button', { name: '저장' })).toBeDisabled();
  });

  it('ref 를 네이티브 button 으로 포워딩한다', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>저장</Button>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  it('rest 속성을 네이티브 button 에 전달한다', () => {
    render(
      <Button data-testid="save" aria-describedby="hint">
        저장
      </Button>,
    );
    expect(screen.getByTestId('save')).toHaveAttribute('aria-describedby', 'hint');
  });

  it('호출부 className 을 유지한다', () => {
    render(<Button className="custom">저장</Button>);
    expect(screen.getByRole('button', { name: '저장' })).toHaveClass('custom');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<Button>저장</Button>);
    await expectNoA11yViolations(container);
  });
});

describe('IconButton', () => {
  it('aria-label 을 접근 가능한 이름으로 쓴다', () => {
    render(
      <IconButton aria-label="설정">
        <svg aria-hidden="true" />
      </IconButton>,
    );
    expect(screen.getByRole('button', { name: '설정' })).toBeInTheDocument();
  });

  it('label 을 넘기면 보이지 않는 텍스트로 이름을 만든다', () => {
    render(
      <IconButton label="설정">
        <svg aria-hidden="true" />
      </IconButton>,
    );
    expect(screen.getByRole('button', { name: '설정' })).toBeInTheDocument();
  });

  it('ref 를 포워딩한다', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <IconButton aria-label="설정" ref={ref}>
        <svg aria-hidden="true" />
      </IconButton>,
    );
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <IconButton aria-label="설정">
        <svg aria-hidden="true" />
      </IconButton>,
    );
    await expectNoA11yViolations(container);
  });
});

describe('Fab', () => {
  it('aria-label 을 접근 가능한 이름으로 쓴다', () => {
    render(
      <Fab aria-label="기록 추가">
        <svg aria-hidden="true" />
      </Fab>,
    );
    expect(screen.getByRole('button', { name: '기록 추가' })).toBeInTheDocument();
  });

  it('클릭을 전달한다', async () => {
    const onClick = vi.fn();
    render(
      <Fab aria-label="기록 추가" onClick={onClick}>
        <svg aria-hidden="true" />
      </Fab>,
    );
    await userEvent.click(screen.getByRole('button', { name: '기록 추가' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(
      <Fab aria-label="기록 추가">
        <svg aria-hidden="true" />
      </Fab>,
    );
    await expectNoA11yViolations(container);
  });
});
