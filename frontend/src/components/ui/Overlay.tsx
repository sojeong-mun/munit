import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx } from './cx';
import styles from './Overlay.module.css';

export interface OverlayProps {
  open: boolean;
  onClose: () => void;
  /** 이름이 될 제목 요소의 id. 호출부가 그 id 를 가진 제목을 children 에 넣는다 */
  labelledBy: string;
  /** 입력 중 실수로 닫히면 안 되는 폼은 false 로 끈다 */
  dismissOnScrim?: boolean;
  className?: string;
  children: ReactNode;
}

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * 내부 전용. 포털·스크림·포커스 트랩·Esc·스크롤 잠금·포커스 복귀를 한곳에 모은다.
 * BottomSheet·Modal 은 이 위에 틀만 얹는다.
 *
 * <p>네이티브 {@code <dialog>} 를 쓰지 않는다. showModal() 이면 이 동작을 브라우저가
 * 주지만 jsdom 25.0.1 에 HTMLDialogElement.showModal 이 없어(2026-09-14 확인)
 * 접근성 동작을 테스트로 고정할 수 없다. 검증할 수 없는 접근성은 넣지 않는다.
 */
export function Overlay({
  open,
  onClose,
  labelledBy,
  dismissOnScrim = true,
  className,
  children,
}: OverlayProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    restoreTo.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const first = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panelRef.current)?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      restoreTo.current?.focus();
    };
  }, [open]);

  if (!open) {
    return null;
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }

    const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) {
      return;
    }

    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return createPortal(
    <div className={styles.root} onKeyDown={handleKeyDown}>
      <div
        data-testid="overlay-scrim"
        className={styles.scrim}
        onClick={dismissOnScrim ? onClose : undefined}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={cx(styles.panel, className)}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
