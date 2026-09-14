import { NavLink } from 'react-router-dom';
import { Home, ChartPie, Plus, Settings } from 'lucide-react';

// 내역은 2026-09-12 화면 구조 통합안에서 기록(R1)에 흡수돼 탭에서 뺐다.
// 하단 탭바 자체를 헤더 문서 탭으로 바꾸는 일은 별도 작업이다
const TABS = [
  { to: '/home', label: '홈', Icon: Home },
  { to: '/stats', label: '통계', Icon: ChartPie },
  { to: '/settings', label: '설정', Icon: Settings },
] as const;

// FAB가 들어갈 자리. 탭 수가 바뀌어도 가운데에 가깝게 유지된다
const FAB_INDEX = Math.ceil(TABS.length / 2);

export function BottomTabBar({ onRecordClick }: { onRecordClick: () => void }) {
  return (
    <nav aria-label="주요 메뉴" className="tabbar">
      {TABS.slice(0, FAB_INDEX).map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className="tabbar__item">
          <Icon size={20} aria-hidden />
          <span>{label}</span>
        </NavLink>
      ))}

      <button type="button" className="tabbar__fab" onClick={onRecordClick} aria-label="기록 추가">
        <Plus size={24} aria-hidden />
      </button>

      {TABS.slice(FAB_INDEX).map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className="tabbar__item">
          <Icon size={20} aria-hidden />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
