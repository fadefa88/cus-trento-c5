import { describe, expect, it } from 'vitest';
import type { GameState, Mode, Role } from '../src/engine/types.ts';
import { SNAPSHOT } from '../src/data/snapshot.ts';
import { buildSchedule, validateSchedule } from '../src/engine/schedule.ts';
import { standings, verdict } from '../src/engine/league.ts';
import { newGame, reduce } from '../src/engine/season.ts';
import { playSeason, type Strategy } from '../src/engine/bot.ts';
import { summary } from '../src/engine/summary.ts';
import { screen, screenWords } from '../src/engine/view.ts';
import { MODES } from '../src/engine/params.ts';
import { SEED_CASES, testProfile } from './seeds.ts';

const MODE_LIST: Mode[] = ['veloce', 'media', 'intensa'];
const ROLE_LIST: Role[] = ['portiere', 'centrale', 'laterale', 'pivot'];
const STRATEGIES: Strategy[] = ['casuale', 'equilibrata', 'spericolata'];
const IDS = SNAPSHOT.teams.map(t => t.id);
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

function firstChoice(s: GameState): GameState {
  const p = s.pending!;
  return reduce(s, p.kind === 'resoconto' ? { type: 'avanti', id: p.id } : { type: 'scegli', id: p.id, scelta: 0 });
}

describe('calendario', () => {
  it('132 gare, 6 per giornata, ogni coppia due volte a campi invertiti, per 200 seed', () => {
    for (let i = 0; i < 200; i++) {
      const matches = buildSchedule(SNAPSHOT, `cal-${i}`);
      expect(validateSchedule(matches, IDS)).toEqual([]);
      expect(matches).toHaveLength(132);
      for (let r = 1; r <= 22; r++) {
        const round = matches.filter(m => m.round === r);
        expect(round).toHaveLength(6);
        expect(new Set(round.flatMap(m => [m.home, m.away])).size).toBe(12);
      }
      const pairs = new Map<string, number>();
      for (const m of matches) pairs.set(`${m.home}>${m.away}`, (pairs.get(`${m.home}>${m.away}`) ?? 0) + 1);
      expect(pairs.size).toBe(132);
      for (const a of IDS) for (const b of IDS) if (a !== b) expect(pairs.get(`${a}>${b}`)).toBe(1);
    }
  });

  it('le gare del CUS sono quelle della fotografia, con data e fattore campo', () => {
    const matches = buildSchedule(SNAPSHOT, 'cal-cus');
    for (const r of SNAPSHOT.rounds) {
      const m = matches.find(x => x.round === r.round && (x.home === 'cus' || x.away === 'cus'))!;
      expect([m.home, m.away]).toEqual([r.home, r.away]);
    }
  });

  it('gli altri accoppiamenti cambiano con il seed, quelli del CUS no', () => {
    const a = buildSchedule(SNAPSHOT, 'uno');
    const b = buildSchedule(SNAPSHOT, 'due');
    const others = (list: typeof a) => list.filter(m => m.home !== 'cus' && m.away !== 'cus').map(m => `${m.round}:${m.home}-${m.away}`).join('|');
    expect(others(a)).not.toBe(others(b));
    expect(buildSchedule(SNAPSHOT, 'uno')).toEqual(a);
  });
});

describe('classifica e verdetti', () => {
  const m = (round: number, home: string, away: string, hg: number | null, ag: number | null) => ({ id: `${round}-${home}`, round, home, away, hg, ag });
  it('3 punti a vittoria, 1 a pareggio, poi differenza reti e gol fatti', () => {
    const table = standings([m(1, 'a', 'b', 2, 0), m(1, 'c', 'd', 3, 3), m(2, 'a', 'c', 1, 1), m(2, 'b', 'd', 4, 1), m(3, 'x', 'y', null, null)], ['a', 'b', 'c', 'd']);
    expect(table.map(r => [r.id, r.pt, r.dr])).toEqual([['a', 4, 2], ['b', 3, 1], ['c', 2, 0], ['d', 1, -3]]);
    expect(table.map(r => r.pos)).toEqual([1, 2, 3, 4]);
  });

  it('i verdetti aritmetici non si sbilanciano prima del tempo', () => {
    const s = newGame(testProfile('laterale'), 'veloce', 'verdetti', SNAPSHOT);
    const v = verdict(s.matches, IDS, 'cus');
    expect([v.salvo, v.retrocesso, v.campione, v.rimaste]).toEqual([false, false, false, 22]);
  });
});

interface Sample { mode: Mode; ruolo: Role; strategy: Strategy; seed: string; end: GameState; steps: GameState[] }
const CORPUS: Sample[] = [];
for (const mode of MODE_LIST) for (const strategy of STRATEGIES) for (const ruolo of ROLE_LIST) for (let i = 0; i < 6; i++) {
  const seed = `corpus-${i}`;
  const steps: GameState[] = [];
  const end = playSeason(testProfile(ruolo), mode, seed, SNAPSHOT, strategy, s => steps.push(s));
  CORPUS.push({ mode, ruolo, strategy, seed, end, steps });
}

describe(`stagioni simulate (${CORPUS.length})`, () => {
  it('ogni stagione finisce e la classifica torna: 22 gare, GF = GS, vittorie = sconfitte', () => {
    for (const { end } of CORPUS) {
      expect(end.finita).toBe(true);
      const table = standings(end.matches, IDS);
      expect(table.every(r => r.g === 22 && r.pt === r.v * 3 + r.n)).toBe(true);
      expect(table.reduce((t, r) => t + r.gf, 0)).toBe(table.reduce((t, r) => t + r.gs, 0));
      expect(table.reduce((t, r) => t + r.v, 0)).toBe(table.reduce((t, r) => t + r.p, 0));
      expect(table.reduce((t, r) => t + r.n, 0) % 2).toBe(0);
    }
  });

  it('gli indicatori restano fra 0 e 100 a ogni passo e sono interi', () => {
    for (const { steps } of CORPUS) for (const s of steps) for (const v of Object.values(s.meters)) {
      expect(Number.isInteger(v) && v >= 0 && v <= 100).toBe(true);
    }
  });

  it('le decisioni stanno nel numero promesso da ogni modalità', () => {
    const range: Record<Mode, [number, number]> = { veloce: [9, 12], media: [18, 24], intensa: [36, 46] };
    for (const { mode, end } of CORPUS) {
      expect(end.decisioni, `${mode}: ${end.decisioni}`).toBeGreaterThanOrEqual(range[mode][0]);
      expect(end.decisioni, `${mode}: ${end.decisioni}`).toBeLessThanOrEqual(range[mode][1]);
    }
    expect(MODES.veloce.decisioni).toBe('9–12');
  });

  it('spareggio: lo giocano 10ª e 11ª, il CUS si salva solo se lo vince, i rigori non sono gol personali', () => {
    let visti = 0;
    for (const { end } of CORPUS) {
      const table = standings(end.matches, IDS);
      const p = end.playout!;
      expect(new Set([p.home, p.away])).toEqual(new Set([table[9].id, table[10].id]));
      expect([p.home, p.away]).toContain(p.vincente);
      if (p.hg === p.ag) { expect(p.rigori).toBeDefined(); expect(p.rigori![0]).not.toBe(p.rigori![1]); }
      const sum = summary(end);
      const pos = table.find(r => r.id === 'cus')!.pos;
      expect(sum.salvo).toBe(pos <= 9 || ((pos === 10 || pos === 11) && p.vincente === 'cus'));
      if (pos === 10 || pos === 11) visti++;
      const league = end.cusGames.filter(g => g.round <= 22);
      expect(end.stats.gol).toBe(league.reduce((t, g) => t + g.gol, 0));
      expect(end.stats.assist).toBe(league.reduce((t, g) => t + g.assist, 0));
    }
    expect(visti).toBeGreaterThan(0);
  });

  it('gol e assist personali coincidono con le reti segnate davvero in gara', () => {
    for (const { end } of CORPUS) {
      expect(end.cusGames.filter(g => g.round <= 22)).toHaveLength(22);
      for (const g of end.cusGames.filter(x => x.round <= 22)) {
        const m = end.matches.find(x => x.id === g.matchId)!;
        const noi = m.home === 'cus' ? m.hg : m.ag;
        const loro = m.home === 'cus' ? m.ag : m.hg;
        expect(g.goals.filter(x => x.noi).length).toBe(noi);
        expect(g.goals.filter(x => !x.noi).length).toBe(loro);
        expect(g.gol).toBe(g.goals.filter(x => x.noi && x.io === 'gol').length);
        expect(g.assist).toBe(g.goals.filter(x => x.noi && x.io === 'assist').length);
        if (g.posto !== 'campo') expect(g.gol + g.assist + g.parate).toBe(0);
      }
      expect(end.stats.presenze).toBe(end.cusGames.filter(g => g.round <= 22 && g.posto === 'campo').length);
      expect(end.stats.convocazioni).toBe(end.cusGames.filter(g => g.round <= 22 && (g.posto === 'campo' || g.posto === 'panchina')).length);
    }
  });

  it('le coppe hanno numeri propri: CNU e Coppa Mepo non entrano nel campionato', () => {
    for (const { end } of CORPUS) {
      expect(end.cnu.gol).toBe(end.cnu.gare.reduce((t, g) => t + g.gol, 0));
      expect(end.cnu.presenze).toBe(end.cnu.gare.filter(g => g.posto === 'campo').length);
      expect(end.cnu.gare.length).toBeLessThanOrEqual(3);
      expect(end.cnu.vinto).toBe(end.cnu.gare.length === 3 && !end.cnu.eliminato);
      for (const g of end.cnu.gare) if (g.noi === g.loro) expect(g.rigori).toBeDefined();
      expect(end.mepo.prove).toHaveLength(3);
      expect(Object.keys(end.mepo.punti)).toHaveLength(4);
      expect(end.mepo.finale).not.toBeNull();
      if (end.mepo.vinta) expect(end.mepo.finale!.vinta).toBe(true);
      expect(end.matches).toHaveLength(132);
    }
  });

  it('esami: al massimo quattro, mai due volte lo stesso, sessione invernale compresa', () => {
    for (const { end } of CORPUS) {
      expect(end.esami.materie).toHaveLength(4);
      expect(new Set(end.esami.superati).size).toBe(end.esami.superati.length);
      expect(end.esami.superati.length).toBeLessThanOrEqual(4);
      expect(end.esami.tentativi).toBe(end.esami.superati.length + end.esami.bocciature);
      expect(end.esami.tentativi).toBeGreaterThanOrEqual(4);
    }
  });

  it('infortuni e squalifiche fermano esattamente le gare annunciate', () => {
    let controllati = 0;
    const fermo = ['infortunato', 'squalificato', 'malato'];
    for (const { steps } of CORPUS) {
      // «from» è la giornata in cui lo stop compare: il conto parte da lì.
      let open: null | { gare: number; from: number; tipo: string } = null;
      for (const s of steps) {
        if (!open && s.indisponibile) open = { gare: s.indisponibile.gare, from: s.round, tipo: s.indisponibile.tipo };
        else if (open && s.indisponibile && (s.indisponibile.tipo !== open.tipo || s.indisponibile.gare > open.gare)) open = null;
        else if (open && !s.indisponibile) {
          const from = open.from;
          const missed = s.cusGames.filter(g => g.round <= 22 && g.round >= from && fermo.includes(g.posto)).length;
          expect(missed, `${open.tipo} da ${open.gare}`).toBe(open.gare);
          controllati++;
          open = null;
        }
      }
    }
    expect(controllati).toBeGreaterThan(10);
  });

  it('Under 23: da una a tre giornate, poi il rientro è garantito', () => {
    let periodi = 0;
    for (const { steps, end } of CORPUS) {
      let run = 0;
      for (const g of end.cusGames.filter(x => x.round <= 22)) {
        if (g.posto === 'u23') run++;
        else { if (run) { expect(run).toBeLessThanOrEqual(3); periodi++; } run = 0; }
      }
      for (const s of steps) if (s.u23) { expect(s.u23.gare).toBeGreaterThanOrEqual(1); expect(s.u23.gare).toBeLessThanOrEqual(3); expect(s.u23.obiettivo.length).toBeGreaterThan(10); }
      expect(end.stats.u23Presenze).toBe(end.cusGames.filter(g => g.posto === 'u23').length);
    }
    expect(periodi).toBeGreaterThan(0);
  });

  it('ogni schermata ha titolo, 2–3 risposte con rischio dichiarato e un pulsante che dice dove porta', () => {
    for (const { steps } of CORPUS.filter((_, i) => i % 3 === 0)) for (const s of steps) {
      if (!s.pending) continue;
      const sc = screen(s);
      if (sc.kind !== 'resoconto') expect(sc.titolo.length).toBeGreaterThan(0);
      expect(JSON.stringify(sc)).not.toMatch(/\{\w+\}|undefined|NaN/);
      if (sc.kind === 'scena' || sc.kind === 'azione') {
        expect(sc.scelte.length).toBeGreaterThanOrEqual(2);
        expect(sc.scelte.length).toBeLessThanOrEqual(3);
        for (const c of sc.scelte) { expect(c.label.length).toBeGreaterThan(2); expect(c.rischio.length).toBeGreaterThan(2); }
      }
      if (sc.kind === 'resoconto') { expect(sc.primary).toMatch(/^Avanti: /); expect(sc.righe.length).toBeGreaterThanOrEqual(1); expect(sc.righe[0]).toMatch(/^\d+°, \d+ punt/); }
      expect(screenWords(sc)).toBeLessThan(260);
    }
  });

  it('la durata stimata non supera il tetto dichiarato per la modalità', () => {
    // Lettore lento: 180 parole al minuto, 6 secondi a decisione, 2 a resoconto.
    // Intensa rispetta i 15–20 minuti; Veloce e Media sono dichiarate «circa 5» e «circa 10».
    const tetto = { veloce: 6, media: 11.5, intensa: 20.5 };
    const tipico = { veloce: 5.4, media: 10, intensa: 18 };
    for (const mode of MODE_LIST) {
      const runs = CORPUS.filter(c => c.mode === mode);
      let lento = 0, medio = 0;
      for (const { steps, end } of runs) {
        const screens = steps.filter(s => s.pending && s.pending.kind !== 'finale');
        const words = screens.reduce((n, s) => n + screenWords(screen(s)), 0);
        const altri = screens.length - end.decisioni;
        lento += words / 180 + (end.decisioni * 6 + altri * 2) / 60;
        medio += words / 200 + (end.decisioni * 4.5 + altri * 2) / 60;
      }
      expect(lento / runs.length, `${mode}, lettore lento`).toBeLessThan(tetto[mode]);
      expect(medio / runs.length, `${mode}, lettore medio`).toBeLessThan(tipico[mode]);
    }
  });

  it('chi non viene convocato riceve una spiegazione', () => {
    let tribune = 0;
    for (const { end } of CORPUS) for (const e of end.diario) if (e.k === 'conv' && e.p === 'tribuna') { tribune++; expect(e.x).toMatch(/Non convocato \(avevi il \d+%/); expect(e.x.length).toBeGreaterThan(40); }
    expect(tribune).toBeGreaterThan(50);
  });

  it('le gare delle altre squadre non dipendono dalle scelte del giocatore', () => {
    const others = (s: GameState) => s.matches.filter(m => m.home !== 'cus' && m.away !== 'cus').map(m => `${m.id}:${m.hg}-${m.ag}`).join('|');
    for (const a of CORPUS.filter(c => c.strategy === 'equilibrata')) {
      const b = CORPUS.find(c => c.strategy === 'spericolata' && c.mode === a.mode && c.ruolo === a.ruolo && c.seed === a.seed)!;
      expect(others(a.end)).toBe(others(b.end));
      expect(a.end.forza).toEqual(b.end.forza);
    }
  });
});

describe('determinismo e ripresa', () => {
  it('stesso seed e stesse scelte: stato finale identico', () => {
    for (const mode of MODE_LIST) {
      const a = playSeason(testProfile('pivot'), mode, 'det', SNAPSHOT, 'equilibrata');
      const b = playSeason(testProfile('pivot'), mode, 'det', SNAPSHOT, 'equilibrata');
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      expect(JSON.stringify(playSeason(testProfile('pivot'), mode, 'det-2', SNAPSHOT, 'equilibrata'))).not.toBe(JSON.stringify(a));
    }
  });

  it('salvare e ricaricare a ogni passo non cambia la storia (anche a metà partita)', () => {
    for (const mode of MODE_LIST) {
      let live = newGame(testProfile('centrale'), mode, 'ripresa', SNAPSHOT);
      let reloaded = clone(live);
      let midMatch = 0;
      while (!live.finita) {
        if (live.pending?.kind === 'azione') midMatch++;
        live = firstChoice(live);
        reloaded = clone(firstChoice(clone(reloaded)));
        expect(JSON.stringify(reloaded)).toBe(JSON.stringify(live));
      }
      expect(midMatch).toBeGreaterThan(0);
    }
  });

  it('reduce non modifica lo stato in ingresso e ignora azioni vecchie, doppie o sbagliate', () => {
    const s0 = newGame(testProfile('laterale'), 'media', 'doppio', SNAPSHOT);
    const frozen = JSON.stringify(s0);
    const id = s0.pending!.id;
    const s1 = reduce(s0, { type: 'scegli', id, scelta: 1 });
    expect(JSON.stringify(s0)).toBe(frozen);
    expect(s1).not.toBe(s0);
    expect(s1.decisioni).toBe(1);
    expect(reduce(s1, { type: 'scegli', id, scelta: 1 })).toBe(s1);
    expect(reduce(s1, { type: 'scegli', id, scelta: 0 })).toBe(s1);
    expect(reduce(s0, { type: 'scegli', id, scelta: 9 })).toBe(s0);
    expect(reduce(s0, { type: 'scegli', id, scelta: -1 })).toBe(s0);
    expect(reduce(s0, { type: 'scegli', id, scelta: 0.5 })).toBe(s0);
    expect(reduce(s0, { type: 'avanti', id })).toBe(s0);
    expect(reduce(s0, { type: 'scegli', id: 'inventato', scelta: 0 })).toBe(s0);
    const end = playSeason(testProfile('laterale'), 'veloce', 'doppio', SNAPSHOT, 'casuale');
    expect(reduce(end, { type: 'avanti', id: end.pending!.id })).toBe(end);
  });

  it('lo stato porta versione, seed e contatori dei tre flussi casuali', () => {
    const end = playSeason(testProfile('portiere'), 'media', 'flussi', SNAPSHOT, 'equilibrata');
    expect(end.schemaVersion).toBe(2);
    expect(end.contentVersion).toMatch(/^\d{4}\.\d{2}-\d+$/);
    expect(end.seed).toBe('flussi');
    expect(end.rng.calendario).toBeGreaterThan(0);
    expect(end.rng.partite).toBeGreaterThan(100);
    expect(end.rng.eventi).toBeGreaterThan(10);
    expect(JSON.parse(JSON.stringify(end))).toEqual(end);
  });

  it('con fiducia ed energia sempre a zero la stagione finisce lo stesso', () => {
    for (const mode of MODE_LIST) {
      let s = newGame(testProfile('pivot'), mode, 'zero', SNAPSHOT);
      let guard = 0;
      while (!s.finita && guard++ < 400) {
        const sad = clone(s);
        sad.meters.fiducia = 0; sad.meters.energia = 0; sad.meters.morale = 0;
        s = firstChoice(sad);
      }
      expect(s.finita).toBe(true);
      expect(s.stats.presenze).toBeLessThan(8);
      const sum = summary(s);
      expect(sum.nickname.nome.length).toBeGreaterThan(3);
      expect(sum.frase).toMatch(/^La stagione in cui .+ e .+\.$/);
    }
  });

  it('i seed di prova danno ancora gli esiti dichiarati', () => {
    for (const c of SEED_CASES) {
      let s = newGame(testProfile(c.ruolo), c.mode, c.seed, SNAPSHOT);
      while (!s.finita) s = firstChoice(s);
      const sum = summary(s);
      expect({ nome: c.nome, salvo: sum.salvo, mepo: s.mepo.vinta, cnu: s.cnu.vinto }).toEqual({ nome: c.nome, salvo: c.salvo, mepo: c.mepo, cnu: c.cnu });
      if (c.pos) expect(sum.pos).toBe(c.pos);
    }
  });
});
