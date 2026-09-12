# MUNIT COLOR SYSTEM

MUNIT의 Y2K LAB 브랜딩 컬러 시스템 및 UI 그래픽 방향

---

## 01. 기본 테마 — `MUNIT ORIGINAL`

**메인 브랜딩 컬러로 고정**

### `Tomato Red × Cream`

| 역할 | HEX |
|---|---|
| **Brand / Primary** | **`#D95845`** |
| Background | `#F5EDDF` |
| Secondary | `#E5B34C` |
| Accent | `#7F9255` |
| Text | `#24211D` |
| Border | `#3C3730` |

이걸 **Munit의 기본 얼굴**로 잡는다.

`#D95845`는 쨍한 원색 레드가 아니라 **토마토·코랄 사이의 따뜻한 레드**라서 레트로 그래픽과 잘 어울린다.

### 느낌

> Retro Web  
> + Stationery  
> + Consumer Lab  
> + Personal Diary

`#D95845`는 **로고, CTA, 주요 그래픽의 대표색**으로 사용한다.

---

## 02. 테마 — `SUNNY LAB`

### `Butter Yellow × Orange`

| 역할 | HEX |
|---|---|
| Primary | `#E5B83F` |
| Background | `#FFF2D2` |
| Secondary | `#E87545` |
| Accent | `#5F784D` |
| Text | `#29251E` |
| Border | `#3E3729` |

밝고 장난스러운 **Y2K** 테마.

---

## 03. 테마 — `CELADON LAB`

### `Celadon × Berry`

| 역할 | HEX |
|---|---|
| Primary | `#78A978` |
| Background | `#EEF0DF` |
| Secondary | `#A34C67` |
| Accent | `#D3A74A` |
| Text | `#29302A` |
| Border | `#37402F` |

조금 차분하고 디자인 스튜디오 같은 느낌의 테마.

---

## 04. 테마 — `SKY DATA`

### `Sky Blue × Tomato`

하늘색을 가져오되, 지나치게 쨍한 파랑 대신 조금 눌러서 사용한다.

| 역할 | HEX |
|---|---|
| Primary | `#69ADD0` |
| Background | `#EEF0E8` |
| Secondary | `#D85B49` |
| Accent | `#D1A94A` |
| Text | `#262827` |
| Border | `#2F3A3E` |

**DATA / AI / DIGITAL** 느낌이 강한 테마.

---

## 05. 테마 — `BERRY NOTE`

### `Berry × Bone`

| 역할 | HEX |
|---|---|
| Primary | `#B94769` |
| Background | `#F0E7D9` |
| Secondary | `#C69BCA` |
| Accent | `#7B9270` |
| Text | `#292329` |
| Border | `#3B2C36` |

중채도 중심의 세련된 레트로 테마.

---

# MUNIT THEME LAB

Munit에는 5개의 테마를 두고, 기본 테마는 `MUNIT ORIGINAL`로 설정한다.

```text
MUNIT
THEME LAB

01  MUNIT ORIGINAL
    TOMATO / CREAM

02  SUNNY LAB
    YELLOW / ORANGE

03  CELADON LAB
    GREEN / BERRY

04  SKY DATA
    SKY / TOMATO

05  BERRY NOTE
    BERRY / BONE
```

브랜드 자체는 하나이지만 사용자가 자기 취향에 맞게 **연구소의 분위기를 바꿔 끼우는 구조**로 만든다.

---

# 컬러 토큰 시스템

테마를 `Primary` 하나로만 관리하지 않고 **5개의 토큰 세트**로 관리한다.

예:

```css
:root {
  --color-primary: #D95845;
  --color-secondary: #E5B34C;
  --color-accent: #7F9255;
  --color-background: #F5EDDF;
  --color-text: #24211D;
  --color-border: #3C3730;
}
```

테마 변경 예:

```css
[data-theme="sunny"] {
  --color-primary: #E5B83F;
  --color-secondary: #E87545;
  --color-accent: #5F784D;
  --color-background: #FFF2D2;
  --color-text: #29251E;
}
```

이 구조를 사용하면 **같은 UI를 유지하면서도 테마에 따라 완전히 다른 Munit의 분위기**를 만들 수 있다.

---

# Y2K LAB UI GRAPHIC SYSTEM

## 01. DOT

배경이나 데이터 영역에 아주 약한 도트 패턴을 사용한다.

```text
· · · · · · ·
· · · · · · ·
· · · · · · ·
```

화면 전체를 채우기보다 **카드 모서리, 배경 일부, 빈 공간** 등에 제한적으로 사용한다.

---

## 02. PIXEL

아이콘을 지나치게 매끈하게 만들기보다 픽셀 기반 그래픽을 적극적으로 사용한다.

```text
  ██
████
  ██
```

활용 영역:

- 검색
- 카테고리
- 소비 유형
- 예산 달성
- 챌린지
- AI 분석 완료
- 상태 표시

---

## 03. GLITCH

글리치는 장식용으로 과하게 사용하지 않고 **정보 변화가 발생하는 순간**에 사용한다.

예:

```text
ANALYZING...
ANALYZ1NG...
ANALYSIS COMPLETE
```

숫자가 바뀌는 순간에도 RGB offset 또는 pixel displacement 효과를 적용할 수 있다.

```text
₩82,400
   ↓
₩83,400
```

---

# MUNIT UI GRAPHIC LANGUAGE

Munit의 시각 언어를 다음 6개 키워드로 고정한다.

| 요소 | 역할 |
|---|---|
| `DOT` | 데이터 / 배경 |
| `PIXEL` | 아이콘 / 상태 |
| `GRID` | LAB / 리포트 |
| `LABEL` | 기록 / 카드 |
| `GLITCH` | AI / 데이터 변화 |
| `STICKER` | 챌린지 / 감정 / 강조 |

예시:

```text
┌──────────────────────────┐
│ MUNIT_001          ● REC │
│                          │
│      TODAY'S DATA        │
│                          │
│       ₩82,400            │
│       ████████░░         │
│                          │
│  [ FOOD ] [ CAFE ]       │
│                          │
│  ✦ NEW PATTERN FOUND     │
└──────────────────────────┘
```

---

# 추천 UI 요소

## `LAB TAG`

```text
┌───────────┐
│ LAB 001   │
└───────────┘
```

## `DATA TAG`

```text
[ DATA_082 ]
```

## `STATUS`

```text
● RECORDING
● ANALYZING
● COMPLETE
```

## `PIXEL DECOR`

```text
✦  ▪  ▫  ✦
```

## `GLITCH TITLE`

```text
CONSUMPTION
C0NSUMPTION
```

이 요소들을 **브랜드 전용 그래픽 자산**처럼 반복해서 사용한다.

---

# MUNIT BRAND SYSTEM — 최종 정리

### Brand

**MUNIT**

### Descriptor

**내 소비 연구소**

### Main Theme

**MUNIT ORIGINAL**

### Main Color

**`#D95845` Tomato Red**

### Base

**`#F5EDDF` Warm Cream**

### Supporting

**`#E5B34C` Mustard**

**`#7F9255` Olive**

### Graphic

**DOT + PIXEL + GRID + LABEL + GLITCH + STICKER**

### Overall Mood

> **2000년대 개인 홈페이지의 재미 + 연구소의 데이터 감성 + 소비 다이어리의 기록성**

핵심은 **“레트로처럼 보이는 것”보다 “Munit만의 UI 문법을 만드는 것”**이다.

컬러는 네온이나 고채도에 의존하기보다 **웜톤 기반의 중채도~살짝 고채도 컬러**를 사용하고, Y2K 감성은 컬러와 함께 **도트, 픽셀, 그리드, 라벨, 글리치, 스티커** 등의 그래픽 언어로 만든다.
