import type { ReactNode } from 'react';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { BottomSheet } from './BottomSheet';
import { Modal } from './Modal';

/** 기록 설계서 §5·M1 §5 — 모바일 ~599px 은 시트, 600px 부터는 중앙 모달 */
const WIDE = '(min-width: 600px)';

export interface ResponsiveSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  footer?: ReactNode;
  /** 입력 중 실수로 닫히면 안 되는 폼은 false 로 끈다 */
  dismissOnScrim?: boolean;
  children: ReactNode;
}

/**
 * 같은 내용을 화면 폭에 따라 바텀시트 또는 모달로 낸다.
 *
 * <p>설계서 여러 곳이 "좁은 화면 시트, 넓은 화면 모달"을 같은 문장으로 규정한다.
 * 호출부마다 폭을 재면 기준값이 화면마다 갈리므로 여기 한 곳에 둔다.
 *
 * <p>둘 사이를 오갈 때 패널이 갈아 끼워지므로 폼 상태는 <b>호출부가</b> 들고 있어야 한다.
 * 이 컴포넌트 안에 상태를 두면 화면을 돌리는 순간 입력이 날아간다.
 */
export function ResponsiveSheet({ open, ...rest }: ResponsiveSheetProps) {
  const wide = useMediaQuery(WIDE);
  const Panel = wide ? Modal : BottomSheet;
  return <Panel open={open} {...rest} />;
}
