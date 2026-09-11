import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Field } from './Field';

describe('Field', () => {
  it('라벨을 컨트롤에 연결한다', () => {
    render(<Field label="이메일">{(aria) => <input {...aria} />}</Field>);
    expect(screen.getByLabelText('이메일')).toBeInTheDocument();
  });

  it('hint 를 접근 가능한 설명으로 연결한다', () => {
    render(
      <Field label="이메일" hint="회사 메일을 써주세요">
        {(aria) => <input {...aria} />}
      </Field>,
    );
    expect(screen.getByLabelText('이메일')).toHaveAccessibleDescription('회사 메일을 써주세요');
  });

  it('error 를 접근 가능한 설명으로 연결하고 aria-invalid 를 붙인다', () => {
    render(
      <Field label="이메일" error="형식이 올바르지 않아요">
        {(aria) => <input {...aria} />}
      </Field>,
    );
    const input = screen.getByLabelText('이메일');
    expect(input).toHaveAccessibleDescription('형식이 올바르지 않아요');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('hint 와 error 가 함께 있으면 둘 다 설명에 넣는다', () => {
    render(
      <Field label="이메일" hint="회사 메일을 써주세요" error="형식이 올바르지 않아요">
        {(aria) => <input {...aria} />}
      </Field>,
    );
    const description = screen.getByLabelText('이메일').getAttribute('aria-describedby');
    expect(description?.split(' ')).toHaveLength(2);
    expect(screen.getByLabelText('이메일')).toHaveAccessibleDescription(
      /회사 메일을 써주세요.*형식이 올바르지 않아요/,
    );
  });

  it('error 를 alert 로 알린다', () => {
    render(
      <Field label="이메일" error="형식이 올바르지 않아요">
        {(aria) => <input {...aria} />}
      </Field>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('형식이 올바르지 않아요');
  });

  it('hint·error 가 없으면 aria-describedby 와 aria-invalid 를 붙이지 않는다', () => {
    render(<Field label="이메일">{(aria) => <input {...aria} />}</Field>);
    const input = screen.getByLabelText('이메일');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('extraDescribedBy 를 설명 앞에 붙인다', () => {
    render(
      <Field label="금액" extraDescribedBy="unit" hint="원 단위로 입력해주세요">
        {(aria) => (
          <>
            <input {...aria} />
            <span id="unit">원</span>
          </>
        )}
      </Field>,
    );
    const ids = screen.getByLabelText('금액').getAttribute('aria-describedby')?.split(' ');
    expect(ids?.[0]).toBe('unit');
    expect(ids).toHaveLength(2);
  });

  it('호출부가 준 id 를 쓴다', () => {
    render(<Field label="이메일" id="email">{(aria) => <input {...aria} />}</Field>);
    expect(screen.getByLabelText('이메일')).toHaveAttribute('id', 'email');
  });

  it('id 를 주지 않으면 필드마다 다른 id 를 만든다', () => {
    render(
      <>
        <Field label="이름">{(aria) => <input {...aria} />}</Field>
        <Field label="별명">{(aria) => <input {...aria} />}</Field>
      </>,
    );
    const first = screen.getByLabelText('이름').getAttribute('id');
    const second = screen.getByLabelText('별명').getAttribute('id');
    expect(first).toBeTruthy();
    expect(first).not.toBe(second);
  });
});
