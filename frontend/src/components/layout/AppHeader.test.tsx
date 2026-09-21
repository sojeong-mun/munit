import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppHeader } from './AppHeader';

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppHeader />
    </MemoryRouter>,
  );
  return within(screen.getByRole('navigation', { name: '주 메뉴' }));
}

describe('AppHeader 주 메뉴', () => {
  it('메뉴가 새 경로를 가리킨다', () => {
    const nav = renderAt('/');

    expect(nav.getByRole('link', { name: '기록' })).toHaveAttribute('href', '/');
    expect(nav.getByRole('link', { name: '분석' })).toHaveAttribute('href', '/analysis');
  });

  // '기록' 탭이 '/' 로 옮겨 왔다. 다른 화면에서 '기록' 탭이 함께 켜지지 않는지 지킨다
  it.each([
    ['/', '기록'],
    ['/analysis', '분석'],
    ['/settings', '설정'],
  ])('%s 에서는 %s 탭만 현재 탭이다', (path, label) => {
    const nav = renderAt(path);

    const current = nav.getAllByRole('link').filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current.map((link) => link.textContent)).toEqual([label]);
  });
});
