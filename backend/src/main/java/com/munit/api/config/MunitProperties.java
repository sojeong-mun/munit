package com.munit.api.config;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "munit")
public record MunitProperties(Security security, Cors cors) {

    public record Security(Jwt jwt, Cookie cookie) {
    }

    public record Jwt(
            @DefaultValue("munit-api") String issuer,
            String secret,
            @DefaultValue("PT30M") Duration accessTokenTtl,
            @DefaultValue("P14D") Duration refreshTokenTtl) {
    }

    public record Cookie(
            @DefaultValue("munit_rt") String refreshTokenName,
            @DefaultValue("true") boolean secure,
            @DefaultValue("Strict") String sameSite) {
    }

    public record Cors(@DefaultValue("http://localhost:5173") List<String> allowedOrigins) {
    }
}
