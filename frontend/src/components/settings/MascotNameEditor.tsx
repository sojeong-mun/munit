import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Input } from '@/components/ui';
import { authApi, type Me } from '@/features/auth/api';
import { ApiError } from '@/lib/apiClient';
import styles from './MascotNameEditor.module.css';

const MAX_LENGTH = 20;
// 백엔드 UpdateMascotNameRequest 와 같은 규칙. 금지어는 서버만 안다
const ALLOWED = /^[가-힣a-zA-Z0-9]+$/;

function validate(name: string): string | null {
  if (name.length === 0) return '이름을 입력해 주세요';
  if (name.length > MAX_LENGTH) return `이름은 ${MAX_LENGTH}자까지 쓸 수 있어요`;
  if (!ALLOWED.test(name)) return '한글·영문·숫자만 쓸 수 있어요';
  return null;
}

// 숫자는 읽는 소리의 받침으로 고른다(영·일·삼·육·칠·팔 → 과). 영문은 읽는 법을 알 수 없어 둘 다 적는다
const DIGITS_WITH_BATCHIM = '013678';

export function withParticle(name: string): string {
  const last = name[name.length - 1] ?? '';
  const code = last.charCodeAt(0) - 0xac00;
  if (code >= 0 && code <= 11171) return `${name}${code % 28 !== 0 ? '과' : '와'}`;
  if (/[0-9]/.test(last)) return `${name}${DIGITS_WITH_BATCHIM.includes(last) ? '과' : '와'}`;
  return `${name}와(과)`;
}

export function MascotNameEditor({ me }: { me: Me }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(me.mascotName);
  const [error, setError] = useState<string | null>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef(false);

  const save = useMutation({
    mutationFn: (name: string) => authApi.updateMascotName(name),
    onSuccess: (updated) => {
      queryClient.setQueryData(['me'], updated);
      close();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? (e.fieldErrors?.[0]?.message ?? e.message) : '저장하지 못했어요');
      inputRef.current?.focus();
    },
  });

  useEffect(() => {
    if (editing) inputRef.current?.focus();
    else if (returnFocus.current) {
      returnFocus.current = false;
      editButtonRef.current?.focus();
    }
  }, [editing]);

  function open() {
    setDraft(me.mascotName);
    setError(null);
    setEditing(true);
  }

  function close() {
    returnFocus.current = true;
    setEditing(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const name = draft.trim();
    const invalid = validate(name);
    if (invalid) {
      setError(invalid);
      inputRef.current?.focus();
      return;
    }
    if (name === me.mascotName) {
      close();
      return;
    }
    save.mutate(name);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape' && !save.isPending) close();
  }

  const greeting = <p className={styles.greeting}>{`${withParticle(me.mascotName)} 함께하는 중`}</p>;

  if (!editing) {
    return (
      <div className={styles.row}>
        {greeting}
        <Button ref={editButtonRef} variant="outline" size="sm" onClick={open}>
          이름 바꾸기
        </Button>
      </div>
    );
  }

  return (
    <div className={styles.editing}>
      {greeting}
      <form className={styles.form} onSubmit={submit} onKeyDown={handleKeyDown} noValidate>
        <Input
          ref={inputRef}
          label="마스코트 이름"
          hint="한글·영문·숫자로 20자까지"
          value={draft}
          maxLength={MAX_LENGTH}
          autoComplete="off"
          error={error ?? undefined}
          onChange={(event) => {
            setDraft(event.target.value);
            setError(null);
          }}
        />
        <div className={styles.actions}>
          <Button variant="outline" onClick={close} disabled={save.isPending}>
            취소
          </Button>
          <Button type="submit" loading={save.isPending}>
            저장
          </Button>
        </div>
      </form>
    </div>
  );
}
