# Munit — 소비연구소 스타일 레퍼런스 (Design Prompt Base)

> 크림색 실험 노트 위에 픽셀로 기록하는 소비연구소. 모든 인터페이스 요소가 떠 있는 카드가 아니라, 2px 보더로 테두리를 두르고 그림자 자리에 딱 얹힌 라벨·태그·기록 카드처럼 느껴지는 화면.

**테마:** 라이트 · 5종 전환 (기본 `MUNIT ORIGINAL`) · 다크 미정

Munit은 가계부가 아니라 **내 소비 연구소**다. 웜 크림 캔버스(`#F5EDDF`)가 실험 노트의 종이면이 되고, 그 위에 `--raised` 카드가 2px 잉크 보더(`#3C3730`)와 `2px 2px 0` 하드 섀도로 고정된다. 블러 그림자·그라디언트·외곽 글로우를 쓰지 않는다. 입체감은 로고 시스템에서 가져온 **베벨 3단(하이라이트 / 베이스 / 음영) + 드롭섀도**로만 만든다. 반경은 현재 8px을 승계하지만 확정 전이다(T2).

타이포는 **Pretendard**(본문·한글 전량)와 **MonaS10x12**(픽셀. 라틴·숫자·기호 전용)의 2종 체제다. 금액·라벨·상태 표시처럼 "데이터로 읽혀야 하는 것"만 픽셀 서체로 찍고, 문장은 전부 Pretendard가 받는다. 색은 역할이 나뉜다 — 브랜드 3색(`--brand-1/2/3`)은 **글자가 올라가지 않는 면·차트·그래픽**에만, 글자가 올라가는 면은 반드시 `-strong` 단계를 쓴다. 지출/수입·상태·차트 색은 **테마를 바꿔도 변하지 않는다**. 테마를 바꿨더니 지출이 수입 색으로 보이거나 에러가 초록으로 보이는 사고를 구조로 막는다.

Y2K 감성은 네온·고채도가 아니라 **DOT · PIXEL · GRID · LABEL · GLITCH · STICKER** 여섯 개의 그래픽 언어로 만든다. "레트로처럼 보이는 것"이 아니라 "Munit만의 UI 문법"이 목표다.

---

## 문서 계보

이 문서는 아래 4개 문서의 **파생물**이다. 값이 충돌하면 원본이 이긴다.

| 원본 | 이 문서가 가져온 것 |
| --- | --- |
| `munit-color-system.md` | 브랜드 색 원본, 그래픽 언어 6종 |
| `munit-logo-system.md` | 로고 픽셀 규격, 베벨·섀도 공식, 대비 보정 규칙 |
| `munit-design-system.md` | 토큰 2계층, 컴포넌트 계약, 접근성 기준, 검증 수치 |
| `munit-screen-structure-20260912.md` | 화면 틀 6종(+Phase 2 2종), 보조 패널·공통 상태 |
| `munit-phase1-prototype.html` *(Phase 1 대표 시안)* | 형태 언어 확정값(보더·반경·밀도), 헤더·주 메뉴 구조 |

색을 바꿔야 하면 `munit-color-system.md` → `munit-design-system.md` → 이 문서 순으로 고친다. 역방향으로 고치지 않는다.

---

## 토큰 — 색상

### 원시 팔레트 · MUNIT ORIGINAL (기본 테마)

| 이름 | 값 | 토큰 | 역할 |
| --- | --- | --- | --- |
| Tomato (토마토) | `#D95845` | `--brand-1` | 브랜드 대표색. 면 장식·차트 채움·틴트·브랜드 그래픽. **글자를 올리지 않는다** |
| Tomato Strong | `#993E31` | `--brand-1-strong` | 글자·아이콘·채워진 면. 배경 대비 5.85 |
| Tomato Highlight | `#E7978C` | `--brand-1-hl` | 베벨 상단 하이라이트 (base + 38% white) |
| Tomato Shade | `#B24839` | `--brand-1-shade` | 베벨 하단 음영 (base − 18%) |
| Mustard (머스터드) | `#E5B34C` | `--brand-2` | 보조 브랜드색. 면·차트·그래픽 전용 |
| Mustard Strong | `#725926` | `--brand-2-strong` | 글자·채워진 면 |
| Mustard Highlight | `#EFD090` | `--brand-2-hl` | 베벨 하이라이트 |
| Mustard Shade | `#BC933E` | `--brand-2-shade` | 베벨 음영 |
| Olive (올리브) | `#7F9255` | `--brand-3` | 액센트. 면·차트·그래픽 전용 |
| Olive Strong | `#5A673C` | `--brand-3-strong` | 글자·채워진 면 |
| Olive Highlight | `#B0BB96` | `--brand-3-hl` | 베벨 하이라이트 |
| Olive Shade | `#687846` | `--brand-3-shade` | 베벨 음영 |
| Warm Cream (웜 크림) | `#F5EDDF` | `--base` | 페이지 캔버스. 실험 노트의 종이면 |
| Raised Paper | `#F9F4EC` | `--raised` | 카드·시트 바닥 (white 40% + base) |
| Sunken Paper | `#E8E1D3` | `--sunken` | 입력 필드 바닥 (ink 6% + base) |
| Brand Tint | `#F1D8C9` | `--tint` | 브랜드 강조 배경 (brand-1 14% + base) |
| Ink (잉크) | `#24211D` | `--ink` | 본문 텍스트. 순수 검정을 쓰지 않는다. 대비 11.72~13.78 |
| Muted Ink | `#5F5A53` | `--muted` | 보조 텍스트 (ink 72% + base). 최저 대비 5.11 |
| Subtle Line | `#BAB4A9` | `--subtle` | 장식적 구분선 (ink 28% + base) |
| Line (보더) | `#3C3730` | `--line` | 기본 2px 보더·아웃라인·드롭섀도. 이 시스템의 주 고도 장치 |
| Hover | `#8B3B2F` | `--hover` | 상호작용 hover (brand-1-strong 88% + ink 12%) |
| Press | `#7D372C` | `--press` | 상호작용 press (brand-1-strong 76% + ink 24%) |

### 5테마 팔레트 전 값

형태·간격·컴포넌트는 전 테마 동일하고 **색 토큰만 교체**한다.

| 토큰 | original | sunny | celadon | sky | berry |
| --- | --- | --- | --- | --- | --- |
| `--brand-1` | `#D95845` | `#E5B83F` | `#78A978` | `#69ADD0` | `#B94769` |
| `--brand-1-strong` | `#993E31` | `#725C1F` | `#476447` | `#3E677B` | `#9B3C58` |
| `--brand-1-hl` | `#E7978C` | `#EFD388` | `#ABCAAB` | `#A2CCE2` | `#D48DA2` |
| `--brand-1-shade` | `#B24839` | `#BC9734` | `#628B62` | `#568EAB` | `#983A56` |
| `--brand-2` | `#E5B34C` | `#E87545` | `#A34C67` | `#D85B49` | `#C69BCA` |
| `--brand-2-strong` | `#725926` | `#A45331` | `#A34C67` | `#984034` | `#755C78` |
| `--brand-2-hl` | `#EFD090` | `#F1A98C` | `#C690A1` | `#E7998E` | `#DCC1DE` |
| `--brand-2-shade` | `#BC933E` | `#BE6039` | `#863E54` | `#B14B3C` | `#A27FA6` |
| `--brand-3` | `#7F9255` | `#5F784D` | `#D3A74A` | `#D1A94A` | `#7B9270` |
| `--brand-3-strong` | `#5A673C` | `#506541` | `#7D632C` | `#7C642C` | `#57674F` |
| `--brand-3-hl` | `#B0BB96` | `#9CAB91` | `#E4C88F` | `#E2CA8F` | `#ADBBA6` |
| `--brand-3-shade` | `#687846` | `#4E623F` | `#AD893D` | `#AB8B3D` | `#65785C` |
| `--base` | `#F5EDDF` | `#FFF2D2` | `#EEF0DF` | `#EEF0E8` | `#F0E7D9` |
| `--raised` | `#F9F4EC` | `#FFF7E4` | `#F5F6EC` | `#F5F6F1` | `#F6F1E8` |
| `--sunken` | `#E8E1D3` | `#F2E6C7` | `#E2E4D4` | `#E2E4DC` | `#E4DBCE` |
| `--tint` | `#F1D8C9` | `#FBEABD` | `#DDE6D1` | `#DBE7E5` | `#E8D1C9` |
| `--ink` | `#24211D` | `#29251E` | `#29302A` | `#262827` | `#292329` |
| `--muted` | `#5F5A53` | `#655E50` | `#60665D` | `#5E605D` | `#615A5A` |
| `--subtle` | `#BAB4A9` | `#C3B9A0` | `#B7BAAC` | `#B6B8B2` | `#B8B0A8` |
| `--line` | `#3C3730` | `#3E3729` | `#37402F` | `#2F3A3E` | `#3B2C36` |
| `--hover` | `#8B3B2F` | `#69551F` | `#435E44` | `#3B5F71` | `#8D3952` |
| `--press` | `#7D372C` | `#604F1F` | `#405840` | `#385867` | `#80364D` |
| `--logo-1` | `#D95845` | `#C09B35` | `#78A978` | `#5891AF` | `#B94769` |
| `--logo-2` | `#C09640` | `#E87545` | `#A34C67` | `#D85B49` | `#A682AA` |
| `--logo-3` | `#7F9255` | `#5F784D` | `#B18C3E` | `#B08E3E` | `#7B9270` |

`--logo-*`는 **로고 전용 대비 보정 후** 값이라 `--brand-*`와 다르다. 워드마크의 `M·i / u·t / n`에 각각 대응하며, 보정 전 원색을 워드마크에 넣으면 글자가 배경에 묻힌다.

> celadon의 `--brand-2-strong`은 `--brand-2`와 값이 같다(`#A34C67`). 원색이 이미 배경 대비 4.80이라 감광 0단계에서 목표를 달성한 것으로, 공식상 정확하다. 다만 이 한 칸에서는 "원색 위에 글자 금지" 규칙이 눈으로 구분되지 않으므로 주의한다.

### 역할 토큰 (Layer 2)

컴포넌트는 **역할 토큰만** 참조한다. 팔레트를 직접 쓰지 않는다.

| 토큰 | 매핑 | 용도 |
| --- | --- | --- |
| `--surface` | `--base` | 페이지 캔버스 |
| `--surface-raised` | `--raised` | 카드·시트 |
| `--surface-sunken` | `--sunken` | 입력 필드 |
| `--surface-tint` | `--tint` | 브랜드 강조 배경 |
| `--scrim` | `rgb(0 0 0 / 55%)` | 오버레이 배경 |
| `--content` | `--ink` | 본문 |
| `--content-muted` | `--muted` | 보조 텍스트 |
| `--content-on-fill` | `--base` | **채워진 면 위 글자. 전 테마 크림 고정** |
| `--content-link` | `--brand-1-strong` | 링크 |
| `--border` | `--line` | 기본 2px 보더 |
| `--border-strong` | `--ink` | 강조 보더 |
| `--border-subtle` | `--subtle` | 장식 구분선 |
| `--interactive` | `--brand-1-strong` | 채워진 액션 면 |
| `--interactive-hover` | `--hover` | hover |
| `--interactive-press` | `--press` | press |
| `--focus-ring` | `--brand-1-strong` | 포커스 링 2px + 2px offset |
| `--seal-1` · `-hl` · `-shade` | `--brand-1` 계열 | 실링왁스 몸통·하이라이트·음영 |
| `--seal-line` | `--line` | 실링왁스 아웃라인·드롭섀도 |

**`--content-on-fill` 검증** — 채워진 면은 원색이 아니라 `-strong`을 쓴다.

| 테마 | `--interactive` 면 | 크림 글자 대비 | 면색/배경 대비 |
| --- | --- | --- | --- |
| original | `#993E31` | 5.85 | 5.85 |
| sunny | `#725C1F` | 5.78 | 5.78 |
| celadon | `#476447` | 5.71 | 5.71 |
| sky | `#3E677B` | 5.32 | 5.32 |
| berry | `#9B3C58` | 5.39 | 5.39 |

원색 면에 크림 글자를 얹으면 1.68~4.11로 전 테마 AA 미달이고, sunny(1.68)·sky(2.15)는 대형 텍스트 3:1조차 못 넘는다.

### 테마 무관 고정 색

테마를 바꿔도 **절대 변하지 않는다.**

| 구분 | 토큰 | 값 | 비고 |
| --- | --- | --- | --- |
| 데이터 | `--data-expense` | `#8D3627` | 표면 4종 최저 대비 5.35 |
| | `--data-income` | `#37624A` | 최저 4.78 |
| | `--data-neutral` | `#5A5249` | 최저 5.26 |
| 차트 | `--chart-1` | `#993E31` | 토마토 |
| | `--chart-2` | `#604D1A` | 머스터드 |
| | `--chart-3` | `#476447` | 올리브 |
| | `--chart-4` | `#345767` | 스카이 |
| | `--chart-5` | `#9B3C58` | 베리 |
| 상태 | `--danger` / `--danger-surface` | `#94231D` / `#EDDDCF` | |
| | `--warning` / `--warning-surface` | `#664C12` / `#EAE0CF` | |
| | `--success` / `--success-surface` | `#275A3A` / `#E5E1D2` | |
| | `--info` / `--info-surface` | `#33607F` / `#E5E2D7` | |
| 마스코트 | `--mascot-blush` | `#F2A598` | 5테마 채널당 ±2 이내라 고정 |

**지출/수입의 상호 대비는 1.14, 적록색약 시뮬레이션에서는 2.51까지 떨어진다.** 둘 다 크림 배경 위에서 읽히려면 둘 다 어두워야 하므로 명도가 겹치는 것은 피할 수 없다. 따라서 `Amount`·`Badge`는 **부호·텍스트를 자동 병기하며 끌 수 없다.**

**차트 5색의 상호 대비는 1.0이다**(전부 같은 명도, 색상만 다름). 도넛 조각은 색만으로 구분되지 않으므로 조각 사이 `--surface` 색 2px 스트로크 + 범례/직접 라벨을 **필수**로 둔다.

### 마스코트 토큰

테마 모드 = 색 테마 1개 + 동반 마스코트 1종, **1:1 고정**이다. 마스코트는 테마에서 파생하며(`mascotOf(theme)`) 별도 상태로 두지 않는다.

| `data-theme` | 테마 | 마스코트 | 끝(안테나·뿔·새싹) |
| --- | --- | --- | --- |
| `original` *(기본)* | MUNIT ORIGINAL | 쪼꼬미 Chibi | `--mascot-1` |
| `sunny` | SUNNY LAB | 포근 Fluffy | `--mascot-2` |
| `celadon` | CELADON LAB | 슬림 Slim | `--mascot-1` |
| `sky` | SKY DATA | 모리 Mori | `--mascot-3` |
| `berry` | BERRY NOTE | 고양이 Cat | `--mascot-1` |

| 부위 | 토큰 |
| --- | --- |
| 바디 | `--mascot-1` · `-hl` · `-shade` |
| 끝(안테나·뿔·새싹) | 마스코트별 `--mascot-n` · `-hl` · `-shade` |
| 얼굴 | `--mascot-face` (= `--raised`) |
| 눈·입·스템·아웃라인·드롭섀도 | `--mascot-line` (= `--line`) |
| 볼터치·고양이 귀 안쪽 | `--mascot-blush` |
| 헤드폰 패드(슬림) | `--mascot-1-shade` |

마스코트는 **장식 그래픽**이라 `aria-hidden`이 기본이고, 선택지의 의미는 텍스트 라벨(마스코트명 + 테마명)이 전달한다. 글자가 올라가지 않으므로 원색을 쓴다. 그래픽 경계 대비(WCAG 1.4.11)는 `--mascot-line` 1유닛 아웃라인이 맡는다 — `--base` 대비 9.38~10.71, `--raised` 대비 9.95~11.67.

**코이니는 테마 모드에 넣지 않는다.** 브랜드 대표 심볼로 앱 아이콘·파비콘에만 쓰고 테마와 무관하게 MUNIT ORIGINAL 색으로 고정한다.

---

## 토큰 — 타이포그래피

### Pretendard · `--font-body`

본문·한글 전량을 받는 기본 서체. 서브셋 3웨이트만 배포한다.

- **폴백:** -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif
- **Weights:** 400 / 600 / 700
- **자산:** `Pretendard-Regular.subset.woff2`(267KB, preload) · `-SemiBold`(269KB) · `-Bold`(271KB)
- **`font-display`:** `swap`
- **라이선스:** SIL OFL 1.1, RFN `"Pretendard"`. 배포처 공식 서브셋이므로 우리 쪽 파생물이 아니다

가변본(2.0MB)을 쓰지 않는 이유: 실제로 쓰는 웨이트가 3종이라 서브셋 합계(≈800KB)가 더 가볍다.

### MonaS10x12 · `--font-display` (= `--font-amount`)

픽셀 서체. **라틴·숫자·기호 전용**이고 한글은 절대 태우지 않는다.

- **폴백:** ui-monospace, SFMono-Regular, monospace
- **Weight:** 400
- **Sizes:** 12px / 24px / 36px — 비트맵 계열이라 **정수 px 고정**
- **`font-display`:** `block` *(느린 회선에서 최대 3초 비표시. `swap`과 비교 실측 미완 — R2)*
- **자산:** `MonaS10x12.woff2` 167KB
- **라이선스:** SIL OFL 1.1, RFN `"Mona"`. **서브셋 금지** — 서브셋하면 파생물이 되어 family name에 `Mona`를 쓸 수 없다

`unicode-range`로 한글이 픽셀 서체로 새는 것을 서체 레이어에서 원천 차단한다. 브랜드 그래픽이 실제로 쓰는 문자가 빠지면 폴백으로 새므로 아래 범위를 유지한다 — 마이너스 `−`(U+2212), 원화 `₩`(U+20A9), 픽셀 장식 `● ▲ ▼ ▪ ▫`(U+25A0-25FF), `✦`(U+2700-27BF).

```
U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20A9, U+2190-21FF,
U+2200-22FF, U+2460-24FF, U+25A0-25FF, U+2600-26FF, U+2700-27BF
```

**px 고정의 비용**: 페이지 줌에는 함께 확대되어 WCAG 1.4.4는 충족하지만, 브라우저·OS의 "폰트 크기만 키우기" 설정에는 반응하지 않는다. 완화책 — 본문·폼·오류 메시지·라벨 설명은 전부 rem 스케일을 쓰고, px 고정은 **픽셀 서체가 적용되는 대상에만** 한정한다. `Amount`는 `aria-label`에 전체 금액을 문자열로 넣어 화면 낭독기 경로를 별도로 보장한다.

### 타입 스케일

| 역할 | 토큰 | 값 | 서체 |
| --- | --- | --- | --- |
| 픽셀 — 라벨·태그·상태 | `--text-pixel-sm` | 12px | MonaS |
| 픽셀 — 리스트·폼 금액 | `--text-pixel-md` | 24px | MonaS |
| 픽셀 — 홈 요약 금액 | `--text-pixel-lg` | 36px | MonaS |
| 본문 xs | `--text-body-xs` | 0.75rem | Pretendard |
| 본문 sm | `--text-body-sm` | 0.875rem | Pretendard |
| 본문 md | `--text-body-md` | 1rem | Pretendard |
| 본문 lg | `--text-body-lg` | 1.125rem | Pretendard |
| 본문 xl | `--text-body-xl` | 1.5rem | Pretendard |

| 줄 간격 | 값 | 굵기 | 값 |
| --- | --- | --- | --- |
| `--leading-tight` | 1.2 | `--weight-regular` | 400 |
| `--leading-normal` | 1.6 | `--weight-semibold` | 600 |
| | | `--weight-bold` | 700 |

---

## 토큰 — 간격과 도형

**밀도: 촘촘으로 확정.** 카드·리스트 내부 패딩은 `--space-3`, 블록 사이 간격은 `--space-3`, 요소 사이는 `--space-2`를 기본으로 쓴다. 대표 시안이 제안한 16~24px 여백 리듬을 따른 값이다.

### 간격 스케일

4px 그리드.

| 토큰 | 값 | 토큰 | 값 |
| --- | --- | --- | --- |
| `--space-0` | 0 | `--space-5` | 1.25rem |
| `--space-1` | 0.25rem | `--space-6` | 1.5rem |
| `--space-2` | 0.5rem | `--space-8` | 2rem |
| `--space-3` | 0.75rem | `--space-10` | 2.5rem |
| `--space-4` | 1rem | `--space-12` | 3rem |

`--space-bevel: 2px` 하나만 그리드를 벗어난다. `--bevel-width`·`--shadow-hard-sm`의 오프셋과 정렬해야 하는 여백에만 쓰고 **일반 레이아웃 간격으로 쓰지 않는다.**

### 테두리 반경

| 토큰 | 값 | 쓰는 곳 |
| --- | --- | --- |
| `--radius-none` | 0 | 픽셀 그래픽 내부 |
| `--radius-sm` | 4px | **기본값. 버튼·카드·입력·칩·시트** |
| `--radius-md` | 8px | 쓰지 않는다 (과거 잠정값) |
| `--radius-lg` | 12px | 쓰지 않는다 |
| `--radius-pill` | 999px | FAB·상태 배지 |
| `--radius-appicon` | 25% | 로고 앱아이콘 24/96 |

**4px으로 확정했다.** 대표 시안의 "버튼 4px·화면 패널 6px" 제안을 받아 UI 전체를 4px 하나로 통일했다. 8px은 픽셀 그래픽의 각진 인상과 어긋나고, 0은 입력 필드에서 딱딱했다.

### 고도 — 헤어라인과 하드 섀도

**블러 그림자를 쓰지 않는다.** 다만 하드 섀도를 모든 카드에 깔지도 않는다. 대표 시안의 규칙을 따른다 — **일반 구획은 1px 헤어라인, 주요 행동만 2px 보더 + 하드 섀도**다. 섀도가 화면 전체에 깔리면 무엇이 눌리는 것인지 알 수 없어진다.

| 토큰 | 값 | 쓰는 곳 |
| --- | --- | --- |
| `--hairline` | 1px | 카드·시트·입력·리스트 구분선. **기본값** |
| 컨트롤 높이 | 44px | 칩·세그먼트·버튼·아이콘 버튼·기간 이동을 **하나로 통일**. 높이가 제각각인 컨트롤이 한 줄에 섞이면 줄이 울퉁불퉁해 보인다 |
| 컨트롤 보더 | 2px `--border` + `2px 2px 0` | 칩·세그먼트·아이콘 버튼을 **하나로 맞춘다**. 한 요소만 다른 두께를 쓰면 같은 줄에서 혼자 떠 보인다 |
| 최소 글자(데스크톱) | 14px | 넓은 화면에서 12px 은 너무 작다. 761px 이상에서 본문 xs·픽셀 sm 을 14px 로 올린다. 좁은 화면은 12px 을 유지한다 |
| `--bevel-width` | 2px | 주요 행동 버튼, 선택된 탭·칩, 강조 보더 |
| `--shadow-hard-sm` | `2px 2px 0 var(--border)` | primary 버튼, 선택 표시 |
| `--shadow-hard-md` | `4px 4px 0 var(--border)` | FAB |
| `--shadow-hard-lg` | `6px 6px 0 var(--border)` | 모달·바텀시트 |

눌림 표현은 섀도를 `0 0 0`으로 죽이고 `translate(2px, 2px)`. 섀도 오프셋과 이동량을 맞춰 "면이 그림자 자리로 내려앉는" 픽셀 감을 만든다. 하드 섀도가 없는 1px 요소는 `translate(1px, 1px)`만 준다.

### 모션

| 토큰 | 값 |
| --- | --- |
| `--duration-fast` | 80ms |
| `--duration-normal` | 160ms |
| `--duration-slow` | 240ms |
| `--ease-step` | `steps(4, end)` — 글리치·픽셀 전환 |
| `--ease-out` | `cubic-bezier(0.2, 0.8, 0.3, 1)` |

`prefers-reduced-motion: reduce`에서 글리치·스텝 애니메이션·스켈레톤 펄스를 **전면 정지**한다. 선택이 아니다 — 반복 점멸은 광민감성 발작 유발 위험이 있다.

### z-index

| 토큰 | 값 | 용도 |
| --- | --- | --- |
| `--z-base` | 0 | |
| `--z-sticky` | 10 | 하단 탭바 |
| `--z-overlay` | 100 | scrim |
| `--z-sheet` | 110 | 바텀시트·모달 |

### 레이아웃 토큰

`--tabbar-height`, `--content-max-width`는 기존 `tokens.css` 값을 유지한다. **구체 값은 이 문서 작성 시점에 미확인** — 코드에서 확인 후 채운다.

---

## 컴포넌트

### API 원칙

1. 네이티브 요소에 `...rest`를 전달하고 `ref`를 포워딩한다.
2. 변형은 `variant` / `size` / `tone` **3축만**. `isPrimary`·`isBig` 같은 boolean 난립 금지.
3. `className` prop을 받아 모듈 클래스 뒤에 합친다.
4. 상태는 표현이 아니라 **의미**로 표현하고 CSS가 선택자로 잡는다 — `aria-pressed`·`aria-expanded`·`aria-invalid`·`data-state`. `.is-active` 같은 클래스를 만들지 않는다.
5. 폼 라벨 연결을 타입으로 강제한다.
   ```ts
   type Labelled =
     | { label: string; "aria-label"?: never }
     | { label?: never; "aria-label": string };
   ```
6. **색 단독 의존 금지.** `Amount`·`Badge`·`StatusDot`은 부호·아이콘·텍스트를 자동 병기하며 끌 수 없다.

### 프리미티브

| 컴포넌트 | 주요 API |
| --- | --- |
| `Button` | `variant: fill/outline/ghost/danger`, `size: sm/md/lg`, `loading` |
| `IconButton` | `variant`, `size`, `Labelled` 필수 |
| `Fab` | `Labelled` 필수 |
| `Input` | `Labelled`, `error`, `hint` |
| `AmountInput` | `value: number`, `onValueChange: (n: number) => void` |
| `Textarea` | `Labelled`, `maxLength` |
| `Select` | `Labelled`, `options` |
| `Switch` | `Labelled`, `checked` |
| `RadioGroup` | `Labelled`, `options` |
| `FileInput` | `Labelled`, `accept` |
| `DateTimeField` | `Labelled`, `value: Date` |
| `Chip` | `selected`, `tone` |
| `SegmentedControl` | `options`, `value`, `aria-label` |
| `Tabs` | `tablist`+`tabpanel` 연결, 화살표 이동 |
| `Badge` | `tone: expense/income/neutral/danger…`, `direction: up/down` |
| `Amount` | `value: number`, `type: expense/income`, `size` |
| `Card` | `as`, `elevated` |
| `ListItem` | `as`, `leading`, `trailing`, `href/onClick` |
| `Overlay` / `BottomSheet` / `Modal` | `<dialog>` 기반 |
| `Skeleton` | `variant: text/block/list` |
| `EmptyState` | `title`, `description`, `action` |
| `ErrorRetry` | `message`, `onRetry` |
| `ChartTheme` | recharts 색 배열 주입 |
| `PixelSprite` | `rows`, `tip`, `scale`(정수), `shadow` |
| `ThemeMascot` | `theme`, `PixelSprite` 표시 prop |
| `ThemePicker` | `label`, `value: ThemeId`, `onChange` |

**제외**: `Toast`(근거 화면 없음), `MultiSelect`·드래그 정렬, 스와이프 삭제 제스처.

### 브랜드 그래픽

| 컴포넌트 | 내용 | 접근성 |
| --- | --- | --- |
| `LabTag` | `[ LAB 001 ]` | 텍스트 |
| `DataTag` | `[ DATA_082 ]` | 텍스트 |
| `StatusDot` | `● RECORDING / ANALYZING / COMPLETE` | 색+텍스트 항상 병기. `●`만 쓰지 않는다 |
| `DotPattern` | CSS `radial-gradient` 배경 | 순수 장식 → `aria-hidden` |
| `PixelDecor` | `✦ ▪ ▫` | 순수 장식 → `aria-hidden` |
| `GlitchNumber` | 금액 변화 시 `steps()` 전환 | reduced-motion에서 즉시 치환 |
| `ThemeMascot` | 현재 테마의 마스코트 | 순수 장식 → `aria-hidden` |
| `StampCell` | 달력 한 칸의 우표(그림 + 액면가) | 그림은 `aria-hidden`. 날짜·합계는 칸의 `aria-label`이 문장으로 전달 |
| `SealMark` | 실링왁스 표식 | 순수 장식 → `aria-hidden`. 의미는 칸의 `aria-label`에 |

### 주요 구현 결정

**Button**
`fill`은 `--interactive` 면 + `--content-on-fill` 글자 + `--bevel-width` 2px 보더 + `--shadow-hard-sm`. press 시 섀도 제거 + `translate(2px, 2px)`.
`size`는 `sm` 36px / `md` 44px / `lg` 52px. **`sm`은 44px 미만이라 리스트 내부 인라인 액션 전용**이며, 주변 여백을 포함해 44×44 터치 영역을 확보하는 것이 사용 조건이다.
`loading`은 `disabled` + `aria-busy="true"` + 라벨 유지(너비 점프 방지).

**AmountInput**
`type="text"` + `inputMode="numeric"` + 천 단위 콤마 포맷. `type="number"`를 쓰지 않는 이유 — 휠 스크롤·스피너로 값이 의도 없이 바뀌고, 콤마 포함 문자열에서 `valueAsNumber`가 `NaN`이 되며, 한글 IME 활성 상태의 입력 처리가 브라우저마다 다르다.
내부 상태는 문자열, 외부로는 정수(원 단위). 금액은 **축약 없이 원 단위 표기**한다.

**Overlay → BottomSheet / Modal**
네이티브 `<dialog>` + `showModal()`. 포커스 트랩·`::backdrop`·`Esc` 닫기를 브라우저에서 받는다. 직접 처리할 것은 본문 스크롤 락, 닫힘 후 트리거로의 포커스 복귀, `aria-labelledby` 연결. 스와이프 닫기는 범위 제외.

**SegmentedControl vs Tabs — 둘 다 둔다**

- `SegmentedControl` — `role="group"` + 버튼별 `aria-pressed`. 선택이 화면 전체를 재조회하는 **필터**일 때.
- `Tabs` — 진짜 `role="tablist"` + `role="tabpanel"` + 좌우 화살표 이동 + `aria-controls`.

둘을 합치면 `tablist` 계약을 반만 지키는 구현이 나온다. 합치지 않는다.

**ThemePicker**
`fieldset` + `legend` + 네이티브 `input[type=radio]`(시각적 숨김) + 카드형 `label`. 테마는 한 번 고르면 유지되는 **설정값**이라 필터용 `aria-pressed`가 아니라 radio 의미가 맞다.
각 `label`에 `data-theme={id}`를 붙여 카드 안이 해당 테마 토큰으로 해석되게 한다. **JS로 색을 계산하지 않고 CSS만으로 5테마 미리보기가 된다.**
선택 표시는 보더 색 + `--shadow-hard-sm` — 색만이 아니라 형태 변화를 함께 준다.
`localStorage` 영속화 시 `index.html` 인라인 스크립트에서 첫 페인트 전에 `data-theme`을 넣어 깜빡임을 막는다. 저장값이 유효하지 않으면 `original`로 되돌린다.

**PixelSprite**
SVG `rect` 가로 런 병합. 각 칸의 `fill`은 `var(--mascot-*)` 문자열이라 **테마 전환 시 재렌더 없이 CSS로 반영**된다. 아웃라인(4방향)·드롭섀도·베벨 계산은 `useMemo`로 한 번만. `scale`은 **정수만** — 소수 배율에서 픽셀 경계가 흐려진다. 16px 이하에서는 `shadow={false}`.

### 아이콘 방향

- **기능 아이콘은 `lucide-react`로 통일** — 설정·닫기·필터·탭바·드래그 핸들. 의미 전달이 우선이고, 소형 픽셀 아이콘은 12px 그리드에서 형태 판별이 어렵다.
- **픽셀은 반복 그래픽 자산에만** — `LabTag`·`DataTag`·`StatusDot`·`PixelDecor`·금액 숫자·**카테고리 아이콘**. 브랜드 인상은 이쪽에서 만든다.
- **카테고리 아이콘은 이모지를 쓰지 않는다.** 12×12 픽셀 아트로 그리고 영수증 위에서는 단색(`--content`)으로 찍는다. 이모지는 OS마다 모양이 달라 브랜드가 제어할 수 없고, 컬러 이모지가 흑백 인쇄물 위에서 혼자 튄다.
- **아이콘은 격자 안에서 가운데에 놓는다.** 그림의 실제 경계를 기준으로 위아래·좌우 여백을 같게 맞춘다. 격자에 남는 칸이 홀수라 정확히 나뉘지 않으면 **남는 한 칸을 아래에 둔다** — 그림이 기하학적 중심보다 살짝 위에 있을 때 눈에는 가운데로 보인다. 여백은 유닛 단위로만 조정한다. 반 칸을 밀면 픽셀 그리드가 깨져 선이 흐려진다.
- 아이콘을 담는 상자는 **테두리 1px만 두고 바탕은 깔지 않는다.** 상자는 카테고리마다 다른 실루엣 폭을 같은 자리에 세우기 위한 것이고, 면을 채우면 인쇄물 위에 UI 칩이 얹힌 것처럼 보인다.

---

## Do's and Don'ts

### 해야 할 것

- 페이지 캔버스는 `--base`(original `#F5EDDF`)를 쓴다. 순백·회색 배경을 쓰지 않는다.
- 요소 구분은 **1px `--border` 헤어라인**으로 한다. 이 시스템에 떠 있는 카드는 없다.
- **2px 보더와 하드 섀도는 주요 행동과 선택 표시에만** 쓴다. 모든 카드에 깔면 무엇이 눌리는지 알 수 없어진다.
- 채워진 면은 `--interactive`(= `-strong` 단계)를 쓰고 글자는 `--content-on-fill`(크림 고정)을 올린다.
- 원색 `--brand-1/2/3`은 **글자가 올라가지 않는 곳에만** — 면 장식, 차트 채움, 틴트 배경, 브랜드 그래픽.
- 픽셀 서체는 라틴·숫자·기호에만 쓰고 한글은 전부 Pretendard로 보낸다.
- 픽셀 텍스트는 정수 px, 픽셀 스프라이트 확대는 **정수 배율만** 쓴다.
- 지출/수입·상태·차트 색은 테마와 무관하게 고정값을 쓴다.
- 금액·증감은 부호·화살표·텍스트를 항상 병기한다. 색만으로 구분시키지 않는다.
- 도넛 차트 조각 사이에 `--surface` 2px 스트로크를 넣고 범례 또는 직접 라벨을 붙인다.
- 글리치는 **정보가 변하는 순간에만** 쓴다.
- 테마를 바꾸면 UI 토큰·로고 워드마크·마스코트가 **함께** 바뀐다.
- 파생값은 전부 리터럴로 굳힌다.

### 하지 말 것

- `color-mix()` 등 런타임 색 파생을 쓰지 마세요. 값이 코드에서 눈으로 확인되지 않으면 대비 검증을 반복할 수 없습니다.
- 원색 면에 크림 글자를 올리지 마세요. sunny 1.68 / sky 2.15로 대형 텍스트 기준조차 미달입니다.
- 포커스 링을 원색으로 주지 마세요. sunny 1.68 / sky 2.15 / celadon 2.35로 5테마 중 3개가 WCAG 1.4.11(3:1) 미달입니다. `--focus-ring`(= `-strong`)을 씁니다.
- 블러 그림자·그라디언트·외곽 글로우를 추가하지 마세요. 입체감은 베벨 3단 + 드롭섀도로만 만듭니다.
- 픽셀 그래픽을 소수 배율로 확대하지 마세요.
- 장식용 상시 애니메이션을 만들지 마세요. 모션은 상태 변화에만 붙습니다.
- 파비콘·앱 아이콘을 테마에 따라 바꾸지 마세요. 코이니는 MUNIT ORIGINAL 고정입니다.
- 마스코트를 테마와 별개의 상태로 두지 마세요. 5×5 조합의 색 검증이 생기고 불일치 상태가 만들어집니다.
- 새 크로매틱 액센트를 추가하지 마세요. 테마당 브랜드 3색 + 고정 데이터/상태 색이 전부입니다.
- 새 레퍼런스를 볼 때마다 새 화면을 만들지 마세요. 차트 변형·스테퍼·페이지네이션은 기존 화면의 표현과 재사용 컴포넌트로 분류합니다.
- 우표를 칸마다 다른 크기로 그리지 마세요. 그림이 작아져야 할 때는 우표 틀은 두고 안쪽 그림만 줄입니다.
- 실링왁스를 여러 곳에 찍지 마세요. 한 달에 한 곳만 짚기 때문에 의미가 있습니다.
- 주 메뉴를 하단 탭바로 내리지 마세요. 헤더의 문서 탭이 이 시스템의 내비게이션입니다.
- 로고 워드마크와 한글 서브의 간격·자간을 임의로 바꾸지 마세요.

---

## 표면

| 단계 | 토큰 | original 값 | 목적 |
| --- | --- | --- | --- |
| 0 | `--surface` (`--base`) | `#F5EDDF` | 페이지 캔버스. 실험 노트의 종이면 |
| 1 | `--surface-sunken` | `#E8E1D3` | 입력 필드 바닥. 눌려 파인 면 |
| 2 | `--surface-tint` | `#F1D8C9` | 브랜드 강조 배경 |
| 3 | `--surface-raised` | `#F9F4EC` | 카드·바텀시트. 종이 위에 얹힌 종이 |

표면 단계가 얕은 대신 **선과 하드 섀도가 고도를 만든다.** 배경색 차이만으로 층을 표현하지 않는다.

## 고도

| 층 | 처리 |
| --- | --- |
| 카드·시트·리스트 | 1px `--border` 헤어라인. 섀도 없음 |
| 칩·입력 | 1px `--border-subtle` 또는 `--border` |
| 주요 행동 버튼 | 2px `--border` + `--shadow-hard-sm` (`2px 2px 0`) |
| 선택된 탭·선택 표시 | 2px `--border` + 배경 전환 |
| FAB | 2px `--border` + `--shadow-hard-md` (`4px 4px 0`) |
| 모달·바텀시트 | 1px `--border` + `--shadow-hard-lg` (`6px 6px 0`) |
| 오버레이 배경 | `--scrim` `rgb(0 0 0 / 55%)` |
| 눌림 | 섀도 `0 0 0` + `translate(2px, 2px)`. 섀도 없는 요소는 `translate(1px, 1px)` |

## 이미지 — 그래픽 언어 9종

| 요소 | 역할 | 사용 규칙 |
| --- | --- | --- |
| `DOT` | 데이터 / 배경 | 화면 전체를 채우지 않는다. 카드 모서리·헤드 줄의 빈 폭·빈 공간에 제한적으로 |
| `PIXEL` | 아이콘 / 상태 | 반복 그래픽 자산에만. 기능 아이콘은 lucide |
| `GRID` | LAB / 리포트 | 분석·리포트 영역의 구조 표현 |
| `LABEL` | 기록 / 카드 | `[ LAB 001 ]` `[ DATA_082 ]` 형태의 라벨 태그 |
| `GLITCH` | AI / 데이터 변화 | 정보가 변하는 순간에만. 상시 장식 금지 |
| `STICKER` | 챌린지 / 감정 / 강조 | 실험 결과·달성 표시 |
| `STAMP` | 하루의 기록 | 월간 달력의 날짜 칸. 아래 상세 참조 |
| `SEAL` | 경고 / 강조 표식 | 과소비처럼 한 달에 한 곳만 짚는 표시. 남발하지 않는다 |
| `RECEIPT` | 거래 한 건 | 일간 기록의 카드. 아래 상세 참조 |

### STAMP — 우표

> **디자인 디벨롭 필요.** 아래는 지금 초안이 구현한 모습이고, 확정 자산이 아니다. 값·좌표가 아니라 생김새로 적는다.

달력의 날짜 칸에 **그날의 기록이 우표 한 장으로 붙어 있다**는 은유다. 실험 노트에 우표를 붙여 그날을 봉인한 모습.

생김새는 이렇다.

- 세로가 가로보다 조금 긴 직사각형이다. 우편 우표의 비례를 따른다.
- **네 변 모두 톱니(perforation)가 있다.** 가장자리를 일정한 주기로 네모지게 파낸 모양이고, 픽셀 그리드 위에서 만들어지므로 곡선이 아니라 각진 홈이다. 좌우에만 톱니가 있으면 우표로 읽히지 않는다.
- **홈 하나는 한 유닛보다 크다.** 파낸 자리가 잘면 톱니가 아니라 가장자리가 흐려진 선으로 보인다. 홈의 한 변은 그리드 두어 유닛 크기이고, 파인 자리와 남은 자리가 같은 폭으로 번갈아 간다 — 개수가 많은 것보다 하나하나가 우표 구멍으로 읽히는 편이 낫다. 우표가 작아지는 좁은 화면에서는 홈을 한 단계 더 키워야 같은 인상이 유지된다.
- **네 모서리는 파지 않고 남긴다.** 모서리까지 홈이 들어가면 우표가 뜯겨 나간 것처럼 보인다.
- 톱니 실루엣을 **1유닛 잉크 아웃라인이 그대로 따라간다.** 우표 종이색과 달력 칸 바닥이 비슷한 크림색이라 아웃라인이 없으면 윤곽이 사라진다.
- **드롭섀도를 두지 않는다.** 칸마다 우표가 떠 있으면 달력 전체가 부산해진다. 아웃라인만으로 충분하다.
- 우표 안쪽은 종이 여백 → 그림 → 액면가 칸 순서로 채워진다.
- **그림**: 그날 기록에 사진이 있으면 그 사진이, 없으면 **현재 테마의 마스코트**가 들어간다. 사진이 여러 장이면 **그날 가장 먼저 기록한 사진**을 쓴다. 마스코트는 배경이 비어 있어 액면가와 경계가 생기지 않으므로 **사진이 없는 날만** 그림과 액면가 사이를 점선으로 끊는다. 마스코트는 사진보다 한 단계 작게 앉힌다 — 캐릭터가 우표를 꽉 채우면 답답하다. 우표 크기 자체는 어떤 날이든 같아야 한다. 칸마다 우표가 커졌다 작아졌다 하면 달력이 들쭉날쭉해진다.
- **액면가 칸**: 우표 하단의 빈 자리에 **그날의 합계**(수입 − 지출)가 픽셀 서체로 찍힌다. 우표의 액면가 자리를 그대로 쓴 것이다. 금액은 원 단위 그대로, 부호를 앞에 붙인다. 좁은 화면에서 한 줄에 안 들어가면 **잘라 내지 말고 두 줄로 접는다.** 끊는 자리는 **콤마 뒤로 한정한다** — 자릿수 한가운데서 끊기면 금액으로 읽히지 않는다. 접힌 줄이 우표 밖으로 새지 않도록 액면가 칸 자체를 그만큼 키운다. **글자는 그 칸 안에서 가로·세로 모두 가운데에 앉힌다.** 칸은 두 줄을 기준으로 잡혀 있으므로, 한 줄짜리 금액이 칸 위쪽에 붙어 버리면 우표 아래 여백만 넓어 보인다.
- 기록이 없는 날에는 우표를 붙이지 않는다. 빈 점선 칸으로 둔다.

아웃라인은 픽셀 그리드에서 1유닛이 최소라 두께를 직접 줄일 수 없다. **그림을 2배 그리드로 옮겨** 캔버스 유닛 수를 두 배로 만든다 — 유닛이 절반이 되면 아웃라인도 절반으로 가늘어진다. 여백만 늘리는 것으로는 눈에 띄는 차이가 나지 않는다.

**톱니는 이 축소를 따라가지 않는다.** 아웃라인은 가늘수록 정갈해 보이지만 톱니는 가늘어지면 그냥 사라진다. 그리드를 잘게 쪼갠 뒤 홈은 여러 유닛 크기로 되돌려 잡는 것이 지금의 답이다.

디벨롭할 지점 — 톱니의 주기와 깊이, 종이 여백의 리듬, 액면가 자리의 표현(지금은 테두리 없음), 사진이 없는 날 마스코트의 포즈·표정 변화 여부.

### SEAL — 실링왁스

> **디자인 디벨롭 필요.** 아래는 지금 초안이 구현한 모습이고, 확정 자산이 아니다.

한 달 중 **지출이 가장 컸던 날**에 찍는 봉인이다. 편지를 밀랍으로 봉하듯, 그날을 따로 표시해 둔다는 뜻이다. 달력 칸의 우상단 바깥에 살짝 겹쳐 붙는다.

생김새는 이렇다.

- 완전한 원이 아니다. **녹은 밀랍이 눌려 퍼진 덩어리**라 가장자리가 좌우 비대칭으로 울퉁불퉁하다. 원형 도형처럼 보이면 실패다.
- 덩어리 아래로 **흘러내린 왁스 줄기**가 한두 가닥 떨어진다. 길이가 서로 달라야 흘러내린 느낌이 산다.
- 위쪽 한 유닛에 하이라이트, 아래쪽 한 유닛에 음영이 들어가 덩어리가 부풀어 보인다. 로고·마스코트와 같은 베벨 3단 규칙이다.
- 1유닛 잉크 아웃라인과 드롭섀도가 있다.
- 가운데에 **음각 문양** `!` 가 찍힌다. 경고의 뜻이 브랜드 `M` 봉인보다 직관적이라 이쪽으로 정했다.
- 색은 브랜드 원색 계열을 쓴다. 글자가 올라가지 않는 면이다.

디벨롭할 지점 — 흘러내림의 방향과 가닥 수, 눌린 자국의 질감 표현, 달성·절약처럼 반대 의미의 봉인이 필요한지.

### RECEIPT — 영수증

> **디자인 디벨롭 필요.** 아래는 지금 초안이 구현한 모습이고, 확정 자산이 아니다.

일간 기록의 거래 한 건은 **영수증 한 장**이다. 모서리가 둥근 카드가 아니라, 가게에서 받아 든 종이 조각이다.

생김새는 이렇다.

- **위와 아래를 다르게 둔다.** 양쪽이 다 찢겨 있으면 어디서 뜯었는지 읽히지 않는다. 윗변은 프린터에서 가지런히 나온 쪽이라 **직선**이고, 아랫변만 **손으로 뜯어 낸 결**이다. 좌우 변은 직선, 모서리는 각진다.
- **기준 인상은 '감열지를 뜯은 잔 결'이다.** 편의점에서 받은 얇은 영수증을 손으로 죽 뜯었을 때 남는, 잘고 촘촘한 결. 두꺼운 마분지가 크게 찢긴 모습이 아니다.
- **그래서 톱니는 잘고 촘촘하다.** 카드 한 장 폭에 **40개** 남짓이 들어간다. 하나하나가 눈에 띄기 시작하면 이미 '찢김'이지 '뜯김'이고, 반대로 더 촘촘해지면 결이 하나의 흐린 선으로 뭉친다.
- **깊이는 얕고, 모든 톱니가 같다.** 4px을 넘지 않는다. 깊게 파면 뜯긴 결이 아니라 아래가 해져서 너덜거리는 종이로 보인다. 개수·깊이·간격을 무작위로 흔들지 않는다 — 이 크기에서는 불규칙이 결로 읽히지 않고 가장자리만 지저분해진다.
- **대신 톱니가 한 방향으로 기울어 있다.** 골이 산과 산 사이 한가운데가 아니라 한쪽으로 치우쳐 있어, 톱니 한 짝의 한쪽 면은 가파르고 반대쪽 면은 완만하다. 아랫변 전체를 멀리서 보면 `/ / / /` 처럼 같은 방향으로 기운 결이 죽 이어진다. 좌우 대칭인 V 자 지그재그는 기계로 재단한 자국이지, 손이 한 방향으로 당겨 뜯은 자국이 아니다.
- **뜯긴 실루엣을 1px 잉크 선이 그대로 따라간다.** 사각형에 선을 두르고 그 안을 찢는 것이 아니라, 찢긴 모양 자체에 윤곽이 생긴다.
- 종이색은 카드와 같은 `--surface-raised`다. 펼침 영역도 **같은 종이색**이다 — 별도 패널이 아니라 같은 종이 위에 이어서 인쇄된 것이기 때문이다.
- 접힘/펼침을 가르는 **절취선은 1px 점선**이고, 카드 끝까지 가지 않고 안쪽 여백만큼 물러난다.
- 영수증 안의 글자는 인쇄물이라 **14px 아래로 내려가지 않는다.** 금액만 픽셀 서체로 크게 찍힌다. 하단에는 전표 번호 자리에 기록 식별자(`DATA_082`)가 앉는다.
- 영수증끼리는 넉넉히 띄운다. 찢긴 변이 서로 맞닿으면 한 장인지 두 장인지 읽히지 않는다.

톱니 수·깊이·기울기·인상은 **확정**이다. 디벨롭할 지점 — 기울기의 각도, 종이 질감·인쇄 번짐의 표현 여부, 절취선을 실제 구멍 뚫린 점선으로 갈지.

마스코트·로고는 모두 **픽셀 아트**다. 베벨 3단(상단 `-hl` / 하단 `-shade`) + `--line` 1유닛 아웃라인 + 드롭섀도로 입체를 만든다. 사진은 쓰지 않는다. 시각 언어는 "실험 노트에 붙인 픽셀 스티커"다.

로고 자산은 테마당 4종(Lockup / Wordmark / Compact / App icon) × 5테마 = SVG 20개. 워드마크의 글자별 색 배정은 `M·u·n·i·t` 순으로 Primary → Secondary → Accent → Primary → Secondary이며 **테마가 바뀌어도 고정**이다.

## 레이아웃 — 화면 구조

Phase 1은 고유 화면 틀 **6종**, Phase 2에서 **8종**이 된다. "화면 틀"은 고유한 목적과 구성을 가진 설계 단위이며 URL 수·구현 파일 수와 같지 않다.

| 코드 | 화면 | 보기·상태 | Phase |
| --- | --- | --- | --- |
| `R1` | 기록 | 월간 / 주간 | 1 |
| `F1` | 기록 작성·수정 | 기록 추가 / 거래 수정 / 반복 규칙 | 1 |
| `A1` | 분석 | 요약 / 항목 분석 (+예산 P2, +리포트·AI P3) | 1 |
| `S1` | 설정 | 설정 | 1 |
| `M1` | 기록 관리 | 카테고리 / 결제수단 / 고정 거래 | 1 |
| `U1` | 인증 | 로그인 / 회원가입 | 1 |
| `E1` | 소비 실험 목록 | 진행 중 / 새 실험 / 지난 실험 | 2 |
| `E2` | 소비 실험 상세 | 시작 전 / 진행 중 / 종료 후 | 2 |

**주 메뉴는 Phase 1에서 3개(기록·분석·설정), Phase 2에서 4개**(+소비 실험)다. 홈은 `R1`이고 첫 화면은 **월간 우표 달력**이다.

### 공통 헤더

전 화면이 같은 헤더를 쓴다. 위에서 아래로 두 줄이다.

1. **브랜드 줄** — 로고 락업, 그 옆에 세로선으로 나눈 브랜드 캡션(**머닛** / 내 소비 연구소), 오른쪽 끝에 **현재 테마**와 설정. 늘 같은 값을 읊는 상태 문구는 두지 않는다.
2. **주 메뉴 줄** — 문서 탭 모양의 탭이 나란히 놓이고, 탭 줄 아래를 2px 선이 가로지른다. 선택된 탭은 2px 보더를 두르고 **밑변만 본문 색으로 덮어** 본문과 이어져 보인다. 서류철에서 탭을 뽑아 든 모습이다.

### R1의 2단 배치

기록 화면은 **달력과 일간 기록을 나란히 놓는다.** 날짜를 고르면 화면이 넘어가지 않고 옆에서 그날의 기록이 바뀐다. 달력 → 일간 → 거래로 화면을 갈아타던 흐름을 한 화면에 눌러 담은 것이다.

- 왼쪽이 달력(주간 보기에서는 날짜 그룹 목록), 오른쪽이 폭이 고정된 일간 기록이다.
- **머리글은 달력과 같은 카드 안 맨 위에 얹는다.** 이번 달 실험 번호와 상태 표시만 한 줄로 두고 아래를 1px 선으로 끊는다. 따로 떠 있는 카드 두 장이 아니라 한 장의 기록지로 읽혀야 한다.
- **머리글에는 '기록된 지출'과 '기록된 수입'만 둔다.** 그 기간에 얼마가 기록됐는지는 달력을 읽기 전에 필요한 값이다. 라벨은 본문 서체, 금액은 픽셀 서체에 부호를 병기한다.
- **이전 기간 대비 같은 비교 배지는 기록 화면에 두지 않는다.** 비교는 분석 화면이 맡는다. 달력 위에 비교 수치를 다시 쌓지 않는다.
- **화면 제목을 따로 두지 않는다.** 주 메뉴 탭이 이미 어느 화면인지 알려 준다. 보기 전환은 필터와 성격이 같으므로 기간·필터 줄 맨 오른쪽에 붙인다.
- 달력의 요일 줄은 **위아래 선으로 가두고 테마별 브랜드 틴트를 깐다.** 테마를 바꾸면 달력의 머리도 함께 바뀐다. 글자는 `--content`로 올려 대비를 확보한다.
- **달력이 좁아지면 안 된다.** 옆에 칸을 만들기 위해 본문 폭을 먼저 넓혔다.
- 일간 기록 위에는 `[ DAILY RECORD ]` 라벨과 선택한 날짜를 픽셀 서체로 적는다. 관측 기록지의 머리글이다. 그 아래 **'이날 기록된 지출'** 과 합계를 한 줄에 마주 놓고, 수입이 있는 날만 같은 모양의 줄을 한 단계 작게 덧붙인다. **머리글 전체를 2px 선 하나로 끊어** 아래의 기록 낱장과 가른다.
- 좁은 화면에서는 2단을 풀고 일간 기록이 달력 아래로 내려간다. 날짜를 고를 때 화면이 튀지 않도록 스크롤을 강제로 옮기지 않는다.

**주 메뉴는 헤더에 둔다. 하단 탭바를 쓰지 않는다.** 좁은 화면에서는 탭이 폭을 나눠 갖고, 브랜드 캡션과 상태 표시는 숨는다.

**헤더 오른쪽에는 '지금 쓰는 테마'를 건다.** Theme Lab 카드와 같은 모양(마스코트 + 테마명 + 마스코트명)이라, 설정에서 고른 것이 헤더에 그대로 걸려 있다는 게 읽힌다. 테마가 이 제품의 성격을 드러내는 장치이므로 늘 보이는 자리에 두고, 누르면 설정의 Theme Lab 으로 보낸다.

**기록 추가는 주 메뉴 탭이 아니라 공통 행동이고, 전 화면대에서 우하단 FAB가 맡는다.** 헤더 자리를 테마 표시에 내주었다. 같은 행동을 두 곳에서 동시에 보여주지 않는다.

### 보기 · 보조 패널 · 공통 상태

- **보기**: 같은 목적 아래 기간·분류·분석 깊이를 바꾸는 상태. 새 화면을 만들지 않는다. R1의 보기는 월간·주간 둘이다 — **월간은 우표 달력, 주간은 날짜 그룹 목록**이다. 따로 두려던 목록 보기는 주간 보기가 그 역할을 맡아 없앴다.
- **보조 패널**: 기간·필터 / 날짜·시간 / 카테고리·결제수단 선택 / 계산기·환율 계산기 / 프로필·Theme Lab / 예산 설정 / AI 질문. 한 작업을 마치고 **원래 맥락으로 돌아간다.**
- **공통 상태**: 빈 결과·오류·로딩·성공·실행 전 확인. 별도 화면이 아니라 **발생 영역에서** 처리한다.

모바일은 시트·전체 높이 패널, 데스크톱은 팝업·측면 패널을 쓸 수 있다. 패널을 합쳤다는 이유로 입력 단계가 늘어나면 안 된다. 깊은 중첩은 같은 패널의 단계 전환으로 처리하고, 뒤로 가면 초안을 복원한다. **뒤로 가기와 닫기 동작을 구분한다.**

### 화면 간 이동

```
A1 분석 → (기간·카테고리·결제수단 조건 전달) → R1 목록
R1 거래 카드 펼침 → 수정 → F1 → 저장 → 같은 기록 위치로 복귀
S1 → M1 → 고정 거래 규칙 등록·수정 → F1 반복 규칙 모드
E2 → 관련 기록 → R1 목록
```

일간 화면을 중간 경유지로 강제하지 않는다. 한쪽에서 바꾼 필터가 다른 화면의 복귀 상태를 임의로 덮어쓰지 않는다.

---

## 접근성 기준

| 항목 | 기준 | 확보 방법 |
| --- | --- | --- |
| 본문 텍스트 대비 | 4.5:1 | `--content` 11.72~13.78, `--content-muted` 최저 5.11 |
| 채워진 면 위 글자 | 4.5:1 | `--content-on-fill` 최저 5.32 |
| 상태·데이터 색 | 4.5:1 | 최저 4.61 |
| 색 단독 의존 | 금지 | `Amount`·`Badge`·`StatusDot`이 부호·텍스트 자동 병기 |
| 터치 타깃 | 44×44 | `Button` `md` 이상 기본. `sm`은 여백 포함 44 확보 조건 |
| 포커스 표시 | 3:1 | `--focus-ring`(`-strong`) 2px outline + 2px offset. **원색 금지** |
| 모션 | reduced-motion 대응 | 글리치·스텝·펄스 전면 정지 |
| 오버레이 키보드 | 트랩·Esc·복귀 | `<dialog>` + 복귀 포커스 직접 처리 |
| 폼 라벨 | 필수 | `Labelled` 타입으로 컴파일 강제 |

---

## 에이전트 프롬프트 가이드

### 빠른 색 참조 (MUNIT ORIGINAL)

- 배경: `#F5EDDF` (`--surface`)
- 카드 표면: `#F9F4EC` (`--surface-raised`)
- 입력 바닥: `#E8E1D3` (`--surface-sunken`)
- 텍스트: `#24211D` (`--content`) / 보조 `#5F5A53` (`--content-muted`)
- 보더: `#3C3730` (`--border`) — 2px
- 브랜드 원색: `#D95845` (면·그래픽 전용)
- 채워진 액션: `#993E31` (`--interactive`) + 크림 글자 `#F5EDDF`
- 지출 `#8D3627` · 수입 `#37624A` — 테마 무관 고정

### 컴포넌트 예시 프롬프트

1. **기본 액션 버튼 만들기** — background `var(--interactive)`, text `var(--content-on-fill)`, border `2px solid var(--border)`, border-radius `var(--radius-sm)` 4px, box-shadow `2px 2px 0 var(--border)`, min-height 44px, font Pretendard 600. hover는 `var(--interactive-hover)`, press는 box-shadow `0 0 0` + `translate(2px, 2px)`. 원색 `--brand-1`을 배경으로 쓰지 않는다. **보조 버튼은 1px 헤어라인에 섀도 없이** 만든다.

2. **기록 카드 만들기** — background `var(--surface-raised)`, border `1px solid var(--border)`, radius `var(--radius-sm)` 4px, padding `var(--space-3)`, **섀도 없음**. 상단에 `[ DATA_082 ]` 라벨 태그(MonaS 12px), 금액은 MonaS 24px + 부호 병기, 카테고리는 Pretendard 0.875rem. 블러 그림자 없음.

3. **금액 표시(Amount) 만들기** — font `var(--font-amount)`(MonaS10x12), size `var(--text-pixel-md)` 24px 고정, 지출은 `var(--data-expense)` + `−` 부호, 수입은 `var(--data-income)` + `+` 부호. 천 단위 콤마, 원 단위 표기(축약 금지). `aria-label`에 전체 금액 문자열을 넣는다. 색만으로 구분시키지 않는다.

4. **테마 선택 카드(ThemePicker) 만들기** — `fieldset` + `legend` + 숨긴 `input[type=radio]` + 카드형 `label`. 각 label에 `data-theme={id}`를 붙여 카드 내부가 해당 테마 토큰으로 그려지게 한다. 카드 안에는 마스코트 픽셀 스프라이트(`aria-hidden`) + 테마명 + 마스코트명 텍스트. 선택 시 보더 색 변경 + `2px 2px 0` 섀도 추가로 형태가 함께 변한다.

5. **상태 표시(StatusDot) 만들기** — `● RECORDING` 형태로 픽셀 도트와 텍스트를 **항상 함께** 출력. font MonaS `var(--text-pixel-sm)` 12px, 색은 `--info` / `--warning` / `--success` 고정값. `●` 기호만 단독으로 쓰지 않는다.

6. **월간 달력의 우표 칸 만들기** — 날짜 칸은 기록이 있으면 1px 실선, 없으면 **점선** 테두리다. 기록이 있는 칸에만 우표를 붙인다. 우표는 세로로 조금 긴 직사각형에 **네 변 전부 톱니**가 파여 있고(홈 하나는 한 유닛보다 크게, 모서리는 남긴다), 톱니 실루엣을 1유닛 잉크 아웃라인이 따라간다. **드롭섀도는 두지 않는다** — 칸마다 우표가 떠 있으면 달력이 부산해진다. 우표 안은 종이 여백 → 그림 → 액면가 칸 순이다. 그림은 사진이 있으면 사진, 없으면 현재 테마의 마스코트이고 **마스코트는 사진보다 한 단계 작게** 앉힌다. 우표 크기는 어떤 날이든 같다. 액면가 칸은 우표 하단의 **테두리 없는 빈 자리**이고 그 안에 그날 합계를 부호와 함께 원 단위로, 가로·세로 가운데에 찍는다. 곡선·블러를 쓰지 않고 전부 픽셀 그리드 위에서 만든다.

7. **과소비 실링왁스 만들기** — 한 달 중 지출이 가장 컸던 날의 칸 **우상단 바깥에 겹쳐** 붙인다. 완전한 원이 아니라 눌려 퍼진 밀랍 덩어리라 가장자리가 좌우 비대칭으로 울퉁불퉁하고, 아래로 흘러내린 왁스 줄기가 한두 가닥 길이를 달리해 떨어진다. 위쪽 한 유닛 하이라이트·아래쪽 한 유닛 음영으로 부풀리고, 1유닛 잉크 아웃라인과 드롭섀도를 둔다. 가운데에 음각 문양을 새긴다. 색은 브랜드 원색 계열. 한 달에 한 곳에만 찍는다.

8. **바텀시트 만들기** — 네이티브 `<dialog>` + `showModal()`. background `var(--surface-raised)`, border-top `2px solid var(--border)`, radius `8px 8px 0 0`, box-shadow `6px 6px 0 var(--border)`, `::backdrop`은 `var(--scrim)`. 닫으면 트리거로 포커스를 되돌린다.

---

## 소비연구소 은유

전체 디자인 시스템은 **"내 소비 연구소"** 은유를 중심으로 구성된다. 크림 캔버스는 실험 노트의 종이면이고, 카드는 그 위에 붙인 기록 라벨이며, `[ LAB 001 ]`·`[ DATA_082 ]` 태그는 모든 기록이 관측 데이터임을 반복해 알린다. 픽셀 서체로 찍힌 금액은 계측기 판독값이고, 글리치는 수치가 갱신되는 순간의 신호다. 2px 잉크 보더는 스탬프 테두리이고, `2px 2px 0` 하드 섀도는 인쇄물이 종이에 얹힌 두께다.

이것은 장식이 아니라 **모든 컴포넌트 선택의 근거**다. 블러가 없는 것은 종이에 유리 질감이 없기 때문이고, 픽셀이 정수 배율인 것은 인쇄 해상도가 고정이기 때문이며, 테마가 5종인 것은 "브랜드는 하나지만 사용자가 연구소의 분위기를 바꿔 끼운다"는 구조 때문이다.

새 화면을 만들 때는 마케팅 랜딩이 아니라 **"기록을 남기는 노트"** 또는 **"관측 결과를 읽는 계기판"** 으로 표현한다.

전체 분위기: **2000년대 개인 홈페이지의 재미 + 연구소의 데이터 감성 + 소비 다이어리의 기록성.**

## 모션 성격

모션은 짧고 기계적이다. 마이크로 인터랙션은 `--duration-fast` 80ms ~ `--duration-normal` 160ms에 `--ease-out`을 쓴다. 픽셀·글리치 전환만 `steps(4, end)`로 **끊어서** 움직인다 — 픽셀 그래픽에 연속 보간을 적용하면 중간 프레임이 흐려져 시스템 전체의 전제를 깬다.

눌림은 이징이 아니라 **위치 이동**으로 표현한다(섀도 제거 + `translate(2px, 2px)`). 장식용 상시 애니메이션은 만들지 않는다. 글리치는 정보가 변하는 순간에만 붙는다.

`prefers-reduced-motion: reduce`에서는 글리치·스텝·펄스가 전면 정지하고 값이 즉시 치환된다.

## 인접 인상

실제 브랜드 레퍼런스는 확정된 것이 없다. 원본 문서가 규정한 인상 키워드는 아래 넷이다.

- **Retro Web** — 2000년대 개인 홈페이지의 손맛
- **Stationery** — 문구·라벨·스탬프의 물성
- **Consumer Lab** — 관측·계측·실험 기록의 태도
- **Personal Diary** — 매일 쌓이는 개인 기록

핵심은 "레트로처럼 보이는 것"이 아니라 **"Munit만의 UI 문법을 만드는 것"** 이다.

---

## 빠른 시작

### 파일 구조

```
frontend/src/styles/
  index.css        @import 순서: fonts → palette → tokens → reset
  reset.css        박스사이징·마진·포커스 링·visually-hidden
  fonts.css        @font-face
  palette.css      원시 팔레트 — [data-theme] 5블록. 색 변경은 이 파일만 수정
  tokens.css       역할 토큰 — :root, [data-theme]에 선언
  graphics.css     DOT 패턴·베벨·픽셀 엣지 공통 유틸
```

`reset.css`가 `var()`로 토큰을 참조하므로 **로드 순서를 지켜야 한다.**

### CSS 커스텀 속성

```css
/* palette.css — 원시 팔레트 (original만 발췌, 나머지 4테마는 위 5테마 표 참조) */
[data-theme="original"] {
  --brand-1: #d95845;
  --brand-1-strong: #993e31;
  --brand-1-hl: #e7978c;
  --brand-1-shade: #b24839;
  --brand-2: #e5b34c;
  --brand-2-strong: #725926;
  --brand-2-hl: #efd090;
  --brand-2-shade: #bc933e;
  --brand-3: #7f9255;
  --brand-3-strong: #5a673c;
  --brand-3-hl: #b0bb96;
  --brand-3-shade: #687846;
  --base: #f5eddf;
  --ink: #24211d;
  --line: #3c3730;
  --raised: #f9f4ec;
  --sunken: #e8e1d3;
  --tint: #f1d8c9;
  --muted: #5f5a53;
  --subtle: #bab4a9;
  --hover: #8b3b2f;
  --press: #7d372c;
  --logo-1: #d95845;
  --logo-2: #c09640;
  --logo-3: #7f9255;
  --logo-border: #3c3730;
}

/* tokens.css — 역할 토큰
   선택자가 `:root, [data-theme]`인 이유: var()는 선언된 요소에서 치환되므로
   :root에만 선언하면 하위의 data-theme 미리보기가 루트 테마 값으로 해석된다. */
:root,
[data-theme] {
  /* 표면 */
  --surface: var(--base);
  --surface-raised: var(--raised);
  --surface-sunken: var(--sunken);
  --surface-tint: var(--tint);
  --scrim: rgb(0 0 0 / 55%);

  /* 내용 */
  --content: var(--ink);
  --content-muted: var(--muted);
  --content-on-fill: var(--base);
  --content-link: var(--brand-1-strong);

  /* 경계 */
  --border: var(--line);
  --border-strong: var(--ink);
  --border-subtle: var(--subtle);

  /* 상호작용 */
  --interactive: var(--brand-1-strong);
  --interactive-hover: var(--hover);
  --interactive-press: var(--press);
  --focus-ring: var(--brand-1-strong);

  /* 데이터 — 테마 무관 고정 */
  --data-expense: #8d3627;
  --data-income: #37624a;
  --data-neutral: #5a5249;
  --chart-1: #993e31;
  --chart-2: #604d1a;
  --chart-3: #476447;
  --chart-4: #345767;
  --chart-5: #9b3c58;

  /* 상태 — 테마 무관 고정 */
  --danger: #94231d;
  --danger-surface: #edddcf;
  --warning: #664c12;
  --warning-surface: #eae0cf;
  --success: #275a3a;
  --success-surface: #e5e1d2;
  --info: #33607f;
  --info-surface: #e5e2d7;

  /* 마스코트 */
  --mascot-1: var(--brand-1);
  --mascot-1-hl: var(--brand-1-hl);
  --mascot-1-shade: var(--brand-1-shade);
  --mascot-2: var(--brand-2);
  --mascot-2-hl: var(--brand-2-hl);
  --mascot-2-shade: var(--brand-2-shade);
  --mascot-3: var(--brand-3);
  --mascot-3-hl: var(--brand-3-hl);
  --mascot-3-shade: var(--brand-3-shade);
  --mascot-face: var(--raised);
  --mascot-line: var(--line);
  --mascot-blush: #f2a598;

  /* 실링왁스 — 마스코트 토큰을 빌려 쓰지 않고 따로 둔다 */
  --seal-1: var(--brand-1);
  --seal-1-hl: var(--brand-1-hl);
  --seal-1-shade: var(--brand-1-shade);
  --seal-line: var(--line);
}

/* 로고 워드마크 베벨. 로고 전용 대비 보정값이라 --brand-* 와 다르다.
   테마별 실제 값은 munit-logo-system.md 를 따른다 */
[data-theme='original'] {
  --logo-1-hl: #e7978c; --logo-1-shade: #b24839;
  --logo-2-hl: #d8be89; --logo-2-shade: #9d7b34;
  --logo-3-hl: #b0bb96; --logo-3-shade: #687846;
}

:root {
  /* 서체 */
  --font-display: "MonaS10x12", ui-monospace, SFMono-Regular, monospace;
  --font-body: "Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  --font-amount: var(--font-display);

  /* 픽셀 — 비트맵이므로 정수 px 고정 */
  --text-pixel-sm: 12px;
  --text-pixel-md: 24px;
  --text-pixel-lg: 36px;

  /* 본문 — rem */
  --text-body-xs: 0.75rem;
  --text-body-sm: 0.875rem;
  --text-body-md: 1rem;
  --text-body-lg: 1.125rem;
  --text-body-xl: 1.5rem;

  --leading-tight: 1.2;
  --leading-normal: 1.6;

  --weight-regular: 400;
  --weight-semibold: 600;
  --weight-bold: 700;

  /* 간격 — 4px 그리드 */
  --space-0: 0;
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-10: 2.5rem;
  --space-12: 3rem;
  --space-bevel: 2px; /* 그리드 예외 — 보더·섀도 오프셋 정렬 전용 */

  /* 반경 — 기본은 --radius-sm 4px */
  --radius-none: 0;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 999px;
  --radius-appicon: 25%;

  /* 고도 — 블러 없음. 일반 구획은 헤어라인, 주요 행동만 2px + 하드 섀도 */
  --hairline: 1px;
  --bevel-width: 2px;
  --shadow-hard-sm: 2px 2px 0 var(--border);
  --shadow-hard-md: 4px 4px 0 var(--border);
  --shadow-hard-lg: 6px 6px 0 var(--border);

  /* 모션 */
  --duration-fast: 80ms;
  --duration-normal: 160ms;
  --duration-slow: 240ms;
  --ease-step: steps(4, end);
  --ease-out: cubic-bezier(0.2, 0.8, 0.3, 1);

  /* z-index */
  --z-base: 0;
  --z-sticky: 10;
  --z-overlay: 100;
  --z-sheet: 110;
}

@media (prefers-reduced-motion: reduce) {
  /* 글리치·스텝 애니메이션·스켈레톤 펄스 전면 정지 */
}
```

### `@font-face`

```css
@font-face {
  font-family: "MonaS10x12";
  src: url("/fonts/MonaS10x12.woff2") format("woff2");
  font-weight: 400;
  font-display: block; /* ※ swap과 비교 실측 후 확정 (R2) */
  unicode-range:
    U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20A9, U+2190-21FF,
    U+2200-22FF, U+2460-24FF, U+25A0-25FF, U+2600-26FF, U+2700-27BF;
}

@font-face {
  font-family: "Pretendard";
  src: url("/fonts/Pretendard-Regular.subset.woff2") format("woff2");
  font-weight: 400;
  font-display: swap;
}
/* SemiBold 600, Bold 700 동일 패턴 */
```

### 스타일링 규약

**Tailwind를 쓰지 않는다.** 컴포넌트는 CSS Modules(`Button.tsx` + `Button.module.css`)로 작성하고, 모듈 안에서는 **역할 토큰만** 참조한다. 팔레트 변수(`--brand-*`, `--base` 등)를 컴포넌트에서 직접 쓰지 않는다 — 다크 팔레트를 나중에 끼울 때 컴포넌트 CSS를 건드리지 않기 위해서다.

### 검증

`/styleguide`(dev 전용, 프로덕션 번들 제외)에서 확인한다.

1. 5테마 전환하며 **대비 경고 배지 0건**. 색 칩의 대비는 문서에 적은 수치가 아니라 **런타임 계산값**으로 표기한다.
2. 컴포넌트별 정상 / 로딩 / 에러 / 빈 / 비활성 / 포커스 상태 전수 확인.
3. 키보드만으로 바텀시트·모달 개폐, 닫은 뒤 트리거로 포커스 복귀.
4. `prefers-reduced-motion: reduce` 강제 후 글리치·스켈레톤 정지.
5. 도넛 차트에서 인접 조각이 스트로크로 분리되는지, 라벨 없이 렌더되는 경로가 없는지.
6. `ThemePicker` — 5개 카드가 각자 자기 테마 색으로 그려지는지, 선택 즉시 화면 테마·마스코트가 함께 바뀌는지, 새로고침 후 유지되는지, 어떤 테마에서도 파비콘·앱 아이콘은 코이니 그대로인지.

---

## 미결 — 이 문서로 확정하지 않는 것

| # | 항목 | 영향 |
| --- | --- | --- |
| T3 | 그래픽 사용량 | `DotPattern`·`PixelDecor` 배치 규칙 |
| T7 | 우표 디자인 디벨롭 | 톱니 주기·깊이, 종이 여백 리듬, 액면가 자리의 표현 |
| T10 | 영수증 디자인 디벨롭 | 톱니 40개·깊이 4px·한 방향 기울기·'감열지 잔 결'은 **확정**. 종이 질감, 절취선 표현은 미결 |
| T8 | 실링왁스 디자인 디벨롭 | 음각 문양은 `!` 로 확정. 흘러내림 방향·가닥 수, 눌린 질감은 미결 |
| T9 | ~~달력 주 시작 요일~~ | **일요일로 확정**(2026-09-12) |
| T4 | 홈 요약 카드 시각 위계 | `--text-pixel-*` 실제 채택, R1 레이아웃 |
| T5 | 픽셀 아이콘 자산 제작 범위·그리드 | `brand/` 하위 아이콘 |
| T6 | 다크 팔레트 | `[data-scheme='dark']` 블록 (구조만 확보) |
| R2 | MonaS `font-display` `block` vs `swap` 실측 | 느린 회선 금액 레이아웃 흔들림 |
| R7 | 마스코트 명칭 정리 (코이니/머니 vs Pixel Friends 6종) | 문서 용어 |
| R8 | 쪼꼬미(original)와 대표 심볼 코이니의 색 계열 중복 | 설정 화면 혼동 여부 |
| — | `--content-max-width` 720px. `--tabbar-height` 는 하단 탭바 폐지로 **2026-09-14 에 토큰째 제거**했다 | 정리 완료 |
| — | 다크 배경용 로고 역색·1색 모노 버전 | 필요 시 추가 |

**T4가 미정인 동안**: 홈 요약의 지출·수입은 같은 픽셀 크기로 두되, 자릿수가 큰 수입이 더 커 보이는 문제를 시안에서 확인한 뒤 단계를 나눈다. 토큰만 교체하면 전 화면에 반영되는 구조를 유지한다.
