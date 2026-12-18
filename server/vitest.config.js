import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    setupFiles: ['./tests/setup.js'],
    fileParallelism: false,
    sequence: { concurrent: false },
    testTimeout: 30000,
    hookTimeout: 180000,
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'taskflow-test-secret-that-is-long-enough-for-hs256',
      JWT_EXPIRES_IN: '7d',
      CLIENT_URL: 'http://localhost:5173',
      COOKIE_SAMESITE: 'lax',
    },
  },
});
