package com.munit.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.munit.api.support.IntegrationTestBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class MunitApiApplicationTests extends IntegrationTestBase {

	@Test
	@DisplayName("컨텍스트가 뜨고 Flyway V1~V3 가 적용된다")
	void contextLoadsWithMigrations() {
		Integer applied = jdbcTemplate.queryForObject(
				"SELECT count(*) FROM flyway_schema_history WHERE success", Integer.class);
		assertThat(applied).isEqualTo(3);
	}

	@Test
	@DisplayName("Hibernate 매핑이 실제 스키마와 일치한다(ddl-auto=validate)")
	void entitiesMatchSchema() {
		// 컨텍스트 기동 자체가 검증이다. 불일치 시 SchemaManagementException 으로 실패한다.
		assertThat(dataSource).isNotNull();
	}
}
