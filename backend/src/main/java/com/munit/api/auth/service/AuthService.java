package com.munit.api.auth.service;

import com.munit.api.auth.domain.RefreshToken;
import com.munit.api.auth.domain.RefreshTokenRepository;
import com.munit.api.auth.dto.AuthDtos;
import com.munit.api.common.error.ApiException;
import com.munit.api.common.error.ErrorCode;
import com.munit.api.user.User;
import com.munit.api.user.UserRepository;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final String DEFAULT_MASCOT_NAME = "코이니";

    // 존재하지 않는 계정으로 로그인해도 실제 bcrypt 검증과 같은 비용이 들도록 두는 더미 해시.
    private static final String DUMMY_PASSWORD_HASH =
            "{bcrypt}$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

    private static final String COPY_CATEGORY_TEMPLATES = """
            INSERT INTO categories (user_id, type, name, icon, color, sort_order, is_default)
            SELECT :userId, t.type, t.name, t.icon, t.color, t.sort_order, TRUE
              FROM category_templates t
            """;

    private static final String COPY_PAYMENT_METHOD_TEMPLATES = """
            INSERT INTO payment_methods (user_id, name, type, sort_order, is_default)
            SELECT :userId, t.name, t.type, t.sort_order, TRUE
              FROM payment_method_templates t
            """;

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final RefreshTokenRevoker refreshTokenRevoker;
    private final JdbcClient jdbcClient;

    public AuthService(UserRepository userRepository, RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder, TokenService tokenService, RefreshTokenRevoker refreshTokenRevoker,
            JdbcClient jdbcClient) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
        this.refreshTokenRevoker = refreshTokenRevoker;
        this.jdbcClient = jdbcClient;
    }

    @Transactional
    public AuthResult signUp(AuthDtos.SignUpRequest request, String userAgent) {
        if (userRepository.existsActiveByEmail(request.email())) {
            throw new ApiException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }

        String mascotName = (request.mascotName() == null || request.mascotName().isBlank())
                ? DEFAULT_MASCOT_NAME
                : request.mascotName().strip();

        User user = User.create(request.email().strip(), passwordEncoder.encode(request.password()), mascotName);
        try {
            user = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            // ux_users_email 위반. 동시 가입 요청에서 발생 가능
            throw new ApiException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }

        copyDefaultTemplates(user.getId());
        return issueTokens(user, userAgent);
    }

    @Transactional
    public AuthResult login(AuthDtos.LoginRequest request, String userAgent) {
        User user = userRepository.findActiveByEmail(request.email())
                .orElse(null);

        // 계정 존재 여부가 응답 시간으로 드러나지 않도록, 계정이 없을 때도 동일한 비용의 해시 검증을 수행한다.
        if (user == null) {
            passwordEncoder.matches(request.password(), DUMMY_PASSWORD_HASH);
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS);
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS);
        }
        return issueTokens(user, userAgent);
    }

    @Transactional
    public AuthResult refresh(String rawRefreshToken, String userAgent) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new ApiException(ErrorCode.REFRESH_TOKEN_MISSING);
        }

        Instant now = Instant.now();
        RefreshToken current = refreshTokenRepository.findByTokenHash(tokenService.hash(rawRefreshToken))
                .orElseThrow(() -> new ApiException(ErrorCode.REFRESH_TOKEN_INVALID));

        // 이미 사용된 토큰이 다시 들어오면 탈취로 간주하고 family 전체를 폐기한다(전 기기 로그아웃).
        if (current.isUsed() || current.isRevoked()) {
            int revoked = refreshTokenRevoker.revokeFamilyInNewTransaction(current.getFamilyId(), now);
            log.warn("refresh token reuse detected. userId={} familyId={} revoked={}",
                    current.getUserId(), current.getFamilyId(), revoked);
            throw new ApiException(ErrorCode.REFRESH_TOKEN_INVALID);
        }
        if (current.isExpired(now)) {
            throw new ApiException(ErrorCode.REFRESH_TOKEN_INVALID);
        }

        User user = userRepository.findActiveById(current.getUserId())
                .orElseThrow(() -> new ApiException(ErrorCode.REFRESH_TOKEN_INVALID));

        current.markUsed(now);

        String nextRawToken = tokenService.createRefreshTokenValue();
        RefreshToken next = current.rotate(
                tokenService.hash(nextRawToken),
                now.plus(tokenService.refreshTokenTtl()),
                userAgent);
        refreshTokenRepository.save(next);

        return new AuthResult(
                new IssuedTokens(tokenService.createAccessToken(user, now), tokenService.accessTokenTtl(),
                        nextRawToken, next.getExpiresAt()),
                toSummary(user));
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        refreshTokenRepository.findByTokenHash(tokenService.hash(rawRefreshToken))
                .ifPresent(token -> refreshTokenRepository.revokeFamily(token.getFamilyId(), Instant.now()));
    }

    @Transactional(readOnly = true)
    public AuthDtos.UserSummary me(Long userId) {
        return userRepository.findActiveById(userId)
                .map(AuthService::toSummary)
                .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
    }

    private void copyDefaultTemplates(Long userId) {
        jdbcClient.sql(COPY_CATEGORY_TEMPLATES).param("userId", userId).update();
        jdbcClient.sql(COPY_PAYMENT_METHOD_TEMPLATES).param("userId", userId).update();
    }

    private AuthResult issueTokens(User user, String userAgent) {
        Instant now = Instant.now();
        String rawRefreshToken = tokenService.createRefreshTokenValue();
        RefreshToken refreshToken = RefreshToken.issueNewFamily(
                user.getId(),
                tokenService.hash(rawRefreshToken),
                now.plus(tokenService.refreshTokenTtl()),
                userAgent);
        refreshTokenRepository.save(refreshToken);

        return new AuthResult(
                new IssuedTokens(tokenService.createAccessToken(user, now), tokenService.accessTokenTtl(),
                        rawRefreshToken, refreshToken.getExpiresAt()),
                toSummary(user));
    }

    private static AuthDtos.UserSummary toSummary(User user) {
        return new AuthDtos.UserSummary(user.getId(), user.getEmail(), user.getMascotName());
    }

    public record AuthResult(IssuedTokens tokens, AuthDtos.UserSummary user) {
    }
}
