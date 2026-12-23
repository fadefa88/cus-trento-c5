// Addendum 01: scene, rosa reale, compagni, intesa e cartolina.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { GameState, Mode, Role, RosterSnapshot } from '../src/engine/types.ts';
import { SNAPSHOT } from '../src/data/snapshot.ts';
import { ROSA } from '../src/data/rosa.ts';
import editoriale from '../src/data/rosa-editoriale.json' with { type: 'json' };
import { newGame, reduce } from '../src/engine/season.ts';
import { playSeason, type Strategy } from '../src/engine/bot.ts';
import { INTESA, RISERVE_FANTASIA, TU, applicaRevoche, bonusIntesa, cambiaIntesa, giocatore, scegliCompagni } from '../src/engine/squadra.ts';
import { nastro, summary } from '../src/engine/summary.ts';
import { DOMINIO, cardModel, cardTexts } from '../src/engine/cartolina.ts';
import { screen } from '../src/engine/view.ts';
import { EVENT_LIST, EVENTS } from '../src/content/events.ts';
import { MATCH_ACTION_LIST } from '../src/content/actions.ts';
import { placeholdersIn } from '../src/content/texts.ts';
import { SCENE, evitaRipetizione, scena, scenaAzione, scenaEvento, scenaVerdetto, type SceneKey } from '../src/content/scene.ts';
import { RITRATTI, ritratto } from '../src/content/ritratti.ts';
import { AVATAR_COUNT, AVATAR_KEYS, avatarSvg, randomAvatar, validAvatar } from '../src/content/avatar.ts';
import { rngFor } from '../src/engine/rng.ts';
import { albumPanel, gameView, notaNumero, numeriLiberi } from '../src/ui/views.ts';
// @ts-expect-error modulo JavaScript senza tipi
import { buildRoster, diffRoster, inspectImage, webpSize } from '../scripts/sync-roster.mjs';
import { FINALI, finoAllaFine, primaScelta, profilo, statoTrionfo } from './stati.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..', '..');
const MODES: Mode[] = ['veloce', 'media', 'intensa'];
const ROLES: Role[] = ['portiere', 'centrale', 'laterale', 'pivot'];
const STRATEGIES: Strategy[] = ['casuale', 'equilibrata', 'spericolata'];
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

// 72 stagioni complete con tutti i passi: bastano per le proprietà che devono valere sempre.
const CORPUS: Array<{ mode: Mode; ruolo: Role; steps: GameState[]; end: GameState }> = [];
for (const mode of MODES) for (const ruolo of ROLES) for (const strategy of STRATEGIES) for (let i = 0; i < 2; i++) {
  const steps: GameState[] = [];
  const end = playSeason(profilo(ruolo), mode, `add-${CORPUS.length}-${i}`, SNAPSHOT, strategy, s => steps.push(s));
  CORPUS.push({ mode, ruolo, steps, end });
}

describe('scene illustrate', () => {
  const KEYS: SceneKey[] = ['locker', 'video', 'bus', 'exam', 'evening', 'training', 'injury', 'second-post', 'derby', 'social', 'cnu', 'mepo', 'verdict'];
  const dir = join(here, '..', 'public', 'scene');

  it('le tredici chiavi del mandato hanno una scena e almeno una variante dedicata', () => {
    for (const k of KEYS) {
      const list = SCENE.filter(s => s.chiave === k);
      expect(list.length, k).toBeGreaterThanOrEqual(2);
      expect(new Set(list.map(s => s.file)).size, k).toBe(list.length);
    }
  });

  it('ogni voce del manifest ha il suo file WebP con le dimensioni dichiarate, e nessun file è orfano', () => {
    const files = readdirSync(dir).filter(f => f.endsWith('.webp')).map(f => f.replace(/\.webp$/, '')).sort();
    expect(files).toEqual(SCENE.map(s => s.file).sort());
    for (const s of SCENE) {
      const size = webpSize(readFileSync(join(dir, `${s.file}.webp`)));
      expect(size, s.file).toEqual({ w: s.w, h: s.h });
      expect(s.alt.length, s.file).toBeGreaterThan(30);
      expect(s.fuoco.every(v => v >= 0 && v <= 100)).toBe(true);
      expect(readFileSync(join(dir, `${s.file}.webp`)).length, `${s.file} pesa troppo`).toBeLessThan(130 * 1024);
    }
  });

  it('ogni situazione e ogni azione ha una scena orizzontale compatibile', () => {
    for (const card of EVENT_LIST) {
      const s = scenaEvento(card.id, card.cat);
      expect(s, card.id).toBeDefined();
      expect(s.w, card.id).toBeGreaterThan(s.h);
    }
    for (const a of MATCH_ACTION_LIST) for (const gk of [true, false]) expect(scenaAzione(a.id, gk).w).toBeGreaterThan(0);
    // Le scene d'esito non capitano mai per caso in una situazione qualunque.
    const esito = new Set(['mepo-premiazione', 'mepo-buio', 'verdict-festa', 'verdict-sollievo', 'verdict-silenzio']);
    for (const card of EVENT_LIST) expect(esito.has(scenaEvento(card.id, card.cat).file), card.id).toBe(false);
  });

  it('nessuna scena resta senza uso', () => {
    const used = new Set<string>();
    for (const card of EVENT_LIST) { const s = scenaEvento(card.id, card.cat); used.add(s.file); used.add(evitaRipetizione(s, s.file).file); }
    for (const a of MATCH_ACTION_LIST) for (const gk of [true, false]) used.add(scenaAzione(a.id, gk).file);
    for (const e of ['trionfo', 'salvezza', 'retrocessione'] as const) used.add(scenaVerdetto(e).file);
    for (const ref of [['locker', 'vuoto'], ['locker', 'vissuto'], ['mepo', 'premiazione'], ['mepo', 'buio']] as const) used.add(scena(ref[0], ref[1]).file);
    expect(SCENE.map(s => s.file).filter(f => !used.has(f))).toEqual([]);
  });

  it('mai due inquadrature identiche di fila', () => {
    for (const s of SCENE.filter(x => x.w > x.h && !/^(verdict|mepo-)/.test(x.file))) {
      const altra = evitaRipetizione(s, s.file);
      expect(altra.file, s.file).not.toBe(s.file);
      expect(altra.w).toBeGreaterThan(altra.h);
    }
    // Nel gioco vero: la scena di un passo non ripete mai quella del passo prima.
    for (const { steps } of CORPUS.slice(0, 12)) {
      let prev: string | undefined;
      for (const s of steps) {
        const p = s.pending;
        if (!p || (p.kind !== 'scena' && p.kind !== 'azione')) continue;
        const base = p.kind === 'scena' ? scenaEvento(p.eventId, EVENTS[p.eventId].cat) : scenaAzione(p.actionId, s.profile.ruolo === 'portiere');
        const shown = evitaRipetizione(base, prev);
        expect(shown.file).not.toBe(prev);
        prev = shown.file;
      }
    }
  });

  it('la sala video proietta la lavagna con l’esito vero dell’andata', () => {
    let visti = 0;
    for (const { steps } of CORPUS) for (const s of steps) {
      const p = s.pending;
      if (p?.kind !== 'scena' || !/^video_|^sala_video$/.test(p.eventId)) continue;
      const html = gameView(s, {});
      expect(html).toContain('cc-scene-layer');
      if (p.eventId === 'video_bene') { expect(html).toContain('cc-tac-esito ok'); expect(html).toMatch(/Bene\. Adesso dimostrami che era voluto/); }
      if (p.eventId === 'video_tiro') { expect(html).toContain('cc-tac-esito ko'); expect(html).not.toMatch(/perso l[’']uomo/i); }
      if (p.eventId === 'video_fuori') expect(html).not.toContain('cc-tac-esito');
      visti++;
    }
    expect(visti).toBeGreaterThan(40);
  });
});

describe('avatar', () => {
  it('almeno 6 carnagioni e 8 acconciature, testa rasata compresa; solo identificativi', () => {
    expect(AVATAR_COUNT.pelle).toBeGreaterThanOrEqual(6);
    expect(AVATAR_COUNT.capelli).toBeGreaterThanOrEqual(8);
    const a = randomAvatar(rngFor('avatar', 'eventi', 'x'));
    expect(Object.keys(a).sort()).toEqual([...AVATAR_KEYS].sort());
    for (const k of AVATAR_KEYS) expect(Number.isInteger(a[k]) && a[k] >= 0 && a[k] < AVATAR_COUNT[k]).toBe(true);
    expect(validAvatar({ pelle: 99, capelli: -1, colore: 'x' })).toEqual(validAvatar(undefined));
  });

  it('ogni combinazione di parti produce un disegno valido e il portiere veste di verde', () => {
    for (let c = 0; c < AVATAR_COUNT.capelli; c++) for (let b = 0; b < AVATAR_COUNT.barba; b++) for (let d = 0; d < AVATAR_COUNT.dettaglio; d++) {
      const svg = avatarSvg({ pelle: c % 6, capelli: c, colore: b, barba: b, espressione: d % 4, dettaglio: d });
      expect(svg.startsWith('<svg') && svg.trim().endsWith('</svg>')).toBe(true);
      expect(svg).not.toMatch(/undefined|NaN/);
    }
    expect(avatarSvg(validAvatar(undefined), { ruolo: 'portiere' })).toContain('#2E9A5B');
    expect(avatarSvg(validAvatar(undefined), { ruolo: 'pivot' })).not.toContain('#2E9A5B');
  });

  it('la faccia non cambia nulla nel gioco', () => {
    const a = finoAllaFine(profilo('laterale', { avatar: { pelle: 0, capelli: 0, colore: 0, barba: 0, espressione: 0, dettaglio: 0 } }), 'veloce', 'faccia');
    const b = finoAllaFine(profilo('laterale', { avatar: { pelle: 5, capelli: 7, colore: 5, barba: 3, espressione: 3, dettaglio: 4 } }), 'veloce', 'faccia');
    expect({ ...b, profile: null }).toEqual({ ...a, profile: null });
  });
});

describe('rosa reale', () => {
  const data = () => ({
    roster: [
      { id: 'p1', slug: 'rossi-mario', name: 'Rossi Mario', team: 'Prima squadra', number: 4, role: 'Centrale', photo: '/img/standings/serie-b-2026-27/cus-trento.webp', birthDate: '1999-01-01' },
      { id: 'p2', slug: 'de-luca-ivan', name: 'De Luca Ivan', team: 'Under 21', number: 4, role: 'Portiere', photo: '/img/non-esiste.webp', birthDate: '2009-01-01' },
    ],
    staff: [],
  });
  const ed = () => ({ ...clone(editoriale), nomi: { 'de-luca-ivan': { breve: 'De Luca' } }, staff: {}, giocatori: {}, equivalenze: {} });

  it('la fotografia conserva solo i campi dichiarati: niente date di nascita, risultati o statistiche', () => {
    const raw = JSON.stringify(ROSA);
    expect(raw).not.toMatch(/birth|nascita|\d{4}-\d{2}-\d{2}|goals|presenze|email|phone/i);
    for (const p of ROSA.giocatori) expect(Object.keys(p).sort().filter(k => k !== 'foto')).toEqual(['breve', 'chiave', 'gruppo', 'nome', 'numero', 'permessi', 'ruolo']);
    expect(new Set(ROSA.giocatori.map(p => p.chiave)).size).toBe(ROSA.giocatori.length);
    expect(ROSA.versione).toMatch(/^2026-27\.[0-9a-f]{12}$/);
    // Nel file che finisce nel bundle non c'è l'elenco di chi ha l'età non accertata, né gli avvisi sulle foto.
    expect(Object.keys(ROSA.diagnostica)).toEqual(['disattivati']);
    expect(raw).not.toMatch(/etaNonAccertata|avvisi|senzaFoto|non accertata/);
  });

  it('la chiave Under 21 del sito diventa Under 23 solo nell’adattatore', () => {
    const out = buildRoster(data(), ed(), repo);
    expect(out.giocatori.find((p: { chiave: string }) => p.chiave === 'de-luca-ivan').gruppo).toBe('u23');
    expect(ROSA.giocatori.filter(p => p.gruppo === 'u23').length).toBeGreaterThan(10);
    expect(JSON.stringify(ROSA)).not.toMatch(/Under 21|u21/i);
  });

  it('il numero doppio fra gruppi è ammesso; il cognome composto resta intero', () => {
    const out = buildRoster(data(), ed(), repo);
    expect(out.giocatori.map((p: { numero: number }) => p.numero)).toEqual([4, 4]);
    expect(out.giocatori.find((p: { chiave: string }) => p.chiave === 'de-luca-ivan').breve).toBe('De Luca');
    expect(() => buildRoster({ roster: [...data().roster, { ...data().roster[0], id: 'p3' }], staff: [] }, ed(), repo)).toThrow(/Slug duplicato/);
    expect(() => buildRoster({ roster: [{ ...data().roster[0], name: 'Van Der Berg Jan Piet' }], staff: [] }, ed(), repo)).toThrow(/Nome ambiguo/);
  });

  it('foto assente, corrotta o remota: resta la maglia e la diagnostica lo dice', () => {
    expect(inspectImage(repo, '/img/non-esiste.webp').stato).toBe('file mancante');
    expect(inspectImage(repo, '/package.json').stato).toBe('non decodificabile');
    expect(inspectImage(repo, 'https://esempio.invalid/foto.webp').stato).toBe('remota');
    expect(inspectImage(repo, '').stato).toBe('assente');
    const out = buildRoster(data(), ed(), repo);
    const minore = out.giocatori.find((p: { chiave: string }) => p.chiave === 'de-luca-ivan');
    expect(minore.foto).toBeUndefined();
    expect(out.diagnostica.avvisi.join(' ')).toMatch(/de-luca-ivan: file mancante/);
    // Senza maggiore età accertata il ritratto non entra nel gioco.
    const dubbio = buildRoster({ roster: [{ ...data().roster[0], birthDate: '' }], staff: [] }, ed(), repo);
    expect(dubbio.giocatori[0].foto).toBeUndefined();
    expect(dubbio.diagnostica.etaNonAccertata).toEqual(['rossi-mario']);
    // …e il nome non va sulla cartolina da condividere, salvo consenso scritto.
    expect(dubbio.giocatori[0].permessi).toEqual({ nome: true, social: false, ritratto: false });
    const consenso = buildRoster({ roster: [{ ...data().roster[0], birthDate: '' }], staff: [] }, { ...ed(), giocatori: { 'rossi-mario': { social: true } } }, repo);
    expect(consenso.giocatori[0].permessi.social).toBe(true);
    expect(out.giocatori.find((p: { chiave: string }) => p.chiave === 'rossi-mario').permessi.social).toBe(true);
    expect(minore.permessi.social).toBe(false);
  });

  it('ogni ritratto e ogni stemma della fotografia esiste in locale; nessun indirizzo esterno', () => {
    for (const p of ROSA.giocatori) if (p.foto) { expect(p.foto.src.startsWith('/img/')).toBe(true); expect(existsSync(join(repo, p.foto.src))).toBe(true); }
    expect(Object.keys(ROSA.stemmi).sort()).toEqual(SNAPSHOT.teams.map(t => t.id).sort());
    for (const s of Object.values(ROSA.stemmi)) expect(existsSync(join(repo, s.src))).toBe(true);
    expect(JSON.stringify(ROSA)).not.toMatch(/https?:\/\//);
  });

  it('il file editoriale spegne nome, foto e uso social separatamente', () => {
    const base = ed();
    const senzaFoto = buildRoster(data(), { ...base, giocatori: { 'rossi-mario': { foto: false } } }, repo);
    expect(senzaFoto.giocatori.find((p: { chiave: string }) => p.chiave === 'rossi-mario').foto).toBeUndefined();
    const senzaNome = buildRoster(data(), { ...base, giocatori: { 'rossi-mario': { nome: false, social: false } } }, repo);
    expect(senzaNome.giocatori.find((p: { chiave: string }) => p.chiave === 'rossi-mario').permessi).toEqual({ nome: false, social: false, ritratto: true });
    // Il ritratto a cartone segue la foto: senza foto ammessa non esiste, e si spegne anche da solo.
    expect(senzaFoto.giocatori.find((p: { chiave: string }) => p.chiave === 'rossi-mario').permessi.ritratto).toBe(false);
    const senzaRitratto = buildRoster(data(), { ...base, giocatori: { 'rossi-mario': { ritratto: false } } }, repo);
    const r = senzaRitratto.giocatori.find((p: { chiave: string }) => p.chiave === 'rossi-mario');
    expect(r.permessi.ritratto).toBe(false);
    expect(r.foto).toBeDefined();
    expect(buildRoster(data(), { ...base, predefiniti: { ...base.predefiniti, ritratto: false } }, repo).giocatori.every((p: { permessi: { ritratto: boolean } }) => !p.permessi.ritratto)).toBe(true);
    expect(senzaNome.diagnostica.disattivati).toEqual(['rossi-mario']);
  });

  it('confronto fra versioni: aggiunti, rimossi e cambi di gruppo', () => {
    const prima = buildRoster(data(), ed(), repo);
    const d2 = data();
    d2.roster[1].team = 'Prima squadra';
    d2.roster.shift();
    d2.roster.push({ id: 'p9', slug: 'bianchi-luca', name: 'Bianchi Luca', team: 'Under 23', number: 9, role: 'Pivot', photo: '', birthDate: '' });
    const dopo = buildRoster(d2, ed(), repo);
    const diff = diffRoster(prima, dopo);
    expect(diff.aggiunti).toEqual(['bianchi-luca']);
    expect(diff.rimossi).toEqual(['rossi-mario']);
    expect(diff.cambiati.join(' ')).toMatch(/de-luca-ivan: gruppo u23 → prima/);
    expect(dopo.versione).not.toBe(prima.versione);
  });

  it('un atleta rimosso dalla rosa nuova non rompe il salvataggio: la carriera tiene la sua rosa', () => {
    let s = newGame(profilo('laterale'), 'media', 'rimosso', SNAPSHOT);
    for (let i = 0; i < 12; i++) s = primaScelta(s);
    const saved = clone(s);
    const tolto = saved.compagni[0].chiave;
    const nuova: RosterSnapshot = { ...clone(ROSA), versione: '2027-28.prova', giocatori: ROSA.giocatori.filter(p => p.chiave !== tolto) };
    let avanti = applicaRevoche(clone(saved), nuova);
    expect(giocatore(avanti, tolto)?.breve).toBe(giocatore(saved, tolto)?.breve);
    expect(avanti.rosa.versione).toBe(ROSA.versione);
    while (!avanti.finita) avanti = primaScelta(avanti);
    // L'album mostra ancora la sua figurina, senza ritratto e senza riquadri vuoti.
    const html = albumPanel(avanti, { tab: 'prima', girate: [tolto] }, nuova);
    expect(html).toContain(`data-st="${tolto}"`);
    expect(html).toContain('cc-lockerback');
  });

  it('una revoca arrivata dopo il salvataggio toglie il nome da diario, ricordi e cartolina', () => {
    const s = clone(FINALI.salvezza());
    const c = [...s.compagni].sort((a, b) => b.assistA + b.assistDa - (a.assistA + a.assistDa))[0];
    const nome = giocatore(s, c.chiave)!.breve;
    expect(JSON.stringify(s.diario)).toContain(nome);
    const revocata: RosterSnapshot = clone(ROSA);
    revocata.giocatori.find(p => p.chiave === c.chiave)!.permessi = { nome: false, social: false };
    const dopo = applicaRevoche(s, revocata);
    expect(JSON.stringify([dopo.diario, dopo.memi, dopo.compagni, dopo.cusGames.map(g => g.nota)])).not.toContain(nome);
    expect(cardTexts(cardModel(dopo, true)).join(' ')).not.toContain(nome);
    expect(() => summary(dopo)).not.toThrow();
    expect(albumPanel(dopo, { tab: 'prima', girate: [] }, revocata)).not.toContain(`>${nome}<`);
  });

  it('numeri liberi suggeriti e doppione ammesso senza toccare il tesserato', () => {
    const presi = new Set(ROSA.giocatori.filter(p => p.gruppo === 'prima').map(p => p.numero));
    for (const ruolo of ROLES) { const liberi = numeriLiberi(ruolo); expect(liberi.length).toBeGreaterThan(0); for (const n of liberi) expect(presi.has(n)).toBe(false); }
    const titolare = ROSA.giocatori.find(p => p.gruppo === 'prima' && p.numero === 10)!;
    expect(notaNumero('10')).toContain(titolare.breve);
    expect(notaNumero('10')).toMatch(/«Tu»/);
    expect(notaNumero('2')).toBe('');
    const s = finoAllaFine(profilo('laterale', { maglia: 10 }), 'veloce', 'doppione');
    expect(giocatore(s, titolare.chiave)?.numero).toBe(10);
    expect(s.profile.maglia).toBe(10);
    const album = albumPanel(s, { tab: 'prima', girate: [] });
    expect(album).toContain('is-tu');
    expect(album).toContain(`data-st="${titolare.chiave}"`);
  });

  it('album: fronte uguale per tutti, retro con ritratto permesso o armadietto con iniziali', () => {
    const conFoto = ROSA.giocatori.find(p => p.foto && p.gruppo === 'prima')!;
    const senza = ROSA.giocatori.find(p => !p.foto)!;
    const fronte = albumPanel(null, { tab: 'prima', girate: [] });
    expect(fronte).not.toContain('<img class="cc-st-photo"');
    expect((fronte.match(/cc-st-f"/g) ?? []).length).toBe(ROSA.giocatori.filter(p => p.gruppo === 'prima').length);
    const retro = albumPanel(null, { tab: 'prima', girate: [conFoto.chiave] }) + albumPanel(null, { tab: senza.gruppo, girate: [senza.chiave] });
    // Foto e ritratti solo alla prima squadra: l'Under 23 resta con maglia e armadietto.
    for (const p of ROSA.giocatori) if (p.gruppo !== 'prima') { expect(p.foto, p.chiave).toBeUndefined(); expect(p.permessi.ritratto, p.chiave).toBe(false); }
    // Con il ritratto a cartone permesso il retro mostra quello; se viene spento torna la foto ufficiale con la sua inquadratura.
    expect(retro).toContain(`volti/${RITRATTI[conFoto.chiave].file}`);
    expect(retro).toContain(`Ritratto a cartone di ${conFoto.nome}`);
    expect(retro).not.toContain(conFoto.foto!.src);
    const spento: RosterSnapshot = clone(ROSA);
    spento.giocatori.find(p => p.chiave === conFoto.chiave)!.permessi.ritratto = false;
    expect(ritratto(conFoto.chiave, spento)).toBeUndefined();
    expect(ritratto(conFoto.chiave, ROSA)).toBeDefined();
    expect((retro.match(/class="cc-lockerback"/g) ?? []).length).toBe(2);
    expect(albumPanel(null, { tab: 'u23', girate: [] })).toContain('Under 23');
    // Chi ha il ritratto trattenuto (età non accertata) non lo mostra mai.
    // Chi non ha il ritratto nel gioco non è mai nominato sulla cartolina se la maggiore età non è accertata: i due permessi cadono insieme.
    for (const p of ROSA.giocatori) if (p.foto) expect(p.permessi.nome).toBe(true);
  });
});

describe('numeri di maglia cambiati dal club', () => {
  it('arrivano anche nelle carriere già salvate, senza togliere il numero al protagonista', () => {
    const s = FINALI.salvezza();
    const [a, b] = s.rosa.giocatori.filter(p => p.gruppo === 'prima');
    const nuova: RosterSnapshot = clone(ROSA);
    nuova.giocatori.find(p => p.chiave === a.chiave)!.numero = 88;
    nuova.giocatori.find(p => p.chiave === b.chiave)!.numero = s.profile.maglia;
    const prima = b.numero;
    const dopo = applicaRevoche(clone(s), nuova);
    expect(dopo.rosa.giocatori.find(p => p.chiave === a.chiave)!.numero).toBe(88);
    expect(dopo.rosa.giocatori.find(p => p.chiave === b.chiave)!.numero).toBe(prima);
    expect(albumPanel(dopo, { tab: 'prima', girate: [] }, nuova)).toContain('n. 88');
  });

  it('nessun numero doppio nella prima squadra di oggi', () => {
    const n = ROSA.giocatori.filter(p => p.gruppo === 'prima').map(p => p.numero);
    expect(new Set(n).size).toBe(n.length);
  });
});

describe('ritratti a cartone', () => {
  const dir = join(here, '..', 'public', 'volti');

  it('esistono solo per chi ha foto ammessa e permesso acceso; mai per chi ha l’età non accertata', () => {
    const ammessi = [...ROSA.giocatori.filter(p => p.foto && p.permessi.ritratto).map(p => p.chiave), ...ROSA.staff.filter(s => s.foto && s.ritratto).map(s => s.chiave)].sort();
    expect(Object.keys(RITRATTI).sort()).toEqual(ammessi);
    for (const p of ROSA.giocatori) if (!p.foto) { expect(p.permessi.ritratto, p.chiave).toBe(false); expect(RITRATTI[p.chiave]).toBeUndefined(); expect(ritratto(p.chiave, ROSA)).toBeUndefined(); }
  });

  it('un file per ritratto, 320×320, leggero, senza orfani e senza nomi di persona nel nome del file', () => {
    const files = readdirSync(dir).sort();
    expect(files).toEqual(Object.values(RITRATTI).map(r => r.file).sort());
    const parole = [...ROSA.giocatori, ...ROSA.staff].flatMap(p => [...p.chiave.split('-'), ...p.nome.toLowerCase().split(' ')]).filter(x => x.length > 2);
    for (const [chiave, r] of Object.entries(RITRATTI)) {
      expect(r.file).toMatch(/^v-[0-9a-f]{10}\.webp$/);
      for (const parola of parole) expect(r.file.includes(parola), `${r.file} contiene «${parola}»`).toBe(false);
      const bytes = readFileSync(join(dir, r.file));
      expect(webpSize(bytes), chiave).toEqual({ w: r.w, h: r.h });
      expect(bytes.length, chiave).toBeLessThan(20 * 1024);
      expect(bytes.toString('latin1')).not.toMatch(/EXIF|XMP |ICCP/);
    }
  });

  it('una revoca vale subito, anche a carriera salvata; la cartolina non mostra mai volti reali', () => {
    const s = FINALI.salvezza();
    const chi = ROSA.giocatori.find(p => p.permessi.ritratto)!;
    expect(albumPanel(s, { tab: chi.gruppo, girate: [chi.chiave] })).toContain('cc-st-cartoon');
    const nomeTolto: RosterSnapshot = clone(ROSA);
    nomeTolto.giocatori.find(p => p.chiave === chi.chiave)!.permessi.nome = false;
    expect(ritratto(chi.chiave, nomeTolto)).toBeUndefined();
    const src = readFileSync(join(here, '..', 'src', 'ui', 'card.ts'), 'utf8') + readFileSync(join(here, '..', 'src', 'engine', 'cartolina.ts'), 'utf8');
    expect(src).not.toMatch(/ritratt|volti\//i);
  });

  it('il compagno compare sulla scena solo in carte neutre o positive; il mister nella chat', () => {
    let figurine = 0, mister = 0;
    for (const { steps } of CORPUS) for (const s of steps) {
      const p = s.pending;
      if (!p || (p.kind !== 'scena' && p.kind !== 'azione')) continue;
      const html = gameView(s, {});
      if (html.includes('cc-chat-volto')) mister++;
      if (!html.includes('cc-scene-mate')) continue;
      figurine++;
      const carta = p.kind === 'scena' ? EVENTS[p.eventId] : MATCH_ACTION_LIST.find(a => a.id === p.actionId)!;
      expect(['positivo', 'neutro'], carta.id).toContain(carta.tono);
      const file = /volti\/(v-[0-9a-f]{10}\.webp)/.exec(html.slice(html.indexOf('cc-scene-mate')))![1];
      const chiave = Object.keys(RITRATTI).find(k => RITRATTI[k].file === file)!;
      expect(screen(s).testo).toContain(giocatore(s, chiave)!.breve);
    }
    expect(figurine).toBeGreaterThan(20);
    expect(mister).toBeGreaterThan(50);
  });
});

describe('compagni, distinta e intesa', () => {
  it('2 compagni in Veloce e 3 nelle altre, compatibili con gruppo e ruolo, diversi da seed a seed', () => {
    const visti = new Set<string>();
    for (const { mode, ruolo, end } of CORPUS) {
      expect(end.compagni.length).toBe(mode === 'veloce' ? 2 : 3);
      expect(new Set(end.compagni.map(c => c.chiave)).size).toBe(end.compagni.length);
      for (const c of end.compagni) {
        const p = giocatore(end, c.chiave)!;
        expect(p.gruppo).toBe(c.funzione === 'giovane' ? 'u23' : 'prima');
        if (ruolo !== 'portiere') expect(p.ruolo).not.toBe('portiere');
      }
    }
    for (let i = 0; i < 60; i++) for (const c of scegliCompagni(ROSA.giocatori, profilo('laterale'), 'media', `giro-${i}`)) visti.add(c.chiave);
    expect(visti.size).toBeGreaterThan(15);
  });

  it('il bonus dell’intesa non supera 5 punti percentuali, in nessun verso', () => {
    const c = { chiave: 'x', funzione: 'palo' as const, intesa: 100, assistA: 0, assistDa: 0, primoAssist: null, ricordi: [] };
    expect(bonusIntesa(c)).toBeCloseTo(INTESA.bonusMax, 10);
    expect(bonusIntesa({ ...c, intesa: 0 })).toBeCloseTo(-INTESA.bonusMax, 10);
    expect(bonusIntesa({ ...c, intesa: 50 })).toBe(0);
    expect(bonusIntesa(undefined)).toBe(0);
    expect(INTESA).toMatchObject({ inizio: 50, riuscita: 6, sostegno: 3, egoismo: -3, bonusMax: 0.05 });
    const s = newGame(profilo('laterale'), 'media', 'intesa', SNAPSHOT);
    const k = s.compagni[0].chiave;
    expect(cambiaIntesa(s, k, 6)).toEqual({ chiave: k, delta: 6, valore: 56 });
    expect(cambiaIntesa(s, k, 1000)?.valore).toBe(100);
    expect(cambiaIntesa(s, 'nessuno', 6)).toBeUndefined();
  });

  it('ogni variazione dell’intesa ha la sua causa nel diario e i conti tornano', () => {
    let variazioni = 0;
    for (const { end } of CORPUS) {
      const somma = new Map<string, number>();
      for (const e of end.diario) for (const i of e.i ?? []) { somma.set(i.chiave, (somma.get(i.chiave) ?? 0) + i.delta); expect(e.x.length).toBeGreaterThan(10); variazioni++; }
      for (const c of end.compagni) expect(c.intesa, c.chiave).toBe(INTESA.inizio + (somma.get(c.chiave) ?? 0));
    }
    expect(variazioni).toBeGreaterThan(80);
  });

  it('distinta simulata: un portiere e quattro di movimento, nessun doppione, riserve di fantasia dichiarate', () => {
    for (const { end } of CORPUS) for (const g of end.cusGames) {
      if (!g.convocati) continue;
      expect(new Set(g.convocati).size, 'doppione fra i convocati').toBe(g.convocati.length);
      expect(g.quintetto).toHaveLength(5);
      expect(new Set(g.quintetto).size).toBe(5);
      for (const k of g.quintetto!) expect(g.convocati).toContain(k);
      const portiere = (k: string) => (k === TU ? end.profile.ruolo === 'portiere' : k.startsWith('fantasia:') ? g.convocati!.indexOf(k) < 2 : giocatore(end, k)?.ruolo === 'portiere');
      expect(g.quintetto!.filter(portiere)).toHaveLength(1);
      expect(g.convocati.includes(TU)).toBe(g.posto === 'campo' || g.posto === 'panchina');
      for (const k of g.convocati) if (k !== TU && !k.startsWith('fantasia:')) expect(giocatore(end, k)?.gruppo).toBe('prima');
    }
  });

  it('se un compagno compare in un’azione è in campo in quella sequenza, protagonista compreso', () => {
    let azioni = 0;
    for (const { steps } of CORPUS) for (const s of steps) {
      const p = s.pending;
      if (p?.kind !== 'azione' || !p.inCampo) continue;
      azioni++;
      expect(p.inCampo).toHaveLength(5);
      expect(new Set(p.inCampo).size).toBe(5);
      expect(p.inCampo).toContain(TU);
      if (p.compagno) expect(p.inCampo).toContain(p.compagno);
      const sc = screen(s);
      if (p.compagno && sc.testo.includes(sc.compagno!)) expect(sc.inCampo!.join(' ')).toContain(sc.compagno!);
      if (p.sostituto) expect(sc.righe.join(' ')).toMatch(/non è della gara: al suo posto/);
    }
    expect(azioni).toBeGreaterThan(100);
  });

  it('nessun assist a sé stessi, nessuna rete aggiunta dopo: tabellino, punteggio e statistiche coincidono', () => {
    for (const { end } of CORPUS) {
      let gol = 0, assist = 0;
      const perCompagno = new Map<string, { a: number; da: number }>();
      for (const g of end.cusGames) {
        const m = g.matchId === 'SPAREGGIO' ? end.playout! : end.matches.find(x => x.id === g.matchId)!;
        const noi = g.goals.filter(x => x.noi).length;
        expect(noi).toBe(m.home === 'cus' ? m.hg : m.ag);
        expect(g.goals.length - noi).toBe(m.home === 'cus' ? m.ag : m.hg);
        for (const x of g.goals) {
          if (x.io) expect(g.posto, 'gol o assist senza essere in campo').toBe('campo');
          if (x.con) {
            expect(x.con).not.toBe(TU);
            expect(g.convocati, 'il compagno del gol non era convocato').toContain(x.con);
            expect(giocatore(end, x.con)?.ruolo).not.toBe('portiere');
            const row = perCompagno.get(x.con) ?? { a: 0, da: 0 };
            if (x.io === 'assist') row.a++; else if (x.io === 'gol') row.da++;
            perCompagno.set(x.con, row);
          }
          if (x.io === 'assist') expect(x.noi).toBe(true);
        }
        // Le statistiche di campionato non contano lo spareggio.
        if (g.matchId !== 'SPAREGGIO') { gol += g.goals.filter(x => x.io === 'gol').length; assist += g.goals.filter(x => x.io === 'assist').length; }
        expect(g.gol).toBe(g.goals.filter(x => x.io === 'gol').length);
        expect(g.assist).toBe(g.goals.filter(x => x.io === 'assist').length);
      }
      expect(end.stats.gol).toBe(gol);
      expect(end.stats.assist).toBe(assist);
      for (const c of end.compagni) {
        expect(c.assistA, `assist a ${c.chiave}`).toBe(perCompagno.get(c.chiave)?.a ?? 0);
        expect(c.assistDa, `assist da ${c.chiave}`).toBe(perCompagno.get(c.chiave)?.da ?? 0);
        if (c.primoAssist !== null) expect(end.cusGames.find(g => g.round === c.primoAssist)!.goals.some(x => x.io === 'assist' && x.con === c.chiave)).toBe(true);
      }
    }
  });

  it('Villorba: in campo arriva il diagonale, da fuori si osserva lo schema', () => {
    let campo = 0, fuori = 0, aperti = 0;
    for (const { steps, end, ruolo } of CORPUS) {
      const r1 = steps.filter(s => s.pending && 'round' in s.pending && s.pending.round === 1);
      const azione = r1.find(s => s.pending!.kind === 'azione');
      const osserva = r1.find(s => s.pending!.kind === 'scena' && (s.pending as { eventId: string }).eventId === 'villorba_osserva');
      const g1 = end.cusGames.find(g => g.round === 1)!;
      if (g1.posto === 'campo') {
        campo++;
        expect((azione!.pending as { actionId: string }).actionId).toBe(ruolo === 'portiere' ? 'villorba_diagonale_gk' : 'villorba_diagonale');
        const sc = screen(azione!);
        expect(sc.scelte).toHaveLength(3);
        expect(sc.schema).toBe(ruolo === 'portiere' ? 'diagonale_porta' : 'diagonale');
        expect(end.arco.andata).not.toBe('fuori');
        expect(end.arco.andata).not.toBeNull();
      } else {
        fuori++;
        expect(azione).toBeUndefined();
        expect(osserva, 'chi non gioca osserva lo schema').toBeDefined();
        expect(end.arco.andata).toBe('fuori');
      }
      expect(end.arco.video).toBe(2);
      if (end.arco.ritorno === null) aperti++;
      // Almeno un compagno vero riconoscibile in ogni carriera, anche Veloce: il compagno scelto o chi lo sostituisce in distinta.
      const citati = steps.filter(s => s.pending && (s.pending.kind === 'scena' || s.pending.kind === 'azione') && end.rosa.giocatori.some(p => p.gruppo === 'prima' && screen(s).testo.includes(p.breve))).length;
      expect(citati + end.compagni.reduce((n, c) => n + c.ricordi.length, 0)).toBeGreaterThan(0);
    }
    expect(campo).toBeGreaterThan(10);
    expect(fuori).toBeGreaterThan(10);
    // L'arco resta aperto solo a chi è fermo a lungo proprio al ritorno: caso raro.
    expect(aperti).toBeLessThanOrEqual(3);
  });

  it('il vantaggio osservato dalla tribuna si spende una volta sola', () => {
    for (const { steps } of CORPUS) {
      const con = steps.map(s => s.arco.schema);
      const acceso = con.indexOf(true);
      if (acceso < 0) continue;
      const spento = con.indexOf(false, acceso);
      if (spento >= 0) expect(con.slice(spento).includes(true)).toBe(false);
    }
  });

  it('resta fuori dalla gara: la carriera riprende identica dopo un salvataggio a metà dell’arco', () => {
    for (const ruolo of ROLES) {
      let s = newGame(profilo(ruolo), 'media', `ripresa-${ruolo}`, SNAPSHOT);
      let copia: GameState | null = null;
      for (let i = 0; !s.finita; i++) {
        if (i === 3) copia = clone(s);
        s = primaScelta(s);
      }
      let b = copia!;
      while (!b.finita) b = primaScelta(b);
      expect(b).toEqual(s);
    }
  });
});

describe('nomi reali e testi di fantasia', () => {
  const tutti = ROSA.giocatori.flatMap(p => [p.breve, ...p.nome.split(' ')]).map(x => x.toLowerCase());

  it('{compagno} compare solo in scene e azioni neutre o positive che lo dichiarano', () => {
    const vietate = new Set(['serata', 'infortuni', 'social']);
    for (const card of EVENT_LIST) {
      const testi = [card.testo, card.testoPortiere ?? '', ...(card.scelte ?? []).flatMap(c => [c.label, ...c.esiti.map(o => o.testo)]), ...(card.auto ?? []).map(o => o.testo)];
      const usa = testi.some(t => placeholdersIn(t).includes('compagno'));
      if (usa) { expect(card.compagno, card.id).toBeDefined(); expect(['positivo', 'neutro'], card.id).toContain(card.tono); expect(vietate.has(card.cat), card.id).toBe(false); }
    }
    for (const a of MATCH_ACTION_LIST) {
      const testi = [a.testo, a.testoPortiere ?? '', ...a.scelte.flatMap(c => [c.label, ...Object.values(c).flatMap(v => (v && typeof v === 'object' && 'testo' in v ? [(v as { testo: string }).testo] : []))])];
      if (testi.some(t => placeholdersIn(t).includes('compagno'))) { expect(a.compagno, a.id).toBeDefined(); expect(['positivo', 'neutro'], a.id).toContain(a.tono); }
    }
  });

  it('nessun nome di tesserato è scritto a mano nei testi del gioco', () => {
    // Maiuscola in mezzo alla frase: un cognome scritto a mano. (Le parole comuni, come «scala» o «conti», restano libere in minuscolo.)
    const src = JSON.stringify([EVENT_LIST, MATCH_ACTION_LIST]);
    for (const p of ROSA.giocatori) for (const parola of new Set([p.breve, ...p.nome.split(' ')])) {
      if (parola.length < 4) continue;
      expect(new RegExp(`[a-zà-ù,;:] ${parola}([^a-zà-ù]|$)`).test(src), `«${parola}» compare nei testi`).toBe(false);
    }
    // E un verbo che coincide con un cognome non segue mai il segnaposto del compagno.
    for (const p of ROSA.giocatori) expect(src.includes(`{compagno} ${p.breve.toLowerCase()} `), p.breve).toBe(false);
  });

  it('riserve e mittenti inventati non coincidono con nessun tesserato', () => {
    for (const nome of RISERVE_FANTASIA) expect(tutti).not.toContain(nome.toLowerCase());
    for (const card of EVENT_LIST) for (const m of card.chat ?? []) {
      expect(/^Mepo · il mister$|· (compagno|riserva) di fantasia$/.test(m.da), `${card.id}: ${m.da}`).toBe(true);
      const chi = m.da.split(' · ')[0].toLowerCase();
      if (chi !== 'mepo') { expect(tutti).not.toContain(chi); expect(RISERVE_FANTASIA.map(x => x.toLowerCase())).toContain(chi); }
      expect(m.ora).toMatch(/^\d{1,2}\.\d{2}$/);
    }
    expect(EVENT_LIST.filter(c => c.chat?.length).length).toBeGreaterThanOrEqual(2);
    expect(EVENT_LIST.filter(c => c.feed).length).toBeGreaterThanOrEqual(1);
  });

  it('chat e post sono sempre contrassegnati come fantasia', () => {
    for (const { steps } of CORPUS.slice(0, 24)) for (const s of steps) {
      if (s.pending?.kind !== 'scena') continue;
      const sc = screen(s);
      const html = gameView(s, {});
      if (sc.chat) expect(html).toContain('chat di fantasia');
      if (sc.feedPost) expect(html).toContain('post di fantasia');
    }
  });
});

describe('cartolina', () => {
  it('tre composizioni: trionfo, salvezza, retrocessione', () => {
    expect(cardModel(statoTrionfo(), false)).toMatchObject({ esito: 'trionfo', scena: 'festa' });
    expect(cardModel(FINALI.salvezza(), false)).toMatchObject({ esito: 'salvezza', scena: 'sollievo' });
    expect(cardModel(FINALI.retrocessione(), false)).toMatchObject({ esito: 'retrocessione', scena: 'silenzio' });
  });

  it('di base nessun nome del protagonista; mai corso di laurea, età o seed', () => {
    for (const [nome, make] of Object.entries(FINALI)) {
      const s = make();
      const p = s.profile;
      const testo = cardTexts(cardModel(s, false)).join(' | ');
      for (const privato of [p.nome, p.cognome, p.corso, s.seed]) expect(testo.includes(privato), `${nome}: «${privato}» nella cartolina`).toBe(false);
      expect(testo).not.toMatch(/anni|\beta\b/i);
      const conNome = cardTexts(cardModel(s, true)).join(' | ');
      expect(conNome).toContain(p.cognome);
      expect(conNome.includes(p.corso)).toBe(false);
      expect(testo).toContain(DOMINIO);
      expect(testo).toMatch(/Scene e dialoghi di fantasia/);
      expect(testo).toMatch(/Stagione simulata/);
    }
  });

  it('un compagno compare per nome solo se l’uso social è permesso', () => {
    const s = clone(FINALI.salvezza());
    const nomi = s.rosa.giocatori.map(p => p.breve);
    for (const p of s.rosa.giocatori) p.social = false;
    const testo = cardTexts(cardModel(s, true)).join(' | ');
    for (const n of nomi) expect(new RegExp(`(^|[^\\p{L}])${n}([^\\p{L}]|$)`, 'u').test(testo), n).toBe(false);
  });

  it('la frase del nastro dice solo cose vere per quella carriera', () => {
    let conVideo = 0;
    for (const { end } of CORPUS) {
      const frase = nastro(end);
      const m = /^(\S+) assist a (.+?)\.( Il primo dopo quella mezz’ora di video\.)?$/.exec(frase);
      if (m) {
        const c = end.compagni.find(x => giocatore(end, x.chiave)!.breve === m[2])!;
        expect(c, frase).toBeDefined();
        expect(['Un', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto', 'Nove', 'Dieci'][c.assistA - 1] ?? String(c.assistA)).toBe(m[1]);
        if (m[3]) { conVideo++; expect(end.arco.video).not.toBeNull(); expect(c.primoAssist!).toBeGreaterThan(end.arco.video!); }
      }
      // Chi non ha l'uso social permesso non viene mai nominato.
      for (const p of end.rosa.giocatori) if (p.social === false) expect(new RegExp(`(^|[^\\p{L}])${p.breve}([^\\p{L}]|$)`, 'u').test(cardTexts(cardModel(end, true)).join(' | ')), `${p.breve} sulla cartolina`).toBe(false);
      if (/parat/.test(frase)) expect(end.profile.ruolo).toBe('portiere');
      if (/Zero presenze/.test(frase)) expect(end.stats.presenze).toBe(0);
    }
    expect(conVideo).toBeGreaterThan(3);
  });

  it('«La B è durata un anno» esce solo con retrocessione e Coppa Mepo vinta', () => {
    const frase = /La B è durata un anno\. La Coppa Mepo resta per sempre\./;
    expect(cardModel(FINALI['retrocessione con Coppa Mepo'](), false).frase).toMatch(frase);
    for (const { end } of CORPUS) {
      const sum = summary(end);
      expect(frase.test(cardModel(end, false).frase)).toBe(sum.esito === 'retrocessione' && end.mepo.vinta);
    }
  });

  it('stati limite: zero gol, portiere, nessuna presenza, cognome lungo', () => {
    const zero = cardModel(FINALI['nessuna presenza'](), false);
    expect(zero.numeri[0]).toEqual(['PRESENZE', '0']);
    expect(zero.frase).toMatch(/Zero presenze/);
    const gk = cardModel(FINALI.portiere(), false);
    expect(gk.numeri.map(n => n[0])).toEqual(['PRESENZE', 'PARATE', 'INVIOLATE', 'ASSIST']);
    expect(gk.chi).toMatch(/^Portiere/);
    const lungo = cardModel(FINALI['cognome lungo'](), true);
    expect(lungo.chi).toContain('Della Rovere-Montefeltro');
    for (const m of [zero, gk, lungo]) for (const t of cardTexts(m)) expect(t).not.toMatch(/undefined|NaN|\{\w+\}/);
  });
});

describe('ripresa', () => {
  it('lo stato salvato a ogni passo, riletto da JSON, porta alla stessa stagione', () => {
    let s = newGame(profilo('pivot'), 'veloce', 'refresh', SNAPSHOT);
    while (!s.finita) s = primaScelta(clone(s));
    expect(s).toEqual(finoAllaFine(profilo('pivot'), 'veloce', 'refresh'));
    const again = reduce(s, { type: 'avanti', id: 'vecchio' });
    expect(again).toBe(s);
  });
});
