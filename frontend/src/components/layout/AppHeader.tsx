import { NavLink, useNavigate } from 'react-router-dom';
import { Settings } from 'lucide-react';
import { MunitWordmark } from '@/components/brand/MunitWordmark';
import { ThemeMascot } from '@/components/brand/ThemeMascot';
import { MASCOTS, themeModeOf } from '@/components/brand/mascots';
import { IconButton, cx } from '@/components/ui';
import { useThemeStore } from '@/stores/themeStore';
import styles from './AppHeader.module.css';

/**
 * 주 메뉴는 Phase 1 에서 3개다. Phase 2 에 '소비 실험'이 붙어 4개가 된다.
 * 기록 추가는 탭이 아니라 전 화면대의 FAB 가 맡는 공통 행동이라 여기에 없다.
 */
const MENU = [
  { to: '/home', label: '기록' },
  { to: '/stats', label: '분석' },
  { to: '/settings', label: '설정' },
] as const;

/**
 * 전 화면 공통 헤더 (기록 설계서 §3).
 * 주 메뉴를 헤더 아래 문서 탭으로 둔다 — 하단 탭바도 사이드 내비도 쓰지 않는다.
 */
export function AppHeader() {
  const theme = useThemeStore((s) => s.theme);
  const navigate = useNavigate();
  const mode = themeModeOf(theme);
  const mascot = MASCOTS[mode.mascot];

  return (
    <header className={styles.header}>
      <div className={styles.row}>
        <div className={styles.brand}>
          <MunitWordmark className={styles.wordmark} />
          <p className={styles.caption}>
            <b>머닛</b>
            <span>내 소비 연구소</span>
          </p>
        </div>

        <div className={styles.actions}>
          {/* 설정에서 고른 테마가 헤더에 그대로 걸려 있다는 것이 읽히도록
              Theme Lab 카드와 같은 모양을 쓴다. 누르면 그 Theme Lab 으로 간다 */}
          <button
            type="button"
            className={styles.themeButton}
            onClick={() => navigate('/settings')}
            aria-label={`현재 테마 ${mode.label}. 눌러서 테마 바꾸기`}
          >
            <ThemeMascot theme={theme} scale={2} aria-hidden />
            <span className={styles.themeText}>
              <span className={styles.themeName}>{mode.label}</span>
              <span className={styles.mascotName}>{mascot.name}</span>
            </span>
          </button>

          {/* 기본 ghost 가 아니라 outline 을 쓴다. 아이콘 버튼만 옅은 선을 쓰면
              같은 줄의 테마 버튼 옆에서 혼자 떠 보인다 (기록 설계서 §3·§8) */}
          <IconButton label="설정" variant="outline" onClick={() => navigate('/settings')}>
            <Settings size={20} aria-hidden />
          </IconButton>
        </div>
      </div>

      {/* 문서 탭. 선택 탭은 밑변을 본문 색으로 덮어 본문과 이어져 보인다.
          가로 스크롤을 두지 않는다 — overflow-x 를 걸면 overflow-y 도 auto 가 되어
          밑변 덮개가 부모 밖으로 나가는 만큼 세로 스크롤이 생긴다 */}
      <nav aria-label="주 메뉴" className={styles.nav}>
        {MENU.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => cx(styles.tab, isActive && styles.tabActive)}
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
