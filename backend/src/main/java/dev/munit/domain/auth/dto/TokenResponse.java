package dev.munit.domain.auth.dto;

/**
 * accessToken은 응답 본문으로만 내려 클라이언트 메모리에 둔다(localStorage 금지 — XSS 시 탈취).
 * refreshToken은 본문에 싣지 않고 HttpOnly 쿠키로 전달한다.
 */
public record TokenResponse(String accessToken, long expiresIn) {}
