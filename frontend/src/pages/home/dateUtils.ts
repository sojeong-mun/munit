const WEEKDAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
/** 일요일 시작(§5-7 확정). 요일 줄 헤더가 그대로 쓴다 */
export const WEEKDAY_LABELS: readonly string[] = WEEKDAY_KO;
const won = new Intl.NumberFormat('ko-KR');

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** 로컬 날짜를 `YYYY-MM-DD` 키로 만든다. 거래 그루핑·달력 칸 식별에 쓴다 */
export function isoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** `YYYY-MM-DD` 를 그 날 00:00(로컬)의 Date 로 되돌린다 */
export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * "이날 기록 추가"의 초기 시각 — 날짜는 선택일, 시각은 지금. 자정으로 고정하면
 * F1 이 열릴 때마다 시각을 다시 고쳐야 해서 번거롭다.
 */
export function combineDateWithNow(iso: string): Date {
  const date = parseIsoDate(iso);
  const now = new Date();
  date.setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());
  return date;
}

/** "9월 12일 (토)" — 영수증·일간 기록 머리글이 쓰는 표기 */
export function dayLabel(iso: string): string {
  const d = parseIsoDate(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAY_KO[d.getDay()]})`;
}

/** "9월 12일 (토) 19:20" — 영수증 펼침의 "거래 날짜" 값. occurredAt 은 ISO 순간이다 */
export function dateTimeLabel(occurredAtIso: string): string {
  const d = new Date(occurredAtIso);
  return `${dayLabel(isoDate(d))} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** "2026.09" — 기간 이동 라벨 */
export function monthLabel(date: Date): string {
  return `${date.getFullYear()}.${pad2(date.getMonth() + 1)}`;
}

/** "[ LAB 2609 ]" 의 번호. 연도 끝 두 자리 + 월 두 자리 */
export function labCode(date: Date): string {
  return `${String(date.getFullYear()).slice(2)}${pad2(date.getMonth() + 1)}`;
}

export function formatWon(n: number): string {
  return won.format(n);
}

/**
 * 좁은 화면에서 두 줄로 접힐 때 자릿수 한가운데서 끊기면 금액으로 읽히지 않는다.
 * 콤마 뒤에만 줄바꿈 기회(`<wbr>`)를 두도록 세그먼트로 쪼갠다 (기록 설계서 §5-3).
 * 반환값은 화면에 그대로 이어 붙일 문자열 조각들 — 조각 사이에 `<wbr/>` 을 끼워 렌더한다.
 */
export function splitAtCommaForWrap(text: string): string[] {
  return text.split(',').map((part, index) => (index === 0 ? part : `,${part}`));
}

/** 그날의 순액(수입 − 지출) 부호 붙은 문자열. `splitAtCommaForWrap` 으로 이어 쓴다 */
export function netAmountText(net: number): string {
  const sign = net > 0 ? '+' : net < 0 ? '−' : '';
  return `${sign}${formatWon(Math.abs(net))}`;
}

export type NetType = 'expense' | 'income' | 'neutral';

export function netTypeOf(net: number): NetType {
  if (net > 0) return 'income';
  if (net < 0) return 'expense';
  return 'neutral';
}

/** 이 달의 1일 00:00(로컬) */
export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/** 다음 달 1일 00:00(로컬). from~to 반개구간의 to 로 그대로 쓴다 */
export function startOfNextMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 1);
}

export function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

/**
 * 그 날이 든 주의 일요일 00:00(로컬). 주는 일요일 시작이다(§5-7) — 달력 한 줄과 주간 보기의 한 주,
 * 분석(A1)의 [주] 가 모두 같은 경계를 쓴다
 */
export function startOfWeek(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay());
}

export function addDays(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

/** "09.20–09.26" — 주간 보기의 기간 이동 라벨. 월 라벨("2026.09")과 같은 표기 결을 쓴다 */
export function weekLabel(weekStart: Date): string {
  const end = addDays(weekStart, 6);
  const md = (d: Date) => `${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
  return `${md(weekStart)}–${md(end)}`;
}

/** 달력 칸의 `aria-label` — 날짜·합계·지출/수입·최다 지출일·오늘 여부를 문장으로 담는다 (§12) */
export function dayAriaLabel(params: {
  date: Date;
  empty: boolean;
  expense: number;
  income: number;
  flagged: boolean;
  isToday: boolean;
}): string {
  const { date, empty, expense, income, flagged, isToday } = params;
  const net = income - expense;
  let text = `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
  text += empty
    ? ', 기록 없음'
    : `, 합계 ${net > 0 ? '플러스 ' : net < 0 ? '마이너스 ' : ''}${formatWon(Math.abs(net))}원` +
      ` (지출 ${formatWon(expense)}원${income ? `, 수입 ${formatWon(income)}원` : ''})`;
  if (flagged) text += ', 이달 최다 지출일';
  if (isToday) text += ', 오늘';
  return text;
}

/**
 * 월간 우표 달력의 주 단위 그리드. 일요일 시작(§5-7 확정), 6×7 칸까지 채우고
 * 이달에 속하지 않는 칸은 `null` 이다.
 */
export function monthMatrix(date: Date): (Date | null)[][] {
  const first = startOfMonth(date);
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const lead = first.getDay();

  const cells: (Date | null)[] = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(date.getFullYear(), date.getMonth(), d));
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
