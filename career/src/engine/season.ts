// Motore della stagione: funzioni pure su uno stato serializzabile.
// reduce(state, action) è l'unica porta d'ingresso dopo newGame(): niente
// estrazioni casuali fuori da qui, niente dipendenza dal DOM o dall'orologio.
import type { IntesaDelta,
  Action, Choice, Condizione, CupGame, CusGame, DiaryEntry, EventCard, Fx, GameState, Goal, MatchAction,
  MatchRec, Meter, Meters, Mode, Outcome, Posto, Profile, Role, RosterSnapshot, Snapshot,
} from './types.ts';
import { INTESA, TU, bonusIntesa, cambiaIntesa, compagno, distinta, giocatore, nomeBreve, partner, rosaPerCarriera, scegliCompagni, sequenza, type Distinta } from './squadra.ts';
import { ROSA } from '../data/rosa.ts';
import { clamp, pickWeighted, poisson, rngFor, type Stream } from './rng.ts';
import { AGENDA, CNU_AVVERSARI, CONTENT_VERSION, MATCH, MEPO_SQUADRE, METERS_START, MODES, RULES, SCHEMA_VERSION } from './params.ts';
import { buildSchedule } from './schedule.ts';
import { standings, verdict } from './league.ts';
import { blockOf, roundPlan, type Slot } from './plan.ts';
import { EVENTS, EVENT_LIST, ROUTINE_ID } from '../content/events.ts';
import { MATCH_ACTIONS } from '../content/actions.ts';
import { materiePer } from '../content/courses.ts';
import { CONV_MOTIVI, MEPO_SPAREGGI, fill } from '../content/texts.ts';

const CUS = 'cus';
const METER_KEYS: Meter[] = ['fiducia', 'energia', 'studio', 'morale'];

// ───────────────────────── utilità ─────────────────────────

function draw(s: GameState, stream: Stream, key: string): () => number {
  s.rng[stream]++;
  return rngFor(s.seed, stream, key);
}

export function teamName(s: GameState, id: string): string {
  return s.teams.find(t => t.id === id)?.name ?? id;
}

export function cusMatch(s: GameState, round: number): MatchRec {
  return s.matches.find(m => m.round === round && (m.home === CUS || m.away === CUS))!;
}

export function opponent(s: GameState, round: number): string {
  const m = cusMatch(s, Math.min(22, Math.max(1, round)));
  return m.home === CUS ? m.away : m.home;
}

export function condizione(s: GameState): Condizione {
  if (s.indisponibile) return s.indisponibile.tipo === 'squalifica' ? 'squal' : 'ko';
  return s.u23 ? 'u23' : 'ok';
}

function has(s: GameState, flag: string): boolean { return s.flags.includes(flag); }
function setFlag(s: GameState, flag: string): void { if (!has(s, flag)) s.flags.push(flag); }

function note(s: GameState, entry: Omit<DiaryEntry, 'r'> & { r?: number }): void {
  s.diario.push({ r: entry.r ?? Math.min(s.round, 23), ...entry });
}

function ctx(s: GameState, extra: Record<string, string | number> = {}): Record<string, string | number> {
  const round = Math.min(22, s.round);
  const prossimo = s.esami.materie.find(m => !s.esami.superati.includes(m)) ?? s.esami.materie[s.esami.materie.length - 1];
  return {
    nome: s.profile.nome, cognome: s.profile.cognome, maglia: s.profile.maglia, corso: s.profile.corso,
    avversario: teamName(s, opponent(s, round)), esame: prossimo, squadra: s.mepo.squadra,
    compagno: nomeBreve(s, compagno(s, 'palo')?.chiave ?? ''), ...extra,
  };
}

function quality(profile: Profile): number {
  const weights = MATCH.qualita[profile.ruolo];
  let total = 0;
  for (const key of Object.keys(weights) as Array<keyof typeof weights>) total += (weights[key] ?? 0) * profile.skills[key];
  return clamp((total - 3) / 2, -1, 1);
}

function effQuality(s: GameState): number {
  return clamp(quality(s.profile) - (s.meters.energia < 35 ? 0.3 : 0) + (s.meters.morale - 55) / 300, -1, 1);
}

// ───────────────────────── effetti ─────────────────────────

function startU23(s: GameState, gare: number, obiettivo: string): void {
  if (s.u23 || s.indisponibile) return;
  s.u23 = { gare: clamp(Math.round(gare), 1, 3), obiettivo };
  s.stats.u23Passaggi++;
}

/** Applica un effetto e restituisce le variazioni esatte degli indicatori. */
function applyFx(s: GameState, fx: Fx, scale: number): Partial<Meters> {
  const deltas: Partial<Meters> = {};
  for (const key of METER_KEYS) {
    const raw = fx[key];
    if (!raw) continue;
    let delta = Math.round(raw * scale);
    if (delta === 0) delta = raw > 0 ? 1 : -1;
    const before = s.meters[key];
    s.meters[key] = clamp(before + delta, 0, 100);
    if (s.meters[key] !== before) deltas[key] = s.meters[key] - before;
  }
  if (fx.forma) s.forma = clamp(s.forma + fx.forma, -0.1, 0.1);
  for (const flag of fx.flag ? (Array.isArray(fx.flag) ? fx.flag : [fx.flag]) : []) {
    setFlag(s, flag);
    if (flag === 'serata') s.stats.serate++;
    if (flag === 'ritardo') s.stats.ritardi++;
  }
  if (fx.unflag) s.flags = s.flags.filter(f => f !== fx.unflag);
  if (fx.infortunio && !s.indisponibile) {
    s.indisponibile = { tipo: 'infortunio', gare: clamp(Math.round(fx.infortunio), 1, 3) };
    s.stats.infortuni++;
    s.u23 = null;
  }
  if (fx.squalifica && !s.indisponibile) {
    s.indisponibile = { tipo: 'squalifica', gare: clamp(Math.round(fx.squalifica), 1, 3) };
    s.stats.squalifiche++;
  }
  if (fx.malattia && !s.indisponibile) {
    s.indisponibile = { tipo: 'malattia', gare: 1 };
    s.u23 = null;
  }
  if (fx.u23) startU23(s, fx.u23, 'Due allenamenti seri con i ragazzi, poi il Mepo ti rivaluta.');
  if (fx.seguito && EVENTS[fx.seguito.id]) s.coda.push({ id: fx.seguito.id, round: s.round + fx.seguito.dopo });
  if (fx.cnu) s.cnu.bonus += fx.cnu;
  if (fx.memo) s.memi.push({ r: s.round, x: fx.memo, peso: fx.memoPeso ?? 5 });
  return deltas;
}

// ───────────────────────── nuova carriera ─────────────────────────

export function newGame(profile: Profile, mode: Mode, seed: string, snapshot: Snapshot, rosa: RosterSnapshot = ROSA): GameState {
  const others = snapshot.teams.filter(t => t.id !== snapshot.cus).map(t => t.id);
  const next = rngFor(seed, 'calendario', 'forze');
  const slots = MATCH.profili.map((_, i) => i);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  const forza: GameState['forza'] = { [snapshot.cus]: { ...MATCH.cus } };
  others.forEach((id, i) => { forza[id] = { ...MATCH.profili[slots[i]] }; });
  const squadra = MEPO_SQUADRE[Math.floor(rngFor(seed, 'eventi', 'casacche')() * MEPO_SQUADRE.length)];
  const s: GameState = {
    schemaVersion: SCHEMA_VERSION, contentVersion: CONTENT_VERSION, seed,
    rng: { calendario: 2, partite: 0, eventi: 1 },
    profile: JSON.parse(JSON.stringify(profile)), mode, season: snapshot.season,
    rosa: rosaPerCarriera(rosa), compagni: [], arco: { andata: null, schema: false, video: null, ritorno: null },
    teams: snapshot.teams.map(t => ({ ...t })), forza,
    matches: buildSchedule(snapshot, seed),
    round: 1, step: 0, phase: 'inizio',
    meters: { ...METERS_START }, forma: 0, flags: [], usati: {}, ultimaCat: '', coda: [],
    indisponibile: null, u23: null, u23Cooldown: 0, tribuneDiFila: 0,
    cusGames: [], live: null,
    cnu: { attivo: true, eliminato: false, vinto: false, bonus: 0, gare: [], convocazioni: 0, presenze: 0, gol: 0, assist: 0 },
    mepo: { squadra, punti: Object.fromEntries(MEPO_SQUADRE.map(n => [n, 0])), prove: [], finale: null, vinta: false, decisivo: false, presenze: 0, gol: 0 },
    esami: { materie: materiePer(profile.corso), superati: [], tentativi: 0, bocciature: 0, appelli: [...AGENDA.appelli], recuperi: 0, fatto: [] },
    stats: { convocazioni: 0, presenze: 0, panchine: 0, tribune: 0, gol: 0, assist: 0, parate: 0, porteInviolate: 0, errori: 0, u23Passaggi: 0, u23Presenze: 0, infortuni: 0, squalifiche: 0, serate: 0, ritardi: 0 },
    diario: [], memi: [], feedFrom: 0, pending: null, playout: null, decisioni: 0, storico: [], finita: false,
  };
  s.compagni = scegliCompagni(s.rosa.giocatori, s.profile, mode, seed);
  advance(s);
  return s;
}

/** Il compagno citato da una scena, secondo la sua funzione narrativa. */
function compagnoDi(s: GameState, card: { compagno?: EventCard['compagno'] }): string {
  return compagno(s, card.compagno ?? 'palo')?.chiave ?? '';
}

/** La scena del lunedì dipende da com'è andata davvero a Villorba. */
function videoCard(s: GameState): EventCard {
  const a = s.arco.andata;
  if (a === 'gol' || a === 'assist' || a === 'velo' || a === 'parata' || a === 'chiamata') return EVENTS.video_bene;
  if (a === 'tiro_ko') return EVENTS.video_tiro;
  if (a === 'uomo_perso') return EVENTS.sala_video;
  return EVENTS.video_fuori;
}

// ───────────────────────── riduttore ─────────────────────────

export function reduce(state: GameState, action: Action): GameState {
  const pending = state.pending;
  // Azione già risolta, doppio tap o scheda rimasta indietro: si ignora.
  if (!pending || pending.id !== action.id) return state;
  if (action.type === 'avanti') {
    if (pending.kind !== 'resoconto') return state;
    const s: GameState = JSON.parse(JSON.stringify(state));
    s.feedFrom = s.diario.length;
    s.pending = null;
    advance(s);
    return s;
  }
  if (pending.kind !== 'scena' && pending.kind !== 'azione') return state;
  const count = pending.kind === 'scena' ? (EVENTS[pending.eventId].scelte?.length ?? 0) : MATCH_ACTIONS[pending.actionId].scelte.length;
  if (!Number.isInteger(action.scelta) || action.scelta < 0 || action.scelta >= count) return state;
  const s: GameState = JSON.parse(JSON.stringify(state));
  s.feedFrom = s.diario.length;
  s.pending = null;
  s.decisioni++;
  if (pending.kind === 'scena') {
    s.storico.push({ r: pending.round, id: pending.eventId, scelta: action.scelta });
    resolveScene(s, pending.id, pending.eventId, action.scelta);
  } else {
    s.storico.push({ r: pending.round, id: pending.actionId, scelta: action.scelta });
    resolveAction(s, pending.actionId, action.scelta);
  }
  if (!s.pending) {
    if (s.round <= 22) s.step++;
    advance(s);
  }
  return s;
}

function advance(s: GameState): void {
  let guard = 0;
  while (!s.pending && !s.finita && guard++ < 400) {
    if (s.round <= 22) runStep(s);
    else if (s.round === 23) runPlayout(s);
    else finish(s);
  }
}

function runStep(s: GameState): void {
  const plan = roundPlan(s.mode, s.round);
  const pre = plan.pre.length;
  if (s.step === 0) { s.phase = 'inizio'; startRound(s); s.step++; return; }
  if (s.step <= pre) { s.phase = 'scena'; runSlot(s, plan.pre[s.step - 1]); if (!s.pending) s.step++; return; }
  if (s.step === pre + 1) { s.phase = 'esame'; runExam(s); s.step++; return; }
  if (s.step === pre + 2) { s.phase = 'partita'; runMatch(s, plan.azione); if (!s.pending) s.step++; return; }
  s.phase = 'fine';
  endRound(s);
}

// ───────────────────────── inizio giornata ─────────────────────────

function startRound(s: GameState): void {
  if (s.u23Cooldown > 0) s.u23Cooldown--;
  if (s.round > 1 && !s.u23 && !s.indisponibile && s.u23Cooldown === 0 && s.meters.fiducia < RULES.u23Soglia) {
    startU23(s, 2, 'Due gare da leader con i ragazzi: il Mepo guarda il tabellino.');
    note(s, { k: 'u23', x: `Fiducia a ${s.meters.fiducia}: il Mepo ti aggrega all'Under 23 per due giornate. Obiettivo dichiarato: «Fammi vedere che hai ancora fame».` });
  }
  // Cronaca: situazioni non interattive, a piccoli effetti.
  const next = draw(s, 'eventi', `cronaca:R${s.round}`);
  // Solo in Intensa: nelle modalità corte ogni riga in più costa tempo.
  const chance = s.mode === 'intensa' ? 0.22 : 0;
  if (s.round > 1 && next() < chance) {
    const pool = EVENT_LIST.filter(c => c.auto && eligible(s, c));
    if (pool.length) {
      const card = pool[pickWeighted(next, pool.map(c => c.peso))];
      const out = card.auto![pickWeighted(next, card.auto!.map(o => o.p))];
      markUsed(s, card);
      const d = applyFx(s, out.fx, 1);
      note(s, { k: 'nota', titolo: card.titolo, x: fill(`${card.testo} ${out.testo}`, ctx(s)), d });
    }
  }
}

// ───────────────────────── scelta delle scene ─────────────────────────

const STATI_DEFAULT: Record<string, Condizione[]> = {
  allenamento: ['ok', 'squal'], universita: ['ok', 'squal', 'u23'], trasferta: ['ok'], serata: ['ok', 'squal', 'u23'],
  infortuni: ['ok'], social: ['ok', 'squal', 'u23', 'ko'], u23: ['u23'], derby: ['ok', 'squal', 'u23'],
  spogliatoio: ['ok', 'squal'], cnu: ['ok', 'squal', 'u23', 'ko'], mepo: ['ok', 'squal', 'u23', 'ko'],
};

export function eligible(s: GameState, card: EventCard, posto?: 'tribuna' | 'panchina', ignoreUse = false): boolean {
  const c = card.cond ?? {};
  const round = s.round;
  if (!ignoreUse) {
    const used = s.usati[card.id] ?? [];
    if (used.length >= (card.max ?? 1)) return false;
    if (used.length && card.cooldown && round - used[used.length - 1] < card.cooldown) return false;
  }
  if (c.minR !== undefined && round < c.minR) return false;
  if (c.maxR !== undefined && round > c.maxR) return false;
  if (c.giornate && !c.giornate.includes(round)) return false;
  if (c.ruoli && !c.ruoli.includes(s.profile.ruolo)) return false;
  if (c.flag && !c.flag.every(f => has(s, f))) return false;
  if (c.noFlag && c.noFlag.some(f => has(s, f))) return false;
  const stati = c.stati ?? STATI_DEFAULT[card.cat] ?? ['ok'];
  if (!stati.includes(condizione(s))) return false;
  if ((c.posto !== undefined) !== (posto !== undefined)) return false;
  if (c.posto && posto && !c.posto.includes(posto)) return false;
  const m = cusMatch(s, Math.min(22, round));
  const fuori = m.away === CUS;
  if (c.fuori !== undefined && c.fuori !== fuori) return false;
  if (card.cat === 'trasferta' && c.fuori === undefined && !fuori) return false;
  for (const key of METER_KEYS) {
    if (c.min?.[key] !== undefined && s.meters[key] < c.min[key]!) return false;
    if (c.max?.[key] !== undefined && s.meters[key] > c.max[key]!) return false;
  }
  return true;
}

function markUsed(s: GameState, card: EventCard): void {
  (s.usati[card.id] ??= []).push(s.round);
  if (card.scelte) s.ultimaCat = card.cat;
}

function ask(s: GameState, card: EventCard, tag: string, comp: 'B' | 'CNU' | 'MEPO' | 'U23' | 'UNI' = 'B'): void {
  markUsed(s, card);
  const c = card.cat === 'cnu' ? 'CNU' : card.cat === 'mepo' ? 'MEPO' : card.cat === 'u23' ? 'U23' : card.cat === 'universita' ? 'UNI' : comp;
  s.pending = { kind: 'scena', id: `R${s.round}:${tag}:${card.id}`, eventId: card.id, round: s.round, comp: c };
}

/** Richiami promessi, poi pool pesato, poi la settimana libera. */
function pickPool(s: GameState, tag: string, posto?: 'tribuna' | 'panchina', dopoGara = false): EventCard {
  if (!posto) {
    const due = s.coda.filter(q => q.round <= s.round).sort((a, b) => a.round - b.round);
    for (const item of due) {
      const card = EVENTS[item.id];
      if (card?.scelte && eligible(s, card)) {
        s.coda = s.coda.filter(q => q !== item);
        return card;
      }
    }
    // I richiami scaduti da più di sei giornate non tornano più.
    s.coda = s.coda.filter(q => s.round - q.round <= 6);
  }
  let pool = EVENT_LIST.filter(c => c.scelte && !c.soloRichiamo && c.id !== ROUTINE_ID && eligible(s, c, posto)
    && !(dopoGara && (c.cat === 'trasferta' || c.cat === 'derby')));
  const varied = pool.filter(c => c.cat !== s.ultimaCat);
  if (varied.length) pool = varied;
  if (!pool.length) return EVENTS[ROUTINE_ID];
  const next = draw(s, 'eventi', `pool:R${s.round}:${tag}`);
  return pool[pickWeighted(next, pool.map(c => c.peso))];
}

function runSlot(s: GameState, slot: Slot): void {
  const tag = `p${s.step}`;
  if (slot.t === 'fissa') {
    const card = slot.id === 'sala_video' ? videoCard(s) : EVENTS[slot.id];
    ask(s, card && eligible(s, card, undefined, true) ? card : pickPool(s, tag), tag);
    return;
  }
  if (slot.t === 'pool') { ask(s, pickPool(s, tag), tag); return; }
  if (slot.t === 'cnu') {
    if (s.cnu.eliminato) return;
    const ko = condizione(s) === 'ko';
    if (slot.scena && !(ko && slot.fase > 0)) {
      const id = ko ? 'cnu_da_casa' : ['cnu_qualificazione', 'cnu_semifinale', 'cnu_finale'][slot.fase];
      ask(s, EVENTS[id], tag);
    } else resolveCnu(s, slot.fase);
    return;
  }
  // Coppa Mepo
  const ko = condizione(s) === 'ko';
  if (slot.prova < 3) {
    if (slot.scena) ask(s, EVENTS[ko ? 'mepo_arbitro' : slot.prova === 1 ? 'mepo_ultimo_gol' : 'mepo_prova2'], tag);
    else resolveProva(s, slot.prova, null);
    return;
  }
  resolveProva(s, 3, null);
  const finalists = mepoRanking(s).slice(0, 2);
  if (slot.scena && !ko && finalists.includes(s.mepo.squadra)) ask(s, EVENTS.mepo_finale, tag);
  else resolveMepoFinal(s, 0, false);
}

function resolveScene(s: GameState, pendingId: string, eventId: string, index: number): void {
  const card = EVENTS[eventId];
  const choice: Choice = card.scelte![index];
  const weights = choice.esiti.map(o => o.p);
  if (choice.abil && weights.length > 1) {
    const shift = clamp(0.07 * (s.profile.skills[choice.abil] - 3), -0.14, 0.14);
    weights[0] = Math.max(0.02, weights[0] + shift);
    weights[weights.length - 1] = Math.max(0.02, weights[weights.length - 1] - shift);
  }
  const next = draw(s, 'eventi', `esito:${pendingId}:${index}`);
  const out: Outcome = choice.esiti[pickWeighted(next, weights)];
  const d = applyFx(s, out.fx, MODES[s.mode].impatto);
  const label = s.profile.ruolo === 'portiere' && choice.labelPortiere ? choice.labelPortiere : choice.label;
  const chi = compagnoDi(s, card);
  const values = ctx(s, { compagno: nomeBreve(s, chi) });
  const i = card.compagno && out.fx.intesa ? cambiaIntesa(s, chi, out.fx.intesa) : undefined;
  note(s, { k: 'esito', titolo: card.titolo, scelta: fill(label, values), x: fill(out.testo, values), d, ...(i ? { i: [i] } : {}) });
  if (/^video_|^sala_video$/.test(eventId)) s.arco.video = s.round;
  if (eventId === 'villorba_osserva' && has(s, 'schema_visto')) s.arco.schema = true;
  if (eventId === 'ritorno_allenamento') s.arco.ritorno = 'allenamento';
  // Agganci alle regole.
  if (eventId === 'derby_orale') {
    if (has(s, 'appello_rimandato')) {
      s.esami.appelli = s.esami.appelli.filter(r => r !== AGENDA.appelloDerby);
      if (!s.esami.appelli.includes(13)) s.esami.appelli.push(13);
      s.esami.appelli.sort((a, b) => a - b);
    }
  }
  if (card.cat === 'cnu' && /^R\d+:p\d+:/.test(pendingId)) {
    const fase = AGENDA.cnu.indexOf(s.round);
    if (fase >= 0) resolveCnu(s, fase);
  }
  if (card.cat === 'mepo' && /^R\d+:p\d+:/.test(pendingId)) {
    const prova = AGENDA.mepo.indexOf(s.round) + 1;
    if (eventId === 'mepo_finale') resolveMepoFinal(s, out.fx.mepo ?? 0, has(s, 'mepo_firma'));
    else if (prova > 0) resolveProva(s, prova, out.fx.mepo ?? null);
  }
}

// ───────────────────────── esami ─────────────────────────

function runExam(s: GameState): void {
  if (!s.esami.appelli.includes(s.round)) return;
  s.esami.appelli = s.esami.appelli.filter(r => r !== s.round);
  attemptExam(s);
}

function attemptExam(s: GameState): void {
  const materia = s.esami.materie.find(m => !s.esami.superati.includes(m));
  if (!materia) return;
  const E = RULES.esame;
  const bonus = has(s, 'prof_amico') ? 0.08 : has(s, 'prof_nemico') ? -0.06 : 0;
  const p = clamp(E.base + E.studio * s.meters.studio + E.energia * s.meters.energia + bonus, E.min, E.max);
  const ok = draw(s, 'eventi', `esame:R${s.round}:${s.esami.tentativi}`)() < p;
  s.esami.tentativi++;
  const pct = Math.round(p * 100);
  if (ok) {
    s.esami.superati.push(materia);
    const d = applyFx(s, { studio: -E.costoPromosso, morale: 8 }, 1);
    note(s, { k: 'esame', titolo: 'Appello', x: `${materia}: promosso (avevi il ${pct}%), libretto ${s.esami.superati.length}/4.`, d });
    s.memi.push({ r: s.round, x: `hai passato ${materia}`, peso: 3 });
  } else {
    s.esami.bocciature++;
    const d = applyFx(s, { studio: -E.costoBocciato, morale: -6 }, 1);
    let extra = '';
    const recupero = s.round + 3;
    if (s.esami.recuperi < 2 && recupero <= 22 && !s.esami.appelli.includes(recupero)) {
      s.esami.recuperi++;
      s.esami.appelli.push(recupero);
      s.esami.appelli.sort((a, b) => a - b);
      extra = ` Recupero alla ${recupero}ª.`;
    }
    if (!has(s, 'ricevimento_fatto')) s.coda.push({ id: 'ricevimento', round: s.round + 1 });
    note(s, { k: 'esame', titolo: 'Appello', x: `${materia}: bocciato (avevi il ${pct}%).${extra}`, d });
    s.memi.push({ r: s.round, x: `ti hanno bocciato a ${materia}`, peso: 4 });
  }
}

// ───────────────────────── partite ─────────────────────────

function simGoals(next: () => number, lamNoi: number, lamLoro: number, from: number, to: number): Goal[] {
  const share = (to - from) / 40;
  const goals: Goal[] = [];
  const n = poisson(next, lamNoi * share);
  const l = poisson(next, lamLoro * share);
  for (let i = 0; i < n; i++) goals.push({ min: from + next() * (to - from), noi: true });
  for (let i = 0; i < l; i++) goals.push({ min: from + next() * (to - from), noi: false });
  return goals.sort((a, b) => a.min - b.min);
}

function lambdas(s: GameState, home: string, away: string): [number, number] {
  const h = s.forza[home];
  const a = s.forza[away];
  return [MATCH.base * h.att * a.dif * MATCH.casa, (MATCH.base * a.att * h.dif) / MATCH.casa];
}

/** Reti attese [noi, loro] del CUS, con il protagonista in campo o no. */
function cusLambdas(s: GameState, m: { home: string; away: string }, campo: boolean): [number, number] {
  const [lh, la] = lambdas(s, m.home, m.away);
  let noi = m.home === CUS ? lh : la;
  let loro = m.home === CUS ? la : lh;
  if (campo) {
    const q = effQuality(s);
    const share = s.profile.ruolo === 'portiere' ? 1 : 0.55;
    const w = MATCH.peso[s.profile.ruolo];
    noi *= 1 + w.noi * q * share;
    loro *= 1 - w.loro * q * share;
  }
  return [noi, loro];
}

function simOthers(s: GameState, round: number): void {
  for (const m of s.matches) {
    if (m.round !== round || m.hg !== null || m.home === CUS || m.away === CUS) continue;
    const next = draw(s, 'partite', m.id);
    const [lh, la] = lambdas(s, m.home, m.away);
    m.hg = poisson(next, lh);
    m.ag = poisson(next, la);
  }
}

/** Convocazione e ingresso, con il perché. */
function callUp(s: GameState, key: string): { posto: Posto; testo: string } {
  if (s.indisponibile) {
    const t = s.indisponibile.tipo;
    const posto: Posto = t === 'infortunio' ? 'infortunato' : t === 'squalifica' ? 'squalificato' : 'malato';
    const left = s.indisponibile.gare;
    const testo = t === 'infortunio' ? `Infortunato: salti questa gara${left > 1 ? ` e le prossime ${left - 1}` : ''}.`
      : t === 'squalifica' ? `Squalificato: tribuna d'ufficio${left > 1 ? `, ancora ${left} gare` : ''}.` : 'A letto con la febbre: la gara la segui dal divano.';
    return { posto, testo };
  }
  if (s.u23) return { posto: 'u23', testo: `Sei con l'Under 23 (${s.u23.gare === 1 ? 'ultima gara' : `ancora ${s.u23.gare} gare`}). Obiettivo: ${s.u23.obiettivo}` };
  const C = RULES.conv;
  const p = clamp(C.base + C.fiducia * s.meters.fiducia + C.energia * s.meters.energia + s.forma, C.min, C.max);
  const next = draw(s, 'eventi', `conv:${key}`);
  const pct = Math.round(p * 100);
  if (next() >= p) {
    const motivo = s.meters.fiducia < 40 ? CONV_MOTIVI.fiducia : s.meters.energia < 45 ? CONV_MOTIVI.energia : CONV_MOTIVI.scelta;
    const perche = s.meters.fiducia < 40 ? `: fiducia ${s.meters.fiducia}` : s.meters.energia < 45 ? `: energia ${s.meters.energia}` : '';
    return { posto: 'tribuna', testo: `Non convocato (avevi il ${pct}%${perche}). ${motivo[Math.floor(next() * motivo.length)]}` };
  }
  const I = RULES.ingresso;
  const pIn = clamp(I.base + I.fiducia * s.meters.fiducia + I.energia * s.meters.energia + s.forma, I.min, I.max);
  if (next() < pIn) return { posto: 'campo', testo: `Convocato (${pct}%) e in campo.` };
  return { posto: 'panchina', testo: `Convocato (${pct}%), ma i cambi volanti non arrivano mai fino a te: panchina.` };
}

function scoreAt(goals: Goal[], minute: number): [number, number] {
  let noi = 0;
  let loro = 0;
  for (const g of goals) if (g.min < minute) { if (g.noi) noi++; else loro++; }
  return [noi, loro];
}

function pickAction(s: GameState, goals: Goal[], round: number): MatchAction {
  const role = s.profile.ruolo;
  if (round === 1) return MATCH_ACTIONS[role === 'portiere' ? 'villorba_diagonale_gk' : 'villorba_diagonale'];
  if (round === AGENDA.ritorno) return MATCH_ACTIONS[role === 'portiere' ? 'villorba_ritorno_gk' : 'villorba_ritorno'];
  if (round === AGENDA.video + 2 && has(s, 'video_visto')) return MATCH_ACTIONS.secondo_palo;
  const fits = (a: MatchAction) => {
    if (a.soloRichiamo) return false;
    if (a.ruoli !== 'tutti' && !a.ruoli.includes(role)) return false;
    const [noi, loro] = scoreAt(goals, a.minuto);
    return noi - loro >= a.diff[0] && noi - loro <= a.diff[1];
  };
  const all = Object.values(MATCH_ACTIONS).filter(fits);
  const fresh = all.filter(a => !(s.usati[a.id]?.length));
  const pool = fresh.length ? fresh : all;
  // Nessuna azione adatta al punteggio: quella comune del ruolo.
  if (!pool.length) return MATCH_ACTIONS[role === 'portiere' ? 'parata_plastica' : 'cambio_volante_fascia'];
  const next = draw(s, 'eventi', `azione:R${round}`);
  // Le azioni di ruolo pesano di più di quelle comuni.
  return pool[pickWeighted(next, pool.map(a => a.peso * (a.ruoli === 'tutti' ? 1 : 2)))];
}

function runMatch(s: GameState, azione: boolean): void {
  const round = s.round;
  const m = cusMatch(s, round);
  const call = callUp(s, `R${round}`);
  note(s, { k: 'conv', x: call.testo, p: call.posto });
  if (call.posto === 'campo' || call.posto === 'panchina') s.stats.convocazioni++;
  if (call.posto === 'u23') playU23(s);
  const campo = call.posto === 'campo';
  const [noi, loro] = cusLambdas(s, m, campo);
  const goals = simGoals(draw(s, 'partite', m.id), noi, loro, 0, 40);
  const dist = distinta(s, m.id, campo ? 'campo' : call.posto === 'panchina' ? 'panchina' : 'altro');
  if (campo && azione) {
    const action = pickAction(s, goals, round);
    (s.usati[action.id] ??= []).push(round);
    const before = goals.filter(g => g.min < action.minuto);
    const [a, b] = scoreAt(goals, action.minuto);
    // Chi compare nell'azione è in campo in quella sequenza.
    const seq = sequenza(s, dist, action.compagno);
    s.live = { matchId: m.id, round, posto: 'campo', goals: before, minuto: action.minuto, convocati: dist.convocati, quintetto: dist.quintetto };
    s.pending = {
      kind: 'azione', id: `R${round}:azione:${action.id}`, actionId: action.id, round, matchId: m.id, minuto: action.minuto, noi: a, loro: b, comp: 'B',
      inCampo: seq.inCampo, ...(seq.compagno ? { compagno: seq.compagno, sostituto: seq.sostituto } : {}),
    };
    return;
  }
  finalizeCus(s, round, m, call.posto, goals, {}, dist);
  if (azione) {
    const posto = call.posto === 'panchina' ? 'panchina' : call.posto === 'tribuna' || call.posto === 'squalificato' ? 'tribuna' : undefined;
    // L'arco di Villorba continua anche da fuori: all'andata si osserva lo schema, al ritorno lo si chiude in allenamento.
    if (round === 1) { s.arco.andata = 'fuori'; ask(s, EVENTS.villorba_osserva, 'lato'); return; }
    if (round === AGENDA.ritorno && eligible(s, EVENTS.ritorno_allenamento, undefined, true)) { ask(s, EVENTS.ritorno_allenamento, 'lato'); return; }
    // Infortunato proprio quel giorno: la lezione si chiude appena torni ad allenarti.
    if (round === AGENDA.ritorno && s.arco.ritorno === null) s.coda.push({ id: 'ritorno_allenamento', round: round + 1 });
    let card = posto ? pickPool(s, 'lato', posto) : pickPool(s, 'lato', undefined, true);
    if (posto && card.id === ROUTINE_ID) card = pickPool(s, 'lato2', undefined, true);
    ask(s, card, 'lato');
  } else if (round === 1) s.arco.andata = 'fuori';
}

function resolveAction(s: GameState, actionId: string, index: number): void {
  const live = s.live!;
  const action = MATCH_ACTIONS[actionId];
  const ch = action.scelte[index];
  const pend = s.pending?.kind === 'azione' ? s.pending : null;
  const chi = pend?.compagno;
  const vero = chi ? s.compagni.find(c => c.chiave === chi) : undefined;
  // Azione condivisa: l'intesa vale al massimo 5 punti, una volta sola; lo schema osservato vale per la prima occasione.
  let bonus = 0;
  if (action.compagno) {
    bonus += bonusIntesa(vero);
    if (s.arco.schema) { bonus += INTESA.schema; s.arco.schema = false; }
  }
  const posizione = ch.intesa && chi && ['pivot', 'universale'].includes(giocatore(s, chi)?.ruolo ?? '') ? 0.04 : 0;
  const p = ch.intesa
    ? clamp(ch.base + bonus + posizione, 0.08, 0.92)
    : clamp(ch.base + 0.08 * (s.profile.skills[ch.abil] - 3) + (s.meters.energia - 60) / 500 + bonus, 0.08, 0.92);
  const next = draw(s, 'partite', `${live.matchId}:azione:${actionId}:${index}`);
  const ok = next() < p;
  const out = ok ? ch.ok : ch.ko;
  const goals = [...live.goals];
  const reale = chi && !chi.startsWith('fantasia:') ? chi : undefined;
  if (out.gol === 'compagno') goals.push({ min: live.minuto, noi: true, ...(reale ? { con: reale } : {}) });
  else if (out.gol) goals.push({ min: live.minuto, noi: true, io: out.gol === 'io' ? 'gol' : out.gol === 'assist' ? 'assist' : undefined, ...(out.gol === 'assist' && reale ? { con: reale } : {}) });
  if (out.subito) goals.push({ min: live.minuto, noi: false });
  const spareggio = !!live.spareggio;
  const m = spareggio ? { home: s.playout!.home, away: s.playout!.away } : cusMatch(s, live.round);
  const [noi, loro] = cusLambdas(s, m, true);
  goals.push(...simGoals(next, noi * (out.noi ?? 1), loro * (out.loro ?? 1), live.minuto + 0.01, 40));
  const d = applyFx(s, out.fx, MODES[s.mode].impatto);
  const [a, b] = [live.goals.filter(g => g.noi).length, live.goals.filter(g => !g.noi).length];
  const values = ctx(s, { noi: a, loro: b, ...(chi ? { compagno: nomeBreve(s, chi) } : {}) });
  const i = vero && out.fx.intesa ? cambiaIntesa(s, vero.chiave, out.fx.intesa) : undefined;
  note(s, { k: 'esito', titolo: action.titolo, scelta: fill(ch.label, values), x: fill(out.testo, values), d, ...(i ? { i: [i] } : {}) });
  if (out.arco) {
    if (out.arco === 'riuscito' || out.arco === 'fallito') s.arco.ritorno = out.arco;
    else s.arco.andata = out.arco;
  }
  if (vero && ok && action.compagno) vero.ricordi.push({ r: s.round, x: action.titolo });
  if (actionId === 'secondo_palo') {
    if (ok) { setFlag(s, 'secondo_palo_riscatto'); s.memi.push({ r: s.round, x: 'sul secondo palo, finalmente, c\'eri tu', peso: 9 }); }
    else s.memi.push({ r: s.round, x: 'il secondo palo è rimasto un luogo dello spirito', peso: 7 });
  }
  s.live = null;
  const extra = { parata: !!out.parata, errore: !!out.errore };
  if (spareggio) finalizePlayout(s, goals, 'campo', extra);
  else finalizeCus(s, live.round, cusMatch(s, live.round), 'campo', goals, extra, live.convocati ? { convocati: live.convocati, quintetto: live.quintetto ?? [], assenti: [] } : undefined);
}

/** Firma del protagonista sulle reti effettive: mai più gol personali che gol di squadra. */
function sign(s: GameState, goals: Goal[], key: string, convocati: string[] = []): { gol: number; assist: number } {
  const next = draw(s, 'partite', `firma:${key}`);
  const soci = rngFor(s.seed, 'partite', `soci:${key}`);
  const f = MATCH.firma[s.profile.ruolo];
  const pGol = f.gol * (0.4 + 0.12 * s.profile.skills.tiro);
  const pAss = f.assist * (0.4 + 0.12 * s.profile.skills.tecnica);
  for (const g of goals) {
    // Le reti nate da un'azione scelta sono già attribuite: non si riscrivono.
    if (!g.noi || g.io || g.con) continue;
    const x = next();
    if (x < pGol) g.io = 'gol';
    else if (x < pGol + pAss) g.io = 'assist';
    if (g.io && convocati.length) {
      const con = partner(s, convocati, soci, g.io, s.profile.ruolo);
      if (con) g.con = con;
    }
  }
  return { gol: goals.filter(g => g.io === 'gol').length, assist: goals.filter(g => g.io === 'assist').length };
}

function contribution(game: { posto: Posto | 'assente'; gol: number; assist: number; parate: number }, ruolo: Role, loro: number): string {
  if (game.posto !== 'campo') {
    return ({ panchina: 'in panchina, mai entrato', tribuna: 'in tribuna', u23: "con l'Under 23", infortunato: 'infortunato', squalificato: 'squalificato', malato: 'a letto', assente: 'assente' } as Record<string, string>)[game.posto] ?? '';
  }
  const bits: string[] = [];
  if (game.gol) bits.push(game.gol === 1 ? '1 gol' : `${game.gol} gol`);
  if (game.assist) bits.push(game.assist === 1 ? '1 assist' : `${game.assist} assist`);
  if (ruolo === 'portiere') {
    if (game.parate) bits.push(game.parate === 1 ? '1 parata decisiva' : `${game.parate} parate decisive`);
    if (loro === 0) bits.push('porta inviolata');
  }
  return bits.length ? `in campo: ${bits.join(', ')}` : 'in campo';
}

function finalizeCus(s: GameState, round: number, m: MatchRec, posto: Posto, goals: Goal[], extra: { parata?: boolean; errore?: boolean }, dist?: Distinta): void {
  const campo = posto === 'campo';
  const noi = goals.filter(g => g.noi).length;
  const loro = goals.filter(g => !g.noi).length;
  const game: CusGame = { round, matchId: m.id, posto, goals, gol: 0, assist: 0, parate: 0, errore: !!extra.errore, nota: '', ...(dist ? { convocati: dist.convocati, quintetto: dist.quintetto } : {}) };
  const next = draw(s, 'partite', `dettagli:${m.id}`);
  if (campo) {
    const sig = sign(s, goals, m.id, dist?.convocati.includes(TU) ? dist.convocati : []);
    game.gol = sig.gol;
    game.assist = sig.assist;
    if (s.profile.ruolo === 'portiere') {
      game.parate = (extra.parata ? 1 : 0) + (noi >= loro ? poisson(next, MATCH.parateBase * (0.4 + 0.2 * s.profile.skills.riflessi)) : 0);
      if (loro === 0) s.stats.porteInviolate++;
    } else if (extra.parata) game.parate = 1;
    if (!game.errore && loro > 0 && next() < MATCH.erroreBase * (1.3 - 0.5 * quality(s.profile))) game.errore = true;
    s.stats.presenze++;
    s.stats.gol += game.gol;
    s.stats.assist += game.assist;
    s.stats.parate += game.parate;
    if (game.errore) { s.stats.errori++; setFlag(s, 'errore_recente'); }
    if (game.gol && has(s, 'video_gaffe')) setFlag(s, 'gol_dopo_gaffe');
  } else if (posto === 'panchina') s.stats.panchine++;
  else if (posto === 'tribuna') s.stats.tribune++;
  m.hg = m.home === CUS ? noi : loro;
  m.ag = m.home === CUS ? loro : noi;
  simOthers(s, round);
  // Indicatori.
  const R = RULES;
  const fx: Fx = { morale: noi > loro ? R.morale.vittoria : noi === loro ? R.morale.pari : R.morale.sconfitta };
  if (campo) {
    fx.fiducia = Math.min(4, (game.gol ? 1 + game.gol : 0) + Math.min(2, game.assist)) + (game.parate ? 1 : 0) + (noi > loro ? 1 : 0) - (game.errore ? 3 : 0);
    fx.energia = -(R.energia.partita - s.profile.skills.resistenza);
    fx.morale = (fx.morale ?? 0) + (game.gol ? 3 : 0);
    s.forma = clamp(s.forma + 0.04 * game.gol + 0.03 * game.assist + (game.parate ? 0.03 : 0) - (game.errore ? 0.05 : 0), -0.1, 0.1);
  } else if (posto === 'panchina') fx.energia = -R.energia.panchina;
  const d = applyFx(s, fx, 1);
  const opp = teamName(s, m.home === CUS ? m.away : m.home);
  const derby = (m.home === 'trento' || m.away === 'trento');
  const corto = (id: string) => (id === CUS ? 'CUS' : teamName(s, id));
  const line = `${corto(m.home)}–${corto(m.away)} ${m.hg}–${m.ag}`;
  let nota = contribution(game, s.profile.ruolo, loro);
  // Collaborazioni con i compagni ricorrenti: assist dati e ricevuti, intesa una volta a gara per ciascuno.
  const intesa: IntesaDelta[] = [];
  if (campo) {
    const dati = goals.filter(g => g.noi && g.io === 'assist' && g.con).map(g => g.con!);
    const ricevuti = goals.filter(g => g.noi && g.io === 'gol' && g.con).map(g => g.con!);
    const nomi = (keys: string[]) => [...new Set(keys)].map(k => nomeBreve(s, k)).join(' e ');
    if (dati.length) nota = nota.replace(/(\d+ assist)/, `$1 per ${nomi(dati)}`);
    if (ricevuti.length) nota = nota.replace(/(\d+ gol)/, `$1 su assist di ${nomi(ricevuti)}`);
    for (const c of s.compagni) {
      const a = dati.filter(k => k === c.chiave).length;
      const b = ricevuti.filter(k => k === c.chiave).length;
      if (!a && !b) continue;
      c.assistA += a; c.assistDa += b;
      if (a && c.primoAssist === null) c.primoAssist = round;
      c.ricordi.push({ r: round, x: a ? `assist per lui ${m.home === CUS ? 'contro' : 'in casa di'} ${opp}` : `suo assist ${m.home === CUS ? 'contro' : 'in casa di'} ${opp}` });
      const delta = cambiaIntesa(s, c.chiave, INTESA.riuscita);
      if (delta) intesa.push(delta);
    }
  }
  if (campo && game.errore) nota += '; un pallone perso che il social media manager ha già salvato';
  game.nota = nota;
  note(s, { r: round, k: 'partita', m: m.id, x: `${line} · ${nota}`, d, ...(intesa.length ? { i: intesa } : {}) });
  s.cusGames.push(game);
  if (campo && game.gol && derby) s.memi.push({ r: round, x: 'hai segnato nel derby', peso: 8 });
  else if (campo && game.gol >= 2) s.memi.push({ r: round, x: `hai fatto doppietta ${m.home === CUS ? 'a' : 'in casa di'} ${opp}`, peso: 6 });
  if (campo && s.profile.ruolo === 'portiere' && loro === 0) s.memi.push({ r: round, x: `hai chiuso la porta in faccia a ${opp}`, peso: 8 });
  // Infortuni: più sei cotto, più rischi.
  if (campo && !s.indisponibile) {
    const I = R.infortunio;
    const risk = I.base + (s.meters.energia < 25 ? I.sotto25 : s.meters.energia < 40 ? I.sotto40 : 0);
    if (next() < risk) {
      const gare = 1 + Math.floor(next() * 3);
      s.indisponibile = { tipo: 'infortunio', gare };
      s.stats.infortuni++;
      note(s, { r: round, k: 'salute', x: `Nel finale senti tirare il flessore (energia ${s.meters.energia}): ${gare === 1 ? 'una gara' : `${gare} gare`} di stop.` });
    }
  }
}

function playU23(s: GameState): void {
  const next = draw(s, 'eventi', `u23:R${s.round}`);
  const giovane = s.profile.eta <= RULES.u23Eta;
  const bravo = next() < 0.45 + 0.25 * quality(s.profile);
  if (giovane) {
    s.stats.u23Presenze++;
    const d = applyFx(s, { fiducia: bravo ? 6 : 3, energia: -RULES.energia.u23 }, 1);
    note(s, { k: 'u23', x: bravo ? "Under 23: giochi da veterano e il tabellino lo dice." : "Under 23: partita onesta, un tunnel subito, nessuno l'ha filmato.", d });
  } else {
    // Criterio di gioco: sopra i 23 anni niente presenza ufficiale con l'Under.
    const d = applyFx(s, { fiducia: bravo ? 5 : 3, energia: -3 }, 1);
    note(s, { k: 'u23', x: `A ${s.profile.eta} anni non puoi andare a referto con l'Under 23: allenamento aggregato, senza presenza ufficiale.${bravo ? ' Il Mepo passa a guardare e annuisce.' : ''}`, d });
  }
}

// ───────────────────────── fine giornata ─────────────────────────

function endRound(s: GameState): void {
  const round = s.round;
  const game = s.cusGames.find(g => g.round === round);
  const posto = game?.posto;
  if (s.indisponibile && (posto === 'infortunato' || posto === 'squalificato' || posto === 'malato')) {
    s.indisponibile.gare--;
    if (s.indisponibile.gare <= 0) {
      const tipo = s.indisponibile.tipo;
      s.indisponibile = null;
      note(s, { k: 'salute', x: tipo === 'squalifica' ? 'Squalifica scontata: torni a disposizione.' : 'Lo staff ti dà il via libera: torni a disposizione.' });
    }
  }
  if (s.u23 && posto === 'u23') {
    s.u23.gare--;
    if (s.u23.gare <= 0) {
      s.u23 = null;
      s.u23Cooldown = 4;
      const before = s.meters.fiducia;
      s.meters.fiducia = Math.max(before, RULES.u23Rientro);
      s.forma = clamp(s.forma + 0.05, -0.1, 0.1);
      note(s, { k: 'u23', x: 'Rivalutazione: il Mepo ti riprende in prima squadra. «Vediamo se hai imparato qualcosa dai ragazzini.»', d: s.meters.fiducia !== before ? { fiducia: s.meters.fiducia - before } : undefined });
    }
  }
  const E = RULES.energia;
  let recupero = (s.meters.energia < 60 ? E.recupero : s.meters.energia < 80 ? E.recuperoMedio : E.recuperoAlto) + (s.meters.energia < 40 ? E.extraSotto40 : 0);
  if (round === AGENDA.pausaInvernale) {
    recupero += E.pausa;
    note(s, { k: 'nota', x: 'Pausa natalizia: tre settimane di canederli, divano e sessione invernale.' });
  }
  s.meters.energia = clamp(s.meters.energia + recupero, 0, 100);
  s.meters.studio = clamp(s.meters.studio + RULES.studioRoutine, 0, 100);
  s.meters.morale = clamp(Math.round(s.meters.morale + (RULES.morale.centro - s.meters.morale) * RULES.morale.ritorno), 0, 100);
  // Il Mepo dimentica in fretta, nel bene e nel male.
  s.meters.fiducia = clamp(Math.round(s.meters.fiducia + (RULES.fiduciaCentro - s.meters.fiducia) * RULES.fiduciaRitorno), 0, 100);
  s.forma *= 0.6;
  if (posto === 'tribuna') { s.tribuneDiFila++; s.forma = clamp(s.forma + 0.03 * s.tribuneDiFila, -0.1, 0.1); } else s.tribuneDiFila = 0;
  // Verdetti: solo quando l'aritmetica li garantisce.
  const ids = s.teams.map(t => t.id);
  const v = verdict(s.matches, ids, CUS);
  if (round < 22) {
    if (v.campione && !has(s, 'v_campione')) { setFlag(s, 'v_campione'); note(s, { k: 'verdetto', x: 'Aritmetica: il CUS è campione del girone. Sanbàpolis non ci crede, tu nemmeno.' }); }
    else if (v.salvo && !has(s, 'v_salvo')) { setFlag(s, 'v_salvo'); note(s, { k: 'verdetto', x: 'Aritmetica: il CUS è salvo. Nessuno potrà più togliervelo.' }); }
    if (v.retrocesso && !has(s, 'v_retro')) { setFlag(s, 'v_retro'); note(s, { k: 'verdetto', x: 'Aritmetica: il CUS non può più evitare l\'ultimo posto. Restano le coppe, e l\'orgoglio.' }); }
    else if (v.nonSalvoDiretto && !v.retrocesso && !has(s, 'v_spareggio')) { setFlag(s, 'v_spareggio'); note(s, { k: 'verdetto', x: 'Aritmetica: il nono posto non è più raggiungibile. Resta lo spareggio da conquistare.' }); }
  }
  const block = blockOf(s.mode, round);
  s.round = round + 1;
  s.step = 0;
  if (block.to === round) s.pending = { kind: 'resoconto', id: `resoconto:${round}`, round, from: block.from, to: block.to };
}

// ───────────────────────── spareggio ─────────────────────────

function shootout(next: () => number): [number, number] {
  let a = 0;
  let b = 0;
  for (let i = 0; i < 5; i++) { if (next() < 0.72) a++; if (next() < 0.72) b++; }
  let guard = 0;
  while (a === b && guard++ < 30) { if (next() < 0.72) a++; if (next() < 0.72) b++; }
  if (a === b) a++;
  return [a, b];
}

function runPlayout(s: GameState): void {
  const ids = s.teams.map(t => t.id);
  const table = standings(s.matches, ids);
  const home = table[9].id;
  const away = table[10].id;
  s.playout = { home, away, hg: 0, ag: 0, vincente: '' };
  if (home !== CUS && away !== CUS) {
    const next = draw(s, 'partite', 'spareggio');
    const [lh, la] = lambdas(s, home, away);
    const p = s.playout;
    p.hg = poisson(next, lh);
    p.ag = poisson(next, la);
    if (p.hg === p.ag) p.rigori = shootout(next);
    p.vincente = p.hg > p.ag || (p.rigori && p.rigori[0] > p.rigori[1]) ? home : away;
    note(s, { r: 23, k: 'verdetto', x: `Spareggio salvezza: ${teamName(s, home)}–${teamName(s, away)} ${p.hg}–${p.ag}${p.rigori ? ` (${p.rigori[0]}–${p.rigori[1]} ai rigori)` : ''}. Retrocede anche ${teamName(s, p.vincente === home ? away : home)}.` });
    s.round = 24;
    return;
  }
  const call = callUp(s, 'spareggio');
  note(s, { r: 23, k: 'conv', x: `Spareggio salvezza. ${call.testo}`, p: call.posto });
  const campo = call.posto === 'campo';
  const [noi, loro] = cusLambdas(s, { home, away }, campo);
  const goals = simGoals(draw(s, 'partite', 'spareggio'), noi, loro, 0, 40);
  if (campo) {
    const action = MATCH_ACTIONS.spareggio_finale;
    const [a, b] = scoreAt(goals, action.minuto);
    s.live = { matchId: 'SPAREGGIO', round: 23, posto: 'campo', goals: goals.filter(g => g.min < action.minuto), minuto: action.minuto, spareggio: true };
    s.pending = { kind: 'azione', id: 'R23:azione:spareggio_finale', actionId: action.id, round: 23, matchId: 'SPAREGGIO', minuto: action.minuto, noi: a, loro: b, comp: 'SPAREGGIO' };
    return;
  }
  finalizePlayout(s, goals, call.posto, {});
}

function finalizePlayout(s: GameState, goals: Goal[], posto: Posto, extra: { parata?: boolean; errore?: boolean }): void {
  const p = s.playout!;
  const noi = goals.filter(g => g.noi).length;
  const loro = goals.filter(g => !g.noi).length;
  const game: CusGame = { round: 23, matchId: 'SPAREGGIO', posto, goals, gol: 0, assist: 0, parate: extra.parata ? 1 : 0, errore: !!extra.errore, nota: '' };
  if (posto === 'campo') {
    const sig = sign(s, goals, 'SPAREGGIO');
    game.gol = sig.gol;
    game.assist = sig.assist;
  }
  p.hg = p.home === CUS ? noi : loro;
  p.ag = p.home === CUS ? loro : noi;
  if (noi === loro) {
    const r = shootout(draw(s, 'partite', 'spareggio:rigori'));
    // I rigori non entrano nei gol personali.
    p.rigori = p.home === CUS ? r : [r[1], r[0]];
    p.vincente = r[0] > r[1] ? CUS : (p.home === CUS ? p.away : p.home);
  } else p.vincente = noi > loro ? CUS : (p.home === CUS ? p.away : p.home);
  game.nota = contribution(game, s.profile.ruolo, loro);
  s.cusGames.push(game);
  const vinto = p.vincente === CUS;
  note(s, { r: 23, k: 'partita', m: 'SPAREGGIO', x: `Spareggio: ${teamName(s, p.home)}–${teamName(s, p.away)} ${p.hg}–${p.ag}${p.rigori ? ` (${p.rigori[0]}–${p.rigori[1]} ai rigori)` : ''} · ${game.nota}` });
  if (posto === 'campo' && (game.gol || game.assist || game.parate) && vinto) {
    setFlag(s, 'eroe_spareggio');
    s.memi.push({ r: 23, x: 'hai messo la firma sullo spareggio salvezza', peso: 10 });
  }
  s.round = 24;
  if (s.pending?.kind === 'azione') s.pending = null;
}

function finish(s: GameState): void {
  const ids = s.teams.map(t => t.id);
  const pos = standings(s.matches, ids).find(r => r.id === CUS)!.pos;
  const salvo = pos <= 9 || ((pos === 10 || pos === 11) && s.playout?.vincente === CUS);
  const testo = pos === 1 ? 'Il CUS Trento è campione del girone. Stagione simulata, festa vera.'
    : pos <= 9 ? `Il CUS chiude ${pos}° ed è salvo.`
    : pos === 12 ? 'Il CUS chiude ultimo: retrocessione.'
    : salvo ? `Il CUS chiude ${pos}° e si salva allo spareggio.` : `Il CUS chiude ${pos}° e perde lo spareggio: retrocessione.`;
  note(s, { r: 24, k: 'verdetto', x: testo });
  s.finita = true;
  s.pending = { kind: 'finale', id: 'finale' };
}

// ───────────────────────── CNU ─────────────────────────

function resolveCnu(s: GameState, fase: number): void {
  const fasi = ['Qualificazione', 'Semifinale', 'Finale'];
  const next = draw(s, 'partite', `cnu:${fase}`);
  const avv = CNU_AVVERSARI[fase][Math.floor(rngFor(s.seed, 'calendario', `cnu:${fase}`)() * CNU_AVVERSARI[fase].length)];
  const C = RULES.cnu;
  const ko = condizione(s) === 'ko';
  const pConv = clamp(C.base + C.fiducia * s.meters.fiducia + C.studio * s.meters.studio + s.cnu.bonus, 0.1, 0.95);
  let posto: CupGame['posto'] = 'assente';
  let conv = 'CNU: sei fuori uso, la selezione parte senza di te.';
  if (!ko) {
    if (next() < pConv) {
      s.cnu.convocazioni++;
      posto = next() < 0.8 ? 'campo' : 'panchina';
      conv = `CNU: convocato dalla selezione (${Math.round(pConv * 100)}%)${posto === 'campo' ? '' : ', ma resti in panchina'}.`;
    } else {
      posto = 'tribuna';
      conv = `CNU: il selezionatore ti lascia fuori (avevi il ${Math.round(pConv * 100)}%: contano fiducia e libretto).`;
    }
  }
  s.cnu.bonus = 0;
  note(s, { k: 'cnu', titolo: 'Convocazione CNU', x: conv, p: posto === 'campo' || posto === 'panchina' ? posto : 'tribuna' });
  const campo = posto === 'campo';
  const q = campo ? effQuality(s) : 0;
  const w = MATCH.peso[s.profile.ruolo];
  const goals = simGoals(next, C.noi * (1 + w.noi * q * 0.7), C.loro[fase] * (1 - w.loro * q * 0.7), 0, 40);
  const game: CupGame = { fase: fasi[fase], avversario: avv, noi: goals.filter(g => g.noi).length, loro: goals.filter(g => !g.noi).length, posto, gol: 0, assist: 0, parate: 0 };
  if (campo) {
    const sig = sign(s, goals, `cnu:${fase}`);
    game.gol = sig.gol;
    game.assist = sig.assist;
    if (s.profile.ruolo === 'portiere' && game.noi >= game.loro) game.parate = poisson(next, 1);
    s.cnu.presenze++;
    s.cnu.gol += sig.gol;
    s.cnu.assist += sig.assist;
    applyFx(s, { energia: -4 }, 1);
  }
  let vinta = game.noi > game.loro;
  if (game.noi === game.loro) {
    game.rigori = shootout(next);
    vinta = game.rigori[0] > game.rigori[1];
  }
  s.cnu.gare.push(game);
  const score = `${game.noi}–${game.loro}${game.rigori ? ` (${game.rigori[0]}–${game.rigori[1]} ai rigori)` : ''}`;
  let esito: string;
  if (!vinta) { s.cnu.eliminato = true; esito = fase === 2 ? 'argento, e un pullman molto silenzioso' : 'eliminati'; }
  else if (fase === 2) { s.cnu.vinto = true; esito = 'CAMPIONI NAZIONALI UNIVERSITARI'; }
  else esito = fase === 0 ? 'si va in semifinale' : 'è finale';
  const d = applyFx(s, { morale: vinta ? (fase === 2 ? 12 : 5) : -4 }, 1);
  note(s, { k: 'cnu', titolo: `CNU · ${fasi[fase]}`, x: `UniTrento–${avv} ${score}: ${esito}. Tu: ${contribution(game, s.profile.ruolo, game.loro)}.`, d });
  if (s.cnu.vinto && campo) s.memi.push({ r: s.round, x: 'hai vinto i CNU in campo', peso: 9 });
  else if (vinta && campo && game.gol) s.memi.push({ r: s.round, x: `hai segnato ai CNU contro ${avv}`, peso: 6 });
}

// ───────────────────────── Coppa Mepo ─────────────────────────

export function mepoRanking(s: GameState): string[] {
  const tie = rngFor(s.seed, 'eventi', 'mepo:monetina');
  const order = MEPO_SQUADRE.map(name => ({ name, pt: s.mepo.punti[name] ?? 0, t: tie() }));
  order.sort((a, b) => b.pt - a.pt || a.t - b.t);
  return order.map(o => o.name);
}

/** Una prova: girone all'italiana di partitelle. `deciso` = punti della partitella decisa dalla scena. */
function resolveProva(s: GameState, prova: number, deciso: number | null): void {
  const next = draw(s, 'partite', `mepo:${prova}`);
  const presente = condizione(s) !== 'ko';
  const mine = s.mepo.squadra;
  const pts: Record<string, number> = Object.fromEntries(MEPO_SQUADRE.map(n => [n, 0]));
  const rival = MEPO_SQUADRE.filter(n => n !== mine)[(prova - 1) % 3];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const a = MEPO_SQUADRE[i];
    const b = MEPO_SQUADRE[j];
    if (deciso !== null && ((a === mine && b === rival) || (b === mine && a === rival))) continue;
    const edge = (n: string) => (n === mine && presente ? 1.04 + 0.05 * quality(s.profile) : 1);
    const ga = poisson(next, 2.4 * edge(a));
    const gb = poisson(next, 2.4 * edge(b));
    if (ga > gb) pts[a] += 3; else if (gb > ga) pts[b] += 3; else { pts[a]++; pts[b]++; }
  }
  if (deciso !== null) {
    pts[mine] += deciso;
    if (deciso === 0) pts[rival] += 3;
    else if (deciso === 1) pts[rival] += 1;
  }
  let gol = 0;
  if (presente) {
    s.mepo.presenze++;
    gol = poisson(next, 0.5 + 0.2 * s.profile.skills.tiro);
    s.mepo.gol += gol;
  }
  for (const n of MEPO_SQUADRE) s.mepo.punti[n] += pts[n];
  const rank = mepoRanking(s);
  const pos = rank.indexOf(mine) + 1;
  const nota = presente ? `tu ${gol === 1 ? '1 gol' : `${gol} gol`}` : 'tu assente';
  s.mepo.prove.push({ prova, presente, punti: pts, nota });
  note(s, { k: 'mepo', titolo: `Coppa Mepo · prova ${prova}`, x: `${mine} +${pts[mine]}: ${pos}ª su 4 con ${s.mepo.punti[mine]} punti (${nota}).` });
}

function resolveMepoFinal(s: GameState, bonus: number, firma: boolean): void {
  const rank = mepoRanking(s);
  const [a, b] = rank;
  const mine = s.mepo.squadra;
  const inFinale = a === mine || b === mine;
  const presente = inFinale && condizione(s) !== 'ko';
  const next = draw(s, 'partite', 'mepo:finale');
  const rival = a === mine ? b : a;
  let noi = poisson(next, 3 + (presente ? 0.15 : 0)) + Math.max(0, bonus);
  let loro = poisson(next, 3) + Math.max(0, -bonus);
  if (!inFinale) {
    noi = poisson(next, 3);
    const vince = noi > loro ? a : noi < loro ? b : (next() < 0.5 ? a : b);
    s.mepo.finale = { avversaria: `${a} – ${b}`, noi, loro, vinta: false, presente: false };
    note(s, { k: 'mepo', titolo: 'Coppa Mepo · finale', x: `${mine} chiude ${rank.indexOf(mine) + 1}ª: niente finale. La coppa va a ${vince}, con solennità eccessiva.` });
    return;
  }
  let spareggio: string | undefined;
  let vinta = noi > loro;
  if (noi === loro) {
    const i = Math.floor(next() * MEPO_SPAREGGI.length);
    vinta = next() < (presente ? 0.58 : 0.45);
    spareggio = `${MEPO_SPAREGGI[i]} ${vinta ? 'Vince la tua squadra.' : 'Vincono gli altri.'}`;
  }
  s.mepo.finale = { avversaria: rival, noi, loro, spareggio, vinta, presente };
  s.mepo.vinta = vinta;
  s.mepo.decisivo = vinta && presente && firma;
  const d = applyFx(s, { morale: vinta ? 10 : -3, fiducia: vinta && presente ? 3 : 0 }, 1);
  note(s, {
    k: 'mepo', titolo: 'Coppa Mepo · finale',
    x: `Finale: ${mine}–${rival} ${noi}–${loro}.${spareggio ? ` Parità: ${spareggio}` : ''} ${vinta ? 'LA COPPA MEPO È VOSTRA: il Mepo la consegna a due mani, come una reliquia.' : 'La coppa va agli altri. Il Mepo: «Chi perde ritira i coni».'}${presente ? '' : ' Tu guardi da bordo campo.'}`,
    d,
  });
  if (vinta) s.memi.push({ r: s.round, x: s.mepo.decisivo ? 'hai deciso la finale di Coppa Mepo' : 'avete alzato la Coppa Mepo', peso: s.mepo.decisivo ? 10 : 7 });
}

export { CUS };
