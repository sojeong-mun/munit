import { useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Tabs } from '@/components/ui';
import { CategoriesPanel } from './CategoriesPanel';
import { PaymentMethodsPanel } from './PaymentMethodsPanel';
import { RecurringPanel } from './RecurringPanel';
import styles from './ManagePage.module.css';

const VIEWS = [
  { value: 'categories', label: '카테고리' },
  { value: 'payment-methods', label: '결제수단' },
  { value: 'recurring', label: '고정 거래' },
] as const;

type View = (typeof VIEWS)[number]['value'];

const DEFAULT_VIEW: View = 'categories';

function isView(value: string | null): value is View {
  return VIEWS.some((v) => v.value === value);
}

/**
 * M1 기록 관리 (설계서 `spec-munit-기록관리-20260914.md`).
 *
 * <p>세 대상이 한 화면의 보기 전환이라 경로도 하나다. 보기를 경로로 나누면
 * 보기 전환과 라우트 전환이 같은 조작에 겹쳐 뒤로 가기가 "직전 보기"인지
 * "직전 화면"인지 갈린다. 대신 `?view=` 에 남겨 새로고침·링크 공유에서
 * 보던 대상이 유지되게 한다.
 */
export function ManagePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const param = searchParams.get('view');
  const view = isView(param) ? param : DEFAULT_VIEW;

  function changeView(next: View) {
    // 잘못된 값으로 들어와도 히스토리를 더럽히지 않도록 첫 정정은 replace 다
    setSearchParams({ view: next }, { replace: !isView(param) });
  }

  return (
    <div className={styles.page}>
      {/* 주 메뉴 탭이 없는 화면이라 제목을 둔다. 다른 화면과 다른 점이다 */}
      <div className={styles.head}>
        <Link to="/settings" className={styles.back}>
          <ArrowLeft size={18} aria-hidden />
          설정
        </Link>
        <h1 className={styles.title}>기록 관리</h1>
        <p className={styles.description}>자주 쓰는 분류와 결제수단, 반복되는 기록을 한곳에서 정리해요.</p>
      </div>

      {/* 관리 대상 전환만 tablist 다 — 목록의 열·액션·API 가 통째로 바뀐다.
          각 패널 안의 지출/수입 전환은 같은 목록의 조회 조건이라 SegmentedControl 이다 */}
      <Tabs label="관리 대상" items={VIEWS} value={view} onValueChange={changeView}>
        {view === 'categories' && <CategoriesPanel />}
        {view === 'payment-methods' && <PaymentMethodsPanel />}
        {view === 'recurring' && <RecurringPanel />}
      </Tabs>
    </div>
  );
}
