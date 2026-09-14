package dev.munit.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * 고정 거래 자동 생성 배치를 위한 스케줄링 활성화.
 *
 * <p>기본 스케줄러 풀은 스레드 1개다. 배치가 하나뿐이라 그대로 쓴다.
 * 작업이 늘면 풀 크기를 명시해야 앞 작업이 뒤 작업을 밀지 않는다.
 */
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
