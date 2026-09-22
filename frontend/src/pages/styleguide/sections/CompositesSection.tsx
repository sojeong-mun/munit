import { useState } from 'react';
import { ChevronRight, Utensils } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Chip,
  IconButton,
  ListItem,
  SegmentedControl,
  Tabs,
  type BadgeTone,
} from '@/components/ui';
import type { Category } from '@/features/category/api';
import type { PaymentMethod } from '@/features/paymentMethod/api';
import { FilterBar, type TypeFilter } from '@/pages/home/FilterBar';
import { StatsFilterBar, type StatsView } from '@/pages/stats/StatsFilterBar';
import type { StatsPeriod } from '@/features/stats/api';
import { Row, Section, Specimen } from '../Section';
import styles from './CompositesSection.module.css';

const SAMPLE_CATEGORIES: Category[] = ['식비', '교통', '주거·통신', '쇼핑'].map((name, index) => ({
  id: index + 1,
  type: 'EXPENSE',
  name,
  icon: null,
  color: null,
  sortOrder: index,
  isDefault: true,
  deleted: false,
}));

const SAMPLE_METHODS: PaymentMethod[] = ['현금', '신용카드', '계좌'].map((name, index) => ({
  id: index + 1,
  name,
  type: 'ETC',
  sortOrder: index,
  isDefault: true,
  deleted: false,
}));

const TONES: readonly BadgeTone[] = ['neutral', 'expense', 'income', 'danger', 'warning', 'success', 'info'];

const VIEWS = [
  { value: 'month', label: '월간' },
  { value: 'week', label: '주간' },
] as const;

const MANAGE = [
  { value: 'categories', label: '카테고리' },
  { value: 'payment-methods', label: '결제수단' },
  { value: 'recurring', label: '고정 거래' },
] as const;

const PANEL_TEXT: Record<(typeof MANAGE)[number]['value'], string> = {
  categories: '카테고리 목록 패널. 선택되지 않은 패널은 언마운트된다.',
  'payment-methods': '결제수단 목록 패널. 열·액션·API 가 통째로 바뀌므로 Tabs 다.',
  recurring: '고정 거래 목록 패널.',
};

export function CompositesSection() {
  const [view, setView] = useState<(typeof VIEWS)[number]['value']>('month');
  const [manage, setManage] = useState<(typeof MANAGE)[number]['value']>('categories');
  const [filters, setFilters] = useState<string[]>(['식비']);

  const [barView, setBarView] = useState<'month' | 'week'>('month');
  const [barType, setBarType] = useState<TypeFilter>('ALL');
  const [barCategories, setBarCategories] = useState<number[]>([1]);
  const [barMethods, setBarMethods] = useState<number[]>([]);
  const [statsPeriod, setStatsPeriod] = useState<StatsPeriod>('WEEK');
  const [statsType, setStatsType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [statsView, setStatsView] = useState<StatsView>('summary');
  const flip = (id: number) => (prev: number[]) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]);

  const toggle = (name: string, selected: boolean) =>
    setFilters((prev) => (selected ? [...prev, name] : prev.filter((f) => f !== name)));

  return (
    <Section
      id="composites"
      title="조합"
      summary="컨트롤 높이는 44px 하나로 통일한다. dense(40px)는 좁은 화면 필터 줄 전용 예외다."
    >
      <Specimen name="Card" note="기본은 1px 보더. raised 는 2px 보더 + 하드 섀도로 주요 행동·선택을 강조한다.">
        <Card className={styles.card}>기본 — 1px 보더, 패딩 --space-3</Card>
        <Card raised className={styles.card}>
          raised — 2px 보더 + --shadow-hard-sm
        </Card>
        <Card padding="none" className={styles.card}>
          <div className={styles.ownPadding}>padding=&quot;none&quot; — 달력처럼 자식이 여백을 직접 다룰 때</div>
        </Card>
      </Specimen>

      <Specimen name="Badge — tone" note="지출·수입 색의 상호 대비는 1.12 뿐이다. 색만으로는 구분되지 않는다.">
        <Row>
          {TONES.map((tone) => (
            <Badge key={tone} tone={tone}>
              {tone}
            </Badge>
          ))}
        </Row>
      </Specimen>

      <Specimen name="Badge — direction" note="direction 이 있으면 ▲▼ 기호와 '증가'·'감소' 텍스트를 자동 병기한다. 기준 합계가 0 일 때 숨기는 것은 호출부 책임이다.">
        <Row>
          <Badge tone="expense" direction="up">
            12%
          </Badge>
          <Badge tone="income" direction="down">
            8%
          </Badge>
        </Row>
      </Specimen>

      <Specimen name="ListItem" note="onClick 은 leading · title · description 만 버튼으로 감싼다. trailing 은 버튼 밖이라 액션 버튼을 넣어도 중첩되지 않는다." stack>
        <ul className={styles.list}>
          <ListItem title="식비" description="이번 달 12건" leading={<Utensils size={20} aria-hidden />} />
          <ListItem
            title="누르는 줄"
            description="본문만 버튼이다"
            trailing={<ChevronRight size={20} aria-hidden />}
            onClick={() => {}}
          />
          <ListItem
            title="본문 + 후행 액션"
            description="버튼 안의 버튼이 되지 않는다"
            onClick={() => {}}
            trailing={
              <IconButton label="식비 수정" size="sm">
                <ChevronRight size={16} aria-hidden />
              </IconButton>
            }
          />
        </ul>
      </Specimen>

      <Specimen name="Chip" note="보이는 글자가 곧 이름이라 Labelled 를 받지 않는다. 다중 선택이며 aria-pressed 로 상태를 알린다.">
        <Row>
          {['식비', '교통', '취미'].map((name) => (
            <Chip key={name} selected={filters.includes(name)} onSelectedChange={(s) => toggle(name, s)}>
              {name}
            </Chip>
          ))}
        </Row>
        <Row>
          {['식비', '교통'].map((name) => (
            <Chip key={name} dense selected={filters.includes(name)} onSelectedChange={(s) => toggle(name, s)}>
              {`${name} (dense 40px)`}
            </Chip>
          ))}
        </Row>
      </Specimen>

      <Specimen name="SegmentedControl" note="보기 전환이다 — role=&quot;group&quot; + aria-pressed. tablist 가 아니다. 화면을 재조회하는 필터는 전부 이쪽이다.">
        <Row>
          <SegmentedControl label="보기 전환" options={VIEWS} value={view} onValueChange={setView} />
          <SegmentedControl label="보기 전환 (dense)" options={VIEWS} value={view} onValueChange={setView} dense />
        </Row>
      </Specimen>

      <Specimen name="Tabs" note="패널 전환이다 — tablist. Tab 키로는 선택 탭 하나만 들어오고 탭 사이는 방향키로 옮긴다." stack>
        <Tabs label="관리 대상" items={MANAGE} value={manage} onValueChange={setManage}>
          <p className={styles.panel}>{PANEL_TEXT[manage]}</p>
        </Tabs>
      </Specimen>

      <Specimen name="선택 규칙 대조" note="바뀌는 것이 목록의 조건이면 SegmentedControl, 목록의 정체면 Tabs 다.">
        <Row>
          <Button variant="ghost" disabled>
            조건이 바뀐다 → SegmentedControl
          </Button>
          <Button variant="ghost" disabled>
            정체가 바뀐다 → Tabs
          </Button>
        </Row>
      </Specimen>
      <Specimen
        name="조건 줄 — ConditionBar"
        note="R1 FilterBar · A1 StatsFilterBar 실물. 760px 이하에서 기간 이동 · 필터 n · 보기 전환이 40px 한 줄이 되고, 나머지는 제자리에서 펼친다."
        stack
      >
        <FilterBar
          periodText="2026.09"
          periodUnit="달"
          onPrev={() => {}}
          onNext={() => {}}
          view={barView}
          onViewChange={setBarView}
          type={barType}
          onTypeChange={setBarType}
          categories={SAMPLE_CATEGORIES}
          selectedCategoryIds={barCategories}
          onToggleCategory={(id) => setBarCategories(flip(id))}
          paymentMethods={SAMPLE_METHODS}
          selectedPaymentMethodIds={barMethods}
          onTogglePaymentMethod={(id) => setBarMethods(flip(id))}
        />
        <StatsFilterBar
          anchorIso="2026-09-22"
          period={statsPeriod}
          onPeriodChange={setStatsPeriod}
          onShift={() => {}}
          type={statsType}
          onTypeChange={setStatsType}
          view={statsView}
          onViewChange={setStatsView}
          categories={SAMPLE_CATEGORIES}
          selectedCategoryIds={barCategories}
          onToggleCategory={(id) => setBarCategories(flip(id))}
          paymentMethods={SAMPLE_METHODS}
          selectedPaymentMethodIds={barMethods}
          onTogglePaymentMethod={(id) => setBarMethods(flip(id))}
        />
      </Specimen>
    </Section>
  );
}
