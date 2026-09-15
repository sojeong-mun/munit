import { Button, Card, EmptyState, ErrorRetry, Skeleton } from '@/components/ui';
import { ThemeMascot } from '@/components/brand/ThemeMascot';
import { useThemeStore } from '@/stores/themeStore';
import { Section, Specimen } from '../Section';
import styles from './StatesSection.module.css';

export function StatesSection() {
  const theme = useThemeStore((s) => s.theme);

  return (
    <Section
      id="states"
      title="상태"
      summary="세 컴포넌트는 영역 단위다. 요약과 목록은 각자 자기 자리에서 로딩·에러·빈 상태가 되고 독립적으로 재시도한다."
    >
      <Specimen name="Skeleton" note="셔머 블록은 aria-hidden 이고 알림은 감싸는 role=&quot;status&quot; 가 한다. label 로 무엇을 기다리는지 밝힌다." stack>
        <Skeleton label="요약을 불러오는 중" />
        <Skeleton lines={4} label="기록 목록을 불러오는 중" />
        <Skeleton variant="text" lines={3} label="설명을 불러오는 중" />
        <Skeleton label="달력을 불러오는 중" height="120px" />
      </Specimen>

      <Specimen name="EmptyState" note="삽화를 직접 그리지 않고 illustration 슬롯만 둔다 — 마스코트는 현재 테마를 아는 호출부가 넣는다." stack>
        <Card>
          <EmptyState
            title="이 날의 기록이 없어요"
            description="기록 없음은 무지출과 달라요"
            illustration={<ThemeMascot theme={theme} scale={4} />}
          />
        </Card>
        <Card>
          <EmptyState
            title="아직 카테고리가 없어요"
            description="자주 쓰는 항목부터 만들어 두면 편해요"
            action={<Button>카테고리 추가</Button>}
          />
        </Card>
        <p className={styles.caution}>
          화면에 같은 행동 버튼이 이미 있으면 <code>action</code> 을 주지 않는다 — 같은 행동을 두 번 보여 주지 않는다.
        </p>
      </Specimen>

      <Specimen name="ErrorRetry" note="role=&quot;alert&quot; 이며 sm 재시도 버튼을 쓴다. --space-3 패딩이 36px 버튼 둘레에 44×44px 터치 영역을 만든다." stack>
        <ErrorRetry message="기록을 불러오지 못했어요" onRetry={() => {}} />
        <ErrorRetry message="요약을 불러오지 못했어요" retryLabel="요약만 다시" onRetry={() => {}} />
      </Specimen>

      <Specimen name="영역별 독립" note="한 화면에서 요약은 에러, 목록은 로딩일 수 있다. 화면 전체를 한 상태로 덮지 않는다." stack>
        <Card>
          <ErrorRetry message="요약을 불러오지 못했어요" onRetry={() => {}} />
        </Card>
        <Card>
          <Skeleton lines={3} label="기록 목록을 불러오는 중" />
        </Card>
      </Specimen>
    </Section>
  );
}
