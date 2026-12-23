// Giocatori automatici: passano dallo stesso reduce() dell'interfaccia, così
// test, simulazioni e misure descrivono il gioco vero e non una sua copia.
import type { Fx, GameState, Meters, Mode, Profile, Snapshot } from './types.ts';
import { rngFor, clamp } from './rng.ts';
import { newGame, reduce } from './season.ts';
import { EVENTS } from '../content/events.ts';
import { MATCH_ACTIONS } from '../content/actions.ts';

export type Strategy = 'casuale' | 'equilibrata' | 'spericolata';

function value(fx: Fx, m: Meters): number {
  // Un punto vale di più dove l'indicatore è basso.
  const need = (v: number) => 1 + (60 - v) / 60;
  let total = (fx.fiducia ?? 0) * need(m.fiducia) * 1.1 + (fx.energia ?? 0) * need(m.energia)
    + (fx.studio ?? 0) * need(m.studio) + (fx.morale ?? 0) * need(m.morale) * 0.6;
  total -= (fx.infortunio ?? 0) * 12 + (fx.squalifica ?? 0) * 12 + (fx.u23 ?? 0) * 6 + (fx.malattia ? 10 : 0);
  total += (fx.mepo ?? 0) * 1.5 + (fx.cnu ?? 0) * 30;
  return total;
}

const RISK = (label: string): number => (/altissimo/.test(label) ? 4 : /alto/.test(label) ? 3 : /medio/.test(label) ? 2 : /basso|nessun/.test(label) ? 0 : 1);

export function choose(state: GameState, strategy: Strategy, salt = ''): number {
  const p = state.pending!;
  const next = rngFor(state.seed, 'eventi', `bot:${strategy}:${salt}:${p.id}`);
  if (p.kind === 'scena') {
    const choices = EVENTS[p.eventId].scelte!;
    if (strategy === 'casuale') return Math.floor(next() * choices.length);
    if (strategy === 'spericolata') {
      let best = 0;
      choices.forEach((c, i) => { if (RISK(c.rischio) > RISK(choices[best].rischio)) best = i; });
      return best;
    }
    let best = 0;
    let bestValue = -Infinity;
    choices.forEach((c, i) => {
      const total = c.esiti.reduce((sum, o) => sum + o.p, 0);
      const v = c.esiti.reduce((sum, o) => sum + (o.p / total) * value(o.fx, state.meters), 0);
      if (v > bestValue) { bestValue = v; best = i; }
    });
    return best;
  }
  if (p.kind === 'azione') {
    const choices = MATCH_ACTIONS[p.actionId].scelte;
    if (strategy === 'casuale') return Math.floor(next() * choices.length);
    if (strategy === 'spericolata') {
      let best = 0;
      choices.forEach((c, i) => { if (c.base < choices[best].base) best = i; });
      return best;
    }
    let best = 0;
    let bestValue = -Infinity;
    choices.forEach((c, i) => {
      const prob = clamp(c.base + 0.08 * (state.profile.skills[c.abil] - 3), 0.08, 0.92);
      const score = (o: typeof c.ok) => value(o.fx, state.meters) + (o.gol ? 9 : 0) - (o.subito ? 9 : 0) + (o.parata ? 4 : 0);
      const v = prob * score(c.ok) + (1 - prob) * score(c.ko);
      if (v > bestValue) { bestValue = v; best = i; }
    });
    return best;
  }
  return 0;
}

/** Gioca una stagione intera e restituisce lo stato finale. */
export function playSeason(profile: Profile, mode: Mode, seed: string, snapshot: Snapshot, strategy: Strategy, onStep?: (s: GameState) => void): GameState {
  let s = newGame(profile, mode, seed, snapshot);
  let guard = 0;
  while (!s.finita && guard++ < 400) {
    onStep?.(s);
    const p = s.pending;
    if (!p) throw new Error(`Stagione bloccata senza nulla in sospeso (giornata ${s.round}, passo ${s.step})`);
    const before = s;
    s = p.kind === 'resoconto' ? reduce(s, { type: 'avanti', id: p.id }) : reduce(s, { type: 'scegli', id: p.id, scelta: choose(s, strategy) });
    if (s === before) throw new Error(`Azione ignorata su ${p.id}`);
  }
  if (!s.finita) throw new Error('La stagione non è arrivata al finale');
  onStep?.(s);
  return s;
}
