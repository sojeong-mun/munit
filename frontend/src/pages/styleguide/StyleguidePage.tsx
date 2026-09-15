import { useEffect, useState } from 'react';
import { ThemePicker } from '@/components/settings/ThemePicker';
import { useThemeStore } from '@/stores/themeStore';
import { ActionsSection } from './sections/ActionsSection';
import { AmountsSection } from './sections/AmountsSection';
import { CompositesSection } from './sections/CompositesSection';
import { FormsSection } from './sections/FormsSection';
import { OverlaysSection } from './sections/OverlaysSection';
import { StatesSection } from './sections/StatesSection';
import { TokensSection } from './sections/TokensSection';
import styles from './StyleguidePage.module.css';

const SECTIONS = [
  { id: 'tokens', label: '토큰' },
  { id: 'actions', label: '액션' },
  { id: 'amounts', label: '금액' },
  { id: 'forms', label: '폼' },
  { id: 'composites', label: '조합' },
  { id: 'overlays', label: '오버레이' },
  { id: 'states', label: '상태' },
] as const;

const CHECKS = [
  'Tab 으로만 모든 컨트롤에 닿는지, 포커스 링이 배경과 구분되는지',
  '브라우저 확대 200% 에서 글자가 잘리거나 겹치지 않는지',
  '컨트롤 높이가 44px(필터 줄 dense 는 40px)로 유지되는지',
  '테마 5개를 차례로 바꿔 대비가 무너지는 자리가 없는지',
  'OS 의 동작 줄이기(prefers-reduced-motion)를 켜면 셔머가 멈추는지',
] as const;

/** ResponsiveSheet 가 시트/모달을 가르는 기준값. 검증 중 폭을 눈으로 확인하려고 표시한다 */
const SHEET_BREAKPOINT = 600;

function useViewportWidth() {
  const [width, setWidth] = useState(() => window.innerWidth);

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return width;
}

/**
 * 디자인 시스템 쇼케이스 (계획 ⑤).
 *
 * <p>인증 밖 라우트다 — 로컬에 PostgreSQL 이 없어도 실제 브라우저에서 5개 테마·키보드·확대·
 * 터치 치수를 확인할 수 있어야 하기 때문이다. 개발 빌드에서만 라우트가 등록된다.
 */
export function StyleguidePage() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const width = useViewportWidth();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.badge}>개발 전용 · 운영 빌드에는 포함되지 않음</p>
        <h1 className={styles.title}>무니트 디자인 시스템</h1>
        <p className={styles.lede}>
          <code>@/components/ui</code> 가 내보내는 25종을 상태별로 늘어놓는다. 화면에 연결하기 전에 계약을 눈으로
          확인하고, 테마를 바꿔 가며 대비가 무너지는 자리를 찾는 용도다.
        </p>
      </header>

      <section className={styles.panel} aria-labelledby="sg-theme-title">
        <h2 id="sg-theme-title" className={styles.panelTitle}>
          테마 전환
        </h2>
        <ThemePicker label="테마 선택" value={theme} onChange={setTheme} />
      </section>

      <section className={styles.panel} aria-labelledby="sg-check-title">
        <h2 id="sg-check-title" className={styles.panelTitle}>
          실브라우저 확인 항목
        </h2>
        <ul className={styles.checks}>
          {CHECKS.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p className={styles.viewport}>
          현재 뷰포트 <b>{width}px</b> — ResponsiveSheet 는 {SHEET_BREAKPOINT - 1}px 이하에서 시트,{' '}
          {SHEET_BREAKPOINT}px 이상에서 모달이다{' '}
          <b>({width >= SHEET_BREAKPOINT ? '지금은 모달' : '지금은 시트'})</b>.
        </p>
      </section>

      <nav className={styles.toc} aria-label="목차">
        <ul className={styles.tocList}>
          {SECTIONS.map(({ id, label }) => (
            <li key={id}>
              <a className={styles.tocLink} href={`#${id}`}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <main className={styles.sections}>
        <TokensSection />
        <ActionsSection />
        <AmountsSection />
        <FormsSection />
        <CompositesSection />
        <OverlaysSection />
        <StatesSection />
      </main>
    </div>
  );
}
