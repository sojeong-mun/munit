import styles from './WeekViewPlaceholder.module.css';

/**
 * 주간 보기 (기록 설계서 §6) — 이번 착수분 범위 밖. 전환 버튼은 두되 실제 목록 대신
 * 안내만 낸다. 월간 보기·선택일·옆 일간 기록은 그대로 유지된다.
 */
export function WeekViewPlaceholder() {
  return (
    <div className={styles.root} role="status">
      <p className={styles.title}>주간 보기는 곧 지원돼요</p>
      <p className={styles.desc}>지금은 월간 우표 달력에서 날짜를 골라 옆의 일간 기록을 확인해주세요.</p>
    </div>
  );
}
