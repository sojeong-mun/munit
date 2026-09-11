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
    // CSS를 처리하지 않는다. 클래스명이 빌드와 달라지므로 테스트는 ARIA·DOM으로만 검증한다
    css: false,
  },
});
