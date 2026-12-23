import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Test del motore di CUS Career: nessun browser, nessuna dipendenza dal CMS.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 120_000 },
});
