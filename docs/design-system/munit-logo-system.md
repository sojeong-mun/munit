# Munit 로고 시스템 — 테마 5종 (2026-09-11)

1번 시안(버블 픽셀) 워드마크를 `munit-color-system.md`의 MUNIT THEME LAB 5개 테마로 전개한 결과.
형태·비례·픽셀 그리드는 전 테마 동일, **색 토큰만 교체**한다. 전 파일 SVG.

---

## 1. 자산 구성

테마당 4종 × 5테마 = **SVG 20개**.

| 자산 | 파일 | 용도 |
| --- | --- | --- |
| Lockup | `munit-{theme}-lockup.svg` | 대표 조합. Munit + 소비연구소(워드마크 폭에 맞춘 자간) |
| Wordmark | `munit-{theme}-wordmark.svg` | Munit 단독. 헤더·내비 |
| Compact | `munit-{theme}-compact.svg` | ×2 배율 + 좁은 자간. 모바일 헤더·작은 영역 |
| App icon | `munit-{theme}-appicon.svg` | M 모노그램 + 스파클. 96×96 유닛 |

`{theme}` = `original` / `sunny` / `celadon` / `sky` / `berry`

---

## 2. 픽셀 규격 (전 테마 공통)

| 항목 | 값 |
| --- | --- |
| 글리프 원본 캡 높이 | 8 유닛 |
| 글리프 원본 스트로크 | 2 유닛 |
| 대형 배율 | ×3 → 캡 24 / 스트로크 6 |
| 컴팩트 배율 | ×2 → 캡 16 / 스트로크 4 |
| 글자 간격 | 2 유닛 × 배율 |
| 모서리 | 볼록 코너 1유닛 삭제 (버블 픽셀) |
| 베벨 | 상단 2유닛 하이라이트 / 하단 2유닛 음영 (배율−1 유닛) |
| 아웃라인 | 1 유닛 |
| 드롭섀도 | (+2, +2) 유닛 |
| 한글 서브 | 11 유닛 높이 (1배율) |
| 한글 자간 | Lockup = 워드마크 폭 맞춤 자동 / Compact = 4 유닛 |

`i`의 점은 캡 높이보다 2유닛 위에 뜬다(원본 글리프 yoff −2). 1번 시안과 동일한 처리.

확대는 **정수 배율만**. 소수 배율은 픽셀이 흐려진다.

---

## 3. 색 적용 규칙

### 3-1. 글자별 역할 배정

`M · u · n · i · t` 순으로 **Primary → Secondary → Accent → Primary → Secondary** 순환.
이 순서는 테마가 바뀌어도 고정한다.

### 3-2. 베벨 3단

| 영역 | 계산 |
| --- | --- |
| 하이라이트 (상단 2유닛) | base + 38% white |
| 베이스 (중앙) | base |
| 음영 (하단 2유닛) | base − 18% |

### 3-3. 아웃라인 / 섀도

아웃라인 1유닛과 드롭섀도는 모두 **Border 토큰**을 쓴다.

`munit-color-system.md`에 Border가 명시된 건 ORIGINAL(`#3C3730`)뿐이라, 나머지 4개는 Text 토큰에서 파생했다.
**정식 Border 값이 정해지면 아래 표를 교체할 것.**

| 테마 | Border (사용값) | 출처 |
| --- | --- | --- |
| MUNIT ORIGINAL | `#3C3730` | 색 시스템 문서 명시값 |
| SUNNY LAB | `#3E3729` | 파생 |
| CELADON LAB | `#37402F` | 파생 |
| SKY DATA | `#2F3A3E` | 파생 |
| BERRY NOTE | `#3B2C36` | 파생 |

### 3-4. 대비 보정

배경(Background 토큰) 대비 **2.3:1 미만**인 글자색은 16%씩 단계적으로 어둡게 눌러 보정한다.
로고에는 아래 4-x절의 **보정 후 값**을 쓴다. 원색을 그대로 쓰면 글자가 배경에 묻힌다.

보정이 걸린 색: ORIGINAL·SUNNY의 노란 계열, CELADON·SKY의 머스터드 Accent, SKY의 Primary, BERRY의 Secondary.

---

## 4. 테마별 확정 컬러

### 4-1. 01 MUNIT ORIGINAL — 토마토 × 크림

Background `#F5EDDF` · Border `#3C3730`

| 글자 | 역할 | 사용값 | 하이라이트 | 음영 | 비고 |
| --- | --- | --- | --- | --- | --- |
| M | Primary | `#D95845` | `#E7978C` | `#B24839` | |
| u | Secondary | `#C09640` | `#D8BE89` | `#9D7B34` | 원색 `#E5B34C` 대비 1.66 → 보정 |
| n | Accent | `#7F9255` | `#B0BB96` | `#687846` | |
| i | Primary | `#D95845` | `#E7978C` | `#B24839` | |
| t | Secondary | `#C09640` | `#D8BE89` | `#9D7B34` | 보정 |

앱아이콘 플레이트: `#DF7363` → `#DC6554` → `#D95845` → `#CA5240` → `#B84B3B`

### 4-2. 02 SUNNY LAB — 버터 옐로 × 오렌지

Background `#FFF2D2` · Border `#3E3729`

| 글자 | 역할 | 사용값 | 하이라이트 | 음영 | 비고 |
| --- | --- | --- | --- | --- | --- |
| M | Primary | `#C09B35` | `#D8C182` | `#9D7F2B` | 원색 `#E5B83F` 대비 1.68 → 보정 |
| u | Secondary | `#E87545` | `#F1A98C` | `#BE6039` | |
| n | Accent | `#5F784D` | `#9CAB91` | `#4E623F` | |
| i | Primary | `#C09B35` | `#D8C182` | `#9D7F2B` | 보정 |
| t | Secondary | `#E87545` | `#F1A98C` | `#BE6039` | |

앱아이콘 플레이트: `#E9C35E` → `#E7BE4E` → `#E5B83F` → `#D5AB3B` → `#C39C36`

### 4-3. 03 CELADON LAB — 셀라돈 × 베리

Background `#EEF0DF` · Border `#37402F`

| 글자 | 역할 | 사용값 | 하이라이트 | 음영 | 비고 |
| --- | --- | --- | --- | --- | --- |
| M | Primary | `#78A978` | `#ABCAAB` | `#628B62` | |
| u | Secondary | `#A34C67` | `#C690A1` | `#863E54` | |
| n | Accent | `#B18C3E` | `#CFB887` | `#917333` | 원색 `#D3A74A` 대비 1.93 → 보정 |
| i | Primary | `#78A978` | `#ABCAAB` | `#628B62` | |
| t | Secondary | `#A34C67` | `#C690A1` | `#863E54` | |

앱아이콘 플레이트: `#8EB78E` → `#83B083` → `#78A978` → `#709D70` → `#669066`

### 4-4. 04 SKY DATA — 스카이 × 토마토

Background `#EEF0E8` · Border `#2F3A3E`

| 글자 | 역할 | 사용값 | 하이라이트 | 음영 | 비고 |
| --- | --- | --- | --- | --- | --- |
| M | Primary | `#5891AF` | `#97BBCD` | `#487790` | 원색 `#69ADD0` 대비 2.15 → 보정 |
| u | Secondary | `#D85B49` | `#E7998E` | `#B14B3C` | |
| n | Accent | `#B08E3E` | `#CEB987` | `#907433` | 원색 `#D1A94A` 대비 1.93 → 보정 |
| i | Primary | `#5891AF` | `#97BBCD` | `#487790` | 보정 |
| t | Secondary | `#D85B49` | `#E7998E` | `#B14B3C` | |

앱아이콘 플레이트: `#81BAD8` → `#75B4D4` → `#69ADD0` → `#62A1C1` → `#5993B1`

### 4-5. 05 BERRY NOTE — 베리 × 본

Background `#F0E7D9` · Border `#3B2C36`

| 글자 | 역할 | 사용값 | 하이라이트 | 음영 | 비고 |
| --- | --- | --- | --- | --- | --- |
| M | Primary | `#B94769` | `#D48DA2` | `#983A56` | |
| u | Secondary | `#A682AA` | `#C8B2CA` | `#886B8B` | 원색 `#C69BCA` 대비 1.92 → 보정 |
| n | Accent | `#7B9270` | `#ADBBA6` | `#65785C` | |
| i | Primary | `#B94769` | `#D48DA2` | `#983A56` | |
| t | Secondary | `#A682AA` | `#C8B2CA` | `#886B8B` | 보정 |

앱아이콘 플레이트: `#C46481` → `#BF5675` → `#B94769` → `#AC4262` → `#9D3C59`

---

## 5. 앱 아이콘

| 항목 | 값 |
| --- | --- |
| 캔버스 | 96 × 96 유닛, 코너 반경 24 |
| 테두리 | Border 토큰 2유닛 |
| 플레이트 | Primary 5단 스텝 그라디언트 (+16% → +8% → base → −7% → −15%), 세로 등분 |
| 모노그램 | `M` 글리프 ×6 배율, Background 토큰, Border 아웃라인 1유닛 + 섀도 (+2, +2) |
| 스파클 | 8×8 유닛 4방향 십자, Secondary 원색(대비 보정 미적용), 모노그램 우상단 |

실제 그라디언트가 아니라 5단 스텝이다. 픽셀 감을 유지하기 위한 선택이며, 렌더러·해상도와 무관하게 결과가 같다.

---

## 6. CSS 토큰

UI 테마(`data-theme`)와 로고 테마는 **항상 같이 바뀐다**. 따로 노는 조합을 만들지 않는다.

```css
[data-theme="original"] { --logo-1: #D95845; --logo-2: #C09640; --logo-3: #7F9255; --logo-border: #3C3730; }
[data-theme="sunny"]    { --logo-1: #C09B35; --logo-2: #E87545; --logo-3: #5F784D; --logo-border: #3E3729; }
[data-theme="celadon"]  { --logo-1: #78A978; --logo-2: #A34C67; --logo-3: #B18C3E; --logo-border: #37402F; }
[data-theme="sky"]      { --logo-1: #5891AF; --logo-2: #D85B49; --logo-3: #B08E3E; --logo-border: #2F3A3E; }
[data-theme="berry"]    { --logo-1: #B94769; --logo-2: #A682AA; --logo-3: #7B9270; --logo-border: #3B2C36; }
```

`--logo-1/2/3`은 M·i / u·t / n 에 각각 대응한다(대비 보정 후 값).

---

## 7. 사용 규칙

- 테마 Background 토큰 위 사용이 기본. 그 외 배경에 올릴 때는 대비를 다시 확인한다.
- 확대는 정수 배율만. 소수 배율 금지.
- 글자별 색 배정 순서(P·S·A·P·S)는 테마가 바뀌어도 고정.
- 대비 2.3:1 미만 색은 4절의 보정값을 쓴다. 색 시스템 문서의 원색을 그대로 넣지 않는다.
- 그라디언트·블러·외곽 글로우 등 추가 효과 금지. 입체감은 베벨 3단 + 드롭섀도로만 만든다.
- 워드마크와 한글 서브의 간격·자간을 임의로 바꾸지 않는다.

---

## 8. 파일 목록

```
munit-original-lockup.svg   munit-original-wordmark.svg   munit-original-compact.svg   munit-original-appicon.svg
munit-sunny-lockup.svg      munit-sunny-wordmark.svg      munit-sunny-compact.svg      munit-sunny-appicon.svg
munit-celadon-lockup.svg    munit-celadon-wordmark.svg    munit-celadon-compact.svg    munit-celadon-appicon.svg
munit-sky-lockup.svg        munit-sky-wordmark.svg        munit-sky-compact.svg        munit-sky-appicon.svg
munit-berry-lockup.svg      munit-berry-wordmark.svg      munit-berry-compact.svg      munit-berry-appicon.svg
```

---

## 9. 산출 방식 / 미결

- 픽셀 맵을 파이썬으로 정의하고 색상별 병합 path SVG로 렌더. 소스: 세션 워크스페이스 `munit/src/{pix.py, art.py, theme.py, canvas_theme.py}`.
- 시안 캔버스는 Artifact "Munit 로고 테마 랩"으로 게시.
- ~~**미결 1**: SUNNY·CELADON·SKY·BERRY의 Border 토큰은 파생값. 색 시스템 문서에 정식 값 추가 필요.~~ → **해소(2026-09-11)**. 네 파생값 모두 배경 대비 9.38~10.71로 충분함을 확인하고 그대로 정식값으로 확정, `munit-color-system.md` 각 테마 표에 Border 행을 추가했다. 근거는 `munit-design-system.md` §14.
- **미결 2**: 다크 배경용 역색 버전, 1색 모노 버전은 아직 없음. 필요 시 추가.
- **미결 3**: 이전에 제작한 마스코트(코이니/머니) 결합 로고는 이 문서 범위 밖. 별도 계열로 유지할지 폐기할지 미정.