import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '@/test/axe';
import { StyleguidePage } from './StyleguidePage';

const SECTION_TITLES = ['토큰', '액션', '금액', '폼', '조합', '오버레이', '상태'];

describe('StyleguidePage', () => {
  it('일곱 개 섹션을 모두 낸다', () => {
    render(<StyleguidePage />);
    for (const title of SECTION_TITLES) {
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
    }
  });

  it('목차 링크가 섹션 앵커를 가리킨다', () => {
    render(<StyleguidePage />);
    const toc = screen.getByRole('navigation', { name: '목차' });
    const hrefs = Array.from(toc.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([
      '#tokens',
      '#actions',
      '#amounts',
      '#forms',
      '#composites',
      '#overlays',
      '#states',
    ]);
    for (const href of hrefs) {
      expect(document.querySelector(href!)).not.toBeNull();
    }
  });

  it('오버레이 견본이 열리고 Esc 로 닫힌다', async () => {
    const user = userEvent.setup();
    render(<StyleguidePage />);

    await user.click(screen.getByRole('button', { name: 'Modal' }));
    expect(screen.getByRole('dialog', { name: '모달' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: '모달' })).not.toBeInTheDocument();
  });

  it('테마를 바꾸면 선택이 반영된다', async () => {
    const user = userEvent.setup();
    render(<StyleguidePage />);

    const sunny = screen.getByRole('radio', { name: /SUNNY LAB/ });
    await user.click(sunny);
    expect(sunny).toBeChecked();
  });

  // 25종을 한 페이지에 늘어놓은 화면이라 axe 한 번이 기본 5초를 넘긴다. 범위를 줄이는 대신 시간을 준다
  it('접근성 위반이 없다', async () => {
    const { container } = render(<StyleguidePage />);
    await expectNoA11yViolations(container);
  }, 30_000);
});
