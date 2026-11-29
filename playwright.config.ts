import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'node dist/server/server.mjs',
    url: 'http://127.0.0.1:4173/api/health',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    env: {
      PORT: '4173',
      NODE_ENV: 'production',
      ENABLE_LIVE_APIS: 'false',
      LLM_PROVIDER: 'none',
    },
  },
});
