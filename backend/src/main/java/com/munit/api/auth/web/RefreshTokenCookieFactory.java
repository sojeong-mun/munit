package com.munit.api.auth.web;

import com.munit.api.config.MunitProperties;
import java.time.Duration;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

@Component
public class RefreshTokenCookieFactory {

    // 리프레시 토큰이 필요한 경로에만 쿠키를 실어 보내 노출 면적을 줄인다.
    private static final String COOKIE_PATH = "/api/auth";

    private final MunitProperties.Cookie cookieProperties;

    public RefreshTokenCookieFactory(MunitProperties properties) {
        this.cookieProperties = properties.security().cookie();
    }

    public ResponseCookie create(String value, Duration maxAge) {
        return base(value).maxAge(maxAge).build();
    }

    public ResponseCookie expired() {
        return base("").maxAge(Duration.ZERO).build();
    }

    public String cookieName() {
        return cookieProperties.refreshTokenName();
    }

    private ResponseCookie.ResponseCookieBuilder base(String value) {
        return ResponseCookie.from(cookieProperties.refreshTokenName(), value)
                .httpOnly(true)
                .secure(cookieProperties.secure())
                .sameSite(cookieProperties.sameSite())
                .path(COOKIE_PATH);
    }
}
