import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, Fab, IconButton, type ButtonVariant } from '@/components/ui';
import { Row, Section, Specimen } from '../Section';
import styles from './ActionsSection.module.css';

const VARIANTS: readonly ButtonVariant[] = ['fill', 'outline', 'ghost', 'danger'];

export function ActionsSection() {
  return (
    <Section
      id="actions"
      title="액션"
      summary="Button · IconButton · Fab. 기본 높이 44px, sm 36px, lg 52px, Fab 52px."
    >
      <Specimen name="Button — variant" note="기본값은 fill · md · type=&quot;button&quot;.">
        <Row>
          {VARIANTS.map((v) => (
            <Button key={v} variant={v}>
              {v}
            </Button>
          ))}
        </Row>
      </Specimen>

      <Specimen name="Button — size" note="sm 은 리스트 내부 인라인 액션 전용. 호출부가 44×44px 터치 영역을 따로 확보해야 한다.">
        <Row>
          <Button size="sm">sm 36px</Button>
          <Button size="md">md 44px</Button>
          <Button size="lg">lg 52px</Button>
        </Row>
      </Specimen>

      <Specimen name="Button — 비활성 · 로딩" note="loading 은 비활성화하고 aria-busy 를 켜되 라벨은 유지한다 — 스피너로 바꾸면 너비가 튄다.">
        <Row>
          {VARIANTS.map((v) => (
            <Button key={v} variant={v} disabled>
              {v} 비활성
            </Button>
          ))}
        </Row>
        <Row>
          <Button loading>저장</Button>
          <Button variant="outline" loading>
            불러오는 중
          </Button>
        </Row>
      </Specimen>

      <Specimen name="IconButton" note="기본 variant 는 ghost. label 또는 aria-label 중 하나만 받는다 — 둘 다 없거나 둘 다 있으면 타입 오류.">
        <Row>
          <IconButton label="추가">
            <Plus size={20} aria-hidden />
          </IconButton>
          <IconButton label="수정" variant="outline">
            <Pencil size={20} aria-hidden />
          </IconButton>
          <IconButton label="삭제" variant="danger">
            <Trash2 size={20} aria-hidden />
          </IconButton>
          <IconButton label="작게 추가" size="sm">
            <Plus size={16} aria-hidden />
          </IconButton>
          <IconButton label="비활성 추가" disabled>
            <Plus size={20} aria-hidden />
          </IconButton>
        </Row>
      </Specimen>

      <Specimen name="Fab" note="52px 고정. 화면 위치는 호출부가 정하므로 여기서는 흐름 안에 그린다.">
        <Row>
          <Fab label="기록 추가">
            <Plus size={24} aria-hidden />
          </Fab>
          <Fab label="비활성 기록 추가" disabled>
            <Plus size={24} aria-hidden />
          </Fab>
        </Row>
      </Specimen>

      <Specimen name="치수 자" note="실제 브라우저에서 컨트롤 높이를 눈으로 대보는 기준선. 확대(200%) 상태에서도 비율이 유지돼야 한다.">
        <ul className={styles.ruler}>
          {[36, 40, 44, 52].map((h) => (
            <li key={h} className={styles.rulerItem}>
              <span className={styles.rulerBar} style={{ height: `${h}px` }} />
              <code className={styles.rulerLabel}>{`${h}px`}</code>
            </li>
          ))}
        </ul>
      </Specimen>
    </Section>
  );
}
