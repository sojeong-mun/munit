import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { Amount, Card, EmptyState, ErrorRetry, SegmentedControl, Skeleton } from '@/components/ui';
import { categoryApi, type TransactionType } from '@/features/category/api';
import { paymentMethodApi } from '@/features/paymentMethod/api';
import { statsApi, type BreakdownGroup, type StatsPeriod, type StatsQuery } from '@/features/stats/api';
import { formatWon, isoDate } from './home/dateUtils';
import { BreakdownBars } from './stats/BreakdownBars';
import { BreakdownTiles } from './stats/BreakdownTiles';
import { StatsFilterBar, type StatsView } from './stats/StatsFilterBar';
import { SummaryView } from './stats/SummaryView';
import { TrendPanel } from './stats/TrendPanel';
import { shiftAnchor } from './stats/statsPeriod';
import { tickCount } from './stats/trendScale';
import styles from './StatsPage.module.css';

/**
 * 설계서 §4-11 의 분류 선택은 네 가지(카테고리·수입/지출·결제수단·고정 거래)지만
 * `/api/stats/breakdown` 의 축은 셋이다. '수입/지출'은 조건 줄의 유형 필터가 이미
 * 한쪽으로 고정하므로 여기서 다시 나눌 축이 없다 — 중복이라 두지 않는다.
 */
const GROUP_OPTIONS: { value: BreakdownGroup; label: string }[] = [
  { value: 'CATEGORY', label: '카테고리' },
  { value: 'PAYMENT_METHOD', label: '결제수단' },
  { value: 'RECURRING', label: '고정 거래' },
];

/**
 * 분류 그래프의 두 표현 (2026-09-21 시안 확정). 막대는 "누가 더 큰가"(순위·정확한 비교),
 * 타일은 "무엇이 이 기간을 채웠나"(전체 그림)를 답한다. 같은 데이터·같은 선택을 공유하므로
 * 전환해도 고른 항목이 유지된다.
 */
type BreakdownShape = 'bars' | 'tiles';

const SHAPE_OPTIONS: { value: BreakdownShape; label: string }[] = [
  { value: 'bars', label: '막대' },
  { value: 'tiles', label: '타일' },
];

function toggleId(ids: number[], id: number): number[] {
  return ids.includes(id) ? ids.filter((existing) => existing !== id) : [...ids, id];
}

/**
 * A1 — 분석 (`docs/spec/spec-munit-분석-20260914.md`). 조건 줄 하나가 집계 API 네 개에
 * 그대로 실리고, 요약과 항목 분석이 배타로 바뀐다. 추이는 두 보기에 공통이다.
 *
 * <p>차트 형태는 2026-09-21 시안(`docs/design-system/munit-a1-stats-draft-20260921.html`)으로
 * 확정했다 — 분류는 가로 막대·카테고리 타일 두 표현을 전환, 추이는 누적 곡선 + 농도
 * 스트립 합본, 데스크톱은 2열.
 */
export function StatsPage() {
  const [anchorIso, setAnchorIso] = useState(() => isoDate(new Date()));
  const [period, setPeriod] = useState<StatsPeriod>('MONTH');
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [view, setView] = useState<StatsView>('summary');
  const [group, setGroup] = useState<BreakdownGroup>('CATEGORY');
  const [shape, setShape] = useState<BreakdownShape>('bars');
  const [categoryIds, setCategoryIds] = useState<number[]>([]);
  const [paymentMethodIds, setPaymentMethodIds] = useState<number[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const query: StatsQuery = useMemo(
    () => ({
      period,
      date: anchorIso,
      type,
      categoryId: categoryIds.length ? categoryIds : undefined,
      paymentMethodId: paymentMethodIds.length ? paymentMethodIds : undefined,
    }),
    [period, anchorIso, type, categoryIds, paymentMethodIds],
  );

  // 조건이 바뀌면 네 요청이 함께 다시 돈다. 조건 줄 하나가 화면 전체의 키다
  const key = ['stats', period, anchorIso, type, categoryIds, paymentMethodIds] as const;

  const categoriesQuery = useQuery({ queryKey: ['categories', 'all'], queryFn: () => categoryApi.list() });
  const paymentMethodsQuery = useQuery({ queryKey: ['paymentMethods'], queryFn: paymentMethodApi.list });
  const summaryQuery = useQuery({ queryKey: [...key, 'summary'], queryFn: () => statsApi.summary(query) });
  const compareQuery = useQuery({ queryKey: [...key, 'compare'], queryFn: () => statsApi.compare(query) });
  const trendQuery = useQuery({ queryKey: [...key, 'trend'], queryFn: () => statsApi.trend(query) });
  // 누적 곡선의 점선(지난 기간 같은 시점)은 compare 로 못 그린다 — 합계만 주고 눈금이 없다
  const previousQuery = useQuery({
    queryKey: [...key, 'trend', 'previous'],
    queryFn: () => statsApi.trend({ ...query, date: shiftAnchor(anchorIso, period, -1) }),
  });
  const breakdownQuery = useQuery({
    queryKey: [...key, 'breakdown', group],
    queryFn: () => statsApi.breakdown(query, group),
    enabled: view === 'breakdown',
  });

  const items = breakdownQuery.data?.items ?? [];
  // 선택은 조건이 바뀌면 사라진다. 지난 조건의 키를 붙들고 있으면 빈 카드가 남는다
  const selected = items.find((item) => item.key === selectedKey) ?? items[0];

  return (
    <div className={styles.page}>
      <StatsFilterBar
        anchorIso={anchorIso}
        period={period}
        onPeriodChange={setPeriod}
        onShift={(delta) => setAnchorIso((iso) => shiftAnchor(iso, period, delta))}
        type={type}
        onTypeChange={setType}
        view={view}
        onViewChange={setView}
        categories={categoriesQuery.data ?? []}
        selectedCategoryIds={categoryIds}
        onToggleCategory={(id) => setCategoryIds((ids) => toggleId(ids, id))}
        paymentMethods={paymentMethodsQuery.data ?? []}
        selectedPaymentMethodIds={paymentMethodIds}
        onTogglePaymentMethod={(id) => setPaymentMethodIds((ids) => toggleId(ids, id))}
      />

      {view === 'summary' ? (
        <Card>
          {summaryQuery.isPending ? (
            <Skeleton lines={2} label="요약을 불러오는 중" />
          ) : summaryQuery.isError ? (
            <ErrorRetry message="요약을 불러오지 못했어요" onRetry={() => summaryQuery.refetch()} />
          ) : (
            <SummaryView summary={summaryQuery.data} compare={compareQuery.data} />
          )}
        </Card>
      ) : (
        <div className={styles.analysis}>
          <Card>
            <div className={styles.chartHead}>
              <SegmentedControl label="분류 선택" options={GROUP_OPTIONS} value={group} onValueChange={setGroup} />
              <SegmentedControl
                label="그래프 표현"
                options={SHAPE_OPTIONS}
                value={shape}
                onValueChange={setShape}
                dense
              />
            </div>
            <div className={styles.chart}>
              {breakdownQuery.isPending ? (
                <Skeleton lines={5} label="항목 분석을 불러오는 중" />
              ) : breakdownQuery.isError ? (
                <ErrorRetry message="항목 분석을 불러오지 못했어요" onRetry={() => breakdownQuery.refetch()} />
              ) : items.length === 0 ? (
                <EmptyState
                  title="이 조건에 맞는 기록이 없어요"
                  description="기간을 넓히거나 필터를 줄여 보세요"
                />
              ) : shape === 'bars' ? (
                <BreakdownBars
                  items={items}
                  total={breakdownQuery.data.total}
                  selectedKey={selected?.key ?? null}
                  onSelect={setSelectedKey}
                />
              ) : (
                <BreakdownTiles
                  items={items}
                  total={breakdownQuery.data.total}
                  selectedKey={selected?.key ?? null}
                  onSelect={setSelectedKey}
                />
              )}
            </div>
          </Card>

          <Card>
            <p className={styles.sectionLabel}>선택 항목</p>
            {selected ? (
              <div className={styles.picked}>
                <p className={styles.pickedName}>
                  {selected.label}
                  {selected.deleted && <span className={styles.deleted}>(삭제됨)</span>}
                </p>
                <Amount value={selected.amount} type={type === 'EXPENSE' ? 'expense' : 'income'} size="md" />
                <p className={styles.pickedMeta}>
                  전체의 {(selected.ratio * 100).toFixed(1)}% · {selected.count}건
                </p>
                <p className={styles.pickedMeta}>
                  기간 합계 {formatWon(breakdownQuery.data?.total ?? 0)}원
                </p>
              </div>
            ) : (
              <p className={styles.pickedMeta}>그래프에서 항목을 고르면 수치가 여기 나와요</p>
            )}
          </Card>
        </div>
      )}

      <Card>
        <p className={styles.sectionLabel}>날짜별 추이</p>
        {trendQuery.isPending ? (
          <Skeleton lines={3} label="추이를 불러오는 중" />
        ) : trendQuery.isError ? (
          <ErrorRetry message="추이를 불러오지 못했어요" onRetry={() => trendQuery.refetch()} />
        ) : (
          <TrendPanel
            trend={trendQuery.data}
            previous={previousQuery.data}
            type={type}
            period={period}
            expectedTicks={tickCount(period, anchorIso)}
          />
        )}
      </Card>

      {/* 조건 전달은 R1 주간 보기가 아직 없어 붙이지 못한다 — 지금은 화면 이동만 한다 */}
      <Link className={styles.related} to="/home">
        같은 조건의 기록 보기
        <ArrowRight size={16} aria-hidden />
      </Link>
    </div>
  );
}
