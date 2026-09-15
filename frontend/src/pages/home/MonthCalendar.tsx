import { useMemo } from 'react';
import { SealMark } from '@/components/brand/SealMark';
import { mascotOf, type ThemeId } from '@/components/brand/mascots';
import { buildPixelGrid } from '@/components/brand/pixelGrid';
import type { Transaction } from '@/features/transaction/api';
import { Stamp } from './Stamp';
import { computeStampGeometry } from './stampGeometry';
import { dayAriaLabel, isoDate, monthMatrix, WEEKDAY_LABELS } from './dateUtils';
import styles from './MonthCalendar.module.css';

function sumByType(list: Transaction[], type: Transaction['type']): number {
  return list.reduce((total, tx) => (tx.type === type ? total + tx.amount : total), 0);
}

export interface MonthCalendarProps {
  month: Date;
  byDate: Map<string, Transaction[]>;
  today: string;
  selectedDate: string;
  theme: ThemeId;
  narrow: boolean;
  /** 이달 지출 합계가 가장 큰 날. 지출이 전혀 없으면 null (기록 설계서 §5-4) */
  peakDate: string | null;
  onSelect: (iso: string) => void;
}

/**
 * 월간 우표 달력 (기록 설계서 §5). 일요일 시작, 기록 있는/없는 날을 실선·점선으로 가르고
 * 기록 없는 날에도 우표 자리를 예약한다. 칸 클릭은 화면 전환 없이 옆 일간 기록만 바꾼다.
 */
export function MonthCalendar({
  month,
  byDate,
  today,
  selectedDate,
  theme,
  narrow,
  peakDate,
  onSelect,
}: MonthCalendarProps) {
  const weeks = monthMatrix(month);

  // 달력 전체가 같은 테마·화면 폭을 쓴다. 우표 틀은 칸마다 같으므로 한 번만 계산해
  // 최대 42개 칸에 그대로 나눠 준다 (사진 첨부 전까지는 그림도 마스코트로 고정이다)
  const mascot = mascotOf(theme);
  const art = useMemo(() => buildPixelGrid(mascot.rows, mascot.tip, false, 'mascot'), [mascot]);
  const stampGeometry = useMemo(
    () => computeStampGeometry(art, { narrow, hasPhoto: false, inset: 2 }),
    [art, narrow],
  );

  return (
    <table className={styles.calendar}>
      <caption className="visually-hidden">
        {month.getFullYear()}년 {month.getMonth() + 1}월 기록 달력. 날짜를 선택하면 옆에 그날의 기록이
        나온다
      </caption>
      <thead>
        <tr>
          {WEEKDAY_LABELS.map((label) => (
            <th key={label} scope="col" className={styles.weekday}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week, weekIndex) => (
          <tr key={weekIndex}>
            {week.map((date, dayIndex) => {
              if (!date) return <td key={dayIndex} />;

              const iso = isoDate(date);
              const list = byDate.get(iso) ?? [];
              const empty = list.length === 0;
              const expense = sumByType(list, 'EXPENSE');
              const income = sumByType(list, 'INCOME');
              const isToday = iso === today;
              const isSelected = iso === selectedDate;
              const flagged = !empty && iso === peakDate;

              return (
                <td key={dayIndex}>
                  <button
                    type="button"
                    className={styles.day}
                    data-empty={empty}
                    data-today={isToday}
                    aria-pressed={isSelected}
                    aria-label={dayAriaLabel({ date, empty, expense, income, flagged, isToday })}
                    onClick={() => onSelect(iso)}
                  >
                    <span className={styles.date}>{String(date.getDate()).padStart(2, '0')}</span>
                    <Stamp geometry={stampGeometry} net={income - expense} empty={empty} />
                    {flagged && (
                      <span className={styles.flag} aria-hidden="true">
                        <SealMark />
                      </span>
                    )}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
