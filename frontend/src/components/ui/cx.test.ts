import { describe, expect, it } from 'vitest';
import { cx } from './cx';

describe('cx', () => {
  it('문자열을 공백으로 합친다', () => {
    expect(cx('a', 'b')).toBe('a b');
  });

  it('false와 null과 undefined와 빈 문자열을 제외한다', () => {
    expect(cx('a', false, null, undefined, '', 'b')).toBe('a b');
  });

  it('인수가 모두 falsy 면 빈 문자열을 반환한다', () => {
    expect(cx(false, undefined)).toBe('');
  });

  it('인수가 없으면 빈 문자열을 반환한다', () => {
    expect(cx()).toBe('');
  });
});
