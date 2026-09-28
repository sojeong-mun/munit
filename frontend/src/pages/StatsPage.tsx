import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { Amount, Card, EmptyState, ErrorRetry, SegmentedControl, Skeleton } from '@/components/ui';
import { categoryApi, type TransactionType } from '@/features/category/api';
import { paymentMethodApi } from '@/features/paymentMethod/api';
import { statsApi, type BreakdownGroup, type StatsPeriod, type StatsQuery } from '@/features/stats/api';
import { formatWon, isoDate } from './home/dateUtils';
import { toRecordSearch } from './home/recordConditions';
import { BreakdownBars } from './stats/BreakdownBars';
import { BreakdownTiles } from './stats/BreakdownTiles';
import { BudgetView } from './stats/budget/BudgetView';
import { StatsFilterBar, type StatsView } from './stats/StatsFilterBar';
import { SummaryView, type BasisMode } from './stats/SummaryView';
import { TrendPace } from './stats/TrendPace';
import { TrendStrip } from './stats/TrendStrip';
import { isCurrentPeriod, shiftAnchor, toInstantRange } from './stats/statsPeriod';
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

function minIso(a: string, b: string): string {
  return a < b ? a : b;
}

function toggleId(ids: number[], id: number): number[] {
  return ids.includes(id) ? ids.filter((existing) => existing !== id) : [...ids, id];
}

/**
 * A1 — 분석 (`docs/spec/spec-munit-분석-20260914.md`). 조건 줄 하나가 집계 API 네 개에
 * 그대로 실리고, 요약과 항목 분석이 배타로 바뀐다.
 *
 * <p>차트 형태는 2026-09-21 시안(`docs/design-system/munit-a1-stats-draft-20260921.html`)으로
 * 확정했다 — 분류는 <b>가로 막대와 카테고리 타일을 2열로 나란히</b> 둔다. 전환 컨트롤은 없다:
 * 두 표현이 서로 다른 질문("누가 더 큰가" / "무엇이 이 기간을 채웠나")에 답하고 같은 선택을
 * 공유하므로, 고르게 하는 대신 둘 다 보여 준다.
 *
 * <p>선택 항목 수치는 <b>타일 카드 아래</b>에 둔다. 막대 카드가 항목 수만큼 길어지는 쪽이라
 * 수치까지 그쪽에 붙이면 두 칸의 세로 길이가 크게 벌어진다.
 *
 * <p>추이 두 층(누적 곡선·농도 스트립)은 <b>요약 보기 전용</b>이다. 항목 분석에서는 고른
 * 분류와 연결되지 않아 조건 줄 기준의 같은 그림만 되풀이된다 — 설계서 §3 의 "두 보기 공통"을
 * 2026-09-21 에 바꿨다.
 *
 * <p>비교 기준(§4-6)은 요약 카드가 맡는다. 직전 기간은 `/api/stats/compare` 가, 직접 지정한
 * 기간은 같은 조건으로 부른 `summary` 가 기준값을 준다.
 */
export function StatsPage() {
  const todayIso = isoDate(new Date());
  const [anchorIso, setAnchorIso] = useState(todayIso);
  const [period, setPeriod] = useState<StatsPeriod>('MONTH');
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [view, setView] = useState<StatsView>('summary');
  const [group, setGroup] = useState<BreakdownGroup>('CATEGORY');
  const [categoryIds, setCategoryIds] = useState<number[]>([]);
  const [paymentMethodIds, setPaymentMethodIds] = useState<number[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [basisMode, setBasisMode] = useState<BasisMode>('previous');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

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
  const summaryQuery = useQuery({
    queryKey: [...key, 'summary'],
    queryFn: () => statsApi.summary(query),
    enabled: view !== 'budget',
  });
  const compareQuery = useQuery({
    queryKey: [...key, 'compare'],
    queryFn: () => statsApi.compare(query),
    enabled: view !== 'budget',
  });
  const trendQuery = useQuery({
    queryKey: [...key, 'trend'],
    queryFn: () => statsApi.trend(query),
    enabled: view === 'summary',
  });
  // 누적 곡선의 점선(지난 기간 같은 시점)은 compare 로 못 그린다 — 합계만 주고 눈금이 없다
  const previousQuery = useQuery({
    queryKey: [...key, 'trend', 'previous'],
    queryFn: () => statsApi.trend({ ...query, date: shiftAnchor(anchorIso, period, -1) }),
    enabled: view === 'summary',
  });
  // 직접 지정 비교는 같은 조건(유형·필터)에 기간만 바꿔 다시 센다.
  // compare API 는 직전 기간만 계산하므로(파라미터 없음) 이 경로는 summary 를 쓴다
  const customRange = customFrom && customTo ? toInstantRange(customFrom, customTo) : null;
  const customBasisQuery = useQuery({
    queryKey: ['stats', 'basis', customRange?.from, customRange?.to, type, categoryIds, paymentMethodIds],
    queryFn: () =>
      statsApi.summary({
        from: customRange!.from,
        to: customRange!.to,
        type,
        categoryId: categoryIds.length ? categoryIds : undefined,
        paymentMethodId: paymentMethodIds.length ? paymentMethodIds : undefined,
      }),
    enabled: view === 'summary' && basisMode === 'custom' && customRange !== null,
  });

  const breakdownQuery = useQuery({
    queryKey: [...key, 'breakdown', group],
    queryFn: () => statsApi.breakdown(query, group),
    enabled: view === 'breakdown',
  });

  // 누적 곡선은 요약 보기에서 농도 스트립 카드 바로 위에 선다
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

  // A1 유형에는 '전체'가 없다. 다른 유형의 분류 칩을 보여 주거나 들고 있으면
  // type=INCOME&categoryId=식비 처럼 성립하지 않는 조건이 돼 모든 집계가 0 이 된다
  const allCategories = categoriesQuery.data ?? [];
  const visibleCategories = allCategories.filter((category) => category.type === type);

  function changeType(next: TransactionType) {
    setType(next);
    setCategoryIds((ids) =>
      ids.filter((id) => allCategories.some((category) => category.id === id && category.type === next)),
    );
  }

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
  // 새 조건에도 같은 항목이 있으면 선택을 유지하고(달마다 같은 분류를 견준다), 없으면 1위로 돌아간다 — 빈 카드가 남지 않는다
  const selected = items.find((item) => item.key === selectedKey) ?? items[0];

  return (
    <div className={styles.page}>
      <StatsFilterBar
        anchorIso={anchorIso}
        period={period}
        onPeriodChange={setPeriod}
        // 월 이동은 말일로 맞춰져 오늘을 넘을 수 있다(8/31 → 9/30). 넘으면 [일] 로 바꿨을 때 미래 날이 열린다
        onShift={(delta) => setAnchorIso((iso) => minIso(shiftAnchor(iso, period, delta), todayIso))}
        canGoNext={!isCurrentPeriod(anchorIso, period, todayIso)}
        type={type}
        onTypeChange={changeType}
        view={view}
        onViewChange={setView}
        categories={visibleCategories}
        selectedCategoryIds={categoryIds}
        onToggleCategory={(id) => setCategoryIds((ids) => toggleId(ids, id))}
        paymentMethods={paymentMethodsQuery.data ?? []}
        selectedPaymentMethodIds={paymentMethodIds}
        onTogglePaymentMethod={(id) => setPaymentMethodIds((ids) => toggleId(ids, id))}
        dataFiltersHidden={view === 'budget'}
      />

      {view === 'budget' ? (
        <BudgetView periodUnit={period} anchorIso={anchorIso} />
      ) : view === 'summary' ? (
        <Card>
          {summaryQuery.isPending ? (
            <Skeleton lines={2} label="요약을 불러오는 중" />
          ) : summaryQuery.isError ? (
            <ErrorRetry message="요약을 불러오지 못했어요" onRetry={() => summaryQuery.refetch()} />
          ) : (
            <SummaryView
              summary={summaryQuery.data}
              type={type}
              compare={compareQuery.data}
              basisMode={basisMode}
              onBasisModeChange={setBasisMode}
              customFrom={customFrom}
              customTo={customTo}
              onCustomFromChange={setCustomFrom}
              onCustomToChange={setCustomTo}
              customBasis={customBasisQuery.data}
              customBasisPending={customBasisQuery.isLoading}
              inProgress={isCurrentPeriod(anchorIso, period, todayIso)}
              compareError={compareQuery.isError}
              onRetryCompare={() => compareQuery.refetch()}
              customBasisError={customBasisQuery.isError}
              onRetryCustomBasis={() => customBasisQuery.refetch()}
            />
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

      {/* 추이 두 층은 요약 보기 전용이다 — 항목 분석에서는 고른 분류와 연결되지 않아
          조건 줄 기준의 같은 그림만 되풀이된다(설계서 §3, 2026-09-21 변경) */}
      {view === 'summary' && (
        <>
          <Card>{paceBlock}</Card>

          <Card>
            <p className={styles.sectionLabel}>날짜별 추이</p>
            {trendQuery.isPending ? (
              <Skeleton lines={3} label="추이를 불러오는 중" />
            ) : trendQuery.isError ? (
              <ErrorRetry message="추이를 불러오지 못했어요" onRetry={() => trendQuery.refetch()} />
            ) : (
              <TrendStrip
                // 칸 선택은 인덱스라 조건이 바뀌면 다른 날을 가리킨다. 조건마다 새로 시작한다
                key={`${period}-${anchorIso}-${type}`}
                trend={trendQuery.data}
                type={type}
                period={period}
                expectedTicks={tickCount(period, anchorIso)}
              />
            )}
          </Card>
        </>
      )}

      {/* 같은 조건을 기록 화면에 넘긴다. 기간 단위 [주] 는 R1 주간, [월]·[일] 은 R1 월간으로 연다 —
          R1 에는 일 보기가 없어, 그날을 고른 월간(옆 일간 기록이 그날)이 가장 가깝다.
          주 경계는 두 화면 모두 일요일 시작이라 같은 '주'가 열린다.
          결과 0건이면 넘어가 봐야 빈 화면이라 끈다(§9). 로딩·에러 중에는 켜 둔다.
          예산 보기는 카드가 자기 링크를 가지므로 이 블록을 두지 않는다 */}
      {view !== 'budget' &&
        (summaryQuery.data?.count === 0 ? (
          // role 없는 span 의 aria-disabled 는 보조기기가 무시한다 — 링크 역할에 비활성과 이유를 싣는다
          <span role="link" aria-disabled="true" className={`${styles.related} ${styles.relatedDisabled}`}>
            같은 조건의 기록 보기
            <span className="visually-hidden"> (이 조건에 맞는 기록이 없어요)</span>
            <ArrowRight size={16} aria-hidden />
          </span>
        ) : (
          <Link
            className={styles.related}
            to={{
              pathname: '/',
              search: toRecordSearch({
                view: period === 'WEEK' ? 'week' : 'month',
                date: anchorIso,
                type,
                categoryIds,
                paymentMethodIds,
              }),
            }}
          >
            같은 조건의 기록 보기
            <ArrowRight size={16} aria-hidden />
          </Link>
        ))}
    </div>
  );
}
