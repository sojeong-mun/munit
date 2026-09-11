import '@testing-library/jest-dom/vitest';

// jsdom은 matchMedia를 구현하지 않는다. reduced-motion 분기를 타는 컴포넌트가 있어 스텁이 필요하다
window.matchMedia = (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList;

// jsdom의 showModal/close는 미구현이거나 호출 시 예외를 던진다.
// Overlay 계열 테스트가 여기에 의존하므로 결과가 일정하도록 항상 덮어쓴다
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
