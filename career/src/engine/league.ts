// Classifica ricalcolata ogni volta dal registro delle gare. Regole del gioco
// (semplificate rispetto alla Serie B vera): 3/1/0, poi differenza reti, gol
// fatti, identificativo. 1° campione, 2°–9° salvi, 10° e 11° spareggio secco,
// 12° retrocesso.
import type { MatchRec } from './types.ts';

export interface Row { id: string; g: number; v: number; n: number; p: number; gf: number; gs: number; dr: number; pt: number; pos: number }

export function standings(matches: MatchRec[], teamIds: string[]): Row[] {
  const rows = new Map<string, Row>(teamIds.map(id => [id, { id, g: 0, v: 0, n: 0, p: 0, gf: 0, gs: 0, dr: 0, pt: 0, pos: 0 }]));
  for (const m of matches) {
    if (m.hg === null || m.ag === null) continue;
    const h = rows.get(m.home)!;
    const a = rows.get(m.away)!;
    h.g++; a.g++;
    h.gf += m.hg; h.gs += m.ag; a.gf += m.ag; a.gs += m.hg;
    if (m.hg > m.ag) { h.v++; a.p++; h.pt += 3; }
    else if (m.hg < m.ag) { a.v++; h.p++; a.pt += 3; }
    else { h.n++; a.n++; h.pt++; a.pt++; }
  }
  const list = [...rows.values()];
  for (const r of list) r.dr = r.gf - r.gs;
  list.sort((x, y) => y.pt - x.pt || y.dr - x.dr || y.gf - x.gf || (x.id < y.id ? -1 : 1));
  list.forEach((r, i) => { r.pos = i + 1; });
  return list;
}

export interface Verdict {
  pos: number;
  punti: number;
  /** Punti di distanza dal 9° posto (negativo: sei sotto la linea). */
  margine: number;
  rimaste: number;
  salvo: boolean;
  retrocesso: boolean;
  campione: boolean;
  /** Non può più arrivare fra le prime nove: al massimo lo spareggio. */
  nonSalvoDiretto: boolean;
  /** Non può più arrivare ultimo. */
  nonUltimo: boolean;
}

/**
 * Verdetti solo quando l'aritmetica li garantisce: le condizioni sono
 * sufficienti e prudenti (a pari punti si assume sempre il caso peggiore).
 */
export function verdict(matches: MatchRec[], teamIds: string[], team: string): Verdict {
  const table = standings(matches, teamIds);
  const me = table.find(r => r.id === team)!;
  const left = (id: string) => matches.filter(m => m.hg === null && (m.home === id || m.away === id)).length;
  const max = (r: Row) => r.pt + 3 * left(r.id);
  const myMax = max(me);
  const others = table.filter(r => r.id !== team);
  const canReachMe = others.filter(r => max(r) >= me.pt).length;
  const surelyAbove = others.filter(r => r.pt > myMax).length;
  const surelyBelow = others.filter(r => max(r) < me.pt).length;
  const ninth = table[8];
  const tenth = table[9];
  const done = left(team) === 0 && others.every(r => left(r.id) === 0);
  return {
    pos: me.pos,
    punti: me.pt,
    margine: me.pos <= 9 ? me.pt - tenth.pt : me.pt - ninth.pt,
    rimaste: left(team),
    salvo: done ? me.pos <= 9 : canReachMe <= 8,
    retrocesso: done ? me.pos === 12 : surelyAbove === 11,
    campione: done ? me.pos === 1 : canReachMe === 0,
    nonSalvoDiretto: done ? me.pos > 9 : surelyAbove >= 9,
    nonUltimo: done ? me.pos < 12 : surelyBelow >= 1,
  };
}
