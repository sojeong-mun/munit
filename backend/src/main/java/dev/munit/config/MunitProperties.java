package dev.munit.config;

import java.time.Duration;
import java.time.ZoneId;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "munit")
public record MunitProperties(
        ZoneId timezone,
        Limits limits,
        Auth auth,
        Storage storage,
        Mascot mascot
) {

    public record Limits(
            int categoryPerType,
            int paymentMethod,
            int attachmentPerTransaction,
            long attachmentMaxBytes,
            int budget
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

    /**
     * `@Value` 대신 이 record 를 쓴다 — YAML 목록(시퀀스)은 `@ConfigurationProperties` 로만
     * 제대로 바인딩된다. `@Value("${...}")` 는 인덱스 하위 키(`blocked-words[0]` 등)를 묶어
     * 읽지 못해 조용히 빈 목록으로 폴백한다(2026-09-22 실측).
     */
    public record Mascot(
            List<String> blockedWords
    ) {}
}
