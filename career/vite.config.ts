import { defineConfig, type Plugin } from 'vite';
import { fileURLToPath } from 'node:url';
import { createReadStream, existsSync } from 'node:fs';
import { join } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..');

// In sviluppo lo stemma del sito (/img/logo.webp) viene letto dalla radice del
// repository; in produzione è già servito dal sito, il gioco non lo duplica.
function siteAssets(): Plugin {
  return {
    name: 'cus-career-site-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url || '').split('?')[0];
        // Stemma, stemmi delle avversarie e ritratti: sempre e solo file locali del sito.
        if (/^\/img\/[\w./-]+\.(webp|png|svg)$/.test(url) && !url.includes('..')) {
          const file = join(repo, url);
          if (existsSync(file)) {
            res.setHeader('Content-Type', url.endsWith('.svg') ? 'image/svg+xml' : url.endsWith('.png') ? 'image/png' : 'image/webp');
            createReadStream(file).pipe(res);
            return;
          }
        }
        next();
      });
    },
  };
}

// Pubblicato in /career/ da scripts/build_cloudflare_pages.sh, che passa
// --outDir _site/career: la build scrive soltanto lì dentro.
export default defineConfig({
  root: here,
  base: '/career/',
  plugins: [siteAssets()],
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2020', sourcemap: false },
  // I font stanno nel node_modules della radice del repository.
  server: { port: 5180, fs: { allow: [repo] } },
});
