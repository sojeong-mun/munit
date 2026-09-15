import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, ErrorRetry } from '@/components/ui';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useThemeStore } from '@/stores/themeStore';
import { useRecordSheetStore } from '@/stores/recordSheetStore';
import { categoryApi } from '@/features/category/api';
import { paymentMethodApi } from '@/features/paymentMethod/api';
import { transactionApi, type Transaction } from '@/features/transaction/api';
import { ApiError } from '@/lib/apiClient';
import { CalendarLegend } from './home/CalendarLegend';
import { CalendarSkeleton } from './home/CalendarSkeleton';
import { DayPanel } from './home/DayPanel';
import { FilterBar, type TypeFilter, type ViewMode } from './home/FilterBar';
import { MonthCalendar } from './home/MonthCalendar';
import { SummaryHead } from './home/SummaryHead';
import { WeekViewPlaceholder } from './home/WeekViewPlaceholder';
import { addMonths, combineDateWithNow, isoDate, parseIsoDate, startOfMonth } from './home/dateUtils';
import { useMonthTransactions, type RecordFilters } from './home/useMonthTransactions';
import styles from './HomePage.module.css';

function toggleId(ids: number[], id: number): number[] {
  return ids.includes(id) ? ids.filter((existing) => existing !== id) : [...ids, id];
}

/**
 * R1 — 기록 (기록 설계서 `spec-munit-기록-20260912.md`). 월간 우표 달력과 일간 기록을
 * 나란히 둔다. 날짜를 고르면 화면 전환 없이 옆의 일간 기록만 바뀐다(§10).
 *
 * 이번 착수분은 월간 보기만 구현한다. 주간 보기(§6)는 전환 버튼만 두고 안내로 대신한다.
 */
export function HomePage() {
  const theme = useThemeStore((s) => s.theme);
  const narrow = useMediaQuery('(max-width: 620px)');
  const queryClient = useQueryClient();
  const openCreate = useRecordSheetStore((s) => s.openCreate);
  const openEdit = useRecordSheetStore((s) => s.openEdit);

  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => isoDate(new Date()));
  const [view, setView] = useState<ViewMode>('month');
  const [type, setType] = useState<TypeFilter>('ALL');
  const [categoryIds, setCategoryIds] = useState<number[]>([]);
  const [paymentMethodIds, setPaymentMethodIds] = useState<number[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filters: RecordFilters = useMemo(
    () => ({ type, categoryIds, paymentMethodIds }),
    [type, categoryIds, paymentMethodIds],
  );

  const categoriesQuery = useQuery({ queryKey: ['categories', 'all'], queryFn: () => categoryApi.list() });
  const paymentMethodsQuery = useQuery({ queryKey: ['paymentMethods'], queryFn: paymentMethodApi.list });
  const transactionsQuery = useMonthTransactions(month, filters);

  const byDate = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    (transactionsQuery.data ?? []).forEach((tx) => {
      const key = isoDate(new Date(tx.occurredAt));
      const list = map.get(key);
      if (list) list.push(tx);
      else map.set(key, [tx]);
    });
    return map;
  }, [transactionsQuery.data]);

  const { expenseTotal, incomeTotal } = useMemo(() => {
    const list = transactionsQuery.data ?? [];
    return {
      expenseTotal: list.reduce((sum, tx) => (tx.type === 'EXPENSE' ? sum + tx.amount : sum), 0),
      incomeTotal: list.reduce((sum, tx) => (tx.type === 'INCOME' ? sum + tx.amount : sum), 0),
    };
  }, [transactionsQuery.data]);

  // 이달 지출 합계가 가장 큰 날 한 곳에만 실링왁스를 붙인다 (§5-4)
  const peakIso = useMemo(() => {
    let maxExpense = 0;
    let iso: string | null = null;
    byDate.forEach((list, key) => {
      const expense = list.reduce((sum, tx) => (tx.type === 'EXPENSE' ? sum + tx.amount : sum), 0);
      if (expense > maxExpense) {
        maxExpense = expense;
        iso = key;
      }
    });
    return iso;
  }, [byDate]);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => transactionApi.remove(id),
    onSuccess: () => {
      setDeleteError(null);
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (error) => setDeleteError(error instanceof ApiError ? error.message : '삭제하지 못했어요'),
  });

  const goToMonth = useCallback((next: Date) => {
    setMonth(next);
    setSelectedDate(isoDate(next));
  }, []);

  const handleSelect = useCallback((iso: string) => setSelectedDate(iso), []);
  const handleToggleExpand = useCallback(
    (id: number) => setExpandedId((current) => (current === id ? null : id)),
    [],
  );
  const handleAddForDay = useCallback(
    () => openCreate(combineDateWithNow(selectedDate)),
    [openCreate, selectedDate],
  );
  const handleDelete = useCallback(
    (tx: Transaction) => {
      deleteMutation.mutate(tx.id, {
        onSuccess: () => setExpandedId((current) => (current === tx.id ? null : current)),
      });
    },
    [deleteMutation],
  );

  return (
    <div className={styles.page}>
      <FilterBar
        month={month}
        onPrevMonth={() => goToMonth(addMonths(month, -1))}
        onNextMonth={() => goToMonth(addMonths(month, 1))}
        view={view}
        onViewChange={setView}
        type={type}
        onTypeChange={setType}
        categories={categoriesQuery.data ?? []}
        selectedCategoryIds={categoryIds}
        onToggleCategory={(id) => setCategoryIds((ids) => toggleId(ids, id))}
        paymentMethods={paymentMethodsQuery.data ?? []}
        selectedPaymentMethodIds={paymentMethodIds}
        onTogglePaymentMethod={(id) => setPaymentMethodIds((ids) => toggleId(ids, id))}
      />

      {deleteError && (
        <p role="alert" className={styles.alert}>
          {deleteError}
        </p>
      )}

      <div className={styles.layout}>
        <Card className={styles.calendarCard}>
          <SummaryHead month={month} expenseTotal={expenseTotal} incomeTotal={incomeTotal} />

          {view === 'month' ? (
            transactionsQuery.isPending ? (
              <CalendarSkeleton />
            ) : transactionsQuery.isError ? (
              <ErrorRetry message="달력을 불러오지 못했어요" onRetry={() => transactionsQuery.refetch()} />
            ) : (
              <>
                <MonthCalendar
                  month={month}
                  byDate={byDate}
                  today={isoDate(new Date())}
                  selectedDate={selectedDate}
                  theme={theme}
                  narrow={narrow}
                  peakDate={peakIso}
                  onSelect={handleSelect}
                />
                <CalendarLegend peakDate={peakIso ? parseIsoDate(peakIso) : null} />
              </>
            )
          ) : (
            <WeekViewPlaceholder />
          )}
        </Card>

        <DayPanel
          date={selectedDate}
          transactions={byDate.get(selectedDate) ?? []}
          isLoading={transactionsQuery.isPending}
          isError={transactionsQuery.isError}
          onRetry={() => transactionsQuery.refetch()}
          theme={theme}
          expandedId={expandedId}
          onToggleExpand={handleToggleExpand}
          onAdd={handleAddForDay}
          onEdit={openEdit}
          onDelete={handleDelete}
          deletingId={deleteMutation.isPending ? (deleteMutation.variables ?? null) : null}
        />
      </div>
    </div>
  );
}
