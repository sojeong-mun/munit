/** CSS Modules 클래스와 조건부 className을 합친다. */
export function cx(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}
