const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fieldErrors?: { field: string; message: string }[],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type TokenGetter = () => string | null;
type TokenSetter = (accessToken: string | null) => void;

let getAccessToken: TokenGetter = () => null;
let setAccessToken: TokenSetter = () => {};
let onSessionExpired: () => void = () => {};

export function configureApiClient(options: {
  getAccessToken: TokenGetter;
  setAccessToken: TokenSetter;
  onSessionExpired: () => void;
}) {
  getAccessToken = options.getAccessToken;
  setAccessToken = options.setAccessToken;
  onSessionExpired = options.onSessionExpired;
}

// 동시에 여러 요청이 401을 받아도 리프레시는 한 번만 돈다.
// 회전 방식이라 중복 호출하면 두 번째가 재사용으로 판정돼 family 전체가 폐기된다.
let refreshPromise: Promise<string | null> | null = null;

async function requestRefresh(): Promise<string | null> {
  const response = await fetch(`${BASE_URL}/api/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!response.ok) {
    return null;
  }
  const body = (await response.json()) as { accessToken: string };
  return body.accessToken;
}

function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = requestRefresh()
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

/**
 * 부팅 시 리프레시 쿠키로 세션을 복구한다.
 * 직접 fetch 하지 말고 이 함수를 쓴다 — BASE_URL 적용과 single-flight 를 함께 물려받아야 한다.
 */
export function restoreSession(): Promise<string | null> {
  return refreshAccessToken();
}

async function toApiError(response: Response): Promise<ApiError> {
  let code = 'UNKNOWN';
  let message = '요청을 처리하지 못했어요';
  let fieldErrors: { field: string; message: string }[] | undefined;
  try {
    const body = await response.json();
    code = body.code ?? code;
    message = body.message ?? message;
    fieldErrors = body.errors ?? undefined;
  } catch {
    // 본문이 없는 응답(401 sendError 등)은 기본 메시지를 쓴다
  }
  return new ApiError(response.status, code, message, fieldErrors);
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const send = (token: string | null) => {
    const headers = new Headers(init.headers);
    if (init.body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(`${BASE_URL}${path}`, { ...init, headers, credentials: 'include' });
  };

  let response = await send(getAccessToken());

  if (response.status === 401 && !path.startsWith('/api/auth/')) {
    const nextToken = await refreshAccessToken();
    if (!nextToken) {
      setAccessToken(null);
      onSessionExpired();
      throw await toApiError(response);
    }
    setAccessToken(nextToken);
    response = await send(nextToken);
  }

  if (!response.ok) {
    throw await toApiError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
