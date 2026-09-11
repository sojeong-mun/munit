package dev.munit.domain.user;

import dev.munit.common.error.BusinessException;
import dev.munit.common.error.ErrorCode;
import dev.munit.domain.user.dto.MeResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final MascotNamePolicy mascotNamePolicy;

    @Transactional(readOnly = true)
    public MeResponse getMe(Long userId) {
        return MeResponse.from(findActive(userId));
    }

    @Transactional
    public MeResponse updateMascotName(Long userId, String mascotName) {
        if (mascotNamePolicy.isBlocked(mascotName)) {
            throw new BusinessException(ErrorCode.INVALID_MASCOT_NAME);
        }
        User user = findActive(userId);
        user.changeMascotName(mascotName);
        return MeResponse.from(user);
    }

    private User findActive(Long userId) {
        return userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
    }
}
