import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    isolate: false,
    pool: 'forks',
    maxWorkers: 3,
    testTimeout: 15_000,
    setupFiles: [fileURLToPath(new URL('./scripts/vitest.setup.ts', import.meta.url))],
  },
});
