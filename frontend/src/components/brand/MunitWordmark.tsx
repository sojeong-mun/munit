import type { SVGProps } from 'react';

/**
 * Munit 워드마크. 픽셀 맵을 색상별 병합 path 로 렌더한 SVG 로,
 * 원본은 R1 작업 초안(`docs/design-system/munit-r1-home-draft-20260912.html`)에서 옮겼다.
 *
 * 색을 `--logo-*` 토큰으로 받으므로 **5테마에 SVG 하나면 된다.**
 * 테마별 파일을 따로 두지 않는다.
 *
 * `shape-rendering="crispEdges"` 는 픽셀 경계를 흐리지 않기 위한 것이다.
 */
export function MunitWordmark(props: Omit<SVGProps<SVGSVGElement>, 'viewBox' | 'children'>) {
  return (
    <svg
      {...props}
      viewBox="0 0 139 40"
      role="img"
      aria-label="Munit"
      shapeRendering="crispEdges"
      focusable="false"
    >
      <path fill="var(--line)" d="M100 3h6v1h-6zM100 15h6v1h-6zM99 4h2v1h-2zM99 9h2v1h-2zM99 16h2v1h-2zM99 33h2v1h-2zM105 4h2v1h-2zM105 16h2v1h-2zM99 5h1v4h-1zM99 17h1v16h-1zM106 5h2v1h-2zM106 17h2v1h-2zM106 6h3v3h-3zM106 18h3v15h-3zM4 9h6v1h-6zM28 9h6v1h-6zM105 9h4v1h-4zM105 33h4v1h-4zM115 9h6v1h-6zM3 10h2v1h-2zM3 33h2v1h-2zM9 10h2v1h-2zM27 10h2v1h-2zM27 33h2v1h-2zM33 10h2v1h-2zM100 10h9v1h-9zM100 34h9v1h-9zM114 10h2v1h-2zM114 30h2v1h-2zM120 10h2v1h-2zM3 11h1v22h-1zM10 11h2v1h-2zM27 11h1v1h-1zM27 25h1v8h-1zM34 11h2v1h-2zM101 11h8v1h-8zM101 35h8v1h-8zM114 11h1v4h-1zM114 21h1v9h-1zM121 11h2v1h-2zM10 12h3v1h-3zM10 19h3v2h-3zM10 23h3v10h-3zM25 12h3v1h-3zM25 19h3v2h-3zM34 12h3v21h-3zM102 12h6v1h-6zM102 36h6v1h-6zM121 12h3v3h-3zM121 22h3v8h-3zM12 13h2v1h-2zM24 13h2v1h-2zM13 14h2v1h-2zM24 14h1v1h-1zM13 15h3v1h-3zM22 15h3v1h-3zM40 15h6v1h-6zM58 15h6v1h-6zM73 15h18v1h-18zM112 15h3v1h-3zM112 19h3v1h-3zM121 15h12v1h-12zM15 16h2v1h-2zM15 24h2v1h-2zM21 16h2v1h-2zM39 16h2v1h-2zM39 30h2v1h-2zM45 16h2v1h-2zM57 16h2v1h-2zM63 16h2v1h-2zM72 16h2v1h-2zM90 16h2v1h-2zM111 16h2v1h-2zM111 18h2v1h-2zM132 16h2v1h-2zM132 28h2v1h-2zM16 17h2v1h-2zM21 17h1v1h-1zM39 17h1v13h-1zM46 17h2v1h-2zM57 17h1v13h-1zM64 17h2v1h-2zM72 17h1v1h-1zM91 17h2v1h-2zM111 17h1v1h-1zM133 17h2v1h-2zM133 29h2v1h-2zM16 18h6v1h-6zM46 18h3v12h-3zM64 18h3v12h-3zM70 18h3v1h-3zM91 18h3v1h-3zM132 18h4v1h-4zM132 30h4v1h-4zM69 19h2v1h-2zM69 33h2v1h-2zM76 19h12v3h-12zM93 19h2v1h-2zM121 19h15v2h-15zM69 20h1v13h-1zM94 20h2v1h-2zM113 20h2v1h-2zM10 21h4v1h-4zM24 21h4v1h-4zM94 21h3v12h-3zM121 21h14v1h-14zM10 22h6v1h-6zM22 22h6v2h-6zM76 22h3v11h-3zM87 22h1v11h-1zM14 23h2v1h-2zM21 24h7v1h-7zM16 25h9v1h-9zM17 26h8v1h-8zM18 27h6v1h-6zM127 27h6v1h-6zM126 28h2v1h-2zM126 29h1v1h-1zM46 30h12v1h-12zM63 30h4v1h-4zM121 30h6v1h-6zM40 31h3v1h-3zM61 31h6v2h-6zM115 31h3v1h-3zM130 31h6v2h-6zM41 32h2v1h-2zM116 32h2v1h-2zM9 33h4v1h-4zM33 33h4v1h-4zM42 33h2v1h-2zM60 33h6v1h-6zM75 33h4v1h-4zM87 33h2v1h-2zM93 33h4v1h-4zM117 33h2v1h-2zM129 33h6v1h-6zM4 34h9v1h-9zM28 34h9v1h-9zM43 34h21v1h-21zM70 34h9v1h-9zM88 34h9v1h-9zM118 34h15v1h-15zM5 35h8v1h-8zM29 35h8v1h-8zM44 35h20v1h-20zM71 35h8v1h-8zM89 35h8v1h-8zM119 35h14v1h-14zM6 36h6v1h-6zM30 36h6v1h-6zM45 36h18v1h-18zM72 36h6v1h-6zM90 36h6v1h-6zM120 36h12v1h-12z"/>
      <path fill="var(--logo-1-shade)" d="M101 4h4v1h-4zM101 16h4v1h-4zM100 5h6v1h-6zM100 17h6v1h-6zM100 6h1v1h-1zM100 18h1v1h-1zM105 6h1v1h-1zM105 18h1v1h-1z"/>
      <path fill="var(--logo-1)" d="M101 6h4v2h-4zM101 18h4v1h-4zM101 31h4v1h-4zM100 19h6v12h-6z"/>
      <path fill="var(--logo-1-hl)" d="M100 7h1v1h-1zM100 31h1v1h-1zM105 7h1v1h-1zM105 31h1v1h-1zM100 8h6v1h-6zM100 32h6v1h-6zM101 9h4v1h-4zM101 33h4v1h-4z"/>
      <path fill="var(--logo-1-shade)" d="M5 10h4v1h-4zM29 10h4v1h-4zM4 11h6v1h-6zM28 11h6v1h-6zM4 12h1v1h-1zM9 12h1v1h-1zM28 12h1v1h-1zM33 12h1v1h-1zM10 13h2v1h-2zM26 13h2v1h-2zM10 14h3v1h-3zM25 14h3v1h-3zM12 15h1v1h-1zM25 15h1v1h-1zM13 16h2v1h-2zM23 16h2v1h-2zM13 17h3v1h-3zM22 17h3v1h-3zM15 18h1v1h-1zM22 18h1v1h-1zM16 19h6v2h-6z"/>
      <path fill="var(--logo-2-shade)" d="M116 10h4v1h-4zM115 11h6v1h-6zM115 12h1v1h-1zM120 12h1v1h-1zM113 16h2v1h-2zM121 16h11v1h-11zM128 28h4v1h-4zM127 29h3v1h-3zM127 30h1v1h-1zM121 31h6v1h-6z"/>
      <path fill="var(--logo-1)" d="M5 12h4v1h-4zM5 31h4v1h-4zM29 12h4v1h-4zM29 31h4v1h-4zM4 13h6v2h-6zM4 17h6v14h-6zM28 13h6v2h-6zM28 17h6v14h-6zM4 15h8v1h-8zM26 15h8v1h-8zM4 16h9v1h-9zM25 16h9v1h-9zM13 18h2v1h-2zM23 18h2v1h-2zM14 19h2v1h-2zM22 19h2v1h-2zM16 21h6v1h-6zM17 22h4v1h-4z"/>
      <path fill="var(--logo-2)" d="M116 12h4v1h-4zM115 13h6v15h-6zM116 28h5v1h-5zM118 29h3v2h-3zM128 30h2v1h-2zM119 31h2v1h-2zM127 31h2v1h-2z"/>
      <path fill="var(--logo-2-shade)" d="M41 16h4v1h-4zM59 16h4v1h-4zM40 17h6v1h-6zM58 17h6v1h-6zM40 18h1v1h-1zM45 18h1v1h-1zM58 18h1v1h-1zM63 18h1v1h-1zM46 31h12v1h-12z"/>
      <path fill="var(--logo-3-shade)" d="M74 16h16v1h-16zM73 17h3v1h-3zM88 17h3v1h-3zM73 18h1v1h-1zM90 18h1v1h-1zM71 19h2v1h-2zM91 19h2v1h-2zM70 20h3v1h-3zM91 20h3v1h-3zM70 21h1v1h-1zM93 21h1v1h-1z"/>
      <path fill="var(--logo-1-hl)" d="M10 17h3v2h-3zM25 17h3v2h-3zM13 19h1v1h-1zM24 19h1v1h-1zM13 20h3v1h-3zM22 20h3v1h-3zM14 21h2v1h-2zM22 21h2v1h-2zM16 22h1v1h-1zM21 22h1v1h-1zM16 23h6v1h-6zM17 24h4v1h-4zM4 31h1v1h-1zM9 31h1v1h-1zM28 31h1v1h-1zM33 31h1v1h-1zM4 32h6v1h-6zM28 32h6v1h-6zM5 33h4v1h-4zM29 33h4v1h-4z"/>
      <path fill="var(--logo-3-hl)" d="M76 17h12v2h-12zM70 31h1v1h-1zM75 31h1v1h-1zM88 31h1v1h-1zM93 31h1v1h-1zM70 32h6v1h-6zM88 32h6v1h-6zM71 33h4v1h-4zM89 33h4v1h-4z"/>
      <path fill="var(--logo-2-hl)" d="M112 17h3v1h-3zM121 17h12v1h-12zM113 18h2v1h-2zM121 18h11v1h-11zM115 28h1v1h-1zM115 29h3v1h-3zM130 29h3v1h-3zM116 30h2v1h-2zM130 30h2v1h-2zM118 31h1v1h-1zM129 31h1v1h-1zM118 32h12v1h-12zM119 33h10v1h-10z"/>
      <path fill="var(--logo-2)" d="M41 18h4v1h-4zM59 18h4v1h-4zM40 19h6v9h-6zM58 19h6v9h-6zM41 28h5v1h-5zM58 28h5v1h-5zM43 29h3v2h-3zM58 29h3v2h-3zM44 31h2v1h-2zM58 31h2v1h-2z"/>
      <path fill="var(--logo-3)" d="M74 18h2v1h-2zM88 18h2v1h-2zM73 19h3v2h-3zM88 19h3v2h-3zM71 21h5v1h-5zM88 21h5v1h-5zM70 22h6v9h-6zM88 22h6v9h-6zM71 31h4v1h-4zM89 31h4v1h-4z"/>
      <path fill="var(--logo-2-hl)" d="M40 28h1v1h-1zM63 28h1v1h-1zM40 29h3v1h-3zM61 29h3v1h-3zM41 30h2v1h-2zM61 30h2v1h-2zM43 31h1v1h-1zM60 31h1v1h-1zM43 32h18v1h-18zM44 33h16v1h-16z"/>
    </svg>
  );
}
