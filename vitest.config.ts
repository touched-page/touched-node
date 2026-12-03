import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    isolate: false,
    pool: 'forks',
    maxWorkers: 3,
    testTimeout: 15_000,
    setupFiles: ['./scripts/vitest.setup.ts'],
  },
});
