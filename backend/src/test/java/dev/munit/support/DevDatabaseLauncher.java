package dev.munit.support;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;

/**
 * 로컬에 Docker·psql 이 없어 개발용 PostgreSQL 을 띄울 방법이 없었다 — 그동안 백엔드를 실제로
 * 구동해 브라우저로 로그인해 보는 검증을 못 했다({@link EmbeddedPostgresHolder} 는 테스트
 * 안에서만 떴다 사라진다). 이 클래스는 같은 임베디드 바이너리를 **테스트 밖에서 직접** 띄우고
 * 프로세스를 살려 둔다 — `./gradlew bootRun` 이 이 포트를 보게 하면 실제 브라우저 검증이 가능하다.
 *
 * <p>사용법: {@code ./gradlew startDevDb} 로 띄운 뒤 로그에 나온 포트로 다음처럼 백엔드를 켠다
 * (PowerShell 예시):
 * <pre>
 * $env:SPRING_DATASOURCE_URL="jdbc:postgresql://localhost:PORT/postgres"
 * $env:DB_USERNAME="postgres"; $env:DB_PASSWORD="postgres"
 * $env:JWT_SECRET="dev-only-not-for-production-use-0123456789abcdef"
 * ./gradlew bootRun
 * </pre>
 * Flyway 는 Spring Boot 기동 시 자동으로 돈다 — 이 클래스는 빈 PostgreSQL 만 띄운다.
 * Ctrl+C 로 이 프로세스를 끄면 데이터가 통째로 사라진다(디스크에 남기지 않는 임베디드 방식) —
 * 매번 새로 가입해야 한다는 뜻이고, 그게 곧 검증용 깨끗한 상태라 오히려 맞는 동작이다.
 */
public final class DevDatabaseLauncher {

    private DevDatabaseLauncher() {
    }

    public static void main(String[] args) throws IOException, InterruptedException {
        EmbeddedPostgres postgres = EmbeddedPostgres.builder().start();
        int port = postgres.getPort();

        System.out.println();
        System.out.println("========================================================");
        System.out.println(" 개발용 PostgreSQL 기동 완료 — port " + port);
        System.out.println(" jdbc:postgresql://localhost:" + port + "/postgres  (postgres/postgres)");
        System.out.println(" Ctrl+C 로 끌 때까지 떠 있는다. 데이터는 디스크에 남지 않는다.");
        System.out.println("========================================================");
        System.out.println();

        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            try {
                postgres.close();
            } catch (IOException ignored) {
                // 종료 중 정리 실패는 무시한다
            }
        }));

        Thread.currentThread().join();
    }
}
