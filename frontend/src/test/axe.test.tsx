import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { expectNoA11yViolations } from './axe';

describe('expectNoA11yViolations', () => {
  it('접근성 위반이 없으면 통과한다', async () => {
    const { container } = render(
      <label>
        이메일
        <input type="email" />
      </label>,
    );
    await expect(expectNoA11yViolations(container)).resolves.toBeUndefined();
  });

  it('이름 없는 입력의 위반을 던진다', async () => {
    const { container } = render(<input type="text" />);
    await expect(expectNoA11yViolations(container)).rejects.toThrow(/접근성 위반/);
  });

  it('위반 규칙의 메시지를 던진다', async () => {
    const { container } = render(<input type="text" />);
    await expect(expectNoA11yViolations(container)).rejects.toThrow(/label/);
  });
});
