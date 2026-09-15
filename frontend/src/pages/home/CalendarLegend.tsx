import { SealMark } from '@/components/brand/SealMark';
import styles from './CalendarLegend.module.css';

export interface CalendarLegendProps {
  /** 이달 최다 지출일. 지출이 전혀 없으면 null */
  peakDate: Date | null;
}

/** 달력 아래 범례 (기록 설계서 §5-1). 항목 사이 세로선은 앞 항목 뒤에 붙인다 */
export function CalendarLegend({ peakDate }: CalendarLegendProps) {
  return (
    <div className={styles.legend}>
      <span>우표 = 그날의 기록. 사진이 있으면 사진, 없으면 마스코트</span>
      <span>우표 아래 숫자 = 그날 합계(수입 − 지출)</span>
      <span>점선 칸 = 기록 없음</span>
      <span>
        <SealMark /> 실링왁스 = 이달 최다 지출일
        {peakDate ? ` (${peakDate.getMonth() + 1}월 ${peakDate.getDate()}일)` : ''}
      </span>
    </div>
  );
}
