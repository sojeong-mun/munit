import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

// Vitest 전역 API가 꺼져 있어 Testing Library의 자동 정리가 등록되지 않는다.
afterEach(cleanup);

// jsdom에는 index.html의 lang이 없으므로 axe의 html-has-lang 규칙을 만족시킨다.
document.documentElement.lang = 'ko';

// jsdom은 matchMedia를 구현하지 않는다. 다음 계획에서 들어올 Skeleton·GlitchNumber의
// reduced-motion 분기 테스트를 위해 미리 둔다. vi.fn()으로 둬 mockReturnValue로 테스트별 제어가 가능하다
window.matchMedia = vi.fn(
  (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList,
);

// jsdom의 showModal/close는 미구현이거나 호출 시 예외를 던진다.
// 다음 계획에서 들어올 Overlay 계열 테스트를 위해 미리 둔다
if (window.HTMLDialogElement) {
  window.HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  window.HTMLDialogElement.prototype.show = function show(this: HTMLDialogElement) {
    this.open = true;
  };
  window.HTMLDialogElement.prototype.close = function close(
    this: HTMLDialogElement,
    returnValue?: string,
  ) {
    this.open = false;
    if (returnValue !== undefined) {
      this.returnValue = returnValue;
    }
    this.dispatchEvent(new Event('close'));
  };
}
