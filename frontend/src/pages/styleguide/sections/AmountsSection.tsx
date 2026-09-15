import { useState } from 'react';
import { Amount, AmountInput } from '@/components/ui';
import { Row, Section, Specimen } from '../Section';

export function AmountsSection() {
  const [amount, setAmount] = useState(12_000);
  const [invalid, setInvalid] = useState(0);

  return (
    <Section
      id="amounts"
      title="금액"
      summary="원 단위 정수만 쓴다. 축약하지 않고 천 단위 콤마와 '원'을 그대로 표시한다."
    >
      <Specimen name="Amount — 유형" note="유형이 부호를 정하고 낭독기에 '지출'·'수입'을 함께 읽힌다. 색만으로 구분하지 않는다.">
        <Row>
          <Amount value={12_000} type="expense" />
          <Amount value={12_000} type="income" />
          <Amount value={12_000} />
        </Row>
      </Specimen>

      <Specimen name="Amount — 부호 없는 잔액" note="유형이 없으면 음수 잔액의 부호를 그대로 보존한다.">
        <Row>
          <Amount value={-3_500} />
          <Amount value={0} />
        </Row>
      </Specimen>

      <Specimen name="Amount — size">
        <Row>
          <Amount value={1_234_567} type="expense" size="sm" />
          <Amount value={1_234_567} type="expense" size="md" />
          <Amount value={1_234_567} type="expense" size="lg" />
        </Row>
      </Specimen>

      <Specimen name="AmountInput" note="제어 컴포넌트다. 숫자만 남기고 12자리로 제한하며, 빈 입력은 0 · 외부 0 은 빈 칸으로 표시한다." stack>
        <AmountInput label="금액" value={amount} onValueChange={setAmount} hint="숫자만 입력해요" />
        <Amount value={amount} type="expense" />
      </Specimen>

      <Specimen name="AmountInput — 오류 · 비활성" stack>
        <AmountInput
          label="금액 (오류)"
          value={invalid}
          onValueChange={setInvalid}
          error="금액을 입력해 주세요"
        />
        <AmountInput label="금액 (비활성)" value={5_000} onValueChange={() => {}} disabled />
      </Specimen>
    </Section>
  );
}
