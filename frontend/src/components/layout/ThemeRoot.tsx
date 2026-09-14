import { useEffect, type ReactNode } from 'react';
import { useThemeStore } from '@/stores/themeStore';

/**
 * 고른 테마를 문서 루트에 반영한다.
 *
 * <p>라우터 <b>바깥</b>에 둔다. 이 효과가 `AppLayout` 안에 있으면 인증된 화면에만 걸려
 * 로그인 화면은 세션 중에 테마가 바뀌어도 따라가지 못한다.
 *
 * <p>첫 페인트 전 적용은 `index.html` 인라인 스크립트가 맡는다(React 에서 적용하면
 * 배경색이 한 프레임 깜빡인다). 여기서는 그 뒤의 변경만 따라간다 — 두 곳이 같은
 * 저장값·같은 유효성 판정을 쓰므로 부팅 시 겹쳐 써도 결과가 같다.
 *
 * <p>로그아웃은 테마를 되돌리지 않는다. 한 번 고른 테마는 그 브라우저의 설정이고,
 * 다시 로그인 화면으로 나와도 그대로다.
 */
export function ThemeRoot({ children }: { children: ReactNode }) {
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return <>{children}</>;
}
