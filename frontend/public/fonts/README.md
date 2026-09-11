# 웹폰트 자산

`docs/munit-design-system.md` §4가 정한 4개 파일만 둔다. 미사용 웨이트·비서브셋·가변본·픽셀 CJK본은 저장소에 넣지 않는다(총 36MB → 964KB).

| 파일 | 크기 | 역할 | 로드 |
| --- | --- | --- | --- |
| `MonaS10x12.woff2` | 167KB | 픽셀. 라틴·숫자·기호 전용 | `unicode-range` 제한 |
| `Pretendard-Regular.subset.woff2` | 267KB | 본문 | `preload` |
| `Pretendard-SemiBold.subset.woff2` | 269KB | 강조 | `swap` |
| `Pretendard-Bold.subset.woff2` | 271KB | 제목 | `swap` |

원본 배포본 전체는 저장소 밖에 보관한다.

## 라이선스

웹으로 서빙하는 것도 재배포에 해당하므로 `LICENSE/`를 함께 배포한다. 폰트 파일만 옮기고 이 폴더를 빼면 OFL 위반이다.

| 파일 | 대상 | 라이선스 |
| --- | --- | --- |
| `LICENSE/mona.txt` | `MonaS10x12.woff2` 본체 | SIL OFL 1.1 — Monad ABXY (2025), RFN `"Mona"` |
| `LICENSE/ark-pixel.txt` | Mona 구성 원본 | SIL OFL 1.1 — TakWolf, RFN `"Ark Pixel"` |
| `LICENSE/k8x12.txt` | Mona 구성 원본 | 무제한 허용·상용 가능·무보증 — Num Kadoma |
| `LICENSE/mplus.txt` | Mona 구성 원본 | 무제한 허용·상용 가능·무보증 — M+ FONTS PROJECT |
| `LICENSE/noto-emoji.txt` | Mona 구성 원본 | SIL OFL 1.1 — Google |
| `LICENSE/pretendard.txt` | `Pretendard-*.subset.woff2` | SIL OFL 1.1 — Kil Hyung-jin (2021), RFN `"Pretendard"` |

Mona 구성 원본 5종은 어느 글리프가 어느 원본에서 왔는지 파일 단위로 문서화되어 있지 않다. 배포본의 `LICENSE/` 폴더를 그대로 옮겨 전부 동봉한다.

### 서브셋을 만들지 말 것

OFL의 Reserved Font Name 조항 때문에, `MonaS10x12.woff2`를 서브셋하거나 개변하면 파생물이 되어 **family name에 `Mona`를 쓸 수 없다.** 용량을 줄이려 서브셋을 뜨는 순간 `--font-display` 토큰의 family name과 `@font-face`를 모두 새 이름으로 바꿔야 한다. 현재는 원본을 그대로 서빙하므로 이 제약에 걸리지 않는다. Pretendard도 동일한 조항이 있으나, 지금 쓰는 `*.subset.woff2`는 **배포처가 직접 만들어 `Pretendard` 이름으로 배포한 공식 서브셋**이라 우리 쪽 파생물이 아니다.
