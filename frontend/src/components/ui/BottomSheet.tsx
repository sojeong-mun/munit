import { useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './IconButton';
import { Overlay } from './Overlay';
import styles from './BottomSheet.module.css';

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  footer?: ReactNode;
  /** 입력 중 실수로 닫히면 안 되는 폼은 false 로 끈다 */
  dismissOnScrim?: boolean;
  children: ReactNode;
}

/** 모바일 하단 시트. 포커스 트랩·Esc·스크롤 잠금은 Overlay 가 맡는다 */
export function BottomSheet({
  open,
  onClose,
  title,
  footer,
  dismissOnScrim,
  children,
}: BottomSheetProps) {
  const titleId = useId();

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      dismissOnScrim={dismissOnScrim}
      className={styles.sheet}
    >
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <IconButton label="닫기" onClick={onClose}>
          <X size={20} aria-hidden />
        </IconButton>
      </header>

      <div className={styles.body}>{children}</div>
      {footer && <footer className={styles.footer}>{footer}</footer>}
    </Overlay>
  );
}
