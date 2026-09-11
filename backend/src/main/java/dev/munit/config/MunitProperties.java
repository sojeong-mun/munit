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
            String tempPrefix
    ) {}
}
