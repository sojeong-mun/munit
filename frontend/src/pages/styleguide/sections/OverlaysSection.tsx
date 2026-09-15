import { useState } from 'react';
import { BottomSheet, Button, Input, Modal, ResponsiveSheet } from '@/components/ui';
import { Row, Section, Specimen } from '../Section';
import styles from './OverlaysSection.module.css';

type OpenKind = 'sheet' | 'modal' | 'responsive' | 'sticky' | null;

export function OverlaysSection() {
  const [open, setOpen] = useState<OpenKind>(null);
  const [draft, setDraft] = useState('');
  const close = () => setOpen(null);

  const footer = (
    <>
      <Button variant="ghost" onClick={close}>
        취소
      </Button>
      <Button onClick={close}>저장</Button>
    </>
  );

  return (
    <Section
      id="overlays"
      title="오버레이"
      summary="포커스 트랩 · Esc · 배경 스크롤 잠금 · 닫은 뒤 포커스 복귀를 보장한다. 열려 있는 동안 #root 에 inert 가 걸린다."
    >
      <Specimen name="열어 보기" note="열고 Tab 을 눌러 포커스가 오버레이 밖으로 나가지 않는지, Esc 로 닫힌 뒤 눌렀던 버튼으로 포커스가 돌아오는지 확인한다.">
        <Row>
          <Button onClick={() => setOpen('sheet')}>BottomSheet</Button>
          <Button onClick={() => setOpen('modal')}>Modal</Button>
          <Button onClick={() => setOpen('responsive')}>ResponsiveSheet</Button>
          <Button variant="outline" onClick={() => setOpen('sticky')}>
            dismissOnScrim=false
          </Button>
        </Row>
      </Specimen>

      <Specimen name="ResponsiveSheet 기준값" note="599px 이하 시트 · 600px 이상 모달. 브라우저 폭을 이 경계 양쪽으로 옮기며 표현이 바뀌는지 본다.">
        <p className={styles.note}>
          두 표현을 오갈 때 패널이 갈아 끼워진다. <b>폼 값은 호출부가 들고 있어야 한다</b> — 아래 입력은 이 섹션의
          상태라 폭을 바꿔도 남는다.
        </p>
      </Specimen>

      <BottomSheet open={open === 'sheet'} onClose={close} title="바텀 시트" footer={footer}>
        <p className={styles.body}>모바일 하단 시트. 스크림을 눌러도 닫힌다.</p>
      </BottomSheet>

      <Modal open={open === 'modal'} onClose={close} title="모달" footer={footer}>
        <p className={styles.body}>데스크톱 중앙 모달. 네이티브 dialog 를 쓰지 않는다.</p>
      </Modal>

      <ResponsiveSheet open={open === 'responsive'} onClose={close} title="폭에 따라 바뀌는 오버레이" footer={footer}>
        <Input label="메모" value={draft} onChange={(e) => setDraft(e.target.value)} hint="폭을 바꿔도 값이 유지되는지 본다" />
      </ResponsiveSheet>

      <ResponsiveSheet
        open={open === 'sticky'}
        onClose={close}
        title="스크림으로 닫히지 않음"
        dismissOnScrim={false}
        footer={footer}
      >
        <p className={styles.body}>
          입력 중 실수로 닫히면 안 되는 폼에 쓴다. 스크림을 눌러도 닫히지 않지만 Esc 와 닫기 버튼은 그대로 동작한다.
        </p>
      </ResponsiveSheet>
    </Section>
  );
}
