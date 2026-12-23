#!/usr/bin/env node
// Strumento di sviluppo: fotografa una pagina (galleria o gioco) dopo il rendering.
//   node career/scripts/scatta.mjs <url> <file.png> [larghezza] [altezza] [--pagina]
import { chromium } from '@playwright/test';

const [url, out, w = '1200', h = '900'] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForSelector('body[data-ready="1"]', { timeout: 15000 }).catch(() => {});
await page.screenshot({ path: out, fullPage: process.argv.includes('--pagina') });
if (errors.length) console.log('ERRORI:', errors.slice(0, 5).join(' | '));
await browser.close();
