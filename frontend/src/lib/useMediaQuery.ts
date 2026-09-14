import { useSyncExternalStore } from 'react';

/**
 * 미디어 쿼리 일치 여부를 구독한다.
 *
 * <p>`useState` + `resize` 리스너 대신 `useSyncExternalStore` 를 쓰는 이유는 두 가지다.
 * 구간을 넘는 순간에만 울려서 스크롤 중 리렌더가 없고, 첫 렌더가 이미 맞는 값을 읽어
 * 좁은 화면에서 모달이 한 프레임 보였다가 시트로 바뀌는 깜빡임이 없다.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    // 서버 렌더는 하지 않지만, 값을 못 읽는 환경에서는 넓은 화면 쪽으로 둔다
    () => false,
  );
}
