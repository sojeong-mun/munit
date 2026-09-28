import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { categoryApi, type Category } from '@/features/category/api';
import { statsApi } from '@/features/stats/api';
import { StatsPage } from './StatsPage';

vi.mock('@/features/category/api', () => ({ categoryApi: { list: vi.fn(async () => []) } }));
vi.mock('@/features/paymentMethod/api', () => ({ paymentMethodApi: { list: vi.fn(async () => []) } }));
vi.mock('@/features/stats/api', () => ({
  statsApi: { summary: vi.fn(), compare: vi.fn(), breakdown: vi.fn(), trend: vi.fn() },
}));
vi.mock('@/features/budget/api', () => ({
  budgetApi: { list: vi.fn(async () => ({ budgets: [], totalCount: 0, limit: 30 })), results: vi.fn() },
}));

const SUMMARY = {
  period: 'MONTH' as const,
  from: '2026-09-01T00:00:00Z',
  to: '2026-09-21T09:00:00Z',
  expense: 1355000,
  income: 2400000,
  net: 1045000,
  count: 81,
};

const COMPARE = {
  period: 'MONTH' as const,
  label: '지난달 같은 기간 대비',
  truncated: true,
  current: { startDate: '2026-09-01', endDateExclusive: '2026-10-01', from: '', to: '', expense: 1355000, income: 2400000 },
  basis: { startDate: '2026-08-01', endDateExclusive: '2026-09-01', from: '', to: '', expense: 1205000, income: 2400000 },
  expenseChangeRate: 0.124,
  incomeChangeRate: 0,
};

const BREAKDOWN = {
  groupBy: 'CATEGORY' as const,
  type: 'EXPENSE' as const,
  from: '2026-09-01T00:00:00Z',
  to: '2026-09-21T09:00:00Z',
  total: 1355000,
  items: [
    { id: 1, key: 'CATEGORY:1', label: '주거·통신', deleted: false, amount: 550000, count: 4, ratio: 0.406 },
    { id: 2, key: 'CATEGORY:2', label: '식비', deleted: false, amount: 412000, count: 37, ratio: 0.304 },
  ],
};

const TREND = {
  bucket: 'DAY' as const,
  from: '2026-09-01T00:00:00Z',
  to: '2026-09-03T00:00:00Z',
  points: [
    { bucketStart: '2026-09-01T00:00:00', expense: 12000, income: 0 },
    { bucketStart: '2026-09-02T00:00:00', expense: 0, income: 0 },
  ],
};

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('StatsPage', () => {
  beforeEach(() => {
    // 호출 횟수를 세는 테스트가 있어 매번 비운다. 구현은 남는다
    vi.clearAllMocks();
    vi.mocked(categoryApi.list).mockResolvedValue([]);
    vi.mocked(statsApi.summary).mockResolvedValue(SUMMARY);
    vi.mocked(statsApi.compare).mockResolvedValue(COMPARE);
    vi.mocked(statsApi.breakdown).mockResolvedValue(BREAKDOWN);
    vi.mocked(statsApi.trend).mockResolvedValue(TREND);
  });

  it('요약 보기가 지출·수입과 기간 대비 배지, 보조 문구를 낸다', async () => {
    renderPage();

    expect(await screen.findByText('기록된 지출')).toBeInTheDocument();
    expect(screen.getByText('12.4%')).toHaveAttribute('data-tone', 'neutral');
    expect(screen.getAllByText('지난달 같은 기간 대비')).toHaveLength(1);
  });

  // 유형 필터가 서버 집계에 걸려 다른 유형은 늘 0원이다. 고른 유형만 보여 준다(2026-09-23 결정)
  it('요약 카드는 고른 유형 한 줄만 낸다', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText('기록된 지출')).toBeInTheDocument();
    expect(screen.queryByText('기록된 수입')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '수입' }));

    expect(await screen.findByText('기록된 수입')).toBeInTheDocument();
    expect(screen.queryByText('기록된 지출')).not.toBeInTheDocument();
  });

  // 아직 오지 않은 기간은 집계가 0이라 "▼100%" 같은 배지만 남는다(2026-09-23 결정)
  it('진행 중인 기간에서는 다음 기간으로 넘어갈 수 없다', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('기록된 지출');
    const next = () => screen.getByRole('button', { name: '다음 기간' });
    const label = () => screen.getByText(/^\d{4}년 \d{1,2}월$/).textContent;
    expect(next()).toHaveAttribute('aria-disabled', 'true');
    const current = label();
    await user.click(next());
    expect(label()).toBe(current);

    await user.click(screen.getByRole('button', { name: '이전 기간' }));
    expect(next()).not.toHaveAttribute('aria-disabled');

    // 비활성으로 바뀌어도 disabled 가 아니라 포커스가 버튼에 남는다(키보드 사용자가 자리를 잃지 않는다)
    next().focus();
    await user.keyboard('{Enter}');
    expect(next()).toHaveAttribute('aria-disabled', 'true');
    expect(next()).toHaveFocus();
  });

  // 날짜를 지키며 달을 옮기면 9/1 에 8/31 에서 ▶ 를 눌렀을 때 아직 오지 않은 9/30 이 된다. 오늘로 맞춘다
  it('다음 기간으로 옮긴 날짜가 오늘을 넘으면 오늘로 맞춘다', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 8, 1, 12));
    try {
      const user = userEvent.setup();
      renderPage();
      await screen.findByText('기록된 지출');

      await user.click(screen.getByRole('button', { name: '일' }));
      await user.click(screen.getByRole('button', { name: '이전 기간' }));
      expect(screen.getByText('2026년 8월 31일 (월)')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: '월' }));
      await user.click(screen.getByRole('button', { name: '다음 기간' }));
      expect(screen.getByRole('button', { name: '다음 기간' })).toHaveAttribute('aria-disabled', 'true');

      await user.click(screen.getByRole('button', { name: '일' }));
      expect(screen.getByText('2026년 9월 1일 (화)')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  // 기준 기간 합계가 0 이면 서버가 증감률 키를 빼고 보낸다. 그때 배지를 그리지 않는 건 화면 몫이다
  it('증감률이 없으면 배지를 렌더하지 않는다', async () => {
    vi.mocked(statsApi.compare).mockResolvedValue({
      ...COMPARE,
      expenseChangeRate: undefined,
      incomeChangeRate: undefined,
    });
    renderPage();

    expect(await screen.findByText('기록된 지출')).toBeInTheDocument();
    expect(screen.queryByText('12.4%')).not.toBeInTheDocument();
  });

  it('항목 분석으로 바꾸면 막대와 타일이 나란히 서고 첫 항목이 선택돼 있다', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: '항목 분석' }));

    const bars = within(await screen.findByRole('list'));
    // 타일은 aria-hidden 이다(막대와 같은 조작의 시각 보조). 카드 제목으로 찾고 hidden 을 켠다
    const tiles = within(screen.getByText('비중 타일').parentElement!);
    expect(bars.getByRole('button', { name: /주거·통신/ })).toHaveAttribute('aria-pressed', 'true');
    expect(tiles.getByRole('button', { name: /주거·통신/, hidden: true })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('전체의 40.6% · 4건')).toBeInTheDocument();
  });

  it('막대를 고르면 수치 줄만 바뀐다 — 화면은 그대로다', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: '항목 분석' }));
    const bars = within(await screen.findByRole('list'));
    await user.click(bars.getByRole('button', { name: /식비/ }));

    expect(screen.getByText('전체의 30.4% · 37건')).toBeInTheDocument();
    expect(bars.getByRole('button', { name: /식비/ })).toHaveAttribute('aria-pressed', 'true');
  });

  // 두 표현은 전환하지 않고 나란히 선다. 어느 쪽에서 골라도 선택은 하나다
  it('타일에서 고른 항목이 막대와 수치 줄에도 반영된다', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: '항목 분석' }));
    // 타일은 aria-hidden 이다(막대와 같은 조작의 시각 보조). 카드 제목으로 찾고 hidden 을 켠다
    const tiles = within(screen.getByText('비중 타일').parentElement!);
    await user.click(tiles.getByRole('button', { name: /식비/, hidden: true }));

    const bars = within(screen.getByRole('list'));
    expect(bars.getByRole('button', { name: /식비/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('전체의 30.4% · 37건')).toBeInTheDocument();
  });

  it('분류 축을 바꾸면 그 축으로 다시 조회한다', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: '항목 분석' }));
    await user.click(screen.getByRole('button', { name: '결제수단' }));

    await waitFor(() =>
      expect(statsApi.breakdown).toHaveBeenCalledWith(expect.anything(), 'PAYMENT_METHOD'),
    );
  });

  it('기간 이동과 기간 단위가 같은 조건으로 네 집계에 실린다', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('기록된 지출');
    await user.click(screen.getByRole('button', { name: '주' }));

    await waitFor(() =>
      expect(statsApi.summary).toHaveBeenLastCalledWith(expect.objectContaining({ period: 'WEEK' })),
    );
    expect(statsApi.trend).toHaveBeenLastCalledWith(expect.objectContaining({ period: 'WEEK' }));
  });

  // 점선은 compare 로 못 그린다 — 합계만 주고 눈금이 없다
  it('누적 곡선의 점선을 위해 이전 기간 추이도 함께 불러온다', async () => {
    renderPage();

    await screen.findByText('기록된 지출');
    await waitFor(() => expect(statsApi.trend).toHaveBeenCalledTimes(2));

    const dates = vi.mocked(statsApi.trend).mock.calls.map(([query]) => query.date);
    expect(new Set(dates).size).toBe(2);
  });

  // 누적 곡선은 항목 분석 2열의 오른쪽 칸, 농도 스트립은 두 보기 공통으로 아래에 깔린다
  it('요약 보기에서는 누적 곡선이 스트립 카드 위에 붙는다', async () => {
    renderPage();

    await screen.findByText('기록된 지출');

    expect(screen.getByText('누적 지출')).toBeInTheDocument();
    expect(screen.getByText('날짜별 추이')).toBeInTheDocument();
    expect(screen.getByText(/지금까지/)).toBeInTheDocument();
  });

  // 항목 분석의 추이는 고른 분류와 연결되지 않아 같은 그림만 되풀이된다(§3, 2026-09-21 변경)
  it('항목 분석 보기에는 추이를 두지 않는다', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: '항목 분석' }));

    expect(await screen.findByText('비중 타일')).toBeInTheDocument();
    expect(screen.getByText('선택 항목')).toBeInTheDocument();
    expect(screen.queryByText('누적 지출')).not.toBeInTheDocument();
    expect(screen.queryByText('날짜별 추이')).not.toBeInTheDocument();
  });

  it('직접 지정 기간을 고르면 그 기간 지출로 비교한다', async () => {
    const user = userEvent.setup();
    vi.mocked(statsApi.summary).mockImplementation(async (query) =>
      query.from ? { ...SUMMARY, expense: 1000000 } : SUMMARY,
    );
    renderPage();

    await user.click(await screen.findByRole('button', { name: '직접 지정' }));
    await user.type(screen.getByLabelText('비교 시작'), '2026-07-01');
    await user.type(screen.getByLabelText('비교 끝'), '2026-07-31');

    await waitFor(() =>
      expect(statsApi.summary).toHaveBeenCalledWith(
        expect.objectContaining({ from: expect.any(String), to: expect.any(String) }),
      ),
    );
    expect(await screen.findByText('2026-07-01 ~ 2026-07-31 대비')).toBeInTheDocument();
    // 이번 기간 1,355,000 − 기준 1,000,000
    expect(screen.getByText(/355,000원.*더 썼어요/)).toBeInTheDocument();
  });

  // A1 유형에는 '전체'가 없다. 다른 유형 칩을 들고 있으면 모든 집계가 0 이 된다
  it('카테고리 칩은 현재 유형만 보이고, 유형을 바꾸면 다른 유형 선택을 비운다', async () => {
    const category = (id: number, type: Category['type'], name: string): Category => ({
      id, type, name, icon: null, color: null, sortOrder: id, isDefault: true, deleted: false,
    });
    vi.mocked(categoryApi.list).mockResolvedValue([
      category(1, 'EXPENSE', '식비'),
      category(2, 'INCOME', '월급'),
    ]);
    const user = userEvent.setup();
    renderPage();

    const chips = () => within(screen.getByRole('group', { name: '카테고리 필터' }));
    await user.click(await screen.findByRole('button', { name: '식비' }));
    expect(chips().queryByRole('button', { name: '월급' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '수입' }));

    expect(chips().getByRole('button', { name: '월급' })).toHaveAttribute('aria-pressed', 'false');
    expect(chips().queryByRole('button', { name: '식비' })).not.toBeInTheDocument();
    await waitFor(() =>
      expect(statsApi.summary).toHaveBeenLastCalledWith(
        expect.objectContaining({ type: 'INCOME', categoryId: undefined }),
      ),
    );
  });

  // 실패를 따로 알리지 않으면 배지가 조용히 사라져 "변화 없음"으로 읽힌다
  it('직전 기간 비교를 못 불러오면 재시도를 띄운다', async () => {
    vi.mocked(statsApi.compare).mockRejectedValue(new Error('boom'));
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText('비교 기준을 불러오지 못했어요')).toBeInTheDocument();

    vi.mocked(statsApi.compare).mockResolvedValue(COMPARE);
    await user.click(screen.getByRole('button', { name: '다시 시도' }));

    expect(await screen.findByText('12.4%')).toBeInTheDocument();
  });

  it('직접 지정 기간을 못 불러오면 "기간을 고르라"가 아니라 재시도를 띄운다', async () => {
    vi.mocked(statsApi.summary).mockImplementation(async (query) => {
      if (query.from) throw new Error('boom');
      return SUMMARY;
    });
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: '직접 지정' }));
    await user.type(screen.getByLabelText('비교 시작'), '2026-07-01');
    await user.type(screen.getByLabelText('비교 끝'), '2026-07-31');

    expect(await screen.findByText('비교 기간을 불러오지 못했어요')).toBeInTheDocument();
    expect(screen.queryByText('비교할 기간을 고르면 지출 차이를 계산해요')).not.toBeInTheDocument();
  });

  // 처음 가는 기간은 스켈레톤을 거치며 스트립이 새로 마운트돼 선택이 저절로 풀린다.
  // 이미 캐시된 기간 사이를 오가면 스트립이 그대로 남아, 선택(인덱스)이 새 기간의
  // 같은 번째 날을 고른 적 없이 가리킨다
  it('캐시된 기간으로 옮겨도 스트립 칸 선택이 풀린다', async () => {
    const user = userEvent.setup();
    renderPage();

    const cell = () => screen.findByRole('button', { name: '9/1 12,000원' });
    await cell();
    await user.click(screen.getByRole('button', { name: '이전 기간' }));
    await cell();
    await user.click(screen.getByRole('button', { name: '다음 기간' }));
    await user.click(await cell());
    expect(screen.getByRole('status')).toHaveTextContent('−12,000원');

    await user.click(screen.getByRole('button', { name: '이전 기간' }));

    expect(await screen.findByRole('status')).toHaveTextContent('칸을 누르면 그 눈금의 기록이 여기 나와요');
  });

  // 서버가 집계 끝을 현재 시각으로 자른다. 진행 중이면 미래 날짜 기록이 빠진다는 걸 알린다(§11 #7)
  it('진행 중인 기간에만 미래 날짜 기록이 빠진다는 문구를 단다', async () => {
    const user = userEvent.setup();
    renderPage();

    const notice = /진행 중인 기간이에요/;
    expect(await screen.findByText(notice)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '이전 기간' }));

    await screen.findByText('기록된 지출');
    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });

  // 같은 조건을 기록 화면에 넘긴다. [주] 는 R1 주간, [월]·[일] 은 R1 월간
  it('"같은 조건의 기록 보기"가 기간·유형을 기록 화면 주소에 싣는다', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('기록된 지출');
    const link = () => screen.getByRole('link', { name: /같은 조건의 기록 보기/ });
    expect(link().getAttribute('href')).toMatch(/^\/\?view=month&date=\d{4}-\d{2}-\d{2}&type=EXPENSE$/);

    await user.click(screen.getByRole('button', { name: '주' }));
    await user.click(screen.getByRole('button', { name: '수입' }));

    expect(link().getAttribute('href')).toMatch(/^\/\?view=week&date=\d{4}-\d{2}-\d{2}&type=INCOME$/);
  });

  // 설계서 §9 — 결과 0건이면 넘어가 봐야 빈 기록 화면이라 링크를 끈다
  it('결과가 0건이면 "같은 조건의 기록 보기"를 비활성으로 둔다', async () => {
    vi.mocked(statsApi.summary).mockResolvedValue({ ...SUMMARY, expense: 0, income: 0, net: 0, count: 0 });
    renderPage();

    // role 없는 span 의 aria-disabled 는 보조기기가 무시한다. 링크 역할에 비활성과 이유를 싣는다
    const link = await screen.findByRole('link', { name: /같은 조건의 기록 보기.*기록이 없어요/ });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).not.toHaveAttribute('href');
  });

  it('요약을 못 불러오면 그 영역만 재시도를 띄운다', async () => {
    vi.mocked(statsApi.summary).mockRejectedValue(new Error('boom'));
    renderPage();

    expect(await screen.findByText('요약을 불러오지 못했어요')).toBeInTheDocument();
    expect(screen.getByText('날짜별 추이')).toBeInTheDocument();
  });

  it('항목 분석에 결과가 없으면 빈 상태를 낸다', async () => {
    vi.mocked(statsApi.breakdown).mockResolvedValue({ ...BREAKDOWN, total: 0, items: [] });
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: '항목 분석' }));

    expect(await screen.findByText('이 조건에 맞는 기록이 없어요')).toBeInTheDocument();
  });

  it('예산 보기는 유형·카테고리 필터를 숨기고, 돌아오면 필터가 다시 보인다', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: '예산' }));
    expect(await screen.findByText('이 단위의 예산이 없어요')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: '거래 유형' })).not.toBeInTheDocument();
    expect(screen.queryByText('같은 조건의 기록 보기')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '요약' }));
    expect(await screen.findByRole('group', { name: '거래 유형' })).toBeInTheDocument();
  });
});
