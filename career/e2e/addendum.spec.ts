// Addendum 01: album, avatar, arco di Villorba, festa della coppa e prove di carico.
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createPlayer, isFinale, noOverflow, playToEnd, pngSize, savedState, tap, useSeed, watch } from './helpers.ts';

const SHOTS = join(import.meta.dirname, '..', 'schermate', 'addendum');
mkdirSync(SHOTS, { recursive: true });

const axe = async (page: Page, dove: string) => {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(result.violations.map(v => `${dove}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`), `accessibilità: ${dove}`).toEqual([]);
};
const sameOrigin = (url: string) => /^(https?:\/\/127\.0\.0\.1(:\d+)?\/|data:|blob:|about:)/.test(url);

test('primo ingresso: meno di 1,5 MB, nessun host esterno, la home non scarica il gioco', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-telefono', 'il peso si misura una volta, da telefono');
  const viste: Array<{ url: string; bytes: number }> = [];
  page.on('response', async res => { try { viste.push({ url: res.url(), bytes: (await res.body()).length }); } catch { /* reindirizzamenti */ } });
  await page.goto('/career/', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('CUS Career');
  await expect(page.locator('.cc-cover-art img')).toHaveJSProperty('complete', true);
  await page.waitForLoadState('networkidle');
  const totale = viste.reduce((n, v) => n + v.bytes, 0);
  info.annotations.push({ type: 'peso del primo ingresso (non compresso)', description: `${Math.round(totale / 1024)} KB in ${viste.length} file` });
  expect(totale, viste.map(v => `${Math.round(v.bytes / 1024)} KB ${v.url}`).join('\n')).toBeLessThan(1.5 * 1024 * 1024);
  expect(viste.map(v => v.url).filter(u => !sameOrigin(u)), 'richieste a host esterni').toEqual([]);
  // Sulla copertina arriva una sola illustrazione: le altre si caricano quando servono.
  expect(viste.filter(v => /\/career\/scene\//.test(v.url)).map(v => v.url.split('/').pop())).toEqual(['locker.webp']);
  expect(viste.filter(v => /\/career\/volti\//.test(v.url)), 'nessun ritratto sulla copertina').toEqual([]);

  // La home del sito non scarica né il bundle né le scene del gioco.
  const home: string[] = [];
  const other = await page.context().newPage();
  other.on('request', req => home.push(req.url()));
  await other.goto('/', { waitUntil: 'networkidle' });
  expect(home.filter(u => /\/career\/(assets|scene)\//.test(u)), 'file del gioco richiesti dalla home').toEqual([]);
  await other.close();
});

test('host esterni bloccati: stagione completa ed esportazione locale', async ({ page }) => {
  const esterne: string[] = [];
  await page.route('**/*', route => {
    const url = route.request().url();
    if (sameOrigin(url)) return route.continue();
    esterne.push(url);
    return route.abort();
  });
  const problems = watch(page);
  await useSeed(page, 'e2e-2');
  await createPlayer(page, { mode: 'veloce', ruolo: 'laterale' });
  await playToEnd(page);
  await expect(page.locator('canvas.cc-canvas[data-ready="1"]')).toBeVisible({ timeout: 15_000 });
  const head = await page.evaluate(async () => {
    const href = document.querySelector('[data-card-link]')!.getAttribute('href')!;
    return btoa(String.fromCharCode(...new Uint8Array(await (await fetch(href)).arrayBuffer()).slice(0, 32)));
  });
  expect(pngSize(Buffer.from(head, 'base64'))).toEqual({ width: 1080, height: 1920 });
  expect(esterne, 'il gioco non chiama host esterni').toEqual([]);
  expect(problems.console).toEqual([]);
});

test('illustrazioni e ritratti mancanti: resta il parquet, la partita non si ferma', async ({ page }) => {
  await page.route('**/career/scene/**', route => route.abort());
  await page.route('**/img/uploads/**', route => route.abort());
  await page.route('**/career/volti/**', route => route.abort());
  await page.route('**/img/standings/**', route => route.fulfill({ status: 404, body: '' }));
  await useSeed(page, 'e2e-0');
  await page.goto('/career/');
  // Copertina senza armadietto: resta il fondo, il nastro e il titolo.
  await expect(page.locator('.cc-cover-art')).toHaveClass(/is-missing/);
  await expect(page.locator('.cc-cover-art img')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Inizia la stagione' })).toBeVisible();
  await createPlayer(page, { mode: 'veloce', ruolo: 'laterale' });
  await expect(page.locator('.cc-scene').first()).toHaveClass(/is-missing/);
  await expect(page.locator('.cc-scene-tape').first()).toBeVisible();
  await noOverflow(page);
  // Album senza ritratti: il retro mostra l'armadietto con le iniziali, nessun riquadro rotto.
  await page.getByRole('button', { name: 'Album' }).click();
  const daGirare = page.locator('[data-act="st-flip"][aria-pressed="false"]');
  while (await daGirare.count()) await daGirare.first().click();
  // I ritratti sono «lazy»: ognuno prova a caricarsi quando entra in vista, fallisce e lascia il posto all'armadietto.
  await expect(async () => {
    const resto = page.locator('.cc-st img');
    if (await resto.count()) await resto.first().scrollIntoViewIfNeeded();
    expect(await resto.count()).toBe(0);
  }).toPass({ timeout: 20_000 });
  await expect(page.locator('.cc-lockerback').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await playToEnd(page);
  await expect(page.locator('canvas.cc-canvas[data-ready="1"]')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('link', { name: 'Scarica il PNG' })).toHaveAttribute('href', /^blob:/);
  expect(await page.evaluate(() => [...document.images].filter(i => i.complete && !i.naturalWidth).length), 'immagini rotte in pagina').toBe(0);
});

test('rete lenta: le risposte si toccano prima che arrivi l’illustrazione', async ({ page }) => {
  await page.route('**/career/scene/**', async route => { await new Promise(r => setTimeout(r, 2500)); await route.continue().catch(() => {}); });
  await useSeed(page, 'e2e-0');
  await page.goto('/career/');
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await page.getByRole('button', { name: /^Veloce/ }).click();
  await page.getByRole('button', { name: 'Avanti: il tuo giocatore' }).click();
  await page.getByRole('button', { name: 'Inventami un giocatore' }).click();
  await page.getByRole('button', { name: 'Avanti: le abilità' }).click();
  await page.getByRole('button', { name: /^Avanti: Futsal Villorba – CUS Trento/ }).click();
  const t0 = Date.now();
  await page.locator('.cc-choice').first().click();
  await expect(page.locator('.cc-entry-esito').first()).toBeVisible();
  expect(Date.now() - t0, 'la scelta non aspetta l’immagine').toBeLessThan(2000);
  // Lo spazio della scena è riservato: quando l'immagine arriva nulla si sposta.
  const misura = () => page.evaluate(() => { const s = document.querySelector('.cc-scene')!.getBoundingClientRect(); const b = document.querySelector('.cc-choice, [data-act="next"]')!.getBoundingClientRect(); return [Math.round(s.height), Math.round(b.top + scrollY)]; });
  await page.waitForTimeout(450); // l'ingresso della scheda (240 ms) è finito
  expect(await page.locator('.cc-scene img').first().evaluate(i => (i as HTMLImageElement).naturalWidth), 'l’immagine non è ancora arrivata').toBe(0);
  const before = await misura();
  await expect.poll(() => page.locator('.cc-scene img').first().evaluate(i => (i as HTMLImageElement).naturalWidth), { timeout: 10_000 }).toBeGreaterThan(0);
  expect(await misura()).toEqual(before);
});

test('avatar e maglia: editor da tastiera, numero doppio, fronte e retro', async ({ page }) => {
  await page.goto('/career/');
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await page.getByRole('button', { name: 'Avanti: il tuo giocatore' }).click();
  await page.getByLabel('Cognome').fill('Bertoldi');
  const liberi = page.locator('[data-free-list] button');
  expect(await liberi.count()).toBeGreaterThan(2);
  const primo = (await liberi.first().innerText()).trim();
  await liberi.first().click();
  await expect(page.getByLabel('Numero di maglia')).toHaveValue(primo);
  await expect(page.locator('[data-num-note]')).toBeEmpty();
  // Un numero già in rosa è ammesso: il tesserato resta dov'è, tu sei «Tu».
  await page.getByLabel('Numero di maglia').fill('10');
  await expect(page.locator('[data-num-note]')).toContainText('«Tu»');
  await expect(page.locator('[data-jersey="numero"]')).toHaveText('10');
  await page.getByRole('button', { name: 'Vedi il davanti' }).click();
  await expect(page.getByRole('button', { name: 'Vedi il retro' })).toBeVisible();
  await page.locator('.cc-role', { hasText: 'Portiere' }).click();
  expect(await page.locator('.cc-preview').innerHTML()).toContain('#2E9A5B');
  // Editor: si apre, si usa e si chiude solo con la tastiera.
  await page.getByRole('button', { name: 'Personalizza' }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('La tua faccia');
  await axe(page, 'editor della faccia');
  const riga = dialog.getByRole('group', { name: /^Capelli:/ });
  const prima = await riga.getAttribute('aria-label');
  await dialog.getByRole('button', { name: 'Capelli: successivo', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('group', { name: /^Capelli:/ })).not.toHaveAttribute('aria-label', prima!);
  await expect(dialog.getByRole('button', { name: 'Capelli: successivo', exact: true })).toBeFocused();
  for (let i = 0; i < 9; i++) await page.keyboard.press('Enter');
  await expect(dialog.getByRole('group', { name: /^Capelli:/ })).toHaveAttribute('aria-label', /Capelli: \S+/);
  await dialog.getByRole('button', { name: 'A caso' }).click();
  await noOverflow(page);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Personalizza' })).toBeFocused();
  await page.getByLabel('Nome', { exact: true }).fill('Ada');
  await page.getByLabel('Età').fill('22');
  await page.getByLabel('Corso di laurea').fill('Fisica');
  await page.getByRole('button', { name: 'Avanti: le abilità' }).click();
  await page.getByRole('button', { name: /^Avanti: Futsal Villorba – CUS Trento/ }).click();
  const st = await savedState(page);
  expect(Object.keys(st.profile.avatar).sort()).toEqual(['barba', 'capelli', 'colore', 'dettaglio', 'espressione', 'pelle']);
  for (const v of Object.values(st.profile.avatar)) expect(Number.isInteger(v)).toBe(true);
  expect(st.profile.maglia).toBe(10);
  expect(st.rosa.giocatori.filter((p: { gruppo: string; numero: number }) => p.gruppo === 'prima' && p.numero === 10)).toHaveLength(1);
});

test('album «Spogliatoio»: due rose, retro delle figurine, compagni della stagione', async ({ page }, info) => {
  await page.goto('/career/');
  await page.getByRole('button', { name: 'Album' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Nomi, numeri e ruoli vengono dalla rosa del club');
  await expect(dialog.locator('.cc-st')).toHaveCount(17);
  await axe(page, 'album, Prima squadra');
  await dialog.getByRole('tab', { name: 'Under 23' }).click();
  await expect(dialog.locator('.cc-st')).toHaveCount(21);
  await expect(dialog).not.toContainText('Under 21');
  const gira = dialog.getByRole('button', { name: /^Gira la figurina di/ }).first();
  await gira.focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('button', { name: /^Mostra il davanti la figurina di/ }).first()).toBeFocused();
  await expect(dialog.locator('.cc-st-b').first()).toBeVisible();
  await axe(page, 'album, Under 23 con una figurina girata');
  await noOverflow(page);
  await page.screenshot({ path: join(SHOTS, `album-u23-${info.project.name}.png`) });
  await page.keyboard.press('Escape');
  // In carriera: compare la tua figurina e, per i compagni, intesa e ricordi della simulazione.
  await useSeed(page, 'e2e-2');
  await createPlayer(page, { mode: 'veloce', ruolo: 'laterale' });
  for (let i = 0; i < 8 && !(await isFinale(page)); i++) await tap(page);
  await page.getByRole('button', { name: 'Album' }).click();
  await expect(dialog.locator('.cc-st.is-tu')).toHaveCount(1);
  const st = await savedState(page);
  const compagno = st.rosa.giocatori.find((p: { chiave: string }) => p.chiave === st.compagni[0].chiave);
  await dialog.getByRole('button', { name: `Gira la figurina di ${compagno.breve}` }).click();
  const retro = dialog.locator(`[data-st="${compagno.chiave}"]`);
  // Chi ha il ritratto a cartone lo mostra sul retro, con un nome di file che non dice chi è.
  if (await retro.locator('img').count()) { await expect(retro.locator('img')).toHaveAttribute('alt', `Ritratto a cartone di ${compagno.nome}`); await expect(retro.locator('img')).toHaveAttribute('src', /\/career\/volti\/v-[0-9a-f]{10}\.webp$/); }
  await expect(retro).toContainText('Nella tua stagione');
  await expect(retro).toContainText(/Intesa\s*\d+/);
  await page.screenshot({ path: join(SHOTS, `album-stagione-${info.project.name}.png`) });
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('Villorba: lavagna in campo, sala video con l’esito vero, festa della coppa che si ferma', async ({ page }, info) => {
  const problems = watch(page);
  await useSeed(page, 'e2e-0');
  await createPlayer(page, { mode: 'veloce', ruolo: 'laterale' });
  const titolo = () => page.getByRole('heading', { level: 1 }).innerText();
  let diagonale = false, video = false, festa = false;
  for (let i = 0; i < 120 && !(await isFinale(page)); i++) {
    const h1 = (await titolo()).toLowerCase();
    if (h1.includes('villorba, il diagonale')) {
      diagonale = true;
      const tavola = page.locator('.cc-scene svg.cc-tactic');
      await expect(tavola).toBeVisible();
      await expect(tavola).toHaveAttribute('aria-label', /serve il diagonale, .+ arriva sul secondo palo/);
      await expect(page.locator('.cc-board')).toContainText('Futsal Villorba');
      await expect(page.locator('.cc-choice')).toHaveCount(3);
      await page.screenshot({ path: join(SHOTS, `villorba-${info.project.name}.png`) });
    }
    if (h1.includes('sala video')) {
      video = true;
      const st = await savedState(page);
      const proiezione = page.locator('.cc-scene-layer svg.cc-tactic');
      await expect(proiezione).toBeVisible();
      const riuscita = ['gol', 'assist', 'velo', 'parata', 'chiamata'].includes(st.arco.andata);
      if (st.arco.andata !== 'fuori') await expect(proiezione).toHaveAttribute('aria-label', riuscita ? /Esito: riuscita/ : /Esito: non riuscita/);
      await expect(page.locator('.cc-scene-text')).toContainText(riuscita ? 'dimostrami che era voluto' : /Mepo ferma il video/);
      await page.screenshot({ path: join(SHOTS, `sala-video-${info.project.name}.png`) });
    }
    if (await page.locator('.cc-reveal').count()) {
      festa = true;
      const reveal = page.locator('.cc-reveal');
      await expect(reveal).toHaveClass(/is-party/);
      await expect(reveal.locator('.cc-scene-tape')).toHaveText('La Coppa Mepo è vostra');
      await expect(reveal.locator('img')).toHaveAttribute('alt', /premiazione/i);
      await page.screenshot({ path: join(SHOTS, `coppa-mepo-${info.project.name}.png`) });
      // Un tasto qualunque ferma la festa: i coriandoli si fermano, il pulsante resta dov'era.
      await page.keyboard.press('Shift');
      await expect(reveal).toHaveClass(/is-still/);
      expect(await reveal.locator('.cc-confetti').evaluate(el => getComputedStyle(el).display)).toBe('none');
      await expect(page.locator('[data-act="next"]')).toBeVisible();
    }
    await tap(page);
  }
  expect({ diagonale, video, festa }).toEqual({ diagonale: true, video: true, festa: true });
  const st = await savedState(page);
  expect(st.mepo.vinta).toBe(true);
  expect(problems.console).toEqual([]);
  expect(problems.requests).toEqual([]);
});

test('movimento ridotto: niente coriandoli, niente tratto animato, stessa informazione', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await useSeed(page, 'e2e-2');
  await createPlayer(page, { mode: 'veloce', ruolo: 'laterale' });
  let visto = false;
  for (let i = 0; i < 120 && !(await isFinale(page)); i++) {
    if (await page.locator('.cc-reveal').count()) {
      visto = true;
      expect(await page.locator('.cc-confetti').evaluate(el => getComputedStyle(el).display)).toBe('none');
      await expect(page.locator('.cc-reveal .cc-scene-tape')).toHaveText('La Coppa Mepo è vostra');
    }
    for (const el of await page.locator('.cc-tac-pass, .cc-board-score, .cc-sheet').all()) expect(await el.evaluate(e => getComputedStyle(e).animationName)).toBe('none');
    await tap(page);
  }
  expect(visto).toBe(true);
});
