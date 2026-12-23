import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { emptyDraft, randomDraft, toProfile, validateIdentity, validateSkills, cleanText, LIMITS } from '../src/engine/profile.ts';
import { isValidState } from '../src/ui/storage.ts';
import { newGame, reduce } from '../src/engine/season.ts';
import { rngFor } from '../src/engine/rng.ts';
import { SNAPSHOT } from '../src/data/snapshot.ts';
import { playSeason } from '../src/engine/bot.ts';
import { testProfile } from './seeds.ts';
// @ts-expect-error modulo JavaScript senza tipi
import { TEAMS, aliasTable, buildSnapshot, mergedSiteData, normalizeName, resolveTeam } from '../scripts/import-season.mjs';

describe('profilo', () => {
  const ok = { ...emptyDraft(), nome: 'Niccolò', cognome: "D'Amico-Dall’Ò", eta: '24', maglia: '7', corso: 'Fisica', ruolo: 'pivot' as const };

  it('accetta accenti, apostrofi e trattini; pulisce spazi e apostrofi tipografici', () => {
    expect(validateIdentity(ok)).toEqual({});
    expect(toProfile({ ...ok, nome: '  Anna   Maria ' }).nome).toBe('Anna Maria');
    expect(toProfile(ok).cognome).toBe("D'Amico-Dall'Ò");
    expect(cleanText('  l’ora  ')).toBe("l'ora");
  });

  it('rifiuta vuoti, simboli, lunghezze ed età o maglie fuori intervallo, con un messaggio per campo', () => {
    expect(Object.keys(validateIdentity(emptyDraft())).sort()).toEqual(['cognome', 'corso', 'maglia', 'nome', 'ruolo']);
    expect(validateIdentity({ ...ok, nome: '<b>Ugo</b>' }).nome).toMatch(/Solo lettere/);
    expect(validateIdentity({ ...ok, cognome: 'x'.repeat(LIMITS.cognome + 1) }).cognome).toMatch(/Massimo 24/);
    expect(validateIdentity({ ...ok, corso: 'y'.repeat(LIMITS.corso + 1) }).corso).toMatch(/Massimo 40/);
    for (const eta of ['17', '36', '', 'venti', '2.5']) expect(validateIdentity({ ...ok, eta }).eta, eta).toBeDefined();
    for (const maglia of ['0', '100', '', '-3', '7a']) expect(validateIdentity({ ...ok, maglia }).maglia, maglia).toBeDefined();
    for (const eta of ['18', '35']) expect(validateIdentity({ ...ok, eta }).eta).toBeUndefined();
    for (const maglia of ['1', '99']) expect(validateIdentity({ ...ok, maglia }).maglia).toBeUndefined();
  });

  it('abilità: base 1, dieci punti, massimo 5', () => {
    expect(validateSkills({ tecnica: 1, tiro: 1, difesa: 1, resistenza: 1, riflessi: 1 }).skills).toMatch(/ancora 10 punti/);
    expect(validateSkills({ tecnica: 5, tiro: 5, difesa: 3, resistenza: 1, riflessi: 1 })).toEqual({});
    expect(validateSkills({ tecnica: 5, tiro: 5, difesa: 4, resistenza: 1, riflessi: 1 }).skills).toMatch(/troppi/);
    expect(validateSkills({ tecnica: 6, tiro: 4, difesa: 3, resistenza: 1, riflessi: 1 }).skills).toMatch(/da 1 a 5/);
  });

  it('«Inventami un giocatore» dà sempre un profilo valido', () => {
    for (let i = 0; i < 300; i++) {
      const d = randomDraft(rngFor(`inventa-${i}`, 'eventi', 'profilo'));
      expect(validateIdentity(d)).toEqual({});
      expect(validateSkills(d.skills)).toEqual({});
    }
  });
});

describe('salvataggi', () => {
  const state = () => JSON.parse(JSON.stringify(newGame(testProfile('laterale'), 'media', 'salva', SNAPSHOT)));

  it('uno stato vero passa la validazione, anche a stagione finita', () => {
    expect(isValidState(state())).toBe(true);
    expect(isValidState(JSON.parse(JSON.stringify(playSeason(testProfile('portiere'), 'veloce', 'salva', SNAPSHOT, 'casuale'))))).toBe(true);
  });

  it('stati corrotti, vecchi o manomessi vengono scartati', () => {
    const bad: Array<(s: any) => unknown> = [
      () => null, () => 'testo', () => [], s => ({ ...s, schemaVersion: 0 }), s => ({ ...s, mode: 'eterna' }),
      s => ({ ...s, matches: s.matches.slice(1) }), s => ({ ...s, meters: { ...s.meters, fiducia: 140 } }), s => ({ ...s, meters: { ...s.meters, studio: '35' } }),
      s => ({ ...s, pending: null }), s => ({ ...s, pending: { kind: 'boh', id: 'x' } }), s => ({ ...s, profile: { ...s.profile, ruolo: 'allenatore' } }),
      s => ({ ...s, profile: { ...s.profile, skills: { ...s.profile.skills, tiro: 9 } } }), s => ({ ...s, round: '<img src=x>' }), s => ({ ...s, diario: undefined }),
    ];
    for (const make of bad) expect(isValidState(make(state()))).toBe(false);
  });

  it('uno stato ricaricato da JSON continua senza differenze', () => {
    const a = newGame(testProfile('laterale'), 'media', 'salva', SNAPSHOT);
    const b = state();
    const act = { type: 'scegli' as const, id: a.pending!.id, scelta: 2 };
    expect(JSON.stringify(reduce(b, act))).toBe(JSON.stringify(reduce(a, act)));
  });
});

describe('importazione del calendario', () => {
  const table = aliasTable();
  const data = mergedSiteData();
  const stored = JSON.parse(readFileSync(fileURLToPath(new URL('../src/data/season-2026-27.json', import.meta.url)), 'utf8'));

  it('la fotografia versionata coincide con i dati del sito e contiene solo id, nomi, date e campo', () => {
    expect(buildSnapshot(data)).toEqual(stored);
    expect(Object.keys(stored).sort()).toEqual(['cus', 'note', 'rounds', 'season', 'teams']);
    for (const r of stored.rounds) expect(Object.keys(r).sort()).toEqual(['away', 'date', 'fixtureId', 'home', 'round']);
    for (const t of stored.teams) expect(Object.keys(t).sort()).toEqual(['id', 'name', 'short']);
    expect(JSON.stringify(stored)).not.toMatch(/score|status|scorers|points|"pt"|lineup/i);
    expect(stored.rounds).toHaveLength(22);
    expect(stored.rounds[0]).toMatchObject({ date: '2026-10-03', home: 'villorba', away: 'cus' });
  });

  it('alias: «Trento» non è «CUS Trento», Conegliano ha un solo identificativo', () => {
    expect(resolveTeam('Trento', table, 'test')).toBe('trento');
    expect(resolveTeam('CUS Trento', table, 'test')).toBe('cus');
    expect(resolveTeam('cus  trento', table, 'test')).toBe('cus');
    for (const name of ['Conegliano Montello', 'CONEGLIANOMONTELLO', 'Futsal Conegliano Montello']) expect(resolveTeam(name, table, 'test')).toBe('conegliano');
    expect(normalizeName(' Atlético  Sestu ')).toBe('ATLETICO SESTU');
    expect(TEAMS).toHaveLength(12);
  });

  it('alias sconosciuti e conflitti fermano tutto con un messaggio preciso', () => {
    expect(() => resolveTeam('Trento Futsal Club', table, 'gara del 2026-10-03')).toThrow(/Alias sconosciuto: «Trento Futsal Club» \(gara del 2026-10-03\)/);
    expect(() => aliasTable([{ id: 'a', aliases: ['Trento'] }, { id: 'b', aliases: ['TRENTO'] }])).toThrow(/Conflitto negli alias/);
    const copy = (patch: (d: any) => void) => { const d = JSON.parse(JSON.stringify(data)); patch(d); return d; };
    const league = (d: any) => d.fixtures.filter((f: any) => f.competition === 'Campionato');
    expect(() => buildSnapshot(copy(d => { league(d)[3].away = 'Sporting Altrove'; }))).toThrow(/Alias sconosciuto: «Sporting Altrove»/);
    expect(() => buildSnapshot(copy(d => { d.standings[0].team = 'Trento'; }))).toThrow(/Conflitto|non compare/);
    expect(() => buildSnapshot(copy(d => { d.fixtures = d.fixtures.filter((f: any) => f !== league(d)[0]); }))).toThrow(/Trovate 21 gare/);
    expect(() => buildSnapshot(copy(d => { const f = league(d)[5]; [f.home, f.away] = [f.away, f.home]; }))).toThrow(/stesso fattore campo/);
    expect(() => buildSnapshot(copy(d => { league(d)[2].date = '03/10/2026'; }))).toThrow(/Data non valida/);
    // Punteggi e stati reali cambiano senza toccare la fotografia.
    expect(buildSnapshot(copy(d => { for (const f of d.fixtures) { f.score = '9-9'; f.status = 'Terminata'; } }))).toEqual(stored);
  });
});
