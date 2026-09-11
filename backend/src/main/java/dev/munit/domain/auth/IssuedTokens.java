package dev.munit.domain.auth;

public record IssuedTokens(String accessToken, long accessTokenSeconds, String refreshToken) {
}
