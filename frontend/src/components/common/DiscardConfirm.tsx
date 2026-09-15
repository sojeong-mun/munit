import { Button, Modal } from '@/components/ui';

export interface DiscardConfirmProps {
  open: boolean;
  /** 확인 창만 닫고 시트는 그대로 둔다 */
  onKeepWriting: () => void;
  /** 시트까지 닫고 입력을 버린다 */
  onDiscard: () => void;
}

/**
 * 작성 중인 입력을 버릴지 묻는다.
 *
 * <p>시트마다 따로 만들면 문안과 버튼 순서가 갈린다. 기록·카테고리·결제수단 세 시트가
 * 같은 창을 쓰도록 한곳에 둔다.
 */
export function DiscardConfirm({ open, onKeepWriting, onDiscard }: DiscardConfirmProps) {
  return (
    <Modal
      open={open}
      onClose={onKeepWriting}
      title="작성을 그만둘까요?"
      footer={
        <>
          <Button variant="outline" onClick={onKeepWriting}>
            계속 쓰기
          </Button>
          <Button variant="danger" onClick={onDiscard}>
            그만두기
          </Button>
        </>
      }
    >
      <p>작성 중인 내용이 사라져요.</p>
    </Modal>
  );
}
