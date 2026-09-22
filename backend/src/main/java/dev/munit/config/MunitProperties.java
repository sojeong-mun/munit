package dev.munit.config;

import java.time.Duration;
import java.time.ZoneId;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "munit")
public record MunitProperties(
        ZoneId timezone,
        Limits limits,
        Auth auth,
        Storage storage
) {

    public record Limits(
            int categoryPerType,
            int paymentMethod,
            int attachmentPerTransaction,
            long attachmentMaxBytes
    ) {}

    public record Auth(
            Duration accessTokenTtl,
            Duration refreshTokenTtl,
            String jwtSecret
    ) {}

    public record Storage(
            String bucket,
            Duration presignTtl,
            String tempPrefix,
            /** 로컬 파일시스템 저장소(Phase 1 기본값)의 루트 디렉터리. S3 로 바꾸면 쓰지 않는다 */
            String localRoot,
            /** 조회용 서명 URL의 유효 기간. 업로드(presignTtl)보다 넉넉히 둔다 — 화면에 계속 떠 있어야 한다 */
            Duration viewTtl
    ) {}
}
