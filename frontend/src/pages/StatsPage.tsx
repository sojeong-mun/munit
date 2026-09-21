import { useMemo, useState, type ReactNode } from 'react';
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
import { TrendPace } from './stats/TrendPace';
import { TrendStrip } from './stats/TrendStrip';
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

function toggleId(ids: number[], id: number): number[] {
  return ids.includes(id) ? ids.filter((existing) => existing !== id) : [...ids, id];
}

/**
 * A1 — 분석 (`docs/spec/spec-munit-분석-20260914.md`). 조건 줄 하나가 집계 API 네 개에
 * 그대로 실리고, 요약과 항목 분석이 배타로 바뀐다. 추이는 두 보기에 공통이다.
 *
 * <p>차트 형태는 2026-09-21 시안(`docs/design-system/munit-a1-stats-draft-20260921.html`)으로
 * 확정했다 — 분류는 <b>가로 막대와 카테고리 타일을 2열로 나란히</b> 둔다. 전환 컨트롤은 없다:
 * 두 표현이 서로 다른 질문("누가 더 큰가" / "무엇이 이 기간을 채웠나")에 답하고 같은 선택을
 * 공유하므로, 고르게 하는 대신 둘 다 보여 준다.
 *
 * <p>선택 항목 수치는 <b>타일 카드 아래</b>에 둔다. 막대 카드가 항목 수만큼 길어지는 쪽이라
 * 수치까지 그쪽에 붙이면 두 칸의 세로 길이가 크게 벌어진다.
 *
 * <p>추이 두 층은 두 보기 공통으로 화면 아래에 깔린다(설계서 §3 ⑤) — 누적 곡선이 위,
 * 농도 스트립이 그 아래다.
 */
export function StatsPage() {
  const [anchorIso, setAnchorIso] = useState(() => isoDate(new Date()));
  const [period, setPeriod] = useState<StatsPeriod>('MONTH');
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [view, setView] = useState<StatsView>('summary');
  const [group, setGroup] = useState<BreakdownGroup>('CATEGORY');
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

  // 두 보기가 같은 누적 곡선을 쓴다. 자리도 같다 — 농도 스트립 카드 바로 위
  const paceBlock = trendQuery.isPending ? (
    <Skeleton lines={3} label="누적 지출을 불러오는 중" />
  ) : trendQuery.isError ? (
    <ErrorRetry message="누적 지출을 불러오지 못했어요" onRetry={() => trendQuery.refetch()} />
  ) : (
    <TrendPace
      trend={trendQuery.data}
      previous={previousQuery.data}
      type={type}
      expectedTicks={tickCount(period, anchorIso)}
    />
  );

  const items = breakdownQuery.data?.items ?? [];

  /**
   * 로딩·에러·빈 상태는 막대 카드 하나가 맡는다. 타일 카드는 그릴 항목이 있을 때만 서므로
   * 같은 안내가 나란히 두 번 뜨지 않는다
   */
  const renderBreakdown = (chart: ReactNode) => {
    if (breakdownQuery.isPending) return <Skeleton lines={5} label="항목 분석을 불러오는 중" />;
    if (breakdownQuery.isError) {
      return <ErrorRetry message="항목 분석을 불러오지 못했어요" onRetry={() => breakdownQuery.refetch()} />;
    }
    if (items.length === 0) {
      return (
        <EmptyState title="이 조건에 맞는 기록이 없어요" description="기간을 넓히거나 필터를 줄여 보세요" />
      );
    }
    return chart;
  };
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
            <SegmentedControl label="분류 선택" options={GROUP_OPTIONS} value={group} onValueChange={setGroup} />
            <div className={styles.chart}>
              {renderBreakdown(
                <BreakdownBars
                  items={items}
                  total={breakdownQuery.data?.total ?? 0}
                  selectedKey={selected?.key ?? null}
                  onSelect={setSelectedKey}
                />,
              )}
            </div>
          </Card>

          {items.length > 0 && (
            <Card>
              <p className={styles.sectionLabel}>비중 타일</p>
              <div className={styles.chart}>
                <BreakdownTiles
                  items={items}
                  total={breakdownQuery.data?.total ?? 0}
                  selectedKey={selected?.key ?? null}
                  onSelect={setSelectedKey}
                />
              </div>

              {/* 두 카드의 세로 길이를 맞추려고 수치를 이쪽 아래에 둔다. 막대 카드가 훨씬 길다 */}
              <hr className={styles.split} />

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
          )}
        </div>
      )}

      <Card>{paceBlock}</Card>

      <Card>
        <p className={styles.sectionLabel}>날짜별 추이</p>
        {trendQuery.isPending ? (
          <Skeleton lines={3} label="추이를 불러오는 중" />
        ) : trendQuery.isError ? (
          <ErrorRetry message="추이를 불러오지 못했어요" onRetry={() => trendQuery.refetch()} />
        ) : (
          <TrendStrip
            trend={trendQuery.data}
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
