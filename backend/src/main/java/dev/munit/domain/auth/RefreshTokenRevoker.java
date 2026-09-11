package dev.munit.domain.auth;

import java.time.Instant;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class RefreshTokenRevoker {

    private final RefreshTokenRepository refreshTokenRepository;

    /**
     * 재사용 탐지는 폐기 직후 예외를 던져 호출부 트랜잭션을 롤백시킨다.
     * 같은 트랜잭션에서 폐기하면 UPDATE 까지 함께 되돌아가 family 가 살아남으므로 별도 트랜잭션으로 커밋한다.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void revokeFamily(UUID familyId, Instant at) {
        refreshTokenRepository.revokeFamily(familyId, at);
    }
}
