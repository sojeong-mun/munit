import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '@/test/axe';
import { Amount } from './Amount';

describe('Amount', () => {
  it('유형 없는 음수 잔액을 양수로 바꾸지 않는다', () => {
    render(<Amount value={-82400} />);
    expect(screen.getByText('-82,400원')).toBeInTheDocument();
  });

  it('ref를 금액 요소로 전달한다', () => {
    const ref = createRef<HTMLSpanElement>();
    render(<Amount ref={ref} value={100} />);
    expect(ref.current).toHaveTextContent('100원');
  });
  it('천 단위로 끊어 원 단위로 보여준다', () => {
    render(<Amount value={82400} />);
    expect(screen.getByText('82,400원')).toBeInTheDocument();
  });

  it('축약하지 않는다', () => {
    // 설계서 확정 사항: 금액 축약 없이 원 단위 표기
    render(<Amount value={12345678} />);
    expect(screen.getByText('12,345,678원')).toBeInTheDocument();
  });

  it('0 을 그대로 보여준다', () => {
    render(<Amount value={0} />);
    expect(screen.getByText('0원')).toBeInTheDocument();
  });

  it('지출에 마이너스 부호를 붙인다', () => {
    render(<Amount value={82400} type="expense" />);
    expect(screen.getByText('−82,400원')).toBeInTheDocument();
  });

  it('수입에 플러스 부호를 붙인다', () => {
    render(<Amount value={82400} type="income" />);
    expect(screen.getByText('+82,400원')).toBeInTheDocument();
  });

  it('지출을 낭독기에 "지출"이라는 말로 알린다', () => {
    // 지출/수입 두 색의 상호 대비는 1.12 라 색만으로는 구분되지 않는다
    render(<Amount value={82400} type="expense" />);
    expect(screen.getByText('지출 82,400원')).toBeInTheDocument();
  });

  it('수입을 낭독기에 "수입"이라는 말로 알린다', () => {
    render(<Amount value={82400} type="income" />);
    expect(screen.getByText('수입 82,400원')).toBeInTheDocument();
  });

  it('type 이 없으면 부호도 유형 표기도 없고 텍스트가 한 번만 들어간다', () => {
    render(<Amount value={82400} />);
    expect(screen.queryByText('−82,400원')).not.toBeInTheDocument();
    expect(screen.queryByText('+82,400원')).not.toBeInTheDocument();
    // getByText 는 둘 이상 찾으면 던진다. 이 단정이 중복 렌더를 잡는다
    expect(screen.getAllByText('82,400원')).toHaveLength(1);
  });

  it('음수를 넘겨도 부호가 겹치지 않는다', () => {
    // 부호는 type 이 결정한다. value 의 음수 여부로 이중 부호가 생기면 안 된다
    render(<Amount value={-82400} type="expense" />);
    expect(screen.getByText('−82,400원')).toBeInTheDocument();
  });

  it('rest 속성을 전달한다', () => {
    render(<Amount value={100} data-testid="total" />);
    expect(screen.getByTestId('total')).toBeInTheDocument();
  });

  it('호출부 className 을 유지한다', () => {
    render(<Amount value={100} className="custom" data-testid="total" />);
    expect(screen.getByTestId('total')).toHaveClass('custom');
  });

  it('접근성 위반이 없다', async () => {
    const { container } = render(<Amount value={82400} type="expense" />);
    await expectNoA11yViolations(container);
  });
});
