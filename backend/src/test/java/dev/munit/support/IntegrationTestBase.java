package dev.munit.support;

import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest
@ActiveProfiles("test")
public abstract class IntegrationTestBase {

    // 테스트 클래스 간 DB 를 공유하므로 매 테스트 전에 초기화한다. 템플릿·flyway 이력은 남긴다.
    private static final String[] TABLES_TO_CLEAR = {
            "budget_period_results", "budget_amount_history", "budgets",
            "attachments", "transactions", "recurring_rules",
            "refresh_tokens", "categories", "payment_methods", "users"
    };

    @Autowired
    protected DataSource dataSource;

    @Autowired
    protected JdbcTemplate jdbcTemplate;

    @DynamicPropertySource
    static void datasourceProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", EmbeddedPostgresHolder::jdbcUrl);
        registry.add("spring.datasource.username", EmbeddedPostgresHolder::username);
        registry.add("spring.datasource.password", EmbeddedPostgresHolder::password);
    }

    @BeforeEach
    void clearDatabase() {
        jdbcTemplate.execute("TRUNCATE TABLE " + String.join(", ", TABLES_TO_CLEAR) + " RESTART IDENTITY CASCADE");
    }

    protected long createUser(String email) {
        Long userId = jdbcTemplate.queryForObject(
                "INSERT INTO users (email, password_hash) VALUES (?, 'x') RETURNING id", Long.class, email);
        jdbcTemplate.update("""
                INSERT INTO categories (user_id, type, name, icon, color, sort_order, is_default)
                SELECT ?, t.type, t.name, t.icon, t.color, t.sort_order, TRUE FROM category_templates t
                """, userId);
        jdbcTemplate.update("""
                INSERT INTO payment_methods (user_id, name, type, sort_order, is_default)
                SELECT ?, t.name, t.type, t.sort_order, TRUE FROM payment_method_templates t
                """, userId);
        return userId;
    }

    protected long categoryId(long userId, String type, String name) {
        return jdbcTemplate.queryForObject(
                "SELECT id FROM categories WHERE user_id = ? AND type = ? AND name = ? AND deleted_at IS NULL",
                Long.class, userId, type, name);
    }
}
