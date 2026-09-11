import axe from 'axe-core';

/** jsdom에서 유의미하지 않거나 컴포넌트 범위를 벗어난 규칙. */
const DISABLED_RULES = {
  // jsdom은 CSS를 계산하지 않아 색상 대비를 판별할 수 없다.
  'color-contrast': { enabled: false },
  // 컴포넌트 단위 검사에서는 랜드마크 부재가 항상 위반이 된다.
  region: { enabled: false },
};

export async function expectNoA11yViolations(container: HTMLElement): Promise<void> {
  const results = await axe.run(container, { rules: DISABLED_RULES });
  if (results.violations.length === 0) {
    return;
  }
  const summary = results.violations
    .map((violation) => {
      const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ');
      return `- [${violation.id}] ${violation.help} at ${targets}`;
    })
    .join('\n');
  throw new Error(`접근성 위반 ${results.violations.length}건\n${summary}`);
}
