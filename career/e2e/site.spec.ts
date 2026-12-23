import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { watch } from './helpers.ts';

const SHOTS = join(import.meta.dirname, '..', 'schermate');
mkdirSync(SHOTS, { recursive: true });

test('il sito porta al gioco e il gioco riporta al sito', async ({ page }, info) => {
  await page.goto('/');
  const desktop = (page.viewportSize()?.width ?? 0) > 1120;
  // Richiamo in home: dopo il blocco partite, prima delle notizie.
  const card = page.locator('a.home-career-card');
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute('href', '/career/');
  const order = await page.evaluate(() => {
    const sections = [...document.querySelectorAll('.home-structure > *')];
    const idx = (sel: string) => sections.findIndex(s => s.matches(sel) || s.querySelector(sel));
    return { career: idx('.home-career-card'), news: sections.findIndex(s => /news/i.test(s.className)), first: sections[0]?.className ?? '' };
  });
  expect(order.career).toBeGreaterThan(0);
  if (order.news >= 0) expect(order.career).toBeLessThan(order.news);
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, `sito-home-${info.project.name}.png`) });
  // Voce di menu: link normale, su desktop e nel menu mobile.
  if (desktop) {
    const link = page.locator('#navGroups a.nav-career');
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '/career/');
    // L'ottava voce non deve mandare a capo il menu a nessuna larghezza desktop.
    for (const width of [1130, 1200, 1280, 1366, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const nav = await page.evaluate(() => {
        const items = [...document.querySelectorAll('#navGroups .nav-main')].map(el => el.getBoundingClientRect());
        return { rows: new Set(items.map(r => Math.round(r.top))).size, right: Math.max(...items.map(r => r.right)), extra: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      expect(nav.rows, `menu su una riga a ${width}px`).toBe(1);
      expect(nav.right, `menu dentro la pagina a ${width}px`).toBeLessThanOrEqual(width);
      expect(nav.extra, `nessuno scorrimento orizzontale a ${width}px`).toBeLessThanOrEqual(0);
      if (width === 1130) await page.screenshot({ path: join(SHOTS, 'sito-menu-1130.png'), clip: { x: 0, y: 0, width, height: 120 } });
    }
    await link.click();
  } else {
    await page.locator('.mobile-toggle').click();
    const link = page.locator('#mobileMenu a[href="/career/"]');
    await expect(link).toBeVisible();
    await link.click();
  }
  await expect(page).toHaveURL(/\/career\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('CUS Career');
  await expect(page).toHaveTitle(/CUS Career/);
  await page.getByRole('link', { name: 'Torna al sito del CUS' }).click();
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
  await expect(page.locator('a.home-career-card')).toBeVisible();
});

test('ingresso diretto, aggiornamento e metadati senza dati personali', async ({ page, request }) => {
  const problems = watch(page);
  await page.goto('/career/');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Inizia la stagione' })).toBeVisible();
  expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe('https://calcioa5.custrento.it/career/');
  expect(await page.locator('meta[property="og:image"]').getAttribute('content')).toBe('https://calcioa5.custrento.it/career/og-career.png');
  const og = await request.get('/career/og-career.png');
  expect(og.status()).toBe(200);
  expect(og.headers()['content-type']).toBe('image/png');
  expect(problems.console).toEqual([]);
  expect(problems.requests).toEqual([]);
  // Il gioco non carica nulla da fuori e non porta i propri file nel resto del sito.
  const home = await (await request.get('/')).text();
  expect(home).not.toMatch(/career\/assets/);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('<loc>https://calcioa5.custrento.it/career/</loc>');
  for (const path of ['/career/src/ui/main.ts', '/career/package.json', '/career/tests/seeds.ts', '/career/node_modules/vite/package.json']) {
    expect((await request.get(path)).status(), `${path} non deve essere pubblico`).toBe(404);
  }
});

test('il bundle pubblico non porta diagnostica della rosa né dati anagrafici', async ({ request }) => {
  const html = await (await request.get('/career/')).text();
  const src = /src="(\/career\/assets\/[^"]+\.js)"/.exec(html)![1];
  const js = await (await request.get(src)).text();
  expect(js).not.toMatch(/etaNonAccertata|senzaFoto|non accertata|birthDate|\d{4}-\d{2}-\d{2}T/);
  expect(js).not.toMatch(/galleria|rosa-editoriale/);
});

test('il resto del sito continua a funzionare', async ({ page, request }) => {
  for (const path of ['/calendario/', '/classifica/', '/news/', '/squadra/']) {
    await page.goto(path);
    await expect(page.locator('#navGroups .nav-main').first()).toBeVisible({ visible: (page.viewportSize()?.width ?? 0) > 1120 });
    await expect(page.locator('#app')).not.toBeEmpty();
  }
  expect((await request.get('/admin-v2/')).status()).toBe(200);
  expect((await request.get('/admin-v2/release.txt')).status()).toBe(200);
});
