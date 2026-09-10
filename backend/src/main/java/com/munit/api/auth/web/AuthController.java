package com.munit.api.auth.web;

import com.munit.api.auth.dto.AuthDtos;
import com.munit.api.auth.service.AuthService;
import com.munit.api.common.error.ApiException;
import com.munit.api.common.error.ErrorCode;
import jakarta.validation.Valid;
import java.time.Duration;
import java.time.Instant;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final RefreshTokenCookieFactory cookieFactory;

    public AuthController(AuthService authService, RefreshTokenCookieFactory cookieFactory) {
        this.authService = authService;
        this.cookieFactory = cookieFactory;
    }

    @PostMapping("/signup")
    public ResponseEntity<AuthDtos.AuthResponse> signUp(
            @Valid @RequestBody AuthDtos.SignUpRequest request,
            @RequestHeader(value = HttpHeaders.USER_AGENT, required = false) String userAgent) {
        return respond(authService.signUp(request, userAgent), HttpStatus.CREATED);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthDtos.AuthResponse> login(
            @Valid @RequestBody AuthDtos.LoginRequest request,
            @RequestHeader(value = HttpHeaders.USER_AGENT, required = false) String userAgent) {
        return respond(authService.login(request, userAgent), HttpStatus.OK);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthDtos.AuthResponse> refresh(
            @CookieValue(name = "${munit.security.cookie.refresh-token-name}", required = false) String refreshToken,
            @RequestHeader(value = HttpHeaders.USER_AGENT, required = false) String userAgent) {
        return respond(authService.refresh(refreshToken, userAgent), HttpStatus.OK);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = "${munit.security.cookie.refresh-token-name}", required = false) String refreshToken) {
        authService.logout(refreshToken);
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, cookieFactory.expired().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .build();
    }

    @GetMapping("/me")
    public ResponseEntity<AuthDtos.UserSummary> me(@AuthenticationPrincipal Jwt jwt) {
        if (jwt == null) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        return ResponseEntity.ok(authService.me(Long.valueOf(jwt.getSubject())));
    }

    private ResponseEntity<AuthDtos.AuthResponse> respond(AuthService.AuthResult result, HttpStatus status) {
        Duration maxAge = Duration.between(Instant.now(), result.tokens().refreshTokenExpiresAt());
        ResponseCookie cookie = cookieFactory.create(result.tokens().refreshTokenValue(), maxAge);

        AuthDtos.AuthResponse body = new AuthDtos.AuthResponse(
                result.tokens().accessToken(),
                result.tokens().accessTokenTtl().toSeconds(),
                result.user());

        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(body);
    }
}
