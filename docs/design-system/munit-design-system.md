# Munit 디자인 시스템 (2026-09-11)

`munit-color-system.md`(브랜드 색·그래픽 언어)와 `munit-logo-system.md`(로고 규격)를 근거로, 프론트엔드가 실제로 참조할 **토큰 체계·컴포넌트 계약·접근성 기준**을 정의한다.

> **2026-09-12 개정** — 테마 모드(색 테마 + 마스코트) 추가. §1, §3, §5-4(신규), §6, §8, §10~14.

## 문서 위치

| 문서                    | 역할                                               |
| ----------------------- | -------------------------------------------------- |
| `munit-color-system.md` | 브랜드 색 원본, 그래픽 언어 6종 정의               |
| `munit-logo-system.md`  | 로고 픽셀 규격, 베벨·섀도 공식, 색 보정 규칙       |
| **이 문서**             | 위 두 문서를 UI 토큰·컴포넌트 계약으로 번역한 결과 |

색 원본이 바뀌면 `munit-color-system.md`를 먼저 고치고 이 문서의 파생값을 재산출한다. 역방향으로 고치지 않는다.

---

## 1. 범위

**이번에 정의하는 것**

- 색 토큰 2계층 (원시 팔레트 / 역할 토큰), 5테마 전 값
- 테마 모드 — 색 테마와 마스코트의 1:1 매핑, 설정 화면 선택 (§5-4)
- 서체 자산·`@font-face`·타이포 토큰
- 간격·반경·고도·모션·z-index 토큰
- 프리미티브 컴포넌트 목록과 API 계약
- 접근성 기준 (대비·터치 타깃·키보드·모션)
- `/styleguide` 쇼케이스
- 기존 `global.css` 마이그레이션 경로

**정의하지 않는 것 (§2 참조)**

- 화면의 시각 방향 — 여백 리듬, 정보 밀도, 실제로 채택할 반경 값, 그래픽 사용량
- 픽셀 아이콘 자산 제작
- 다크 모드 팔레트 (구조만 확보)
- 마스코트(코이니/머니) 결합 그래픽 — 테마 모드의 단독 마스코트(§5-4)는 범위에 포함. 명칭 확인 필요(R7)

---

## 2. 보류 항목 — 레퍼런스·기획 선행 필요

아래는 시각 레퍼런스나 별도 기획 없이 결정하면 근거 없는 값이 박히므로 **의도적으로 비워 둔다.** 레퍼런스 확보 후 이 문서에 절을 추가한다.

| #   | 항목                   | 왜 지금 못 정하는가                                            | 영향 받는 토큰·컴포넌트                                    |
| --- | ---------------------- | -------------------------------------------------------------- | ---------------------------------------------------------- |
| T1  | 여백 리듬·정보 밀도    | 카드가 촘촘한지 여유로운지는 레퍼런스 없이는 임의값이 된다     | `--space-*` 중 실제 채택 조합, `Card`·`ListItem` 내부 패딩 |
| T2  | 반경 채택값            | 토큰은 뽑아 뒀으나 0에 가깝게 갈지 8px로 갈지는 시각 방향 문제 | `--radius-*`, 전 컴포넌트                                  |
| T3  | 그래픽 사용량          | 색 시스템 문서가 "제한적으로"라고만 규정                       | `DotPattern`·`PixelDecor` 배치 규칙                        |
| T4  | 홈 요약 카드 시각 위계 | 금액·증감 배지·기간 칩의 크기 대비가 미정                      | `--text-pixel-*` 중 실제 채택, `HomePage` 레이아웃         |
| T5  | 픽셀 아이콘 자산       | §9-2 결정에 따라 그래픽 한정이나, 제작 범위·그리드는 기획 필요 | `brand/` 하위 아이콘                                       |
| T6  | 다크 팔레트            | 설정 화면 설계서에 다크 모드 요구가 없다                       | `[data-scheme='dark']` 블록                                |

**T1·T2·T4가 미정인 동안의 잠정 처리**: 컴포넌트는 토큰을 참조하되 기본값은 현재 `global.css`에서 이미 쓰던 값(`--space-4` 패딩, `--radius-md` 8px, 2px 보더)을 그대로 승계한다. 레퍼런스 확보 시 토큰 값만 교체하면 전 화면에 반영된다.

---

## 3. 레이어 구조

아래 나열은 각 파일의 책임을 설명하는 순서이며 실제 로드 순서가 아니다. 실제 `@import` 순서는 `index.css`가 정한다 — `reset.css`가 `var()`로 토큰을 참조하므로 `fonts → palette → tokens → reset` 순으로 로드해야 한다.

```
frontend/src/styles/
  index.css        아래 파일을 @import (로드 순서는 fonts → palette → tokens → reset)
  reset.css        박스사이징·마진·포커스 링·visually-hidden
  fonts.css        @font-face
  palette.css      원시 팔레트 — [data-theme] 5블록. 색 변경은 이 파일만 수정
  tokens.css       역할 토큰 — :root, [data-theme]에 선언. 토큰 이름·매핑은 테마와 무관
  graphics.css     DOT 패턴·베벨·픽셀 엣지 공통 유틸

frontend/src/components/ui/       프리미티브 (Button.tsx + Button.module.css)
frontend/src/components/brand/    LabTag · DataTag · StatusDot · DotPattern · PixelDecor · GlitchNumber
                                  PixelSprite · ThemeMascot · mascots.ts(테마 모드 데이터)
frontend/src/components/settings/ ThemePicker
frontend/src/pages/StyleguidePage.tsx
frontend/public/fonts/            Pretendard subset 3종 + MonaS10x12
```

`palette`와 `tokens`를 분리하는 이유:

- 테마 추가·색 변경이 `palette.css` 한 파일로 끝난다
- 컴포넌트는 역할 토큰만 참조하므로, 다크 팔레트를 나중에 끼울 때 컴포넌트 CSS를 건드리지 않는다
- 로고 문서의 `--logo-1/2/3`·`--logo-border`를 같은 파일에 둬서 "UI 테마와 로고 테마는 항상 같이 바뀐다"(로고 문서 6절)는 규칙을 구조로 강제한다

**파생값은 전부 리터럴로 굳힌다.** `color-mix()`를 쓰지 않는다 — 값이 코드에서 눈으로 확인되지 않으면 대비 검증을 반복할 수 없고, 브라우저 지원 하한을 끌어올릴 이유도 없다.

---

## 4. 서체

### 4-1. 자산

`frontend/public/fonts/` 에 아래 4개만 둔다. 정리 완료(36MB → 964KB).

| 서체       | 파일                               | 크기  | 역할                      |
| ---------- | ---------------------------------- | ----- | ------------------------- |
| MonaS10x12 | `MonaS10x12.woff2`                 | 167KB | 픽셀. 라틴·숫자·기호 전용 |
| Pretendard | `Pretendard-Regular.subset.woff2`  | 267KB | 본문. preload             |
| Pretendard | `Pretendard-SemiBold.subset.woff2` | 269KB | 강조                      |
| Pretendard | `Pretendard-Bold.subset.woff2`     | 271KB | 제목                      |

**저장소에서 제외한 것**: Pretendard의 Thin·ExtraLight·Light·Medium·ExtraBold·Black 6종, 비서브셋 woff/woff2 전체, `PretendardVariable.woff2`(2.0MB), MonaS의 `10`·`12`·`8x12`·`12TextKR/JP/SC/TC/HK` 전체. 원본 배포본은 저장소 밖에 보관한다.

라이선스 전문은 `frontend/public/fonts/LICENSE/` 에 동봉하고, 어느 파일에 어느 라이선스가 걸리는지는 `frontend/public/fonts/README.md` 에 정리했다.

가변본 2.0MB를 쓰지 않는 이유: 실제로 쓰는 웨이트가 3종이라 서브셋 3개 합계(≈800KB)가 더 가볍다.

MonaS에서 한글본(`12TextKR`, 799KB)을 쓰지 않는 이유: 픽셀로 표기할 대상이 `LAB 001`·`[ DATA_082 ]`·`● ANALYZING`·금액 숫자로 **전부 라틴·숫자·기호**다. 한글은 전부 Pretendard가 받는다.

### 4-2. `@font-face`

```css
@font-face {
  font-family: "MonaS10x12";
  src: url("/fonts/MonaS10x12.woff2") format("woff2");
  font-weight: 400;
  font-display: block; /* ※ §12 실측 후 확정 */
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

- MonaS에 `unicode-range`를 거는 이유: 한글이 픽셀 서체로 새는 것을 서체 레이어에서 원천 차단한다. 호출부가 `--font-display`를 한글에 잘못 적용해도 Pretendard로 폴백된다.
- 위 범위는 라틴·기본 기호(U+0000-00FF 등)에 더해 브랜드 그래픽이 실제로 쓰는 문자를 포함해야 한다 — 마이너스 부호 `−`(U+2212, U+2200-22FF 대역), 원화 기호 `₩`(U+20A9), 픽셀 장식 문자 `● ▲ ▼ ▪ ▫`(U+25A0-25FF)와 `✦`(U+2700-27BF)가 빠지면 이 문자들이 폴백 서체로 샌다.
- `font-display: block`을 후보로 두는 이유: `swap`이면 비례폭 폴백 → 픽셀 등폭 전환에서 금액 레이아웃이 튄다. 다만 `block`은 최대 3초 텍스트 비표시 구간이 생긴다. **실측 후 확정** (§12).
- Pretendard Regular만 `<link rel="preload">`.

### 4-3. 라이선스

전부 웹 임베딩·상용 서비스 사용이 허용된다. 확인 완료(2026-09-11).

| 서체                          | 라이선스                        | 권리자               |
| ----------------------------- | ------------------------------- | -------------------- |
| Pretendard                    | SIL OFL 1.1, RFN `"Pretendard"` | Kil Hyung-jin (2021) |
| Mona (MonaS 본체)             | SIL OFL 1.1, RFN `"Mona"`       | Monad ABXY (2025)    |
| Ark Pixel _(Mona 구성 원본)_  | SIL OFL 1.1, RFN `"Ark Pixel"`  | TakWolf              |
| k8x12 _(Mona 구성 원본)_      | 무제한 허용·상용 가능·무보증    | Num Kadoma           |
| M+ FONTS _(Mona 구성 원본)_   | 무제한 허용·상용 가능·무보증    | M+ FONTS PROJECT     |
| Noto Emoji _(Mona 구성 원본)_ | SIL OFL 1.1                     | Google               |

실무상 지켜야 할 조건 두 가지.

**1) 라이선스 전문을 함께 배포한다.** OFL은 폰트 재배포 시 저작권 고지와 라이선스 전문 동봉을 요구하고, **웹으로 서빙하는 것도 재배포에 해당한다.** `frontend/public/fonts/LICENSE/` 6개 파일이 그 역할이며, 폰트 파일만 옮기고 이 폴더를 빼면 위반이다.

**2) MonaS를 서브셋하지 않는다.** RFN 조항 때문에 서브셋·개변하면 파생물이 되어 family name에 `Mona`를 쓸 수 없다. 용량을 줄이려 서브셋을 뜨는 순간 `--font-display`의 family name과 `@font-face`를 새 이름으로 전부 바꿔야 한다. 현재는 원본을 그대로 서빙하므로 해당되지 않는다.
Pretendard의 `*.subset.woff2`는 **배포처가 직접 만들어 `Pretendard` 이름으로 배포한 공식 서브셋**이라 우리 쪽 파생물이 아니다.

OFL은 "폰트 자체만 따로 판매"만 금지하므로, 앱에 번들해 서비스하는 것은 제약이 없다.

---

## 5. 색 — Layer 1 원시 팔레트

### 5-1. 단계 산출 공식

로고 문서(§3-2, §3-4)의 공식을 그대로 승계한다.

| 단계      | 공식                                            | 용도                                        |
| --------- | ----------------------------------------------- | ------------------------------------------- |
| `-hl`     | base + 38% white                                | 베벨 상단 하이라이트                        |
| base      | 색 시스템 문서 발행값                           | 면 장식·차트·틴트. **글자를 올리지 않는다** |
| `-shade`  | base − 18%                                      | 베벨 하단 음영                              |
| `-strong` | base에 16% 감광을 배경 대비 4.5:1 달성까지 반복 | 글자·아이콘·채워진 면                       |

`-strong`만 로고 문서와 목표가 다르다. 로고는 대형 픽셀 글리프라 2.3:1을 목표로 하지만, UI 본문 텍스트는 WCAG AA 4.5:1이 필요하다. **스텝 공식은 동일하게 16%를 쓰고 목표만 올렸다.**

### 5-2. 테마별 전 값

```css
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
}

[data-theme="sunny"] {
  --brand-1: #e5b83f;
  --brand-1-strong: #725c1f;
  --brand-1-hl: #efd388;
  --brand-1-shade: #bc9734;
  --brand-2: #e87545;
  --brand-2-strong: #a45331;
  --brand-2-hl: #f1a98c;
  --brand-2-shade: #be6039;
  --brand-3: #5f784d;
  --brand-3-strong: #506541;
  --brand-3-hl: #9cab91;
  --brand-3-shade: #4e623f;
  --base: #fff2d2;
  --ink: #29251e;
  --line: #3e3729;
  --raised: #fff7e4;
  --sunken: #f2e6c7;
  --tint: #fbeabd;
  --muted: #655e50;
  --subtle: #c3b9a0;
  --hover: #69551f;
  --press: #604f1f;
  --logo-1: #c09b35;
  --logo-2: #e87545;
  --logo-3: #5f784d;
}

[data-theme="celadon"] {
  --brand-1: #78a978;
  --brand-1-strong: #476447;
  --brand-1-hl: #abcaab;
  --brand-1-shade: #628b62;
  --brand-2: #a34c67;
  --brand-2-strong: #a34c67;
  --brand-2-hl: #c690a1;
  --brand-2-shade: #863e54;
  --brand-3: #d3a74a;
  --brand-3-strong: #7d632c;
  --brand-3-hl: #e4c88f;
  --brand-3-shade: #ad893d;
  --base: #eef0df;
  --ink: #29302a;
  --line: #37402f;
  --raised: #f5f6ec;
  --sunken: #e2e4d4;
  --tint: #dde6d1;
  --muted: #60665d;
  --subtle: #b7baac;
  --hover: #435e44;
  --press: #405840;
  --logo-1: #78a978;
  --logo-2: #a34c67;
  --logo-3: #b18c3e;
}

[data-theme="sky"] {
  --brand-1: #69add0;
  --brand-1-strong: #3e677b;
  --brand-1-hl: #a2cce2;
  --brand-1-shade: #568eab;
  --brand-2: #d85b49;
  --brand-2-strong: #984034;
  --brand-2-hl: #e7998e;
  --brand-2-shade: #b14b3c;
  --brand-3: #d1a94a;
  --brand-3-strong: #7c642c;
  --brand-3-hl: #e2ca8f;
  --brand-3-shade: #ab8b3d;
  --base: #eef0e8;
  --ink: #262827;
  --line: #2f3a3e;
  --raised: #f5f6f1;
  --sunken: #e2e4dc;
  --tint: #dbe7e5;
  --muted: #5e605d;
  --subtle: #b6b8b2;
  --hover: #3b5f71;
  --press: #385867;
  --logo-1: #5891af;
  --logo-2: #d85b49;
  --logo-3: #b08e3e;
}

[data-theme="berry"] {
  --brand-1: #b94769;
  --brand-1-strong: #9b3c58;
  --brand-1-hl: #d48da2;
  --brand-1-shade: #983a56;
  --brand-2: #c69bca;
  --brand-2-strong: #755c78;
  --brand-2-hl: #dcc1de;
  --brand-2-shade: #a27fa6;
  --brand-3: #7b9270;
  --brand-3-strong: #57674f;
  --brand-3-hl: #adbba6;
  --brand-3-shade: #65785c;
  --base: #f0e7d9;
  --ink: #292329;
  --line: #3b2c36;
  --raised: #f6f1e8;
  --sunken: #e4dbce;
  --tint: #e8d1c9;
  --muted: #615a5a;
  --subtle: #b8b0a8;
  --hover: #8d3952;
  --press: #80364d;
  --logo-1: #b94769;
  --logo-2: #a682aa;
  --logo-3: #7b9270;
}
```

`--brand-1/2/3`은 로고 문서의 글자 역할 배정(M·i → P, u·t → S, n → A)과 번호가 대응한다. `--logo-*`는 로고용 **대비 보정 후** 값이라 `--brand-*`와 다르며, 로고 문서 6절 값을 그대로 옮긴 것이다.

> **각주**: celadon의 `--brand-2-strong`(`#A34C67`)은 `--brand-2`와 값이 같다. §5-1 공식상 정확하다 — 원색이 이미 배경 대비 4.80이라 감광 0단계에서 목표를 달성했기 때문이다. 다만 §6-1 규칙 2("원색 위에 텍스트를 올리지 않는다")가 이 한 칸에서는 원색과 -strong이 같은 값이라 눈으로 구분되지 않으므로 주의가 필요하다.

### 5-3. 파생값 산출식

| 토큰       | 공식                         | 용도             |
| ---------- | ---------------------------- | ---------------- |
| `--raised` | white 40% + base             | 카드·시트 바닥   |
| `--sunken` | ink 6% + base                | 입력 필드 바닥   |
| `--tint`   | brand-1 14% + base           | 브랜드 강조 배경 |
| `--muted`  | ink 72% + base               | 보조 텍스트      |
| `--subtle` | ink 28% + base               | 장식적 구분선    |
| `--hover`  | brand-1-strong 88% + ink 12% | 상호작용 hover   |
| `--press`  | brand-1-strong 76% + ink 24% | 상호작용 press   |

`--muted`의 ink 비율이 72%인 이유: 65%에서는 celadon 4.21·berry 4.45로 AA 미달이다. 5테마 전부 4.5를 넘기는 최소 비율은 68%이고, 여유를 두어 72%로 잡았다(최저 5.11).

### 5-4. 테마 모드 — 마스코트 매핑

설정 화면에서 사용자가 고르는 단위는 **테마 모드**다. 테마 모드 = 색 테마(`data-theme`) 1개 + 동반 마스코트 1종이며 **1:1 고정**이다.

| `data-theme`        | 테마           | 마스코트     | 끝(안테나·뿔·새싹) 색 |
| ------------------- | -------------- | ------------ | --------------------- |
| `original` _(기본)_ | MUNIT ORIGINAL | 쪼꼬미 Chibi | `--mascot-1`          |
| `sunny`             | SUNNY LAB      | 포근 Fluffy  | `--mascot-2`          |
| `celadon`           | CELADON LAB    | 슬림 Slim    | `--mascot-1`          |
| `sky`               | SKY DATA       | 모리 Mori    | `--mascot-3`          |
| `berry`             | BERRY NOTE     | 고양이 Cat   | `--mascot-1`          |

**1) 코이니는 테마 모드에 넣지 않는다.** 코이니는 브랜드 대표 심볼이며 앱 아이콘·파비콘에만 쓰고, 테마와 무관하게 MUNIT ORIGINAL 색으로 고정한다. 아이콘은 `manifest`·`favicon`으로 배포되는 정적 파일이라 사용자 설정에 따라 바뀔 수도 없다. 코이니를 선택지에 두면 "브랜드 심볼을 고른다"는 오해가 생기므로 데이터(`mascots.ts`)에서부터 뺀다.

**2) 쪼꼬미를 `original`에 배정한 이유.** 코이니를 뺀 마스코트가 5종, 색 테마가 5종이라 1:1이 성립한다. 쪼꼬미는 캐릭터 시트 기본 컬러가 토마토·피치 계열로 original 팔레트와 같다.

**3) 마스코트는 테마에서 파생한다.** 스토어(`useThemeStore`)는 `theme` 하나만 가진다. 마스코트를 별도 상태로 두면 5×5 조합의 색 검증이 필요해지고, "테마는 바뀌었는데 마스코트는 그대로"인 불일치 상태가 생긴다. 파생은 `mascotOf(theme)` 한 곳에서만 한다.

**4) 마스코트는 장식 그래픽이다.** `aria-hidden`이 기본이며, 선택지의 의미는 텍스트 라벨(마스코트명 + 테마명)이 전달한다. 글자가 올라가지 않으므로 §6-1 규칙 2에 따라 원색을 쓴다. 그래픽 경계 대비(WCAG 1.4.11)는 `--mascot-line` 1유닛 아웃라인이 맡는다 — `--line` 대 `--base` 9.38~10.71, 대 `--raised` 9.95~11.67.

**부위별 색 배정** — 로고 문서의 베벨 공식(상단 `-hl` 1유닛, 하단 `-shade` 1유닛, 아웃라인 1유닛 + 드롭섀도 (1,1))을 그대로 쓴다.

| 부위                         | 토큰                                       |
| ---------------------------- | ------------------------------------------ |
| 바디                         | `--mascot-1` · `-hl` · `-shade`            |
| 끝(안테나·뿔·새싹)           | 마스코트별 `--mascot-n` · `-hl` · `-shade` |
| 얼굴                         | `--mascot-face` (= `--raised`)             |
| 눈·입·스템·아웃라인·드롭섀도 | `--mascot-line` (= `--line`)               |
| 볼터치·고양이 귀 안쪽        | `--mascot-blush`                           |
| 헤드폰 패드(슬림)            | `--mascot-1-shade`                         |

`--mascot-blush`는 `#EF8A7C` 75% + `--raised` 25%로 산출하면 5테마가 `#F1A497`~`#F3A596`로 채널당 ±2 이내라 테마별로 나눌 이유가 없다. original 값 `#F2A598` 하나를 테마 무관 고정 리터럴로 둔다.

스프라이트 행 데이터는 `mascots.ts`에 두고, 원본은 심볼 시트(`munit-symbol-types.html`)다. 아웃라인·베벨·섀도는 데이터에 넣지 않고 `PixelSprite`가 렌더 시 계산한다 — 데이터에는 채움 영역만 있으므로 표정·실루엣 수정이 한 글자 교체로 끝난다.

---

## 6. 색 — Layer 2 역할 토큰

```css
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
  --chart-1: #993e31; /* 토마토 */
  --chart-2: #604d1a; /* 머스터드 */
  --chart-3: #476447; /* 올리브 */
  --chart-4: #345767; /* 스카이 */
  --chart-5: #9b3c58; /* 베리 */

  /* 상태 — 테마 무관 고정 */
  --danger: #94231d;
  --danger-surface: #edddcf;
  --warning: #664c12;
  --warning-surface: #eae0cf;
  --success: #275a3a;
  --success-surface: #e5e1d2;
  --info: #33607f;
  --info-surface: #e5e2d7;

  /* 마스코트 — 테마 모드 동반 그래픽 (§5-4) */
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
  --mascot-blush: #f2a598; /* 테마 무관 고정 (§5-4) */
}
```

**선택자를 `:root, [data-theme]`로 두는 이유.** `var()`는 커스텀 속성이 **선언된 요소에서** 치환되고, 자식은 치환이 끝난 값을 상속한다. `:root`에만 `--surface: var(--base)`를 선언하면 하위에 `data-theme='sunny'`를 붙여도 `--surface`는 여전히 문서 루트 테마의 값이다. 설정의 `ThemePicker`는 선택지마다 자기 `data-theme` 안에서 미리보기를 그리므로, `data-theme`이 붙은 모든 요소에서 역할 토큰을 다시 선언해야 한다. 팔레트(`--base` 등)를 참조하는 다른 `:root` 블록 — §7-4 고도의 `--shadow-hard-*` — 도 같은 선택자를 쓴다. 문서 루트에만 `data-theme`이 붙는 기존 화면은 동작이 달라지지 않는다.

### 6-1. 핵심 규칙

**1) `--content-on-fill`은 전 테마 크림 고정.** 채워진 면은 원색이 아니라 `-strong` 단계를 쓴다. 검증:

| 테마     | `--interactive` 면 | 크림 글자 대비 | 면색/배경 대비 |
| -------- | ------------------ | -------------- | -------------- |
| original | `#993E31`          | 5.85           | 5.85           |
| sunny    | `#725C1F`          | 5.78           | 5.78           |
| celadon  | `#476447`          | 5.71           | 5.71           |
| sky      | `#3E677B`          | 5.32           | 5.32           |
| berry    | `#9B3C58`          | 5.39           | 5.39           |

원색 면에 크림 글자를 얹으면 1.68~4.11로 전 테마 AA 미달이고, sunny(1.68)·sky(2.15)는 대형 텍스트 3:1조차 못 넘긴다. 현재 `global.css`의 `.tabbar__fab`·`.segmented button[aria-pressed='true']`가 이 상태이므로 마이그레이션에서 교정한다.

**2) `--brand-1/2/3` 원색은 글자가 올라가지 않는 곳에만.** 면 장식, 차트 채움, 틴트 배경, 브랜드 그래픽. 원색 위에 텍스트를 올리는 구현은 리뷰에서 반려한다.

**3) 지출/수입은 테마 무관 고정.** 테마를 바꿨더니 지출 색이 수입 색으로 보이는 사고를 구조적으로 막는다.

| 토큰             | 값        | 4표면 최저 대비 |
| ---------------- | --------- | --------------- |
| `--data-expense` | `#8D3627` | 5.35            |
| `--data-income`  | `#37624A` | 4.78            |
| `--data-neutral` | `#5A5249` | 5.26            |

`--data-expense`·`--data-neutral`은 실제 배포되는 표면 4종(`--base`/`--raised`/`--sunken`/`--tint`) 전체를 기준으로 재산출한 값이다(구 값은 `--tint` 위에서 AA 미달이었다).

**단, 두 색의 상호 대비는 1.14다.** 둘 다 크림 배경 위에서 읽히려면 둘 다 어두워야 하므로 명도가 겹치는 것은 피할 수 없고, 적록색약 시뮬레이션 후 상호 대비는 2.51까지 떨어진다. 따라서 **부호·텍스트 병기를 컴포넌트 API로 강제한다** — `Amount`·`Badge`는 부호와 텍스트를 자동으로 붙이며 끌 수 없다. 홈 화면 설계서의 "▲▼ + % + 텍스트 병기" 규정과 같은 방향이다.

**4) 차트 5색은 5테마의 대표색.** 표면 4종 전체에서 최저 4.52로 AA를 넘지만 **상호 대비는 1.0**이다(전부 같은 명도, 색상만 다름). 도넛 조각은 색만으로 구분되지 않으므로:

- 조각 사이에 `--surface` 색 2px 스트로크를 넣어 경계를 만든다
- 범례 또는 직접 라벨을 필수로 둔다. `ChartTheme`가 라벨 없이 렌더되는 경로를 만들지 않는다

**5) 상태 색은 테마 무관 고정.** 에러가 테마에 따라 초록으로 보이면 안 된다. 4색 모두 표면 4종(`--base`/`--raised`/`--sunken`/`--tint`) × 5테마 전체에서 최저 4.61. `*-surface` 틴트는 해당 색 8% 혼합으로, 그 위에 같은 색 글자를 올려도 최저 4.66이다(12%는 4.41로 미달이라 8%를 채택). **이 4.66/4.41은 5테마 배경 전체를 기준으로 한 최저치이며, 실제 배포되는 `*-surface`는 테마별이 아니라 original 배경 기준 고정 리터럴 1개다** — original 하나만으로 재계산하면 다른 수치가 나온다.

---

## 7. 타이포·간격·고도·모션

### 7-1. 타이포

```css
:root {
  --font-display: "MonaS10x12", ui-monospace, SFMono-Regular, monospace;
  --font-body:
    "Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui,
    sans-serif;
  --font-amount: var(--font-display);

  /* 픽셀 — 비트맵이므로 정수 px 고정 */
  --text-pixel-sm: 12px; /* 라벨·태그·상태 */
  --text-pixel-md: 24px; /* 리스트·폼 금액 */
  --text-pixel-lg: 36px; /* 홈 요약 금액 */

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
}
```

픽셀 스케일을 `rem`이 아니라 `px` 정수로 두는 이유: MonaS는 설계 픽셀 크기가 고정된 비트맵 계열로 보이며, 그렇다면 정수 배율에서만 선명하고 `1.125rem`(18px) 같은 값에서는 흐려진다.

**이건 트레이드오프이며 비용이 있다.** px 고정 텍스트는 페이지 줌에는 함께 확대되므로 WCAG 1.4.4(텍스트 크기 조정)를 충족하지만, 브라우저·OS의 **"폰트 크기만 키우기"** 설정에는 반응하지 않는다. 금액은 이 앱의 핵심 정보이므로 영향이 작다고 말할 수 없다(R5).

완화책: 본문·폼·오류 메시지·라벨 설명은 전부 `--text-body-*`(rem)를 쓰고, px 고정은 **픽셀 서체가 적용되는 대상에만** 한정한다. `Amount`는 `aria-label`에 전체 금액을 문자열로 넣어 화면 낭독기 경로를 별도로 보장한다.

MonaS의 비트맵 여부와 선명한 크기는 **실측 미완료**다(§12-3).

### 7-2. 간격

4px 그리드. 기존 `--space-1~8`을 그대로 유지하고 빈 칸만 채운다.

```css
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
```

`--space-bevel`만 4px 그리드를 벗어난다. `--bevel-width`와 `--shadow-hard-sm`의 오프셋이 2px이므로 그 둘과 정렬해야 하는 여백에만 쓰고, 일반 레이아웃 간격으로는 쓰지 않는다.

### 7-3. 반경

```css
--radius-none: 0;
--radius-sm: 4px;
--radius-md: 8px;
--radius-lg: 12px;
--radius-pill: 999px;
--radius-appicon: 25%; /* 로고 문서 앱아이콘 24/96 */
```

어느 값을 어디에 쓸지는 **T2 보류**. 잠정적으로 현재 `global.css`가 쓰는 `--radius-md`를 승계한다.

### 7-4. 고도

**블러 그림자를 쓰지 않는다.** 로고 문서 7절이 "그라디언트·블러·외곽 글로우 등 추가 효과 금지, 입체감은 베벨 3단 + 드롭섀도로만"이라고 규정한다. 로고의 (+2, +2) 드롭섀도를 UI 전체의 고도 언어로 승격한다.

```css
--bevel-width: 2px;
--shadow-hard-sm: 2px 2px 0 var(--border); /* 카드·칩 */
--shadow-hard-md: 4px 4px 0 var(--border); /* FAB·모달 */
--shadow-hard-lg: 6px 6px 0 var(--border); /* 바텀시트 */
```

눌림 표현은 섀도를 `0 0 0`으로 죽이고 `translate(2px, 2px)` — 섀도 오프셋과 이동량을 맞춰 "면이 그림자 자리로 내려앉는" 픽셀 감을 만든다.

### 7-5. 모션

```css
--duration-fast: 80ms;
--duration-normal: 160ms;
--duration-slow: 240ms;
--ease-step: steps(4, end); /* 글리치·픽셀 전환 */
--ease-out: cubic-bezier(0.2, 0.8, 0.3, 1);
```

글리치는 색 시스템 문서대로 **정보 변화가 발생하는 순간에만** 쓴다. 장식용 상시 애니메이션을 만들지 않는다.

```css
@media (prefers-reduced-motion: reduce) {
  /* 글리치·스텝 애니메이션·스켈레톤 펄스 전면 정지 */
}
```

이건 선택이 아니다. 반복 점멸은 광민감성 발작 유발 위험이 있다.

### 7-6. z-index

```css
--z-base: 0;
--z-sticky: 10; /* 하단 탭바 — 현재 값 유지 */
--z-overlay: 100; /* scrim */
--z-sheet: 110; /* 바텀시트·모달 */
```

---

## 8. 컴포넌트 계약

### 8-1. API 원칙

1. **네이티브 요소에 `...rest`를 전달하고 `ref`를 포워딩한다.** 래퍼가 기능을 막지 않게 한다.
2. **변형은 `variant`/`size`/`tone` 3축만.** `isPrimary`·`isBig` 같은 boolean 난립을 금지한다.
3. **`className` prop을 받아 모듈 클래스 뒤에 합친다.** 호출부의 미세 조정 여지를 남긴다.
4. **상태는 표현이 아니라 의미로 표현하고 CSS가 그걸 선택자로 잡는다.** `aria-pressed`·`aria-expanded`·`aria-invalid`·`data-state`를 쓰고, 별도의 `.is-active` 같은 클래스를 만들지 않는다. 현재 `global.css`가 `.segmented button[aria-pressed='true']`로 이미 이 방식이므로 계승한다.
5. **폼 요소의 라벨 연결을 타입으로 강제한다.**
   ```ts
   type Labelled =
     | { label: string; "aria-label"?: never }
     | { label?: never; "aria-label": string };
   ```
   런타임 경고는 놓치기 쉽다. 컴파일에서 막는다.
6. **색 단독 의존 금지.** `Amount`·`Badge`·`StatusDot`은 부호·아이콘·텍스트를 자동 병기하며 끌 수 없다.

### 8-2. 프리미티브 목록

설계서 8종의 요소 표에서 도출했다. 근거 없는 컴포넌트는 만들지 않는다.

| 컴포넌트           | 주요 API                                                          | 근거 화면                       |
| ------------------ | ----------------------------------------------------------------- | ------------------------------- |
| `Button`           | `variant: fill/outline/ghost/danger`, `size: sm/md/lg`, `loading` | 전 화면                         |
| `IconButton`       | `variant`, `size`, `Labelled` 필수                                | 홈(설정), 카테고리(드래그 핸들) |
| `Fab`              | `Labelled` 필수                                                   | 홈, 내역                        |
| `Input`            | `Labelled`, `error`, `hint`                                       | 설정, 기록작성                  |
| `AmountInput`      | `value: number`, `onValueChange: (n: number) => void`             | 기록작성                        |
| `Textarea`         | `Labelled`, `maxLength`                                           | 기록작성(메모)                  |
| `Select`           | `Labelled`, `options`                                             | 기록작성(결제수단)              |
| `Switch`           | `Labelled`, `checked`                                             | 고정거래, 기록작성              |
| `RadioGroup`       | `Labelled`, `options`                                             | 기록작성(유형 토글)             |
| `FileInput`        | `Labelled`, `accept`                                              | 기록작성(사진)                  |
| `DateTimeField`    | `Labelled`, `value: Date`                                         | 기록작성                        |
| `Chip`             | `selected`, `tone`                                                | 홈(기간), 내역(필터)            |
| `SegmentedControl` | `options`, `value`, `aria-label`                                  | 카테고리·고정거래·내역          |
| `Tabs`             | `tablist`+`tabpanel` 연결, 화살표 이동                            | 통계, 고정거래                  |
| `Badge`            | `tone: expense/income/neutral/danger…`, `direction: up/down`      | 홈(기간 대비)                   |
| `Amount`           | `value: number`, `type: expense/income`, `size`                   | 홈·내역·통계                    |
| `Card`             | `as`, `elevated`                                                  | 홈, 통계                        |
| `ListItem`         | `as`, `leading`, `trailing`, `href/onClick`                       | 내역, 설정, 카테고리            |
| `Overlay`          | `<dialog>` 기반 공통 기반                                         | —                               |
| `BottomSheet`      | `Overlay` 프리젠테이션                                            | 기록작성                        |
| `Modal`            | `Overlay` 프리젠테이션                                            | 카테고리·결제수단·고정거래      |
| `Skeleton`         | `variant: text/block/list`                                        | 전 화면 로딩                    |
| `EmptyState`       | `title`, `description`, `action`                                  | 전 화면 빈 상태                 |
| `ErrorRetry`       | `message`, `onRetry`                                              | 전 화면 에러                    |
| ~~`ChartTheme`~~   | **폐기(2026-09-21)** — 아래 §ChartTheme 참고                      | —                               |
| `PixelSprite`      | `rows`, `tip`, `scale`(정수), `shadow`                            | 설정(테마 모드)                 |
| `ThemeMascot`      | `theme`, `PixelSprite` 표시 prop                                  | 설정(테마 모드)                 |
| `ThemePicker`      | `label`, `value: ThemeId`, `onChange`                             | 설정(테마 모드)                 |

**이번 범위에서 제외**: `Toast`(설계서 어디에도 근거 없음), `MultiSelect`·드래그 정렬(해당 화면 구현 시점으로 이연), 스와이프 삭제 제스처.

### 8-3. 주요 구현 결정

**Button**
`fill`은 `--interactive` 면 + `--content-on-fill` 글자 + `--bevel-width` 보더 + `--shadow-hard-sm`. press 시 섀도 제거 + `translate(2px, 2px)`.
`size`는 `sm` 36px / `md` 44px / `lg` 52px. **`sm`은 44px 미만이라 리스트 내부 인라인 액션 전용**이고, 주변 여백을 포함해 44×44 터치 영역을 확보하는 것을 사용 조건으로 문서에 못 박는다.
`loading`은 `disabled` + `aria-busy="true"` + 라벨 유지(너비 점프 방지).

**AmountInput**
`type="text"` + `inputMode="numeric"` + 천 단위 콤마 포맷.
`type="number"`를 쓰지 않는 이유:

- 휠 스크롤·스피너로 값이 의도 없이 바뀐다
- 콤마가 포함된 문자열에서 `valueAsNumber`가 `NaN`이 된다
- 한글 IME 활성 상태의 입력 처리가 브라우저마다 다르다

내부 상태는 문자열, 외부로는 정수(원 단위)를 넘긴다. 설계서의 "금액 축약 없이 원 단위 표기" 확정 사항과 일치한다.

**Overlay → BottomSheet / Modal**
네이티브 `<dialog>` + `showModal()` 기반. 포커스 트랩·`::backdrop`·`Esc` 닫기를 브라우저에서 받는다(iOS Safari 15.4+로 지원 충분). 직접 처리할 것은 본문 스크롤 락, 닫힘 후 트리거로의 포커스 복귀, `aria-labelledby` 연결.
스와이프 닫기는 이번 범위 제외 — `<dialog>`와 제스처를 함께 다루는 비용이 이번 목표에 비해 크다.

**SegmentedControl vs Tabs — 둘 다 두는 이유**
설계서에는 두 종류가 섞여 있고 요구되는 접근성 계약이 다르다.

- `SegmentedControl` — `role="group"` + 버튼별 `aria-pressed`. 선택이 화면 전체를 재조회하는 필터일 때 쓴다. `CategoriesPage`의 기존 주석이 지적한 대로, 진짜 `tablist`는 화살표 키 이동과 `tabpanel` 연결을 함께 갖춰야 하므로 그게 없으면 `tablist`를 쓰지 않는다.
- `Tabs` — 진짜 `role="tablist"` + `role="tabpanel"` + 좌우 화살표 이동 + `aria-controls`. 홈의 기간 선택 칩(설계서가 `<div role="tablist">`로 명시)과 통계의 기간 탭이 여기 해당한다.

둘을 하나로 합치지 않는다. 합치면 `tablist` 계약을 반만 지키는 구현이 나온다.

**Skeleton / EmptyState / ErrorRetry**
설계서 8종 전부가 "정상 / 로딩 / 에러 / 빈" 4상태 표를 갖고 있는데, 지금은 각 페이지가 이 마크업을 손으로 반복한다(`CategoriesPage` 등). 프리미티브로 승격해 흡수한다.
`ErrorRetry`는 `role="alert"` + 재시도 버튼. `Skeleton`은 reduced-motion에서 펄스 정지.

**ChartTheme — 폐기(2026-09-21)**
> A1 분석 화면이 recharts 를 쓰지 않기로 하면서(분석 설계서 §11 #5) 이 컴포넌트는 만들지 않았고 `recharts` 의존성도 제거했다.
> recharts 의 셀은 포커스를 받지 못해 항목 선택을 `aria-pressed` 버튼으로 만들 수 없다. 차트는 DOM/SVG 로 직접 그리고
> `var(--chart-N)` 를 스타일에 바로 쓰므로 색 배열을 JS 로 읽어 주입할 필요가 없다. 아래는 폐기 전 계획으로 남긴다.

`--chart-1…5`를 `getComputedStyle(document.documentElement)`로 읽어 배열로 만들고 recharts에 주입한다. `--chart-1…5` 자체는 §6-1 규칙 4에 따라 테마 무관 고정이라 색 배열은 재계산할 이유가 없다. 테마에 따라 바뀌는 것은 조각 사이 `--surface` 2px 스트로크 색이므로, `useThemeStore`의 `theme`을 의존성에 넣는 것은 스트로크 재계산을 위해서다. 라벨·범례는 필수로 둔다(§6-1 규칙 4).

**ThemePicker**
`fieldset` + `legend` + 네이티브 `input[type=radio]`(시각적으로 숨김) + 카드형 `label`. 테마는 한 번 고르면 유지되는 **설정값**이라 필터용 `SegmentedControl`(`aria-pressed`)이 아니라 radio 의미가 맞다. 네이티브 radio를 쓰면 Tab 1회 진입·화살표 이동·선택을 브라우저가 처리하므로 roving tabindex를 직접 만들지 않는다. 범용 `RadioGroup`은 텍스트 옵션용이라, 마스코트 미리보기가 들어가는 이 선택지는 전용 컴포넌트로 둔다.
각 `label`에 `data-theme={id}`를 붙여 카드 안이 해당 테마 토큰으로 해석되게 한다(§6 선택자 규칙). JS로 색을 계산하지 않고 CSS만으로 5테마 미리보기가 된다.
선택 즉시 `onChange`로 스토어에 반영한다. 선택 표시는 보더 색 + `--shadow-hard-sm`으로, 색만이 아니라 형태 변화를 함께 준다.
영속화는 기존 `useThemeStore` 방식을 따른다. `localStorage`라면 `index.html` 인라인 스크립트에서 첫 페인트 전에 `data-theme`을 넣어 테마 깜빡임을 막는다. 저장값이 `isThemeId`를 통과하지 못하면 `DEFAULT_THEME`(`original`)으로 되돌린다.

**PixelSprite**
SVG `rect` 가로 런 병합. 각 칸의 `fill`은 `var(--mascot-*)` 문자열이라 테마 전환 시 재렌더 없이 CSS로 반영된다. 아웃라인(4방향)·드롭섀도·베벨 계산은 `rows`·`tip`·`shadow`에만 의존하므로 `useMemo`로 한 번만 한다. `scale`은 정수만 받는다 — 소수 배율에서 픽셀 경계가 흐려진다. 16px 이하에서는 `shadow={false}`.

**브랜드 그래픽**

| 컴포넌트       | 내용                                                       | 접근성                                 |
| -------------- | ---------------------------------------------------------- | -------------------------------------- |
| `LabTag`       | `[ LAB 001 ]`                                              | 텍스트                                 |
| `DataTag`      | `[ DATA_082 ]`                                             | 텍스트                                 |
| `StatusDot`    | `● RECORDING / ANALYZING / COMPLETE`                       | 색+텍스트 항상 병기. `●`만 쓰지 않는다 |
| `DotPattern`   | CSS `radial-gradient` 배경                                 | 순수 장식 → `aria-hidden`              |
| `PixelDecor`   | `✦ ▪ ▫`                                                    | 순수 장식 → `aria-hidden`              |
| `GlitchNumber` | 금액 변화 시 `steps()` 전환                                | reduced-motion에서 즉시 치환           |
| `ThemeMascot`  | 현재 테마의 마스코트(§5-4). 설정 외 화면 배치는 T3 확정 후 | 순수 장식 → `aria-hidden`              |

---

## 9. 접근성 기준

### 9-1. 준수 항목

| 항목              | 기준                | 확보 방법                                                                                                                                                                                                                                                                                                           |
| ----------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 본문 텍스트 대비  | 4.5:1               | `--content` 11.72~13.78, `--content-muted` 최저 5.11                                                                                                                                                                                                                                                                |
| 채워진 면 위 글자 | 4.5:1               | `--content-on-fill` 최저 5.32 (§6-1 표)                                                                                                                                                                                                                                                                             |
| 상태·데이터 색    | 4.5:1               | 최저 4.61                                                                                                                                                                                                                                                                                                           |
| 색 단독 의존      | 금지                | `Amount`·`Badge`·`StatusDot`이 부호·텍스트 자동 병기                                                                                                                                                                                                                                                                |
| 터치 타깃         | 44×44               | `Button` `md` 이상 기본. `sm`은 여백 포함 44 확보 조건                                                                                                                                                                                                                                                              |
| 포커스 표시       | 계획 ③에서 확보     | `reset.css`가 `--focus-ring`(`-strong` 단계) 2px outline + 2px offset을 걸지만, 과도기에는 `global.css`가 나중에 로드되며 `:focus-visible`을 원색 `--color-primary`로 덮어써 실제로는 적용되지 않는다. 원색 포커스 링의 배경 대비는 sunny 1.68 / sky 2.15 / celadon 2.35로 5테마 중 3개가 WCAG 1.4.11(3:1) 미달이다 |
| 모션              | reduced-motion 대응 | 글리치·스텝·펄스 전면 정지                                                                                                                                                                                                                                                                                          |
| 오버레이 키보드   | 트랩·Esc·복귀       | `<dialog>` + 복귀 포커스 직접 처리                                                                                                                                                                                                                                                                                  |
| 폼 라벨           | 필수                | `Labelled` 타입으로 컴파일 강제                                                                                                                                                                                                                                                                                     |

### 9-2. 아이콘 방향

색 시스템 문서는 "아이콘을 매끈하게 만들지 말고 픽셀 기반 그래픽을 적극 사용"하라고 하고, 현재 `package.json`에는 선 아이콘 라이브러리 `lucide-react`가 있으며 `BottomTabBar`가 이미 사용 중이다. 이 충돌을 다음과 같이 정리한다.

- **기능 아이콘은 `lucide-react`로 통일한다** — 설정·닫기·필터·탭바·드래그 핸들 등. 의미 전달이 우선이고, 소형 픽셀 아이콘은 12px 그리드에서 형태 판별이 어렵다.
- **픽셀은 반복 그래픽 자산에만 쓴다** — `LabTag`·`DataTag`·`StatusDot`·`PixelDecor`·금액 숫자. 브랜드 인상은 이쪽에서 만든다.
- 픽셀 아이콘 자산 제작은 **T5 보류**.

---

## 10. 쇼케이스 `/styleguide`

- 상단에 `ThemePicker`(테마 모드 5종) + 향후 다크 스킴 토글 자리. 설정 화면과 같은 컴포넌트를 써서 미리보기 차이를 없앤다
- 컴포넌트별로 정상 / 로딩 / 에러 / 빈 / 비활성 / 포커스 상태를 전수 나열
- 토큰 표의 색 칩에 **런타임으로 대비를 계산해 표기**하고 4.5 미달이면 경고 배지를 띄운다. 문서에 손으로 적은 수치는 값이 바뀌면 반드시 어긋나므로 계산한다
- `routes.tsx`에서 `import.meta.env.DEV &&` 조건부 + `React.lazy` → 프로덕션 번들에서 제외

---

## 11. 마이그레이션

| 현재                                                  | 이동 대상                                                                                                                                    |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `global.css` `.segmented`                             | `SegmentedControl` 모듈                                                                                                                      |
| `global.css` `.theme-picker`                          | `ThemePicker` 모듈 (§8-3)                                                                                                                    |
| `global.css` `.tabbar*`                               | `BottomTabBar` 모듈 CSS                                                                                                                      |
| `global.css` `.auth-page`                             | `LoginPage` 모듈 CSS                                                                                                                         |
| `global.css` `.amount`                                | `Amount` 컴포넌트                                                                                                                            |
| `global.css` `.visually-hidden`, 포커스 링, 리셋      | `reset.css`                                                                                                                                  |
| `tokens.css` `--color-*` 6종                          | `palette.css` + `tokens.css` 2계층                                                                                                           |
| `tokens.css` `--font-mono: 'D2Coding'`                | 계획 ③에서 제거 — 해당 파일이 없어 항상 폴백으로 내려가는 죽은 참조. 현재 `global.css`에 남아 있고 `.amount`가 참조 중이라 아직 지울 수 없다 |
| `tokens.css` `--tabbar-height`, `--content-max-width` | `tokens.css` 레이아웃 절로 유지                                                                                                              |
| `CategoriesPage` 등의 손으로 쓴 로딩·에러·빈 마크업   | `Skeleton`·`ErrorRetry`·`EmptyState`                                                                                                         |

**교정 대상**: `.tabbar__fab`과 `.segmented button[aria-pressed='true']`는 원색 면에 크림 글자를 올려 sunny 1.68 / sky 2.15로 AA·대형 텍스트 기준 모두 미달이다. `--interactive` + `--content-on-fill`로 바꾼다.

기존 `--color-primary` 등 6개 토큰 이름은 마이그레이션 완료 시점에 제거한다. 과도기 동안 별칭으로 남기지 않는다 — 두 체계가 공존하면 어느 쪽을 쓸지가 매번 판단거리가 된다.

---

## 12. 검증 절차

1. `npm run typecheck` + `npm run build` 통과
2. `/styleguide`를 5테마 전환하며 **대비 경고 배지 0건** 확인
3. **MonaS 실측** — 12 / 24 / 36px에서 픽셀이 선명한지, `font-display: block`과 `swap` 중 어느 쪽이 레이아웃 흔들림이 적은지. 결과에 따라 `--text-pixel-*`과 `font-display`를 조정한다. **2026-09-11 1차 실측 완료(§13 R2 참조). `font-display` 네트워크 스로틀링 비교는 도구 제약으로 미실측 — 잔여 항목**
4. 키보드만으로 바텀시트·모달 개폐, 닫은 뒤 트리거로 포커스 복귀 확인
5. `prefers-reduced-motion: reduce` 강제 후 글리치·스켈레톤 정지 확인
6. 통계 도넛에서 인접 조각이 스트로크로 분리되는지, 범례 없이 렌더되는 경로가 없는지 확인
7. 설정 `ThemePicker` — 5개 카드가 각자 자기 테마 색으로 그려지는지(선택자 규칙 확인), 키보드만으로 진입·화살표 선택이 되는지, 선택 즉시 화면 테마·`ThemeMascot`이 함께 바뀌는지, 새로고침 후 유지되는지, 어떤 테마에서도 파비콘·앱 아이콘은 코이니 그대로인지

---

## 13. 미결·리스크

| #      | 내용                                                                                           | 조치                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------ | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ~~R1~~ | ~~MonaS 라이선스 미확인~~                                                                      | **해소(2026-09-11)**. 전 구성 요소 재배포·상용·웹 임베딩 허용 확인. 잔여 준수 사항은 §4-3의 두 조건(라이선스 전문 동봉, 서브셋 금지)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| R2     | MonaS 비트맵 여부·선명 크기 미검증                                                             | **부분 해소(2026-09-11)**. dev 서버(Chrome, DPR 1)에서 실측: unicode-range 대상 16개 문자(`0 9 A Z [ ] _ + − ₩ ● ▲ ▼ ▪ ▫ ✦`) 전부 실제 MonaS 글리프로 렌더 — 두부(tofu) 없음. `A`·`+`는 폭이 시스템 monospace 폴백과 우연히 같아 캔버스 폭 비교만으로는 구분 안 됐으나, 96px 확대 렌더로 눈으로 확인해 실제 픽셀 글리프임을 확인. 12/24/36px 모두 캔버스 nearest-neighbor 확대로 확인 시 하드 엣지 유지, 뚜렷한 흐림 없음 — `--text-pixel-*` 값 변경 불필요. `font-display: block` + MonaS 무preload 조합은 느린 회선에서 최대 3초간 금액이 보이지 않는다는 점에 주의 — 계획 ②에서 `Amount` 컴포넌트가 들어오기 전에 `swap`과 비교 실측해 확정해야 한다. **미해소 잔여**: `font-display: block` vs `swap`의 Slow 3G 하 레이아웃 흔들림 비교는 이번 세션의 Browser pane 도구셋에 네트워크 스로틀링 기능이 없어 미실측. 현재 값(`block`)은 스펙 §4-2 근거(swap 시 비례폭→등폭 전환에서 금액 레이아웃 튐)를 유지하되, 실기기 devtools로 스로틀링 비교 후 최종 확정 필요 |
| R3     | 지출/수입 상호 대비 1.14, 색약 시 2.51                                                         | 부호·텍스트 병기를 API로 강제해 완화. 색만으로는 구분 불가함을 전제로 설계                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| R4     | 차트 5색 상호 대비 1.0                                                                         | 조각 스트로크 + 라벨 필수로 완화                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| R5     | 픽셀 텍스트 px 고정 → "폰트 크기만 키우기" 설정에 미반응                                       | 적용 범위를 픽셀 서체 대상으로 한정, `Amount`에 `aria-label` 보장. 실사용 문제 확인 시 `--text-pixel-*`을 `rem` + 정수 px 스냅 방식으로 재검토                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| R6     | `vitest@4.0.0`의 `@vitest/mocker` 취약점 2건(moderate + critical) 잔존                         | 패치판 `4.1.11`은 이 환경 npm(10.2.3)의 arborist 버그로 설치 불가. devDependency이고 critical의 공격 벡터는 Vitest UI 서버인데 저장소 스크립트가 `--ui`를 쓰지 않아 수용·이연했다. **조치**: Node를 22.12+ 로 올려 npm을 갱신할 수 있게 되면 `vitest@4.1.11+`로 올린다                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| R7     | §1의 마스코트 명칭 "코이니/머니"가 Pixel Friends(코이니·슬림·쪼꼬미·포근·모리·고양이)와 불일치 | **확인 필요**. 별도 캐릭터인지 구 명칭인지 확인 후 §1 문구 정리                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| R8     | 쪼꼬미(original)와 대표 심볼 코이니가 같은 토마토 계열이라 혼동 가능                           | 실루엣(와이드 돔·프릴 하단)으로 구분. 설정 화면 사용성 확인에서 혼동이 나오면 original 배정 재검토                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| T1~T6  | §2 보류 항목                                                                                   | 레퍼런스·기획 확보 후 절 추가                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

---

## 14. 선행 문서 개정 사항

이 작업에서 함께 처리한다.

**`munit-color-system.md`** — Border 토큰 행 추가. 로고 문서 "미결 1"(sunny·celadon·sky·berry의 Border가 Text 파생값)을 닫는다. 네 값 모두 배경 대비 9.38~10.71로 충분해 파생값을 그대로 정식값으로 확정한다. 테마별 동반 마스코트(§5-4 표)도 함께 추가한다.

| 테마           | Border    |
| -------------- | --------- |
| MUNIT ORIGINAL | `#3C3730` |
| SUNNY LAB      | `#3E3729` |
| CELADON LAB    | `#37402F` |
| SKY DATA       | `#2F3A3E` |
| BERRY NOTE     | `#3B2C36` |

**`munit-logo-system.md`** — 9절 "미결 1"을 해소 처리로 갱신. 아울러 2026-09-12 결정 반영: 로고는 워드마크(타이포)만 쓰고, 앱 아이콘·파비콘은 코이니 심볼로 교체하며 테마와 무관하게 MUNIT ORIGINAL 고정. 6절 "UI 테마와 로고 테마는 항상 같이 바뀐다"는 워드마크에만 적용된다고 명시한다.
