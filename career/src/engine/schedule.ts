// Calendario completo dal metodo circolare: il CUS è il perno fisso, le
// avversarie sono disposte sul cerchio nell'ordine dell'andata reale, così le
// 22 gare del CUS coincidono con la fotografia. Le altre 110 sono di fantasia.
import type { MatchRec, Snapshot } from './types.ts';
import { rngFor } from './rng.ts';

export function buildSchedule(snapshot: Snapshot, seed: string): MatchRec[] {
  const cus = snapshot.cus;
  const first = snapshot.rounds.slice(0, 11);
  if (snapshot.teams.length !== 12 || snapshot.rounds.length !== 22) throw new Error('La fotografia deve avere 12 squadre e 22 giornate');
  const circle = first.map(r => (r.home === cus ? r.away : r.home));
  if (new Set(circle).size !== 11) throw new Error("L'andata del CUS non copre 11 avversarie");
  const next = rngFor(seed, 'calendario', 'campi');
  const matches: MatchRec[] = [];
  const andata: Array<Array<[string, string]>> = [];
  for (let k = 0; k < 11; k++) {
    const snap = first[k];
    const pairs: Array<[string, string]> = [[snap.home, snap.away]];
    for (let i = 1; i <= 5; i++) {
      const a = circle[(k + i) % 11];
      const b = circle[(k - i + 11) % 11];
      pairs.push(next() < 0.5 ? [a, b] : [b, a]);
    }
    andata.push(pairs);
  }
  for (let k = 0; k < 22; k++) {
    const pairs = k < 11 ? andata[k] : andata[k - 11].map(([h, a]) => [a, h] as [string, string]);
    const snap = snapshot.rounds[k];
    if (pairs[0][0] !== snap.home || pairs[0][1] !== snap.away) {
      throw new Error(`Giornata ${k + 1}: il calendario generato non coincide con la fotografia (${snap.home} – ${snap.away})`);
    }
    pairs.forEach(([home, away], i) => {
      matches.push({ id: `G${k + 1}-${i}`, round: k + 1, home, away, hg: null, ag: null });
    });
  }
  return matches;
}

/** Controlli strutturali: restituisce l'elenco dei problemi (vuoto = valido). */
export function validateSchedule(matches: MatchRec[], teamIds: string[]): string[] {
  const problems: string[] = [];
  if (matches.length !== 132) problems.push(`gare totali ${matches.length}, attese 132`);
  const legs = new Map<string, number>();
  for (let round = 1; round <= 22; round++) {
    const list = matches.filter(m => m.round === round);
    if (list.length !== 6) problems.push(`giornata ${round}: ${list.length} gare`);
    const seen = new Set<string>();
    for (const m of list) {
      for (const team of [m.home, m.away]) {
        if (seen.has(team)) problems.push(`giornata ${round}: ${team} gioca due volte`);
        seen.add(team);
      }
      legs.set(`${m.home}>${m.away}`, (legs.get(`${m.home}>${m.away}`) || 0) + 1);
    }
    for (const team of teamIds) if (!seen.has(team)) problems.push(`giornata ${round}: ${team} riposa`);
  }
  for (const a of teamIds) for (const b of teamIds) {
    if (a !== b && legs.get(`${a}>${b}`) !== 1) problems.push(`${a} in casa con ${b}: ${legs.get(`${a}>${b}`) || 0} volte`);
  }
  return problems;
}
