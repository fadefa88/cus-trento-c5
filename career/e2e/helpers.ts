import { expect, type Page } from '@playwright/test';
import type { Mode, Role } from '../src/engine/types.ts';
import { TEST_IDENTITY } from '../tests/seeds.ts';

const MODE_NAME: Record<Mode, string> = { veloce: 'Veloce', media: 'Media', intensa: 'Intensa' };
const ROLE_NAME: Record<Role, string> = { portiere: 'Portiere', centrale: 'Centrale', laterale: 'Laterale', pivot: 'Pivot' };

export interface Problems { console: string[]; requests: string[] }

/** Raccoglie errori di console e richieste fallite della pagina. */
export function watch(page: Page): Problems {
  const problems: Problems = { console: [], requests: [] };
  page.on('console', msg => { if (msg.type() === 'error') problems.console.push(msg.text()); });
  page.on('pageerror', err => problems.console.push(String(err)));
  page.on('response', res => { if (res.status() >= 400) problems.requests.push(`${res.status()} ${res.url()}`); });
  page.on('requestfailed', req => problems.requests.push(`fallita ${req.url()}`));
  return problems;
}

/** Il seed di prova arriva da qui: non esiste un campo seed nell'interfaccia. */
export async function useSeed(page: Page, seed: string): Promise<void> {
  await page.addInitScript(value => { (window as unknown as { __CUS_CAREER_TEST__: unknown }).__CUS_CAREER_TEST__ = { seed: value }; }, seed);
}

export interface PlayerOptions { mode: Mode; ruolo: Role; nome?: string; cognome?: string; corso?: string }

export async function createPlayer(page: Page, opts: PlayerOptions): Promise<void> {
  await page.goto('/career/');
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await page.getByRole('button', { name: new RegExp(`^${MODE_NAME[opts.mode]}`) }).click();
  await page.getByRole('button', { name: 'Avanti: il tuo giocatore' }).click();
  await page.getByLabel('Nome', { exact: true }).fill(opts.nome ?? TEST_IDENTITY.nome);
  await page.getByLabel('Cognome').fill(opts.cognome ?? TEST_IDENTITY.cognome);
  await page.getByLabel('Età').fill(String(TEST_IDENTITY.eta));
  await page.getByLabel('Numero di maglia').fill(String(TEST_IDENTITY.maglia));
  await page.getByLabel('Corso di laurea').fill(opts.corso ?? TEST_IDENTITY.corso);
  await page.locator('.cc-role', { hasText: ROLE_NAME[opts.ruolo] }).click();
  await page.getByRole('button', { name: 'Avanti: le abilità' }).click();
  await expect(page.getByRole('heading', { name: 'Cosa sai fare?' })).toBeVisible();
  await page.getByRole('button', { name: 'Inizia la stagione' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-view', 'game');
}

export async function isFinale(page: Page): Promise<boolean> {
  return (await page.locator('body').getAttribute('data-view')) === 'finale';
}

/** Un tocco: prima risposta se c'è una scelta, altrimenti «Avanti». */
export async function tap(page: Page): Promise<void> {
  // Dopo una scelta c'è la schermata «Com'è andata»: si passa oltre con «Avanti».
  const esito = page.locator('[data-act="esito-ok"]');
  if (await esito.count()) { await esito.click(); return; }
  const choice = page.locator('.cc-choice').first();
  if (await choice.count()) await choice.click();
  else await page.locator('[data-act="next"]').click();
}

export async function playToEnd(page: Page, maxTaps = 200): Promise<number> {
  let taps = 0;
  while (!(await isFinale(page))) {
    if (taps >= maxTaps) throw new Error(`Stagione non finita dopo ${maxTaps} tocchi`);
    await tap(page);
    taps++;
  }
  return taps;
}

export async function savedState(page: Page): Promise<any> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('cus-career:v1:save') || 'null')?.state ?? null);
}

export function pngSize(buffer: Buffer): { width: number; height: number } {
  if (buffer.subarray(1, 4).toString('latin1') !== 'PNG') throw new Error('Il file non è un PNG');
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

export async function noOverflow(page: Page): Promise<void> {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(extra, 'nessuno scorrimento orizzontale').toBeLessThanOrEqual(0);
}
