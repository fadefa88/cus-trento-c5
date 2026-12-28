import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SEED_CASES } from '../tests/seeds.ts';
import { createPlayer, isFinale, noOverflow, playToEnd, pngSize, savedState, tap, useSeed, watch } from './helpers.ts';

const SHOTS = join(import.meta.dirname, '..', 'schermate');
mkdirSync(SHOTS, { recursive: true });

async function axe(page: import('@playwright/test').Page, dove: string): Promise<void> {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(result.violations.map(v => `${dove}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`), `accessibilità: ${dove}`).toEqual([]);
}

for (const c of SEED_CASES) {
  test(`stagione completa · ${c.nome}`, async ({ page }, info) => {
    const problems = watch(page);
    await useSeed(page, c.seed);
    await createPlayer(page, { mode: c.mode, ruolo: c.ruolo });
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Partenza 12.15');
    // Chi è il Mepo lo dice il primo messaggio, in una chat dichiarata di fantasia.
    await expect(page.locator('.cc-chat')).toContainText('Mepo · il mister');
    await expect(page.locator('.cc-chat')).toContainText('chat di fantasia');
    await expect(page.locator('.cc-scene img')).toHaveJSProperty('complete', true);
    const taps = await playToEnd(page);
    const state = await savedState(page);
    expect(state.finita).toBe(true);
    expect(state.seed).toBe(c.seed);
    const verdict = page.locator('.cc-verdict');
    if (c.salvo) await expect(verdict).toContainText(/Salvo|Campione/);
    else await expect(verdict).toContainText('Retrocesso');
    expect(state.mepo.vinta).toBe(c.mepo);
    expect(state.cnu.vinto).toBe(c.cnu);
    if (c.mepo) await expect(page.locator('.cc-final-stats')).toContainText('Vinta');
    await expect(page.locator('.cc-nick-h')).not.toBeEmpty();
    await expect(page.locator('.cc-share-actions')).toContainText('Perché:');
    await expect(page.locator('.cc-phrase-long')).toContainText('La stagione in cui');
    await expect(page.locator('canvas.cc-canvas')).toHaveAttribute('data-esito', c.salvo ? /salvezza|trionfo/ : 'retrocessione');
    await expect(page.locator('canvas.cc-canvas[data-ready="1"]')).toBeVisible();
    await noOverflow(page);
    await page.screenshot({ path: join(SHOTS, `finale-${c.mode}-${c.ruolo}-${info.project.name}.png`), fullPage: true });
    info.annotations.push({ type: 'tocchi', description: String(taps) });
    expect(problems.console, 'errori di console').toEqual([]);
    expect(problems.requests, 'richieste fallite').toEqual([]);
  });
}

test('ripresa a metà evento, doppio tocco e conferma prima di sovrascrivere', async ({ page }) => {
  await useSeed(page, 'e2e-ripresa');
  await createPlayer(page, { mode: 'media', ruolo: 'pivot' });
  for (let i = 0; i < 4; i++) await tap(page);
  // Doppio tocco sulla stessa risposta: conta una volta sola.
  while (!(await page.locator('.cc-choice').count())) await tap(page);
  const before = (await savedState(page)).decisioni;
  await page.locator('.cc-choice').first().dblclick();
  expect((await savedState(page)).decisioni).toBe(before + 1);
  while (!(await page.locator('.cc-choice').count())) await tap(page);
  // Gli «Aggiornamenti» dopo un resoconto si mostrano una volta e non si salvano: al rientro si riparte dalla scena.
  const scena = async () => (await page.locator('#cc-main').innerText()).split('\n').map(r => r.trim()).filter(r => r && !/^Aggiornamenti · \d+$/.test(r)).join('\n');
  const text = await scena();
  const saved = await page.evaluate(() => localStorage.getItem('cus-career:v1:save'));
  await page.reload();
  await expect(page.getByRole('button', { name: /^Riprendi · Giornata \d+\/22$/ })).toBeVisible();
  await page.getByRole('button', { name: /^Riprendi/ }).click();
  expect(await scena()).toBe(text);
  expect(await page.evaluate(() => localStorage.getItem('cus-career:v1:save'))).toBe(saved);
  // Nuova stagione con una carriera aperta: prima chiede conferma.
  await page.reload();
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await expect(page.getByRole('dialog')).toContainText('Ricominciare da capo?');
  await page.getByRole('button', { name: 'Annulla' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('cus-career:v1:save'))).toBe(saved);
});

test('profilo: errori vicino ai campi, nomi con accenti e maglia in anteprima', async ({ page }) => {
  await page.goto('/career/');
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await page.getByRole('button', { name: 'Avanti: il tuo giocatore' }).click();
  await page.getByLabel('Età').fill('17');
  await page.getByRole('button', { name: 'Avanti: le abilità' }).click();
  await expect(page.locator('[data-field="nome"] .cc-error')).toBeVisible();
  await expect(page.locator('[data-field="eta"] .cc-error')).toContainText('tra 18 e 35');
  await expect(page.locator('[data-field="maglia"] .cc-error')).toBeVisible();
  await expect(page.locator('[data-field="ruolo"] .cc-error')).toBeVisible();
  await expect(page.getByLabel('Nome', { exact: true })).toBeFocused();
  await page.getByLabel('Nome', { exact: true }).fill('Niccolò');
  await page.getByLabel('Cognome').fill('O’Brien-Dall’Ò');
  await page.getByLabel('Età').fill('24');
  await page.getByLabel('Numero di maglia').fill('99');
  await page.getByLabel('Corso di laurea').fill('Ingegneria dell’informazione e organizzazione');
  await expect(page.locator('[data-jersey="numero"]')).toHaveText('99');
  await expect(page.locator('[data-jersey="cognome"]')).toHaveText("O’BRIEN-DALL’Ò");
  await page.locator('.cc-role', { hasText: 'Centrale' }).click();
  await page.getByRole('button', { name: 'Avanti: le abilità' }).click();
  await expect(page.locator('[data-points] strong')).toHaveText('0');
  // Abilità: i pulsanti rispettano 1–5 e i 10 punti.
  await page.getByRole('button', { name: 'Togli un punto a Difesa' }).click();
  await expect(page.locator('[data-points] strong')).toHaveText('1');
  await expect(page.getByRole('button', { name: 'Aggiungi un punto a Difesa' })).toBeEnabled();
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await expect(page.locator('.cc-error:visible')).toContainText('1 punto da assegnare');
  await page.getByRole('button', { name: 'Aggiungi un punto a Tiro' }).click();
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-view', 'game');
  expect((await savedState(page)).profile.cognome).toBe("O'Brien-Dall'Ò");
  // «Inventami un giocatore» produce un profilo valido.
  await page.goto('/career/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await page.getByRole('button', { name: 'Avanti: il tuo giocatore' }).click();
  await page.getByRole('button', { name: 'Inventami un giocatore' }).click();
  await page.getByRole('button', { name: 'Avanti: le abilità' }).click();
  await expect(page.locator('[data-points] strong')).toHaveText('0');
});

test('salvataggio rovinato, storage pieno ed eliminazione dei dati', async ({ page }) => {
  await page.goto('/career/');
  await page.evaluate(() => localStorage.setItem('cus-career:v1:save', '{"rev":3,"state":{"schemaVersion":1,"round":"<img src=x onerror=alert(1)>"}}'));
  await page.reload();
  await expect(page.locator('#cc-banner')).toContainText('non era leggibile');
  await expect(page.getByRole('button', { name: /^Riprendi/ })).toHaveCount(0);
  await useSeed(page, 'e2e-dati');
  await createPlayer(page, { mode: 'veloce', ruolo: 'laterale', nome: '<b>Ugo</b>', cognome: 'Rossi' }).catch(() => undefined);
  // Il nome con simboli viene rifiutato dal modulo, non interpretato.
  await expect(page.locator('[data-field="nome"] .cc-error')).toContainText('Solo lettere');
  await page.getByLabel('Nome', { exact: true }).fill('Ugo');
  await page.getByRole('button', { name: 'Avanti: le abilità' }).click();
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await tap(page);
  // Storage che rifiuta le scritture: il gioco continua e lo dice.
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('pieno', 'QuotaExceededError'); }; });
  await tap(page); // «Avanti» dopo l'esito: non salva
  await tap(page);
  await expect(page.locator('#cc-banner')).toContainText('non permette di salvare');
  await tap(page);
  await page.reload();
  await page.getByRole('button', { name: 'Info' }).click();
  await page.getByRole('button', { name: 'Elimina i miei dati di gioco' }).click();
  await page.getByRole('button', { name: 'Sì, elimina tutto' }).click();
  await expect(page.locator('#cc-banner')).toContainText('eliminati');
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('cus-career')))).toEqual([]);
});

test('figurina: PNG 1080×1920, nome nascosto di base, condivisione e link', async ({ page, browserName }, info) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __shared: unknown };
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d: ShareData) => Boolean(d.files?.length) });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (d: ShareData) => { w.__shared = { name: d.files![0].name, type: d.files![0].type, size: d.files![0].size }; } });
  });
  if (browserName === 'chromium') await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await useSeed(page, 'e2e-0');
  await createPlayer(page, { mode: 'veloce', ruolo: 'laterale' });
  await playToEnd(page);
  await expect(page.locator('canvas.cc-canvas[data-ready="1"]')).toBeVisible();
  await expect(page.getByLabel('Mostra nome e cognome sulla figurina')).not.toBeChecked();
  const grab = async (name: string) => {
    const dataUrl = await page.locator('canvas.cc-canvas').evaluate(c => (c as HTMLCanvasElement).toDataURL('image/png'));
    const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
    writeFileSync(join(SHOTS, name), buffer);
    return buffer;
  };
  const anon = await grab(`figurina-${info.project.name}.png`);
  expect(pngSize(anon)).toEqual({ width: 1080, height: 1920 });
  if (browserName === 'chromium') {
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Scarica il PNG' }).click()]);
    expect(download.suggestedFilename()).toBe('cus-career-figurina.png');
    expect(pngSize(readFileSync(await download.path()))).toEqual({ width: 1080, height: 1920 });
  } else {
    await expect(page.getByRole('link', { name: 'Scarica il PNG' })).toHaveAttribute('href', /^blob:/);
  }
  await page.getByRole('button', { name: 'Condividi la figurina' }).click();
  expect(await page.evaluate(() => (window as unknown as { __shared: { name: string; type: string; size: number } }).__shared)).toMatchObject({ name: 'cus-career-figurina.png', type: 'image/png' });
  await page.getByLabel('Mostra nome e cognome sulla figurina').check();
  await expect(page.getByRole('link', { name: 'Scarica il PNG' })).not.toHaveAttribute('aria-disabled', 'true');
  await page.waitForTimeout(300);
  const named = await grab(`figurina-con-nome-${info.project.name}.png`);
  expect(named.equals(anon)).toBe(false);
  if (browserName === 'chromium') {
    await page.getByRole('button', { name: 'Copia il link del gioco' }).click();
    await expect(page.getByRole('button', { name: 'Link copiato' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/career\/$/);
  }
  // La cartolina non porta dati privati nei metadati né nel nome del file.
  expect(anon.toString('latin1')).not.toMatch(/D'Amico|Fisica|tEXt|iTXt/);
  // Rigioca subito con lo stesso giocatore.
  await page.getByRole('button', { name: 'Nuova stagione, stesso giocatore' }).click();
  await page.getByRole('button', { name: 'Avanti: il tuo giocatore' }).click();
  await expect(page.getByLabel('Cognome')).toHaveValue("D'Amico-Rossi");
});

test('accessibilità: tastiera, regole WCAG e movimento ridotto', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await useSeed(page, 'e2e-0');
  await page.goto('/career/');
  await axe(page, 'copertina');
  await page.getByRole('button', { name: 'Come si gioca' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await axe(page, 'come si gioca');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Come si gioca' })).toBeFocused();
  await page.getByRole('button', { name: 'Inizia la stagione' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Quanto tempo hai?' })).toBeFocused();
  await axe(page, 'modalità');
  await page.getByRole('button', { name: /^Veloce/ }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Avanti: il tuo giocatore' }).click();
  await axe(page, 'profilo');
  await page.getByRole('button', { name: 'Avanti: le abilità' }).click();
  await axe(page, 'profilo con errori');
  await page.getByRole('button', { name: 'Inventami un giocatore' }).click();
  await page.getByRole('button', { name: 'Avanti: le abilità' }).click();
  await axe(page, 'abilità');
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await axe(page, 'scena');
  // Una scelta fatta solo con la tastiera.
  await page.locator('.cc-choice').nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.cc-entry-esito')).toBeVisible();
  expect(await page.locator('.cc-sheet').first().evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  expect(await page.locator('.cc-tac-pass').count() ? await page.locator('.cc-tac-pass').first().evaluate(el => getComputedStyle(el).animationName) : 'none').toBe('none');
  await page.getByRole('button', { name: 'Classifica' }).click();
  await expect(page.getByRole('dialog')).toContainText('Stagione simulata');
  await axe(page, 'classifica');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Diario' }).click();
  await axe(page, 'diario');
  await page.keyboard.press('Escape');
  // La scheda «Giocatore» si apre dalla barra in basso, si chiude con Esc e il fuoco torna al pulsante.
  await page.getByRole('button', { name: 'Giocatore' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toContainText('Indicatori');
  await axe(page, 'giocatore');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Giocatore' })).toBeFocused();
  while (!(await page.locator('[data-act="next"]').count()) && !(await isFinale(page))) await tap(page);
  await axe(page, 'resoconto');
  await playToEnd(page);
  await expect(page.locator('canvas.cc-canvas[data-ready="1"]')).toBeVisible();
  await axe(page, 'finale');
});

test('schermate a 320, 390, 430, 768 e 1440 px, nomi lunghi e zoom 200%', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'il giro delle larghezze si fa una volta sola');
  const sizes = [[320, 568], [390, 844], [430, 932], [768, 1024], [1440, 900], [720, 450]] as const;
  const shot = async (nome: string) => {
    for (const [w, h] of sizes) {
      await page.setViewportSize({ width: w, height: h });
      await noOverflow(page);
      const small = await page.evaluate(() => [...document.querySelectorAll('button, a.cc-btn, a.cc-back, input[type="text"], .cc-role')]
        .filter(el => (el as HTMLElement).offsetParent !== null)
        .map(el => { const r = el.getBoundingClientRect(); return { t: (el.textContent || '').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; })
        .filter(r => r.w < 44 || r.h < 44));
      expect(small, `bersagli sotto 44 px in ${nome} a ${w}px`).toEqual([]);
      // Addendum: i pulsanti principali e le risposte arrivano a 48 px.
      const bassi = await page.evaluate(() => [...document.querySelectorAll('.cc-btn-primary, .cc-choice')].filter(el => (el as HTMLElement).offsetParent !== null).map(el => Math.round(el.getBoundingClientRect().height)).filter(h => h < 48));
      expect(bassi, `pulsanti sotto 48 px in ${nome} a ${w}px`).toEqual([]);
      // La scena non viene mai schiacciata né esce dallo schermo.
      const scene = await page.evaluate(() => [...document.querySelectorAll('.cc-scene')].filter(el => (el as HTMLElement).offsetParent !== null).map(el => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), fuori: r.right > innerWidth + 1 }; }));
      for (const sc of scene) { expect(sc.fuori, `${nome} a ${w}px`).toBe(false); expect(sc.h, `altezza della scena in ${nome} a ${w}px`).toBeGreaterThan(100); }
      // Restyling: l'illustrazione accompagna la scena senza dominarla, circa un quinto dello schermo.
      if (w === 390 && nome === '05-scena') expect(scene[0].h, 'scena fra 140 e 180 px a 390×844').toBeGreaterThanOrEqual(140), expect(scene[0].h).toBeLessThanOrEqual(180);
      // Una domanda per schermata: a 390×844 titolo, testo e prima risposta stanno sopra la piega.
      // La piega è il bordo della barra delle sezioni, fissa in fondo allo schermo.
      if (w === 390 && (nome === '05-scena' || nome === '07-azione-di-gara')) expect(await page.locator('.cc-choice').first().evaluate(el => Math.round(el.getBoundingClientRect().bottom + scrollY)), `prima risposta sopra la piega in ${nome}`).toBeLessThanOrEqual(await page.locator('.cc-nav').evaluate(el => Math.round(el.getBoundingClientRect().top)));
      await page.screenshot({ path: join(SHOTS, `${nome}-${w === 720 ? 'zoom200' : w}.png`), fullPage: w !== 1440 });
    }
  };
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await useSeed(page, 'e2e-1');
  await page.goto('/career/');
  await shot('01-copertina');
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await shot('02-modalita');
  await page.getByRole('button', { name: /^Intensa/ }).click();
  await page.getByRole('button', { name: 'Avanti: il tuo giocatore' }).click();
  await page.getByLabel('Nome', { exact: true }).fill('Massimiliano-Giovanni');
  await page.getByLabel('Cognome').fill('Wolfeschlegelsteinhausen');
  await page.getByLabel('Età').fill('35');
  await page.getByLabel('Numero di maglia').fill('88');
  await page.getByLabel('Corso di laurea').fill('Ingegneria per l’ambiente e il territorio');
  await page.locator('.cc-role', { hasText: 'Portiere' }).click();
  await shot('03-profilo');
  await page.getByRole('button', { name: 'Avanti: le abilità' }).click();
  await shot('04-abilita');
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await shot('05-scena');
  await tap(page);
  await shot('06-dopo-la-scelta');
  while (!(await page.locator('.cc-board').count())) await tap(page);
  await shot('07-azione-di-gara');
  while (!(await page.locator('[data-act="next"]').count())) await tap(page);
  await shot('08-resoconto');
  await page.getByRole('button', { name: 'Classifica' }).click();
  await shot('09-classifica');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Diario' }).click();
  await shot('10-diario');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Album' }).click();
  await shot('10b-album');
  await page.keyboard.press('Escape');
  const problems = watch(page);
  await playToEnd(page, 200);
  const t0 = Date.now();
  await expect(page.locator('canvas.cc-canvas[data-ready="1"]'), `fase: ${await page.locator('canvas.cc-canvas').getAttribute('data-stage')}`).toBeVisible({ timeout: 15_000 });
  info.annotations.push({ type: 'figurina pronta dopo ms', description: String(Date.now() - t0) });
  expect(problems.console).toEqual([]);
  await shot('11-finale');
});

test('due schede: quella rimasta indietro non sovrascrive la carriera', async ({ context, page }) => {
  await useSeed(page, 'e2e-schede');
  await createPlayer(page, { mode: 'media', ruolo: 'centrale' });
  await tap(page);
  const other = await context.newPage();
  await other.goto('/career/');
  await other.getByRole('button', { name: /^Riprendi/ }).click();
  for (let i = 0; i < 3; i++) await tap(other);
  const ahead = await savedState(other);
  // La prima scheda viene avvisata e, se si insiste, non scrive sopra.
  await expect(page.locator('#cc-banner')).toContainText('un’altra scheda');
  await tap(page);
  const kept = await savedState(page);
  expect(kept.decisioni).toBe(ahead.decisioni);
  expect(JSON.stringify(kept)).toBe(JSON.stringify(ahead));
  await page.getByRole('button', { name: 'Riprendi da lì' }).click();
  await expect(page.locator('#cc-banner')).toBeHidden();
  expect(await page.locator('#cc-main').innerText()).toBe(await other.locator('#cc-main').innerText());
});

test('figurina con stemma e font lenti: si disegna lo stesso e resta scaricabile', async ({ page }) => {
  test.setTimeout(90_000);
  // Stemma e font arrivano dopo il tempo massimo di attesa della figurina (2,5 s).
  const slow = async (route: import('@playwright/test').Route) => { await new Promise(r => setTimeout(r, 6000)); await route.continue().catch(() => {}); };
  await page.route('**/img/logo.webp', slow);
  await page.route('**/*.woff2', slow);
  await page.route('**/*.woff', slow);
  await useSeed(page, 'e2e-0');
  await createPlayer(page, { mode: 'veloce', ruolo: 'pivot' });
  await playToEnd(page);
  const canvas = page.locator('canvas.cc-canvas');
  await expect(page.locator('canvas.cc-canvas[data-ready="1"]'), `fase: ${await canvas.getAttribute('data-stage')}`).toBeVisible({ timeout: 12_000 });
  const link = page.getByRole('link', { name: 'Scarica il PNG' });
  await expect(link).toHaveAttribute('href', /^blob:/);
  const size = async () => pngSize(Buffer.from(await page.evaluate(async () => {
    const href = document.querySelector('[data-card-link]')!.getAttribute('href')!;
    const bytes = new Uint8Array(await (await fetch(href)).arrayBuffer());
    return btoa(String.fromCharCode(...bytes.slice(0, 32)));
  }), 'base64'));
  expect(await size()).toEqual({ width: 1080, height: 1920 });
  // Due cambi ravvicinati del nome: vince l'ultimo, la figurina resta una e pronta.
  const toggle = page.getByLabel('Mostra nome e cognome sulla figurina');
  await toggle.check();
  await toggle.uncheck();
  await toggle.check();
  await expect(page.locator('canvas.cc-canvas[data-ready="1"]')).toBeVisible({ timeout: 12_000 });
  await expect(page.locator('canvas.cc-canvas')).toHaveCount(1);
  await expect(link).toHaveAttribute('href', /^blob:/);
  expect(await size()).toEqual({ width: 1080, height: 1920 });
});
