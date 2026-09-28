package dev.munit.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * 고정 거래 자동 생성 배치를 위한 스케줄링 활성화.
 *
 * <p>풀 크기는 application.yml의 {@code spring.task.scheduling.pool.size}에서 설정한다.
 */
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
