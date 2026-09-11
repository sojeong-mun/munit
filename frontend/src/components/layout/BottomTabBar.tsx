import { NavLink } from 'react-router-dom';
import { Home, List, ChartPie, Plus, Settings } from 'lucide-react';

// 태블릿·데스크톱에서도 하단 탭을 유지한다(홈 설계서 확정 사항)
const TABS = [
  { to: '/home', label: '홈', Icon: Home },
  { to: '/transactions', label: '내역', Icon: List },
  { to: '/stats', label: '통계', Icon: ChartPie },
  { to: '/settings', label: '설정', Icon: Settings },
] as const;

export function BottomTabBar({ onRecordClick }: { onRecordClick: () => void }) {
  return (
    <nav aria-label="주요 메뉴" className="tabbar">
      {TABS.slice(0, 2).map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className="tabbar__item">
          <Icon size={20} aria-hidden />
          <span>{label}</span>
        </NavLink>
      ))}

      <button type="button" className="tabbar__fab" onClick={onRecordClick} aria-label="기록 추가">
        <Plus size={24} aria-hidden />
      </button>

      {TABS.slice(2).map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className="tabbar__item">
          <Icon size={20} aria-hidden />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
