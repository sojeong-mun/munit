import { Image } from 'lucide-react';
import { Amount, EmptyState, ErrorRetry, Skeleton } from '@/components/ui';
import { ThemeMascot } from '@/components/brand/ThemeMascot';
import type { ThemeId } from '@/components/brand/mascots';
import { CategoryIcon } from '@/features/category/CategoryIcon';
import type { Transaction } from '@/features/transaction/api';
import { dayLabel, formatWon, isoDate } from './dateUtils';
import styles from './WeekView.module.css';

export interface WeekViewProps {
  transactions: Transaction[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  theme: ThemeId;
}

interface DayGroup {
  date: string;
  items: Transaction[];
  expense: number;
  income: number;
}

/** 최근 날이 위, 같은 날 안에서는 늦은 시각이 위 (§6) */
export function groupByDate(transactions: Transaction[]): DayGroup[] {
  const byDate = new Map<string, Transaction[]>();
  transactions.forEach((tx) => {
    const key = isoDate(new Date(tx.occurredAt));
    const list = byDate.get(key);
    if (list) list.push(tx);
    else byDate.set(key, [tx]);
  });

  return [...byDate.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, items]) => ({
      date,
      items: [...items].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)),
      expense: items.reduce((sum, tx) => (tx.type === 'EXPENSE' ? sum + tx.amount : sum), 0),
      income: items.reduce((sum, tx) => (tx.type === 'INCOME' ? sum + tx.amount : sum), 0),
    }));
}

/**
 * 주간 보기 (기록 설계서 §6) — 선택한 날이 든 주(일~토)의 기록을 날짜 그룹으로 쌓는 장부.
 *
 * <p><b>누를 수 있는 것은 날짜 머리글뿐이다.</b> 기록 한 줄은 눌러도 이 보기에서 달라지는 것이 없다 —
 * 상세는 옆의 일간 기록이 맡는다. 머리글을 누르면 일간 기록과 달력 선택이 그 날로 옮겨 간다.
 *
 * <p>영수증 카드로 그리지 않는다. 여러 날을 훑는 보기라 한 줄이 짧아야 하고, 영수증은 옆에서 이미 쓴다.
 * 아이콘 상자만 영수증과 같은 것을 써 같은 기록임을 알아보게 한다.
 *
 * <p>`사진` 표기 칩은 보조 줄 끝에 붙인다(§6) — 사진 자체는 여기 두지 않고 있다는 사실만 알린다.
 * 실제로 보는 곳은 옆의 일간 기록. 픽셀 아이콘 대신 lucide `Image` 를 쓴다 — 이 칩은 카테고리
 * 아이콘 체계와 무관한 범용 표기라 새 픽셀 그림을 만들 이유가 없다.
 */
export function WeekView({
  transactions,
  isLoading,
  isError,
  onRetry,
  selectedDate,
  onSelectDate,
  theme,
}: WeekViewProps) {
  if (isLoading) return <Skeleton lines={4} label="주간 기록을 불러오는 중" />;
  if (isError) return <ErrorRetry message="주간 기록을 불러오지 못했어요" onRetry={onRetry} />;

  const groups = groupByDate(transactions);

  if (groups.length === 0) {
    return (
      <EmptyState
        title="이 주에 남긴 기록이 없어요"
        description="기간을 옮기거나 필터를 풀면 다른 기록이 보여요."
        illustration={<ThemeMascot theme={theme} scale={4} />}
      />
    );
  }

  return (
    <div className={styles.list}>
      {groups.map((group) => (
        <section key={group.date} className={styles.group} aria-labelledby={`week-${group.date}`}>
          <h3 className={styles.head}>
            <button
              id={`week-${group.date}`}
              type="button"
              className={styles.date}
              aria-pressed={group.date === selectedDate}
              onClick={() => onSelectDate(group.date)}
            >
              {dayLabel(group.date)}
            </button>
            <span className={styles.meta}>
              {group.items.length}건 · 지출 {formatWon(group.expense)}원
              {group.income > 0 && ` · 수입 ${formatWon(group.income)}원`}
            </span>
          </h3>

          <ul className={styles.items}>
            {group.items.map((tx) => (
              <li key={tx.id} className={styles.item}>
                <span className={styles.icon} aria-hidden="true">
                  <CategoryIcon icon={tx.category?.icon} type={tx.category?.type ?? tx.type} />
                </span>
                <span className={styles.main}>
                  <b className={styles.name}>{tx.category?.name ?? '카테고리 없음'}</b>
                  <span className={styles.subRow}>
                    {/* 보조 줄은 언제나 결제수단이다. 메모로 바꿔 끼우면 같은 자리에 성격이 다른 값이 섞인다 */}
                    <span className={styles.sub}>{tx.paymentMethod?.name ?? '결제수단 없음'}</span>
                    {tx.attachments && tx.attachments.length > 0 && (
                      <span className={styles.photoChip}>
                        <Image size={12} aria-hidden />
                        사진
                      </span>
                    )}
                  </span>
                </span>
                <span className={styles.amount}>
                  <Amount value={tx.amount} type={tx.type === 'EXPENSE' ? 'expense' : 'income'} size="md" />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
