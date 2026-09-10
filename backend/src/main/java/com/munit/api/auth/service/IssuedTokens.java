package com.munit.api.auth.service;

import java.time.Duration;
import java.time.Instant;

/**
 * 발급 결과. refreshTokenValue 는 이 순간에만 존재하는 원문이며 DB에는 해시만 저장된다.
 */
public record IssuedTokens(
        String accessToken,
        Duration accessTokenTtl,
        String refreshTokenValue,
        Instant refreshTokenExpiresAt) {
}
