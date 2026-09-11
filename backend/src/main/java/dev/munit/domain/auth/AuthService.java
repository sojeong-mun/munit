package dev.munit.domain.auth;

import dev.munit.common.error.BusinessException;
import dev.munit.common.error.ErrorCode;
import dev.munit.config.MunitProperties;
import dev.munit.domain.auth.dto.LoginRequest;
import dev.munit.domain.auth.dto.SignupRequest;
import dev.munit.domain.template.DefaultDataProvisioner;
import dev.munit.domain.user.User;
import dev.munit.domain.user.UserRepository;
import dev.munit.security.JwtTokenProvider;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final RefreshTokenRevoker refreshTokenRevoker;
    private final DefaultDataProvisioner defaultDataProvisioner;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final TokenHasher tokenHasher;
    private final MunitProperties properties;

    @Transactional
    public IssuedTokens signup(SignupRequest request, ClientInfo clientInfo) {
        if (userRepository.existsActiveByEmail(request.email())) {
            throw new BusinessException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }

        User user;
        try {
            user = userRepository.save(
                    User.create(request.email(), passwordEncoder.encode(request.password())));
        } catch (DataIntegrityViolationException e) {
            // 사전 검사와 저장 사이의 경쟁 조건은 유니크 인덱스가 최종 차단한다
            throw new BusinessException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }

        defaultDataProvisioner.provision(user.getId());
        return issueTokens(user.getId(), Instant.now(), clientInfo);
    }

    @Transactional
    public IssuedTokens login(LoginRequest request, ClientInfo clientInfo) {
        User user = userRepository.findActiveByEmail(request.email())
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_CREDENTIALS));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
        }
        return issueTokens(user.getId(), Instant.now(), clientInfo);
    }

    /**
     * 회전 + 재사용 탐지. 이미 사용된 토큰이 다시 들어오면 탈취로 보고 family 전체를 폐기한다.
     */
    @Transactional
    public IssuedTokens refresh(String rawRefreshToken, ClientInfo clientInfo) {
        Instant now = Instant.now();
        RefreshToken current = refreshTokenRepository.findByTokenHash(tokenHasher.hash(rawRefreshToken))
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REFRESH_TOKEN));

        if (current.getUsedAt() != null) {
            log.warn("refresh token reuse detected. userId={}, familyId={}",
                    current.getUserId(), current.getFamilyId());
            refreshTokenRevoker.revokeFamily(current.getFamilyId(), now);
            throw new BusinessException(ErrorCode.INVALID_REFRESH_TOKEN);
        }
        if (!current.isUsable(now)) {
            throw new BusinessException(ErrorCode.INVALID_REFRESH_TOKEN);
        }

        current.markUsed(now);

        String nextRaw = tokenHasher.generateToken();
        RefreshToken next = current.rotate(
                tokenHasher.hash(nextRaw),
                now.plus(properties.auth().refreshTokenTtl()),
                clientInfo.userAgent(),
                clientInfo.clientIp());
        refreshTokenRepository.save(next);

        return new IssuedTokens(
                tokenProvider.createAccessToken(current.getUserId(), now),
                tokenProvider.accessTokenSeconds(),
                nextRaw);
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        Instant now = Instant.now();
        refreshTokenRepository.findByTokenHash(tokenHasher.hash(rawRefreshToken))
                .ifPresent(token -> refreshTokenRepository.revokeFamily(token.getFamilyId(), now));
    }

    private IssuedTokens issueTokens(Long userId, Instant now, ClientInfo clientInfo) {
        String rawRefreshToken = tokenHasher.generateToken();
        refreshTokenRepository.save(RefreshToken.issue(
                userId,
                tokenHasher.hash(rawRefreshToken),
                now.plus(properties.auth().refreshTokenTtl()),
                clientInfo.userAgent(),
                clientInfo.clientIp()));

        return new IssuedTokens(
                tokenProvider.createAccessToken(userId, now),
                tokenProvider.accessTokenSeconds(),
                rawRefreshToken);
    }
}
