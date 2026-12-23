#!/usr/bin/env node
// Tavola di contatto: fotografa la galleria di sviluppo dopo il rendering.
//   npm run career:dev            (in un altro terminale)
//   node career/scripts/tavola.mjs [cartella]
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const dir = process.argv[2] || 'career/schermate/addendum/tavola';
const base = process.env.CC_URL || 'http://localhost:5180/career/';
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1680, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
for (const vista of ['scene', 'avatar', 'rose', 'stati', 'finali']) {
  await page.goto(`${base}galleria.html?vista=${vista}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('body[data-ready="1"]', { timeout: 60000 });
  if (vista === 'finali') await page.waitForSelector('body[data-cards="1"]', { timeout: 60000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${dir}/tavola-${vista}.png`, fullPage: true });
  // Le cartoline d'esempio escono dallo stesso disegno della galleria, a piena risoluzione.
  if (vista === 'finali') for (const nome of await page.locator('canvas[data-finale]').evaluateAll(list => list.map(c => c.dataset.finale))) {
    const data = await page.locator(`canvas[data-finale="${nome}"]`).evaluate(c => c.toDataURL('image/png'));
    writeFileSync(`${dir}/cartolina-${nome.replace(/\s+/g, '-')}.png`, Buffer.from(data.split(',')[1], 'base64'));
  }
  console.log(vista, 'ok');
}
if (errors.length) console.log('ERRORI:', [...new Set(errors)].slice(0, 8).join(' | '));
await browser.close();
