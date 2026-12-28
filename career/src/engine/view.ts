// Modello di schermata: testo puro derivato dallo stato. L'interfaccia lo
// disegna, i test e le misure lo leggono senza browser (parole e tocchi).
import type { ChatMsg, CusGame, DiaryEntry, GameState, Meters, Role } from './types.ts';
import { TU, compagno, nomeBreve } from './squadra.ts';
import { verdict } from './league.ts';
import { cusMatch, teamName, CUS } from './season.ts';
import { blockOf } from './plan.ts';
import { EVENTS } from '../content/events.ts';
import { MATCH_ACTIONS } from '../content/actions.ts';
import { fill } from '../content/texts.ts';

export type CompCode = 'B' | 'CNU' | 'MEPO' | 'U23' | 'UNI' | 'SPAREGGIO';
export const COMP_LABEL: Record<CompCode, string> = { B: 'Serie B', CNU: 'CNU', MEPO: 'Coppa Mepo', U23: 'Under 23', UNI: 'Università', SPAREGGIO: 'Spareggio salvezza' };

export interface Screen {
  kind: 'scena' | 'azione' | 'resoconto' | 'finale';
  id: string;
  comp: CompCode;
  giornata: string;
  sub: string;
  feed: DiaryEntry[];
  titolo: string;
  testo: string;
  scelte: Array<{ label: string; rischio: string }>;
  score?: { home: string; away: string; hg: number; ag: number; minuto: string };
  /** Righe di chiusura del resoconto: posizione e prossimo rischio. */
  righe: string[];
  primary?: string;
  meters: Meters;
  eventId?: string;
  actionId?: string;
  chat?: ChatMsg[];
  feedPost?: string;
  /** Schema da disegnare sulla miniatura tattica e chi è in campo nella sequenza. */
  schema?: string;
  inCampo?: string[];
  /** Nome breve del compagno citato nella scena o nell'azione. */
  compagno?: string;
}

const ACTION_TITLES = new Set(Object.values(MATCH_ACTIONS).map(a => a.titolo));

const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
export function dataBreve(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MESI[m - 1]}`;
}

export function roundLabel(s: GameState, round: number, dates: Record<number, string>): string {
  const m = cusMatch(s, round);
  return `${dates[round] ? dataBreve(dates[round]) + ' · ' : ''}${teamName(s, m.home)} – ${teamName(s, m.away)}`;
}

/**
 * Cosa mostrare di ciò che è successo dall'ultimo tocco. La convocazione si
 * legge già nella riga della gara: resta solo quando spiega perché sei fuori.
 * In Veloce le gare di un blocco diventano una riga sola (il dettaglio è nel diario).
 */
function feedOf(s: GameState): DiaryEntry[] {
  const raw = s.diario.slice(s.feedFrom);
  // Idem per la selezione universitaria: se giochi, lo dice il risultato.
  const list = raw.filter(e => (e.k !== 'conv' || e.p === 'tribuna' || e.p === 'u23') && !(e.k === 'cnu' && e.p === 'campo'));
  if (s.mode !== 'veloce') return list;
  // Veloce: il resoconto riassume le gare del blocco in una riga; fra una
  // scelta e l'altra resta visibile solo la gara in cui hai appena deciso.
  const lastConv = [...list].reverse().find(e => e.k === 'conv');
  const afterAction = new Set(raw.filter((e, i) => e.k === 'partita' && i > 0 && raw[i - 1].k === 'esito' && ACTION_TITLES.has(raw[i - 1].titolo ?? '')));
  const short = list.filter(e => (e.k !== 'conv' || e === lastConv)
    && e.k !== 'nota'
    && !(e.k === 'mepo' && /prova [23]$/.test(e.titolo ?? ''))
    && (e.k !== 'partita' || e.m === 'SPAREGGIO' || afterAction.has(e)));
  const p = s.pending;
  if (p?.kind !== 'resoconto') return short;
  let v = 0, n = 0, l = 0, pres = 0, gol = 0, assist = 0;
  const games = s.cusGames.filter(g => g.round >= p.from && g.round <= p.to);
  for (const g of games) {
    const noi = g.goals.filter(x => x.noi).length;
    const loro = g.goals.length - noi;
    if (noi > loro) v++; else if (noi === loro) n++; else l++;
    if (g.posto === 'campo') pres++;
    gol += g.gol; assist += g.assist;
  }
  const tu = [`${pres} ${pres === 1 ? 'presenza' : 'presenze'}`];
  if (gol) tu.push(`${gol} gol`);
  if (assist) tu.push(`${assist} assist`);
  const merged: DiaryEntry = { r: p.to, k: 'partita', x: `${v} V, ${n} N, ${l} P · tu: ${tu.join(', ')}` };
  return [merged, ...short.filter(e => e.k !== 'partita')];
}

export function positionLine(s: GameState): string {
  const ids = s.teams.map(t => t.id);
  const v = verdict(s.matches, ids, CUS);
  const ord = `${v.pos}°`;
  let tail: string;
  if (v.rimaste === 0) tail = 'campionato finito';
  else if (v.campione) tail = 'campione, aritmeticamente';
  else if (v.salvo) tail = 'salvezza aritmetica';
  else if (v.retrocesso) tail = 'ultimo posto aritmetico';
  else if (v.pos <= 9) tail = `+${v.margine} sullo spareggio`;
  else tail = v.margine === 0 ? 'pari punti col 9°' : `${v.margine} dal 9°`;
  return `CUS ${ord}, ${v.punti} ${v.punti === 1 ? 'punto' : 'punti'} · ${tail}`;
}

function riskLine(s: GameState, nextRound: number): string {
  if (nextRound > 22) return '';
  const warn: string[] = [];
  if (s.indisponibile) warn.push(`sei fermo ancora ${s.indisponibile.gare === 1 ? 'una gara' : `${s.indisponibile.gare} gare`}`);
  else if (s.u23) warn.push('sei con l’Under 23');
  else if (s.meters.energia < 35) warn.push(`energia a ${s.meters.energia}: rischio infortunio`);
  else if (s.meters.fiducia < 35) warn.push(`fiducia a ${s.meters.fiducia}: rischio tribuna`);
  if (s.esami.appelli.includes(nextRound)) warn.push(`c’è l’appello (studio ${s.meters.studio})`);
  // L'avversaria è già nel pulsante: la riga resta solo se c'è un allarme.
  return warn.length ? `Occhio: ${warn.join(', ')}.` : '';
}

export function screen(s: GameState, dates: Record<number, string> = {}): Screen {
  const p = s.pending!;
  const feed = feedOf(s);
  const base = { id: p.id, feed, meters: { ...s.meters }, righe: [] as string[], scelte: [] as Screen['scelte'] };
  if (p.kind === 'scena') {
    const card = EVENTS[p.eventId];
    const gk = s.profile.ruolo === 'portiere';
    const values = { nome: s.profile.nome, cognome: s.profile.cognome, maglia: s.profile.maglia, corso: s.profile.corso, avversario: teamName(s, cusMatch(s, p.round).home === CUS ? cusMatch(s, p.round).away : cusMatch(s, p.round).home), esame: s.esami.materie.find(m => !s.esami.superati.includes(m)) ?? s.esami.materie[3], squadra: s.mepo.squadra, compagno: nomeBreve(s, compagno(s, card.compagno ?? 'palo')?.chiave ?? '') };
    return {
      ...base, kind: 'scena', comp: p.comp,
      giornata: `Giornata ${p.round}/22`, sub: roundLabel(s, p.round, dates),
      titolo: card.titolo, testo: fill(gk && card.testoPortiere ? card.testoPortiere : card.testo, values),
      ...(card.chat ? { chat: card.chat } : {}), ...(card.feed ? { feedPost: card.feed } : {}), eventId: card.id, compagno: values.compagno,
      scelte: card.scelte!.map(c => ({ label: fill(gk && c.labelPortiere ? c.labelPortiere : c.label, values), rischio: c.rischio })),
    };
  }
  if (p.kind === 'azione') {
    const a = MATCH_ACTIONS[p.actionId];
    const gk = s.profile.ruolo === 'portiere';
    const spareggio = p.comp === 'SPAREGGIO';
    const m = spareggio ? s.playout! : cusMatch(s, p.round);
    const home = m.home === CUS;
    const chi = p.compagno ? nomeBreve(s, p.compagno) : nomeBreve(s, compagno(s, a.compagno ?? 'palo')?.chiave ?? '');
    const vals = { noi: p.noi, loro: p.loro, compagno: chi };
    // Se il compagno dell'arco manca, lo si dice: al suo posto gioca un altro convocato o una riserva di fantasia.
    const titolare = a.compagno ? compagno(s, a.compagno) : undefined;
    const sostituto = p.sostituto && titolare ? `${nomeBreve(s, titolare.chiave)} non è della gara: al suo posto ${chi}${p.compagno?.startsWith('fantasia:') ? ' (riserva di fantasia)' : ''}.` : '';
    const min = Math.floor(p.minuto);
    const sec = Math.round((p.minuto - min) * 60);
    return {
      ...base, kind: 'azione', comp: p.comp,
      giornata: spareggio ? 'Spareggio' : `Giornata ${p.round}/22`, sub: spareggio ? 'Gara secca fra 10ª e 11ª' : roundLabel(s, p.round, dates),
      titolo: a.titolo, testo: fill(gk && a.testoPortiere ? a.testoPortiere : a.testo, vals),
      scelte: a.scelte.map(c => ({ label: fill(c.label, vals), rischio: c.rischio })),
      righe: sostituto ? [sostituto] : [],
      actionId: a.id, compagno: chi, ...(a.schema ? { schema: a.schema } : {}), ...(p.inCampo ? { inCampo: p.inCampo.map(k => (k === TU ? s.profile.cognome : nomeBreve(s, k))) } : {}),
      score: { home: teamName(s, m.home), away: teamName(s, m.away), hg: home ? p.noi : p.loro, ag: home ? p.loro : p.noi, minuto: `${min}:${String(sec).padStart(2, '0')}` },
    };
  }
  if (p.kind === 'resoconto') {
    const block = blockOf(s.mode, p.to);
    const next = p.to + 1;
    const title = p.from === p.to ? `Giornata ${p.to}` : `Giornate ${p.from}–${p.to}`;
    return {
      ...base, kind: 'resoconto', comp: 'B',
      giornata: `${title} di 22`, sub: `Resoconto ${block.index + 1} di ${block.total}`,
      titolo: '', testo: '',
      // Sullo schermo la riga della classifica è «7°, 24 punti · …»: il nome della squadra è già nel tabellone.
      righe: [positionLine(s).replace(/^CUS /, ''), riskLine(s, next)].filter(Boolean),
      primary: next > 22 ? 'Avanti: il verdetto' : `Avanti: ${nextLabel(s, next)}`,
    };
  }
  return { ...base, kind: 'finale', comp: 'B', giornata: 'Fine stagione', sub: s.season, titolo: 'Fischio finale', testo: '', righe: [positionLine(s)] };
}

/** «Rischio» lo dice l'icona: sullo schermo resta solo che cosa si rischia. */
export function riskText(rischio: string): { icona: boolean; testo: string } {
  const m = /^rischio:?\s+(.+)$/i.exec(rischio.trim());
  return m ? { icona: true, testo: m[1] } : { icona: false, testo: rischio.trim() };
}

function nextLabel(s: GameState, round: number): string {
  const m = cusMatch(s, round);
  const home = m.home === CUS;
  const opp = home ? m.away : m.home;
  // In Veloce e Media basta il nome: il fattore campo si legge nella schermata dopo.
  return s.mode !== 'intensa' ? teamName(s, opp) : `${teamName(s, opp)} (${home ? 'in casa' : 'fuori'})`;
}

/**
 * Voto in pagella di una gara: si ricava soltanto dai fatti già registrati
 * (risultato, gol, assist, parate, errore). Nessun sorteggio, nessun dato nuovo
 * nello stato: chi non è entrato in campo non ha voto.
 */
export function voto(g: CusGame, ruolo: Role): number | null {
  if (g.posto !== 'campo') return null;
  const noi = g.goals.filter(x => x.noi).length;
  const loro = g.goals.length - noi;
  let v = 6 + (noi > loro ? 0.5 : noi < loro ? -0.5 : 0) + g.gol + g.assist * 0.5 + Math.min(g.parate * 0.25, 1.5) - (g.errore ? 1 : 0);
  if (ruolo === 'portiere') v += loro === 0 ? 1 : loro >= 5 ? -0.5 : 0;
  return Math.max(4, Math.min(10, Math.round(v * 2) / 2));
}

/** «7,5», «6»: il voto come si scrive in pagella. */
export function votoTesto(v: number): string {
  return String(v).replace('.', ',');
}

/** Quanta stagione è alle spalle: gare del CUS giocate su 22. */
export function avanzamento(s: GameState): number {
  const giocate = s.matches.filter(m => (m.home === CUS || m.away === CUS) && m.hg !== null).length;
  return Math.max(0, Math.min(100, Math.round((giocate / 22) * 100)));
}

export function countWords(text: string): number {
  return (text.match(/[\p{L}\p{N}]+(?:[’'][\p{L}]+)?/gu) ?? []).length;
}

/** Parole sul percorso di lettura principale di una schermata. */
export function screenWords(sc: Screen): number {
  let total = countWords(sc.titolo) + countWords(sc.testo);
  for (const m of sc.chat ?? []) total += countWords(m.x);
  if (sc.feedPost) total += countWords(sc.feedPost);
  // Le variazioni degli indicatori contano una «parola» ciascuna; le etichette
  // di categoria («Partita», «Appello») si riconoscono a colpo d'occhio e restano fuori.
  for (const f of sc.feed) total += countWords(f.x) + (f.d ? Object.keys(f.d).length : 0);
  for (const c of sc.scelte) total += countWords(c.label) + countWords(riskText(c.rischio).testo);
  for (const r of sc.righe) total += countWords(r);
  if (sc.primary) total += countWords(sc.primary);
  return total;
}
