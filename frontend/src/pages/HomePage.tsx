import { useCallback, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, ErrorRetry, Modal } from '@/components/ui';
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
import { WeekView } from './home/WeekView';
import {
  addDays,
  addMonths,
  combineDateWithNow,
  formatWon,
  isoDate,
  monthLabel,
  parseIsoDate,
  startOfMonth,
  startOfWeek,
  weekLabel,
} from './home/dateUtils';
import { readRecordConditions } from './home/recordConditions';
import { useMonthTransactions, useWeekTransactions, type RecordFilters } from './home/useMonthTransactions';
import styles from './HomePage.module.css';

function toggleId(ids: number[], id: number): number[] {
  return ids.includes(id) ? ids.filter((existing) => existing !== id) : [...ids, id];
}

/**
 * R1 — 기록 (기록 설계서 `spec-munit-기록-20260912.md`). 월간 우표 달력과 일간 기록을
 * 나란히 둔다. 날짜를 고르면 화면 전환 없이 옆의 일간 기록만 바뀐다(§10).
 *
 * 월간 보기는 우표 달력, 주간 보기(§6)는 날짜 그룹 장부다. 두 보기는 **선택일 하나**를 공유한다 —
 * 보기를 바꾸면 선택일이 든 달·주가 열리고, 옆 일간 기록은 그대로 남는다.
 *
 * <p>기간 이동은 보기에 따라 한 달 / 한 주씩이다(2026-09-21 결정 — 설계서는 "월 이동"만 정의해
 * 주간에서 다음 주로 갈 길이 없었다). 머리글 합계도 주간에서는 그 주 합계라 보이는 목록과 합이 맞는다.
 */
export function HomePage() {
  const theme = useThemeStore((s) => s.theme);
  const narrow = useMediaQuery('(max-width: 620px)');
  const queryClient = useQueryClient();
  const openCreate = useRecordSheetStore((s) => s.openCreate);
  const openEdit = useRecordSheetStore((s) => s.openEdit);

  // 분석(A1)의 "같은 조건의 기록 보기"가 URL 로 넘긴 조건. 첫 진입 때 한 번만 읽는다 —
  // 이후 조작은 화면 상태가 맡고 URL 에 되쓰지 않는다
  const [searchParams] = useSearchParams();
  const [initial] = useState(() => readRecordConditions(searchParams));

  const [selectedDate, setSelectedDate] = useState(() => initial.date ?? isoDate(new Date()));
  const [month, setMonth] = useState(() => startOfMonth(parseIsoDate(selectedDate)));
  const [view, setView] = useState<ViewMode>(initial.view ?? 'month');
  const [type, setType] = useState<TypeFilter>(initial.type ?? 'ALL');
  const [categoryIds, setCategoryIds] = useState<number[]>(initial.categoryIds ?? []);
  const [paymentMethodIds, setPaymentMethodIds] = useState<number[]>(initial.paymentMethodIds ?? []);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filters: RecordFilters = useMemo(
    () => ({ type, categoryIds, paymentMethodIds }),
    [type, categoryIds, paymentMethodIds],
  );

  const categoriesQuery = useQuery({ queryKey: ['categories', 'all'], queryFn: () => categoryApi.list() });
  const paymentMethodsQuery = useQuery({ queryKey: ['paymentMethods'], queryFn: paymentMethodApi.list });
  const weekStart = useMemo(() => startOfWeek(parseIsoDate(selectedDate)), [selectedDate]);
  // 보이는 보기의 데이터만 받는다. 월을 걸친 주는 월 데이터를 잘라 쓰면 앞뒤 달 기록이 빠진다
  const monthQuery = useMonthTransactions(month, filters, view === 'month');
  const weekQuery = useWeekTransactions(weekStart, filters, view === 'week');
  const transactionsQuery = view === 'month' ? monthQuery : weekQuery;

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
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
    onError: (error) => setDeleteError(error instanceof ApiError ? error.message : '삭제하지 못했어요'),
  });

  const goToMonth = useCallback((next: Date) => {
    setMonth(next);
    setSelectedDate(isoDate(next));
  }, []);

  // 달이 선택일을 따라간다. 주간에서 다음 달로 넘어간 뒤 월간으로 돌아와도 같은 날이 보인다
  const handleSelect = useCallback((iso: string) => {
    setSelectedDate(iso);
    setMonth(startOfMonth(parseIsoDate(iso)));
  }, []);

  const shiftPeriod = useCallback(
    (delta: number) => {
      if (view === 'month') goToMonth(addMonths(month, delta));
      else handleSelect(isoDate(addDays(parseIsoDate(selectedDate), delta * 7)));
    },
    [view, month, selectedDate, goToMonth, handleSelect],
  );
  const handleToggleExpand = useCallback(
    (id: number) => setExpandedId((current) => (current === id ? null : id)),
    [],
  );
  const handleAddForDay = useCallback(
    () => openCreate(combineDateWithNow(selectedDate)),
    [openCreate, selectedDate],
  );
  // 되돌릴 수 없어 관리 화면들과 같이 한 번 더 묻는다(2026-09-23 결정)
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);
  const dayHeadingRef = useRef<HTMLHeadingElement>(null);
  const handleDelete = useCallback((tx: Transaction) => setPendingDelete(tx), []);
  const confirmDelete = () => {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    setPendingDelete(null);
    deleteMutation.mutate(id, {
      onSuccess: () => {
        setExpandedId((current) => (current === id ? null : current));
        // 좁은 화면에서는 [이날 기록 추가] 가 숨겨져 있어 제목으로 보낸다. 사용자가 다른 곳으로 옮긴 포커스는 건드리지 않는다
        const heading = dayHeadingRef.current;
        const active = document.activeElement;
        if (heading && (active === document.body || heading.parentElement?.contains(active))) heading.focus();
      },
    });
  };

  return (
    <div className={styles.page}>
      <FilterBar
        periodText={view === 'month' ? monthLabel(month) : weekLabel(weekStart)}
        periodUnit={view === 'month' ? '달' : '주'}
        onPrev={() => shiftPeriod(-1)}
        onNext={() => shiftPeriod(1)}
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
          <SummaryHead
            month={month}
            expenseTotal={expenseTotal}
            incomeTotal={incomeTotal}
            scope={view}
          />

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
            <WeekView
              transactions={weekQuery.data ?? []}
              isLoading={weekQuery.isPending}
              isError={weekQuery.isError}
              onRetry={() => weekQuery.refetch()}
              selectedDate={selectedDate}
              onSelectDate={handleSelect}
              theme={theme}
            />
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
          headingRef={dayHeadingRef}
        />
      </div>

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="이 기록을 삭제할까요?"
        footer={
          <>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              취소
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              삭제
            </Button>
          </>
        }
      >
        {pendingDelete && (
          <p>
            {pendingDelete.category ? `${pendingDelete.category.name} ` : ''}
            {formatWon(pendingDelete.amount)}원 기록이 사라져요
            {pendingDelete.attachments?.length ? `. 첨부한 사진 ${pendingDelete.attachments.length}장도 함께 지워져요` : ''}.
          </p>
        )}
      </Modal>
    </div>
  );
}
