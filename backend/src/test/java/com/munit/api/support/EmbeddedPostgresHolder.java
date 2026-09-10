package com.munit.api.support;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.io.UncheckedIOException;

/**
 * 이 PC 에 Docker 가 없어 Testcontainers 를 쓸 수 없다.
 * 스키마가 partial index·GENERATED 컬럼·INET 등 PostgreSQL 전용 기능에 의존하므로
 * H2 로 대체하지 않고 실제 PG 16 바이너리를 JVM 당 한 번 띄운다.
 */
public final class EmbeddedPostgresHolder {

    private static final EmbeddedPostgres INSTANCE = start();

    private EmbeddedPostgresHolder() {
    }

    private static EmbeddedPostgres start() {
        try {
            EmbeddedPostgres postgres = EmbeddedPostgres.builder().start();
            Runtime.getRuntime().addShutdownHook(new Thread(() -> {
                try {
                    postgres.close();
                } catch (IOException ignored) {
                    // JVM 종료 중이라 정리 실패는 무시한다.
                }
            }));
            return postgres;
        } catch (IOException e) {
            throw new UncheckedIOException("임베디드 PostgreSQL 기동 실패", e);
        }
    }

    public static String jdbcUrl() {
        return "jdbc:postgresql://localhost:" + INSTANCE.getPort() + "/postgres";
    }

    public static String username() {
        return "postgres";
    }

    public static String password() {
        return "postgres";
    }
}
