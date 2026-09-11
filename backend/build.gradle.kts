plugins {
	java
	id("org.springframework.boot") version "4.1.1"
	id("io.spring.dependency-management") version "1.1.7"
}

group = "com.munit"
version = "0.0.1-SNAPSHOT"
description = "Munit personal finance API"

java {
	toolchain {
		languageVersion = JavaLanguageVersion.of(21)
	}
}

repositories {
	mavenCentral()
}

dependencies {
	implementation("org.springframework.boot:spring-boot-starter-actuator")
	// Boot 4 에서 JSON 지원이 별도 스타터로 분리됐다. webmvc 만으로는 Jackson 이 안 들어온다.
	implementation("org.springframework.boot:spring-boot-starter-jackson")
	implementation("org.springframework.boot:spring-boot-starter-data-jpa")
	implementation("org.springframework.boot:spring-boot-starter-flyway")
	implementation("org.springframework.boot:spring-boot-starter-security")
	implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
	implementation("org.springframework.boot:spring-boot-starter-validation")
	implementation("org.springframework.boot:spring-boot-starter-webmvc")
	implementation("org.flywaydb:flyway-database-postgresql")

	compileOnly("org.projectlombok:lombok")
	annotationProcessor("org.projectlombok:lombok")
	annotationProcessor("org.springframework.boot:spring-boot-configuration-processor")

	runtimeOnly("org.postgresql:postgresql")

	testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
	testImplementation("org.springframework.boot:spring-boot-starter-data-jpa-test")
	testImplementation("org.springframework.boot:spring-boot-starter-flyway-test")
	testImplementation("org.springframework.boot:spring-boot-starter-security-test")
	testImplementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server-test")
	testImplementation("org.springframework.boot:spring-boot-starter-validation-test")
	testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")

	// Docker 없이 실제 PostgreSQL 16 바이너리를 띄워 통합 테스트를 돌린다.
	// partial index, GENERATED 컬럼, INET 등 PG 전용 기능이라 H2로 대체 불가.
	testImplementation("io.zonky.test:embedded-postgres:2.2.2")
	testImplementation(platform("io.zonky.test.postgres:embedded-postgres-binaries-bom:16.9.0"))
	// 기본 제공 바이너리는 linux-amd64 뿐이라 실행 플랫폼별로 명시해야 한다.
	testRuntimeOnly("io.zonky.test.postgres:embedded-postgres-binaries-windows-amd64")
	testRuntimeOnly("io.zonky.test.postgres:embedded-postgres-binaries-linux-amd64")

	testCompileOnly("org.projectlombok:lombok")
	testAnnotationProcessor("org.projectlombok:lombok")
	testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

// 애플리케이션에는 기본 프로파일이 없다. 로컬 실행 편의를 위해 bootRun 에서만 local 을 활성화한다.
tasks.named<org.springframework.boot.gradle.tasks.run.BootRun>("bootRun") {
	systemProperty("spring.profiles.active", "local")
}

tasks.withType<Test> {
	useJUnitPlatform()
	// Zonky embedded-postgres 가 최초 실행 시 PG 바이너리를 내려받아 압축을 푼다.
	systemProperty("file.encoding", "UTF-8")
}

tasks.withType<JavaCompile> {
	options.encoding = "UTF-8"
	options.compilerArgs.add("-parameters")
}
