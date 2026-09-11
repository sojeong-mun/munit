/** 둘 중 하나의 접근 가능한 이름만 제공하도록 강제한다. */
export type Labelled =
  | { label: string; 'aria-label'?: never }
  | { label?: never; 'aria-label': string };
