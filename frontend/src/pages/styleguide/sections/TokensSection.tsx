import { Row, Section, Specimen } from '../Section';
import styles from './TokensSection.module.css';

/**
 * 역할 토큰 견본. 이름을 나열하는 게 목적이 아니라 테마를 바꿨을 때
 * 어떤 역할이 같이 움직이는지를 한 화면에서 보게 하는 게 목적이다.
 */
const SURFACES = ['surface', 'surface-raised', 'surface-sunken', 'surface-tint'] as const;
const CONTENTS = ['content', 'content-muted', 'content-link'] as const;
const BORDERS = ['border-subtle', 'border', 'border-strong'] as const;
const INTERACTIVES = ['interactive', 'interactive-hover', 'interactive-press'] as const;
const STATUSES = ['danger', 'warning', 'success', 'info'] as const;
const DATA = ['data-expense', 'data-income', 'data-neutral'] as const;
const CHARTS = ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'] as const;

const SPACES = ['1', '2', '3', '4', '5', '6', '8', '10', '12'] as const;
const RADII = ['none', 'sm', 'md', 'lg', 'pill'] as const;
const SHADOWS = ['hard-sm', 'hard-md', 'hard-lg'] as const;
const BODY_SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
const PIXEL_SIZES = ['sm', 'md', 'lg'] as const;

function Swatch({ token }: { token: string }) {
  return (
    <div className={styles.swatch}>
      <span className={styles.chipColor} style={{ background: `var(--${token})` }} />
      <code className={styles.token}>{`--${token}`}</code>
    </div>
  );
}

export function TokensSection() {
  return (
    <Section
      id="tokens"
      title="토큰"
      summary="Layer 2 역할 토큰. 테마를 바꾸면 같은 이름이 다른 색을 가리킨다 — 화면 위쪽 테마 전환으로 5개 팔레트를 비교한다."
    >
      <Specimen name="표면 · 본문 · 보더" note="본문 색은 표면 위에서 읽힌다. 표면만 보지 말고 대비를 함께 본다.">
        <div className={styles.grid}>
          {[...SURFACES, ...CONTENTS, ...BORDERS].map((t) => (
            <Swatch key={t} token={t} />
          ))}
        </div>
      </Specimen>

      <Specimen name="본문 대비 확인" note="content-on-fill 은 interactive 위에서만 쓴다. 표면 위에 놓으면 읽히지 않는다.">
        <div className={styles.contrastRow}>
          <p className={styles.onSurface}>표면 위 본문 — --content</p>
          <p className={styles.onSurfaceMuted}>표면 위 보조 — --content-muted</p>
          <p className={styles.onFill}>채움 위 본문 — --content-on-fill</p>
        </div>
      </Specimen>

      <Specimen name="상호작용 · 상태" note="상태 색은 surface 짝을 함께 쓴다. 색만으로 뜻을 전하지 않는다 — 문구를 반드시 붙인다.">
        <div className={styles.grid}>
          {[...INTERACTIVES, ...STATUSES].map((t) => (
            <Swatch key={t} token={t} />
          ))}
        </div>
        <Row>
          {STATUSES.map((t) => (
            <span key={t} className={styles.statusSurface} style={{ background: `var(--${t}-surface)`, color: `var(--${t})` }}>
              {`--${t}-surface`}
            </span>
          ))}
        </Row>
      </Specimen>

      <Specimen name="데이터 · 차트" note="지출·수입 두 색의 상호 대비는 1.12 뿐이다. 부호·기호·텍스트를 반드시 병기한다.">
        <div className={styles.grid}>
          {[...DATA, ...CHARTS].map((t) => (
            <Swatch key={t} token={t} />
          ))}
        </div>
      </Specimen>

      <Specimen name="간격" note="--space-0 은 0. 아래는 실제 폭으로 그린 눈금이다.">
        <ul className={styles.scale}>
          {SPACES.map((n) => (
            <li key={n} className={styles.scaleItem}>
              <code className={styles.token}>{`--space-${n}`}</code>
              <span className={styles.spaceBar} style={{ width: `var(--space-${n})` }} />
            </li>
          ))}
        </ul>
      </Specimen>

      <Specimen name="반경" note="일반 구획은 --radius-sm(4px) 하나로 통일한다. 나머지는 브랜드 자산 전용이다.">
        <Row>
          {RADII.map((r) => (
            <span key={r} className={styles.radiusBox} style={{ borderRadius: `var(--radius-${r})` }}>
              {r}
            </span>
          ))}
        </Row>
      </Specimen>

      <Specimen name="그림자" note="하드 섀도만 쓴다. 블러를 쓰지 않는다 — 오버레이도 --shadow-hard-lg 다.">
        <Row>
          {SHADOWS.map((s) => (
            <span key={s} className={styles.shadowBox} style={{ boxShadow: `var(--shadow-${s})` }}>
              {`--shadow-${s}`}
            </span>
          ))}
        </Row>
      </Specimen>

      <Specimen name="타이포" stack>
        <p className={styles.display}>--font-display · 제목</p>
        {BODY_SIZES.map((s) => (
          <p key={s} className={styles.bodySample} style={{ fontSize: `var(--text-body-${s})` }}>
            {`--text-body-${s} · 가나다라마바사 0123456789`}
          </p>
        ))}
        {PIXEL_SIZES.map((s) => (
          <p key={s} className={styles.pixelSample} style={{ fontSize: `var(--text-pixel-${s})` }}>
            {`--text-pixel-${s} · MUNIT 0123`}
          </p>
        ))}
        <p className={styles.amountSample}>--font-amount · 1,234,567원</p>
      </Specimen>
    </Section>
  );
}
