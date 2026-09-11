package dev.munit.domain.auth;

import dev.munit.config.MunitProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class RefreshTokenCookieFactory {

    public static final String COOKIE_NAME = "munit_refresh_token";

    /** 리프레시 쿠키가 전송되는 경로를 좁혀 다른 API 호출에는 실리지 않게 한다 */
    private static final String COOKIE_PATH = "/api/auth";

    private final MunitProperties properties;

    @Value("${munit.auth.cookie-secure:true}")
    private boolean secure;

    @Value("${munit.auth.cookie-same-site:Strict}")
    private String sameSite;

    public ResponseCookie create(String rawToken) {
        return base(rawToken)
                .maxAge(properties.auth().refreshTokenTtl())
                .build();
    }

    public ResponseCookie expire() {
        return base("").maxAge(0).build();
    }

    private ResponseCookie.ResponseCookieBuilder base(String value) {
        return ResponseCookie.from(COOKIE_NAME, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite(sameSite)
                .path(COOKIE_PATH);
    }
}
