package dev.munit.domain.transaction;

import dev.munit.common.error.BusinessException;
import dev.munit.common.error.ErrorCode;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;

/**
 * 목록 정렬 키(occurred_at DESC, id DESC)를 그대로 담은 커서.
 * 클라이언트가 값을 조합해 만들지 못하도록 인코딩해 내보낸다.
 */
public record TransactionCursor(Instant occurredAt, Long id) {

    public String encode() {
        String raw = occurredAt.toEpochMilli() + ":" + id;
        return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }

    public static TransactionCursor decode(String encoded) {
        try {
            String raw = new String(Base64.getUrlDecoder().decode(encoded), StandardCharsets.UTF_8);
            int separator = raw.indexOf(':');
            if (separator < 0) {
                throw new IllegalArgumentException("구분자 없음");
            }
            return new TransactionCursor(
                    Instant.ofEpochMilli(Long.parseLong(raw.substring(0, separator))),
                    Long.parseLong(raw.substring(separator + 1)));
        } catch (RuntimeException e) {
            throw new BusinessException(ErrorCode.INVALID_CURSOR);
        }
    }
}
