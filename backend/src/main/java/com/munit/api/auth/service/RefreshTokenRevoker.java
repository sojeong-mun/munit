package com.munit.api.auth.service;

import com.munit.api.auth.domain.RefreshTokenRepository;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 토큰 재사용을 탐지하면 폐기 후 401 예외를 던진다. 같은 트랜잭션에서 처리하면
 * 예외 롤백에 폐기까지 함께 사라지므로 별도 트랜잭션으로 분리한다.
 */
@Component
public class RefreshTokenRevoker {

    private final RefreshTokenRepository refreshTokenRepository;

    public RefreshTokenRevoker(RefreshTokenRepository refreshTokenRepository) {
        this.refreshTokenRepository = refreshTokenRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public int revokeFamilyInNewTransaction(UUID familyId, Instant now) {
        return refreshTokenRepository.revokeFamily(familyId, now);
    }
}
