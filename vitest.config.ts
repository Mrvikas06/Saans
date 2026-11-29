import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      include: ['src/domain/**/*.ts', 'src/services/**/*.ts', 'src/ai/**/*.ts', 'src/api/**/*.ts'],
      exclude: ['src/api/server.ts', 'src/api/dev.ts'],
      thresholds: {
        lines: 80,
        statements: 80,
      },
    },
  },
});
