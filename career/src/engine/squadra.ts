// Compagni ricorrenti, intesa e distinta simulata. Tutto appartiene alla
// simulazione: i nomi arrivano dalla fotografia della rosa, le funzioni
// narrative, le distinte e le azioni sono di fantasia.
import type { Compagno, Funzione, GameState, Mode, Profile, Role, RosterPlayer, RosterSnapshot } from './types.ts';
import { clamp, pickWeighted, rngFor } from './rng.ts';

export const TU = 'tu';
export const INTESA = { inizio: 50, riuscita: 6, sostegno: 3, egoismo: -3, bonusMax: 0.05, perPunto: 0.002, schema: 0.05 };

/** Riserve inventate: nessun cognome coincide con un tesserato (lo verifica un test). */
export const RISERVE_FANTASIA = ['Bertagnolli', 'Fedrizzi', 'Zanoni', 'Pedrotti', 'Marchiori', 'Tomasi'];

/** Copia della rosa per la carriera: solo chi può comparire per nome. */
export function rosaPerCarriera(snapshot: RosterSnapshot): GameState['rosa'] {
  return {
    versione: snapshot.versione,
    giocatori: snapshot.giocatori.filter(p => p.permessi.nome).map(p => ({ chiave: p.chiave, nome: p.nome, breve: p.breve, gruppo: p.gruppo, numero: p.numero, ruolo: p.ruolo, ...(p.permessi.social ? {} : { social: false }) })),
  };
}

const movimento = (p: RosterPlayer) => p.ruolo !== 'portiere';

/** 2 compagni in Veloce, 3 nelle altre modalità: scelti dal seme, compatibili con gruppo e ruolo. */
export function scegliCompagni(rosa: RosterPlayer[], profile: Profile, mode: Mode, seed: string): Compagno[] {
  const next = rngFor(seed, 'calendario', 'compagni');
  const taken = new Set<string>();
  const out: Compagno[] = [];
  const pick = (funzione: Funzione, pool: RosterPlayer[]) => {
    const free = pool.filter(p => !taken.has(p.chiave));
    if (!free.length) return;
    const p = free[Math.floor(next() * free.length)];
    taken.add(p.chiave);
    out.push({ chiave: p.chiave, funzione, intesa: INTESA.inizio, assistA: 0, assistDa: 0, primoAssist: null, ricordi: [] });
  };
  const prima = rosa.filter(p => p.gruppo === 'prima');
  const gk = profile.ruolo === 'portiere';
  // Sul secondo palo: per il portiere è il centrale che chiama, per gli altri chi arriva da dietro.
  pick('palo', gk ? prima.filter(p => p.ruolo === 'centrale' || p.ruolo === 'universale') : prima.filter(p => movimento(p) && p.ruolo !== profile.ruolo));
  if (!out.length) pick('palo', prima.filter(movimento));
  pick('reparto', prima.filter(p => p.ruolo === profile.ruolo || (!gk && p.ruolo === 'universale')));
  if (out.length < 2) pick('reparto', prima.filter(movimento));
  if (mode !== 'veloce') pick('giovane', rosa.filter(p => p.gruppo === 'u23' && movimento(p)));
  return out;
}

export function giocatore(s: GameState, chiave: string): RosterPlayer | undefined {
  return s.rosa.giocatori.find(p => p.chiave === chiave);
}

export function compagno(s: GameState, funzione: Funzione): Compagno | undefined {
  return s.compagni.find(c => c.funzione === funzione) ?? s.compagni[0];
}

export function nomeBreve(s: GameState, chiave: string): string {
  if (chiave.startsWith('fantasia:')) return chiave.slice(9);
  return giocatore(s, chiave)?.breve ?? 'un compagno';
}

/** Bonus dell'intesa su una singola azione condivisa: al massimo 5 punti percentuali. */
export function bonusIntesa(c: Compagno | undefined): number {
  if (!c) return 0;
  return clamp((c.intesa - INTESA.inizio) * INTESA.perPunto, -INTESA.bonusMax, INTESA.bonusMax);
}

export function cambiaIntesa(s: GameState, chiave: string, delta: number): { chiave: string; delta: number; valore: number } | undefined {
  const c = s.compagni.find(x => x.chiave === chiave);
  if (!c || !delta) return undefined;
  const before = c.intesa;
  c.intesa = clamp(before + delta, 0, 100);
  return c.intesa === before ? undefined : { chiave, delta: c.intesa - before, valore: c.intesa };
}

export interface Distinta { convocati: string[]; quintetto: string[]; assenti: string[] }

/**
 * Distinta simulata di una gara: 2 portieri e 10 di movimento, quintetto con
 * un portiere e quattro giocatori, nessun doppione. Il protagonista entra come
 * «tu» al posto dell'ultimo del suo reparto. Se la rosa non basta si aggiunge
 * una riserva di fantasia, dichiarata dal prefisso della chiave.
 */
export function distinta(s: GameState, matchId: string, posto: 'campo' | 'panchina' | 'altro'): Distinta {
  const next = rngFor(s.seed, 'partite', `distinta:${matchId}`);
  const prima = s.rosa.giocatori.filter(p => p.gruppo === 'prima');
  const assenti: string[] = [];
  const shuffled = [...prima].map(p => ({ p, k: next() })).sort((a, b) => a.k - b.k).map(x => x.p);
  const disponibili = shuffled.filter(p => { const out = next() < 0.09; if (out) assenti.push(p.chiave); return !out; });
  const dentro = posto !== 'altro';
  const gk = s.profile.ruolo === 'portiere';
  let portieri = disponibili.filter(p => p.ruolo === 'portiere').slice(0, dentro && gk ? 1 : 2).map(p => p.chiave);
  let altri = disponibili.filter(movimento).slice(0, dentro && !gk ? 9 : 10).map(p => p.chiave);
  if (dentro) (gk ? portieri : altri).push(TU);
  let riserva = 0;
  while (portieri.length < 2) portieri.push(`fantasia:${RISERVE_FANTASIA[riserva++ % RISERVE_FANTASIA.length]}`);
  while (altri.length < 8) altri.push(`fantasia:${RISERVE_FANTASIA[riserva++ % RISERVE_FANTASIA.length]}`);
  // Quintetto: chi è in campo parte titolare una volta su due, poi cambi volanti.
  const titolare = posto === 'campo' && next() < 0.5;
  const porta = gk && titolare ? TU : portieri.find(k => k !== TU)!;
  const fuori = altri.filter(k => k !== TU);
  const quattro = (!gk && titolare ? [TU, ...fuori.slice(0, 3)] : fuori.slice(0, 4));
  return { convocati: [...portieri, ...altri], quintetto: [porta, ...quattro], assenti };
}

/**
 * Chi è in campo nella sequenza dell'azione: il protagonista c'è sempre, il
 * compagno richiesto solo se convocato; altrimenti lo sostituisce un altro
 * convocato del reparto (o una riserva di fantasia).
 */
export function sequenza(s: GameState, d: Distinta, funzione: Funzione | undefined): { inCampo: string[]; compagno?: string; sostituto: boolean } {
  const gk = s.profile.ruolo === 'portiere';
  const porta = gk ? TU : d.convocati.find(k => k !== TU && (k.startsWith('fantasia:') ? d.convocati.indexOf(k) < 2 : giocatore(s, k)?.ruolo === 'portiere'))!;
  const fuori = d.convocati.filter(k => k !== TU && k !== porta && (k.startsWith('fantasia:') ? d.convocati.indexOf(k) >= 2 : giocatore(s, k)?.ruolo !== 'portiere'));
  let scelto: string | undefined;
  let sostituto = false;
  if (funzione) {
    const c = compagno(s, funzione);
    if (c && fuori.includes(c.chiave)) scelto = c.chiave;
    else { scelto = fuori.find(k => !s.compagni.some(x => x.chiave === k)) ?? fuori[0]; sostituto = true; }
  }
  const resto = fuori.filter(k => k !== scelto);
  const quattro = gk ? [scelto, ...resto].filter(Boolean).slice(0, 4) as string[] : [TU, scelto, ...resto].filter(Boolean).slice(0, 4) as string[];
  return { inCampo: [porta, ...quattro], compagno: scelto, sostituto };
}

/** Con chi nasce un gol o un assist del protagonista: mai con sé stessi, solo fra i convocati di movimento. */
export function partner(s: GameState, convocati: string[], next: () => number, tipo: 'gol' | 'assist', ruolo: Role): string | undefined {
  // Un gol può anche nascere da solo; un assist ha sempre un marcatore.
  if (tipo === 'gol' && next() < 0.35) return undefined;
  const pool = convocati.filter(k => k !== TU && !k.startsWith('fantasia:') && giocatore(s, k)?.ruolo !== 'portiere');
  if (!pool.length) return undefined;
  const weights = pool.map(k => {
    const c = s.compagni.find(x => x.chiave === k);
    const base = giocatore(s, k)?.ruolo === 'pivot' && tipo === 'assist' ? 1.4 : 1;
    return c ? base * (1.5 + c.intesa / 50) : base;
  });
  void ruolo;
  return pool[pickWeighted(next, weights)];
}

/**
 * Revoche arrivate dopo il salvataggio: chi nella fotografia attuale non può
 * più comparire per nome diventa «un compagno» in rosa, diario e ricordi.
 * Chi è semplicemente uscito dalla rosa resta com'era: la carriera conserva la sua.
 * I numeri di maglia cambiati dal club arrivano anche nelle carriere già iniziate,
 * tranne quando il numero nuovo è quello scelto dal protagonista.
 */
export function applicaRevoche(s: GameState, attuale: RosterSnapshot): GameState {
  const revocati = new Set([...attuale.giocatori.filter(p => !p.permessi.nome).map(p => p.chiave), ...attuale.diagnostica.disattivati]);
  const senzaSocial = new Set(attuale.giocatori.filter(p => !p.permessi.social).map(p => p.chiave));
  const colpiti = s.rosa.giocatori.filter(p => revocati.has(p.chiave) && p.breve !== 'un compagno');
  for (const p of s.rosa.giocatori) if (senzaSocial.has(p.chiave)) p.social = false;
  const numeri = new Map(attuale.giocatori.map(p => [p.chiave, p.numero]));
  for (const p of s.rosa.giocatori) {
    const n = numeri.get(p.chiave);
    if (n !== undefined && n !== p.numero && !(p.gruppo === 'prima' && n === s.profile.maglia)) p.numero = n;
  }
  if (!colpiti.length) return s;
  const pulisci = (x: string) => colpiti.reduce((out, p) => out.split(p.nome).join('un compagno').split(p.breve).join('un compagno'), x);
  for (const e of s.diario) e.x = pulisci(e.x);
  for (const g of s.cusGames) g.nota = pulisci(g.nota);
  for (const m of s.memi) m.x = pulisci(m.x);
  for (const c of s.compagni) for (const r of c.ricordi) r.x = pulisci(r.x);
  for (const p of colpiti) { p.nome = 'Un compagno'; p.breve = 'un compagno'; p.social = false; }
  return s;
}
