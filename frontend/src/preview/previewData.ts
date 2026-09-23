import { authApi } from '@/features/auth/api';
import { attachmentApi } from '@/features/attachment/api';
import { categoryApi, type Category } from '@/features/category/api';
import { paymentMethodApi, type PaymentMethod } from '@/features/paymentMethod/api';
import { recurringApi } from '@/features/recurring/api';
import { transactionApi, type Transaction, type TransactionSearch } from '@/features/transaction/api';
import { statsApi, type StatsQuery, type StatsSummary } from '@/features/stats/api';
import { ApiError } from '@/lib/apiClient';
import { addDays, isoDate, parseIsoDate, startOfWeek } from '@/pages/home/dateUtils';
import { shiftAnchor } from '@/pages/stats/statsPeriod';

const categories: Category[] = [
  ['식비', 'expense-food'], ['카페·간식', 'expense-food'], ['교통', 'expense-transport'],
  ['쇼핑', 'expense-fashion'], ['문화·여가', 'expense-movie'], ['생활', 'expense-household'],
  ['급여', 'income-salary'],
].map(([name, icon], i) => ({
  id: i + 1, name, icon, type: i === 6 ? 'INCOME' : 'EXPENSE',
  color: null, sortOrder: i, isDefault: true, deleted: false,
}));
const methods: PaymentMethod[] = [
  { id: 1, name: '체크카드', type: 'CARD', sortOrder: 0, isDefault: true, deleted: false },
  { id: 2, name: '생활비 통장', type: 'ACCOUNT', sortOrder: 1, isDefault: false, deleted: false },
  { id: 3, name: '현금', type: 'CASH', sortOrder: 2, isDefault: false, deleted: false },
];

const today = new Date();
const transactions: Transaction[] = [];
for (let monthOffset = -1; monthOffset <= 0; monthOffset++) {
  const limit = monthOffset === 0 ? today.getDate() : new Date(today.getFullYear(), today.getMonth(), 0).getDate();
  for (let day = 1; day <= limit; day++) {
    if (day % 5 === 0 && day !== today.getDate()) continue;
    for (let slot = 0; slot < (day % 3 === 0 ? 2 : 1); slot++) {
      const index = slot === 1 ? 1 : day % 6;
      transactions.push({
        id: transactions.length + 1, type: 'EXPENSE', category: categories[index],
        amount: [12000, 4800, 3000, 45000, 18000, 24000][index] + (day % 4) * 1000,
        paymentMethod: methods[day % 3],
        occurredAt: new Date(today.getFullYear(), today.getMonth() + monthOffset, day, 12 + slot).toISOString(),
        memo: ['점심 식사', '오후의 커피 한 잔', '출퇴근 교통비', '필요했던 물건', '주말 영화', '생활용품'][index],
        recurring: false, attachments: [],
      });
    }
  }
  if (limit >= 1) transactions.push({
    id: transactions.length + 1, type: 'INCOME', category: categories[6], amount: 2800000,
    paymentMethod: methods[1], occurredAt: new Date(today.getFullYear(), today.getMonth() + monthOffset, 1, 9).toISOString(),
    memo: '이번 달 급여', recurring: true, attachments: [],
  });
}

function select(search: TransactionSearch) {
  return transactions.filter((tx) =>
    (!search.from || tx.occurredAt >= search.from) &&
    (!search.to || tx.occurredAt < search.to) &&
    (!search.type || tx.type === search.type) &&
    (!search.categoryId?.length || search.categoryId.includes(tx.category!.id)) &&
    (!search.paymentMethodId?.length || search.paymentMethodId.includes(tx.paymentMethod!.id)),
  );
}

function bounds(query: StatsQuery) {
  if (query.from && query.to) return { from: query.from, to: query.to };
  const anchor = parseIsoDate(query.date ?? isoDate(today));
  const period = query.period ?? 'MONTH';
  const start = period === 'MONTH' ? new Date(anchor.getFullYear(), anchor.getMonth(), 1)
    : period === 'WEEK' ? startOfWeek(anchor) : anchor;
  const end = period === 'MONTH' ? new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1)
    : addDays(start, period === 'WEEK' ? 7 : 1);
  return { from: start.toISOString(), to: end.toISOString() };
}

function summarize(query: StatsQuery): StatsSummary {
  const range = bounds(query);
  const items = select({ ...query, ...range });
  const expense = items.filter((tx) => tx.type === 'EXPENSE').reduce((sum, tx) => sum + tx.amount, 0);
  const income = items.filter((tx) => tx.type === 'INCOME').reduce((sum, tx) => sum + tx.amount, 0);
  return { ...range, period: query.period ?? 'MONTH', expense, income, net: income - expense, count: items.length };
}

async function readOnly(): Promise<never> {
  throw new ApiError(400, 'PREVIEW_ONLY', '화면 미리보기에서는 저장하거나 삭제하지 않아요.');
}

export function installPreviewData() {
  // 별도 HTML의 메모리에서만 대체한다. 실제 앱의 세션·데이터·API 설정은 건드리지 않는다.
  Object.assign(authApi, {
    me: async () => ({ id: 1, email: 'researcher@example.com', mascotName: '쪼꼬미' }),
    login: readOnly, signup: readOnly, updateMascotName: readOnly, logout: async () => undefined,
  });
  Object.assign(categoryApi, {
    list: async (type?: string) => categories.filter((item) => !type || item.type === type),
    create: readOnly, update: readOnly, remove: readOnly, reorder: readOnly,
  });
  Object.assign(paymentMethodApi, { list: async () => methods, create: readOnly, update: readOnly, remove: readOnly });
  Object.assign(transactionApi, {
    search: async (query: TransactionSearch = {}) => ({ items: select(query) }),
    findOne: async (id: number) => transactions.find((tx) => tx.id === id),
    create: readOnly, update: readOnly, remove: readOnly,
  });
  Object.assign(recurringApi, {
    list: async (query: { type?: string } = {}) => query.type === 'INCOME' ? [] : [{
      id: 1, type: 'EXPENSE', amount: 14900, category: categories[4], paymentMethod: methods[0],
      memo: '음악 구독', frequency: 'MONTHLY', repeatDay: 1, startDate: isoDate(new Date(today.getFullYear(), today.getMonth(), 1)),
      active: true, status: 'ACTIVE', nextOccurrenceDate: isoDate(new Date(today.getFullYear(), today.getMonth() + 1, 1)),
    }],
    create: readOnly, update: readOnly, changeActive: readOnly, remove: readOnly,
  });
  Object.assign(attachmentApi, { presign: readOnly, upload: readOnly, confirm: readOnly, remove: readOnly });
  statsApi.summary = async (query) => summarize(query);
  statsApi.compare = async (query) => {
    const current = summarize(query);
    const basis = summarize({ ...query, date: shiftAnchor(query.date ?? isoDate(today), query.period ?? 'MONTH', -1) });
    const side = (value: StatsSummary) => ({
      ...value, startDate: isoDate(new Date(value.from)), endDateExclusive: isoDate(new Date(value.to)),
    });
    return {
      period: query.period ?? 'MONTH', label: '직전 기간 대비', truncated: false,
      current: side(current), basis: side(basis),
      expenseChangeRate: basis.expense ? (current.expense - basis.expense) / basis.expense : undefined,
      incomeChangeRate: basis.income ? (current.income - basis.income) / basis.income : undefined,
    };
  };
  statsApi.breakdown = async (query, groupBy) => {
    const range = bounds(query);
    const items = select({ ...query, ...range });
    const total = items.reduce((sum, tx) => sum + tx.amount, 0);
    const grouped = new Map<string, { id?: number; key: string; label: string; deleted: boolean; amount: number; count: number; ratio: number }>();
    for (const tx of items) {
      const id = groupBy === 'CATEGORY' ? tx.category!.id : groupBy === 'PAYMENT_METHOD' ? tx.paymentMethod!.id : undefined;
      const key = groupBy === 'RECURRING' ? (tx.recurring ? 'RECURRING' : 'VARIABLE') : String(id);
      const label = groupBy === 'CATEGORY' ? tx.category!.name : groupBy === 'PAYMENT_METHOD' ? tx.paymentMethod!.name : tx.recurring ? '고정 거래' : '변동 거래';
      const item = grouped.get(key) ?? { id, key, label, deleted: false, amount: 0, count: 0, ratio: 0 };
      item.amount += tx.amount; item.count += 1; item.ratio = total ? item.amount / total : 0;
      grouped.set(key, item);
    }
    return { ...range, groupBy, type: query.type ?? 'EXPENSE', total, items: [...grouped.values()].sort((a, b) => b.amount - a.amount) };
  };
  statsApi.trend = async (query) => {
    const range = bounds(query);
    const bucket = query.period === 'DAY' ? 'HOUR' : 'DAY';
    const items = select({ ...query, ...range });
    const points = [];
    const cursor = new Date(range.from);
    while (cursor < new Date(range.to)) {
      const next = new Date(cursor);
      if (bucket === 'HOUR') next.setHours(next.getHours() + 1); else next.setDate(next.getDate() + 1);
      const rows = items.filter((tx) => new Date(tx.occurredAt) >= cursor && new Date(tx.occurredAt) < next);
      points.push({
        bucketStart: `${isoDate(cursor)}T${String(cursor.getHours()).padStart(2, '0')}:00:00`,
        expense: rows.filter((tx) => tx.type === 'EXPENSE').reduce((sum, tx) => sum + tx.amount, 0),
        income: rows.filter((tx) => tx.type === 'INCOME').reduce((sum, tx) => sum + tx.amount, 0),
      });
      cursor.setTime(next.getTime());
    }
    return { ...range, bucket, points };
  };
}
