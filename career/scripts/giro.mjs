#!/usr/bin/env node
// Strumento di sviluppo: gioca dalla copertina in avanti e fotografa ogni schermata.
//   node career/scripts/giro.mjs <cartella> [larghezza] [altezza] [modalità] [ruolo] [seme] [passi]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const [dir, w = '390', h = '844', mode = 'veloce', ruolo = 'laterale', seed = 'giro-1', steps = '8'] = process.argv.slice(2);
const base = process.env.CC_URL || 'http://localhost:5180/career/';
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
await ctx.addInitScript(s => { window.__CUS_CAREER_TEST__ = { seed: s }; }, seed);
const page = await ctx.newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
let n = 0;
const shot = async name => { await page.waitForTimeout(350); await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-${name}.png` }); };
await page.goto(base, { waitUntil: 'networkidle' });
await shot('copertina');
await page.click('[data-act="start"]');
await page.click(`[data-mode="${mode}"]`);
await shot('durata');
await page.click('[data-act="to-p1"]');
await page.fill('#cc-nome', 'Luca');
await page.fill('#cc-cognome', process.env.CC_COGNOME || 'Bertoldi');
await page.fill('#cc-maglia', process.env.CC_MAGLIA || '79');
await page.fill('#cc-corso', 'Ingegneria');
await page.check(`input[name="ruolo"][value="${ruolo}"]`, { force: true });
await shot('profilo');
await page.click('[data-act="av-edit"]');
await shot('faccia');
await page.click('.cc-dialog [data-act="close"]');
await page.click('form[data-form="p1"] button[type="submit"]');
await shot('abilita');
await page.click('[data-act="begin"]');
const max = Number(steps);
for (let i = 0; i < max; i++) {
  if (await page.locator('canvas.cc-canvas').count()) break;
  const kind = (await page.locator('.cc-choice').count()) ? 'scelta' : 'resoconto';
  await shot(kind);
  if (kind === 'scelta') await page.locator('.cc-choice').nth(Number(process.env.CC_SCELTA ?? i % 2)).click();
  else await page.click('[data-act="next"]');
}
if (await page.locator('canvas.cc-canvas').count()) {
  await page.waitForSelector('canvas.cc-canvas[data-ready="1"]', { timeout: 15000 }).catch(() => {});
  await shot('finale');
  const href = await page.getAttribute('[data-card-link="download"]', 'href');
  if (href) {
    const b64 = await page.evaluate(async u => { const b = await (await fetch(u)).blob(); return await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(b); }); }, href);
    (await import('node:fs')).writeFileSync(`${dir}/figurina.png`, Buffer.from(b64, 'base64'));
  }
}
if (errors.length) console.log('ERRORI:', [...new Set(errors)].slice(0, 6).join(' | '));
console.log(n, 'schermate in', dir);
await browser.close();
