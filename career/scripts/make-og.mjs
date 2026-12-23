// Rigenera career/public/og-career.png (1200×630), l'anteprima generica per i
// social: armadietto di copertina, nastro bianco e titolo. Nessun nome.
// Serve solo quando cambia la grafica: il PNG è versionato.
// Uso: node career/scripts/make-og.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..', '..');
const b64 = file => readFileSync(file).toString('base64');
const font = w => b64(join(repo, `node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-${w}-normal.woff2`));
const html = `<!doctype html><html lang="it"><head><meta charset="utf-8"><style>
@font-face{font-family:B;font-weight:800;src:url(data:font/woff2;base64,${font(800)}) format("woff2")}
@font-face{font-family:B;font-weight:700;src:url(data:font/woff2;base64,${font(700)}) format("woff2")}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#FAF6ED;color:#191D24;font-family:B,sans-serif;overflow:hidden;position:relative}
.art{position:absolute;left:0;top:0;width:470px;height:630px;border-right:8px solid #191D24;overflow:hidden}
.art img{width:100%;height:100%;object-fit:cover;object-position:50% 22%}
.tape{position:absolute;left:96px;top:74px;background:#fff;font-weight:800;font-size:40px;letter-spacing:.05em;padding:8px 30px 6px;transform:rotate(-3deg);box-shadow:4px 5px 0 rgba(25,29,36,.3);clip-path:polygon(0 8%,3% 0,6% 9%,9% 0,100% 0,100% 100%,97% 92%,94% 100%,0 100%)}
main{position:absolute;left:478px;right:0;top:0;bottom:0;padding:56px 56px 0 60px}
.k{display:flex;align-items:center;gap:16px;font-weight:700;font-size:28px;letter-spacing:.1em;text-transform:uppercase}
h1{font-weight:800;font-size:150px;line-height:.84;text-transform:uppercase;color:#B91C1C;margin:28px 0 14px;letter-spacing:-.01em}
h2{font-weight:800;font-size:50px;letter-spacing:.08em;text-transform:uppercase}
p{font-family:system-ui,"Segoe UI",sans-serif;font-size:28px;line-height:1.3;margin-top:18px;max-width:600px}
.bar{position:absolute;left:0;right:0;bottom:0;height:22px;background:#B91C1C;border-top:6px solid #191D24}
</style></head><body>
<div class="art"><img src="data:image/webp;base64,${b64(join(here, '..', 'public', 'scene', 'locker.webp'))}" alt=""><span class="tape">IL TUO NOME?</span></div>
<main><div class="k"><img src="data:image/webp;base64,${b64(join(repo, 'img/logo.webp'))}" width="76" height="54" alt=""> CUS Trento C5 · Stagione simulata</div>
<h1>CUS Career</h1><h2>Una stagione in Serie B</h2>
<p>Esami, trasferte, il Mepo e un secondo palo da ricordare. Scene e dialoghi di fantasia.</p></main>
<div class="bar"></div></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(here, '..', 'public', 'og-career.png') });
await browser.close();
console.log('Scritto career/public/og-career.png');
