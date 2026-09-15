import type { ReactNode } from 'react';
import styles from './Section.module.css';

export interface SectionProps {
  /** 목차 앵커. StyleguidePage 의 SECTIONS 와 같은 값이어야 한다 */
  id: string;
  title: string;
  summary?: string;
  children: ReactNode;
}

export function Section({ id, title, summary, children }: SectionProps) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.title}>
        {title}
      </h2>
      {summary && <p className={styles.summary}>{summary}</p>}
      <div className={styles.body}>{children}</div>
    </section>
  );
}

export interface SpecimenProps {
  name: string;
  /** 계약·주의점 한 줄. README 에 적힌 규칙을 화면에서도 읽히게 한다 */
  note?: string;
  /** 견본을 세로로 쌓는다. 폼처럼 가로로 늘어나야 하는 것에 쓴다 */
  stack?: boolean;
  children: ReactNode;
}

export function Specimen({ name, note, stack, children }: SpecimenProps) {
  return (
    <div className={styles.specimen}>
      <h3 className={styles.specimenName}>{name}</h3>
      {note && <p className={styles.note}>{note}</p>}
      <div className={styles.demo} data-stack={stack || undefined}>
        {children}
      </div>
    </div>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}
