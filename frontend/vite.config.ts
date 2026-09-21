import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// 리프레시 쿠키가 SameSite=Strict라 크로스 사이트 요청에는 실리지 않는다.
// 개발 중에도 동일 출처를 유지하려고 /api를 백엔드로 프록시한다.
export default defineConfig({
  plugins: [react()],
  resolve: {
    // tsconfig의 paths는 타입 검사에만 적용된다. 번들러 해석은 여기서 따로 맞춰야 한다
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: false,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    // 기본 5초는 부하가 걸릴 때 오탐을 낸다. 실제로 멈춘 테스트는 15초면 잡힌다
    testTimeout: 15000,
    // 풀은 기본 forks 를 유지한다 — threads 는 DateTimeField 의 DST 테스트가 파일별 TZ 에
    // 기대고 있어 워커를 공유하면 깨진다.
    // 동시 실행은 4개로 묶는다. 기본값은 CPU 수 - 1 이라 18코어 PC 에서 jsdom 프로세스가 17개 뜨고,
    // 달력 전체를 그리는 HomePage·MonthCalendar 통합 테스트가 제한 없이 8회 중 2회 시간 초과했다
    // (4 로 묶으면 0회). vitest 4.0.0 의 "export 가 함수가 아니다" 오류는 4.1.11 에서 사라졌다.
    // CI 러너는 코어가 적어 이 값의 영향을 받지 않는다
    maxWorkers: 4,
    // CSS를 처리하지 않는다. 클래스명이 빌드와 달라지므로 테스트는 ARIA·DOM으로만 검증한다
    css: false,
  },
});
