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
    // threads 로는 못 바꾼다 — DateTimeField 의 DST 테스트가 파일별 TZ 에 기대고 있어
    // 워커를 공유하면 깨진다. forks 를 유지하되 동시 실행 수를 낮춘다:
    // "dateUtils 의 export 가 함수가 아니다" 류의 오류가 파일을 옮겨 가며 산발적으로 났고
    // (격리 실행에서는 전부 통과) 모듈 러너가 부분 초기화된 모듈을 돌려주는 경합으로 보인다
    maxWorkers: 4,
    // CSS를 처리하지 않는다. 클래스명이 빌드와 달라지므로 테스트는 ARIA·DOM으로만 검증한다
    css: false,
  },
});
