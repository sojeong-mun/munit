# Munit — 프론트엔드

Vite + React SPA. 백엔드는 별도 저장소(`munit`)의 Spring Boot API.

## 실행

```bash
npm install
npm run dev          # http://localhost:5173
```

`/api` 요청은 Vite 프록시로 `http://localhost:8080`에 전달된다. 백엔드를 먼저 띄워야 한다.

## 인증 흐름 (중요)

- **액세스 토큰은 메모리(zustand)에만 둔다.** localStorage에 넣지 않는다 — XSS 시 그대로 탈취된다.
- **리프레시 토큰은 HttpOnly 쿠키.** JS에서 읽지 않고, `credentials: 'include'`로만 전달된다.
- 새로고침하면 액세스 토큰이 사라지므로 `ProtectedRoute`가 부팅 시 `POST /api/auth/refresh`로 세션을 한 번 복구한다.
- 401을 받으면 `apiFetch`가 리프레시 후 1회 재시도한다. **리프레시는 single-flight로 묶여 있다** — 백엔드가 회전 방식이라 동시에 두 번 호출하면 두 번째가 재사용으로 판정돼 family 전체가 폐기된다. 이 로직을 건드릴 때 주의.

### 프록시를 걷어낼 때

쿠키가 `SameSite=Strict`라 프론트와 API가 다른 출처면 전송되지 않는다. 별도 도메인에 배포하려면 백엔드의 `munit.auth.cookie-same-site`를 `None`으로, `cookie-secure`를 `true`로 바꾸고 CORS `allowed-origins`에 프론트 도메인을 추가해야 한다.

## 경로 별칭

`@/*` → `src/*`. **두 곳에 각각 설정돼 있다** — `tsconfig.json`의 `paths`(타입 검사용)와 `vite.config.ts`의 `resolve.alias`(번들 해석용). 한쪽만 고치면 타입은 통과하는데 빌드가 깨진다.

## 테마

`munit-color-system.md`의 5개 테마를 `src/styles/tokens.css`에 CSS 변수로 정의했다. `<html data-theme="...">`로 전환하며, 선택값은 localStorage(`munit-theme`)에 저장된다.

## 구현 상태

| 영역 | 상태 |
|---|---|
| 로그인·가입 | 동작 |
| 세션 복구·토큰 회전 | 동작 |
| 설정 · 테마 전환 | 동작 |
| 카테고리 관리 | 목록·삭제만. 추가·수정 모달, 드래그 정렬 미구현 |
| 결제수단 관리 | 목록만 |
| 홈 · 내역 · 통계 | 껍데기 |
| 기록 작성 바텀시트 | 미구현 |
