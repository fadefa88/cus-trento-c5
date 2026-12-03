import { defineConfig } from 'vite';

// base relativa: la build funziona in qualsiasi sottocartella (es. /gioco/)
export default defineConfig({
  base: './',
  build: { outDir: 'dist', assetsInlineLimit: 0, target: 'es2020' },
  server: { host: true },
});
