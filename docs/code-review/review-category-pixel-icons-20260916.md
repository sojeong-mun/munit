# 코드 리뷰 결과

**대상**: `655708b feat(web): 카테고리 목록에 16x16 픽셀 아이콘 26종 적용` (PR #9, main 머지 완료)
**요약**: 기존 6종 placeholder 아이콘(`CategoryPixelIcon`/`categoryIcons.ts`)을 26종 다색 도트 아트(`CategoryIcon`/`categoryIconMaps.ts`)로 전면 교체. `--icon-*` 토큰을 `--mascot-*`와 동일한 패턴으로 `tokens.css`에 추가해 5테마 전환이 CSS만으로 반영되도록 했다. 데이터(26개 아이콘 맵) 정합성·타입 정합성·구 코드 정리 모두 깨끗하며, `tsc --noEmit` 통과. Critical 이슈 없음.

---

### 🟡 Warning
#### 1. 픽셀맵 데이터에 대한 테스트 부재
- 위치: `frontend/src/features/category/categoryIconMaps.ts:8-477`
- 문제: `ICON_MAPS`의 각 항목은 16행×16열 문자열이어야 렌더링이 성립하는데(`CategoryIcon.tsx`의 `resolveCells`가 `rows[y][x]` 인덱싱), 이를 강제하는 타입 검사나 테스트가 없다. 이번 26종은 스크립트로 직접 검증해 문제없음을 확인했으나(행 개수·행 길이·허용 문자 `.123LF` 전수 검사 통과), 앞으로 아이콘을 추가·수정할 때 행 길이가 어긋나면(`rows[y][x]`가 `undefined`) 크래시 없이 조용히 잘못된 셀이 그려지거나 빈 칸으로 남는 방식으로만 드러나 회귀 발견이 늦어질 수 있다. 이 저장소는 이미 39개 테스트 파일로 컴포넌트 테스트 관례가 있는데(`Amount.test.tsx` 등), 이번 데이터 파일에는 대응 테스트가 없다.
- 수정 방향:
  ```ts
  // categoryIconMaps.test.ts
  import { describe, expect, it } from 'vitest';
  // ICON_MAPS를 export하거나 categoryIconRows로 순회
  it.each(Object.keys(ICON_MAPS))('%s는 16x16, 허용 문자만 사용한다', (key) => {
    const rows = categoryIconRows(key as CategoryIconKey);
    expect(rows).toHaveLength(16);
    rows.forEach((row) => {
      expect(row).toHaveLength(16);
      expect(row).toMatch(/^[.123LF]{16}$/);
    });
  });
  ```

### 🟢 Suggestion
#### 1. `ManagePage.module.css` 주석이 실제 값과 다르다
- 위치: `frontend/src/pages/manage/ManagePage.module.css:55`
- 문제: 주석이 "Receipt.module.css 의 카테고리 아이콘 박스와 크기를 맞춘다"라고 되어 있지만, 실제 값은 다르다 — `ManagePage.module.css`는 박스 36px/아이콘 24px, `Receipt.module.css`는 박스 44px/아이콘 28px(`Receipt.module.css:121-135`). border·color 스타일만 맞춘 것이지 크기는 다르다. 의도된 차이(목록 행 vs 영수증 카드)라면 주석을 "크기를 맞춘다"가 아니라 "테두리·색상 스타일만 맞춘다"로 고치는 게 낫다 — 그대로 두면 다음에 두 파일을 "동기화"한다고 크기를 억지로 맞추는 불필요한 변경을 유발할 수 있다.
- 수정 방향:
  ```css
  /* Receipt.module.css 의 카테고리 아이콘과 테두리·색상 스타일만 맞춘다 (크기는 목록 행에 맞춰 36px) */
  .icon {
  ```

#### 2. `CategoryIcon`의 `groups` 계산이 매 렌더마다 재실행됨
- 위치: `frontend/src/features/category/CategoryIcon.tsx:139-142`
- 문제: `runs`는 `useMemo`로 캐싱되지만, 이를 `DRAW_ORDER`별로 그룹화하는 `groups`는 매 렌더마다 재계산된다(`DRAW_ORDER.map(...).filter(...)`, 내부에서 `runs.filter` 재순회). 16×16 그리드 기준 비용은 미미해 실제 성능 문제는 아니지만, `runs`와 함께 묶어 `useMemo([rows])`로 넣으면 일관성 있고 비용도 더 줄어든다.
- 수정 방향:
  ```ts
  const groups = useMemo(() => {
    const runs = buildRuns(resolveCells(rows));
    return DRAW_ORDER.map((token) => runs.filter((r) => r.token === token)).filter(
      (items) => items.length > 0,
    );
  }, [rows]);
  ```

---

### 요약 테이블
| 심각도 | 개수 | 주요 이슈 |
|---|---|---|
| 🔴 Critical | 0 | — |
| 🟡 Warning | 1 | 픽셀맵 데이터(26종) 무결성을 지켜줄 테스트 부재 |
| 🟢 Suggestion | 2 | 주석-실제값 불일치(크기 표기), `groups` 미메모이제이션 |

### 회귀 확인 포인트
- `/manage` 카테고리 목록: 지출·수입 카테고리 각각 아이콘이 올바른 유형별 도안으로 표시되는지, 커스텀 카테고리(매핑 테이블에 없는 lucide 이름)가 "기타" 아이콘으로 정상 폴백하는지.
- 홈 영수증 카드(`Receipt.tsx`): `transaction.category?.type ?? transaction.type` 폴백 경로 — 카테고리가 삭제된 거래(`category`가 null)에서도 트랜잭션 자체의 `type`으로 올바른 유형 아이콘(기타)이 뜨는지.
- 5테마 전환: `--icon-1/2/3`이 `--brand-1/2/3` 별칭이므로, 테마 전환 시 마스코트와 카테고리 아이콘 색상이 함께 바뀌는지 육안 확인.
- 확대(200%) 시 `shapeRendering="crispEdges"`로 인한 픽셀 경계 흐림 없는지.

### 잘된 점
- 26개 아이콘 데이터를 스크립트로 전수 검증한 결과 행 개수·길이·허용 문자 모두 이상 없음 — 데이터 품질이 높다.
- `--icon-*` 토큰을 기존 `--mascot-*` 패턴과 동일하게 설계해 일관성 있고, `tsc --noEmit` 통과.
- 구 컴포넌트(`CategoryPixelIcon.tsx`, `categoryIcons.ts`) 삭제 후 참조가 하나도 남지 않음 — 죽은 코드 없이 깔끔하게 교체됨.
- `ManagePage.module.css`를 여러 패널이 공유하지만 `.icon` 클래스가 다른 곳에서 이미 쓰이고 있지 않아 충돌 위험 없음을 확인.

---

### 반영 결과 (2026-09-21, 브랜치 `fix/category-icon-review-followups`)
| 항목 | 처리 | 내용 |
|---|---|---|
| 🟡 Warning 1 | 반영 | `categoryIconMaps.test.ts` 추가 — 26종 전수 16×16·허용 문자 검사. `CATEGORY_ICON_KEYS` export 추가. 리뷰 범위 밖이지만 같은 부류(캐스팅에 가려진 조용한 폴백)라 기본 lucide 매핑 14종이 "기타"로 떨어지지 않는지도 함께 검사 |
| 🟢 Suggestion 1 | 반영 | `ManagePage.module.css` 주석을 "테두리·색상 스타일만 맞춘다 — 크기는 36px(영수증은 44px)"로 정정 |
| 🟢 Suggestion 2 | 반영 | `CategoryIcon`의 `runs`·`groups` 계산을 `useMemo([rows])` 하나로 통합 |

- 검증: `npm run typecheck` 통과, `vitest run` 40파일 454건 통과, `npm run build` 통과.
- 미검증: `/manage`·홈 영수증의 실브라우저 렌더 확인 — 두 화면 모두 로그인 필요, 로컬 PostgreSQL 부재. 렌더 결과는 계산 위치만 옮긴 변경이라 동일해야 하며, 기존 `Receipt`·`CategoriesPanel` 테스트가 통과한 것을 근거로 삼는다.
