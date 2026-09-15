import styles from './CalendarSkeleton.module.css';

/** 달력 로딩 — 스켈레톤 칸 (기록 설계서 §9). 5주×7일 격자 모양을 흉내낸다 */
export function CalendarSkeleton() {
  return (
    <div className={styles.grid} role="status">
      <span className="visually-hidden">달력을 불러오는 중</span>
      {Array.from({ length: 35 }, (_, index) => (
        <span key={index} aria-hidden="true" className={styles.cell} />
      ))}
    </div>
  );
}
