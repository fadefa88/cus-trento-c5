// Simulazione di massa di CUS Career, senza interfaccia.
//
//   node career/scripts/simulate.ts                 10.080 stagioni (predefinito)
//   node career/scripts/simulate.ts --n 720         campione ridotto
//   node career/scripts/simulate.ts --json out.json salva anche il rapporto
//
// Ogni stagione passa dallo stesso reduce() del gioco. I seed sono
// deterministici: stessi argomenti, stessi numeri.
import { writeFileSync } from 'node:fs';
import { playSeason, type Strategy } from '../src/engine/bot.ts';
import { PRESETS } from '../src/engine/params.ts';
import { standings, verdict } from '../src/engine/league.ts';
import { screen, screenWords } from '../src/engine/view.ts';
import { summary } from '../src/engine/summary.ts';
import { SNAPSHOT } from '../src/data/snapshot.ts';
import { EVENT_LIST, ROUTINE_ID } from '../src/content/events.ts';
import { MATCH_ACTION_LIST } from '../src/content/actions.ts';
import type { GameState, Mode, Profile, Role } from '../src/engine/types.ts';

const args = process.argv.slice(2);
const arg = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const N = Number(arg('--n') ?? 10080);
const jsonOut = arg('--json');

const MODES: Mode[] = ['veloce', 'media', 'intensa'];
const ROLES: Role[] = ['portiere', 'centrale', 'laterale', 'pivot'];
const STRATS: Strategy[] = ['casuale', 'equilibrata', 'spericolata'];

function profile(role: Role, i: number): Profile {
  return { nome: 'Test', cognome: 'Simulato', eta: i % 2 ? 27 : 20, maglia: 1 + (i % 99), corso: i % 3 ? 'Fisica' : 'Storia del cinema', ruolo: role, skills: { ...PRESETS[role] } };
}

interface Agg {
  n: number; gare: number; vinte: number; salvi: number; primi: number; ultimi: number; spareggi: number;
  conv: number; pres: number; gol: number; assist: number; esami: number; infortuni: number; u23: number;
  cnu: number; mepo: number; decMin: number; decMax: number; dec: number; ripetuti: number; routine: number;
  parole: number; tocchi: number; fiducia: number; energia: number; zeroPres: number; punti: number;
}
const empty = (): Agg => ({ n: 0, gare: 0, vinte: 0, salvi: 0, primi: 0, ultimi: 0, spareggi: 0, conv: 0, pres: 0, gol: 0, assist: 0, esami: 0, infortuni: 0, u23: 0, cnu: 0, mepo: 0, decMin: 999, decMax: 0, dec: 0, ripetuti: 0, routine: 0, parole: 0, tocchi: 0, fiducia: 0, energia: 0, zeroPres: 0, punti: 0 });

const byKey = new Map<string, Agg>();
const seen = new Set<string>();
const nick = new Map<string, number>();
const problems: string[] = [];
const get = (key: string) => { let a = byKey.get(key); if (!a) byKey.set(key, a = empty()); return a; };

function record(key: string, s: GameState, words: number, taps: number): void {
  const a = get(key);
  const ids = s.teams.map(t => t.id);
  const row = standings(s.matches, ids).find(r => r.id === 'cus')!;
  const sum = summary(s);
  a.n++; a.gare += 22; a.vinte += row.v; a.punti += row.pt;
  a.salvi += sum.salvo ? 1 : 0; a.primi += row.pos === 1 ? 1 : 0; a.ultimi += row.pos === 12 ? 1 : 0;
  a.spareggi += row.pos === 10 || row.pos === 11 ? 1 : 0;
  a.conv += s.stats.convocazioni; a.pres += s.stats.presenze; a.gol += s.stats.gol; a.assist += s.stats.assist;
  a.esami += s.esami.superati.length; a.infortuni += s.stats.infortuni; a.u23 += s.stats.u23Passaggi;
  a.cnu += s.cnu.vinto ? 1 : 0; a.mepo += s.mepo.vinta ? 1 : 0;
  a.dec += s.decisioni; a.decMin = Math.min(a.decMin, s.decisioni); a.decMax = Math.max(a.decMax, s.decisioni);
  a.ripetuti += Object.entries(s.usati).filter(([id, r]) => id !== ROUTINE_ID && r.length > 1).length;
  a.routine += s.usati[ROUTINE_ID]?.length ?? 0;
  a.parole += words; a.tocchi += taps; a.fiducia += s.meters.fiducia; a.energia += s.meters.energia;
  a.zeroPres += s.stats.presenze === 0 ? 1 : 0;
}

const t0 = Date.now();
let played = 0;
const pairs: Array<{ mode: Mode; role: Role; seed: string; pos: Record<string, number>; pres: Record<string, number>; esami: Record<string, number> }> = [];
for (let i = 0; played < N; i++) {
  const mode = MODES[i % 3];
  const role = ROLES[Math.floor(i / 3) % 4];
  const seed = `sim-${Math.floor(i / 12)}-${mode}-${role}`;
  const pair = { mode, role, seed, pos: {} as Record<string, number>, pres: {} as Record<string, number>, esami: {} as Record<string, number> };
  // Le tre strategie giocano la stessa stagione (stesso seed): confronto alla pari.
  for (const strat of STRATS) {
    if (played >= N) break;
    let words = 0;
    let taps = 0;
    try {
      const s = playSeason(profile(role, i), mode, seed, SNAPSHOT, strat, st => {
        if (st.pending && st.pending.kind !== 'finale') { words += screenWords(screen(st)); taps++; }
        if (st.pending?.kind === 'scena') seen.add(st.pending.eventId);
        if (st.pending?.kind === 'azione') seen.add(st.pending.actionId);
      });
      for (const id of Object.keys(s.usati)) seen.add(id);
      const sum = summary(s);
      nick.set(sum.nickname.id, (nick.get(sum.nickname.id) ?? 0) + 1);
      for (const key of [`${mode}|${strat}`, `ruolo:${role}|${strat}`, `tot|${strat}`, 'tot|tutte', `modo:${mode}`]) record(key, s, words, taps);
      // Verdetti aritmetici: mai smentiti dalla classifica finale.
      const v = verdict(s.matches, s.teams.map(t => t.id), 'cus');
      if (s.flags.includes('v_salvo') && v.pos > 9) problems.push(`${seed}/${strat}: salvezza aritmetica smentita`);
      if (s.flags.includes('v_retro') && v.pos !== 12) problems.push(`${seed}/${strat}: retrocessione aritmetica smentita`);
      pair.pos[strat] = v.pos; pair.pres[strat] = s.stats.presenze; pair.esami[strat] = s.esami.superati.length;
      played++;
    } catch (error) {
      problems.push(`${seed}/${strat}: ${(error as Error).message}`);
      played++;
    }
  }
  pairs.push(pair);
}

const pct = (x: number, n: number) => `${((100 * x) / Math.max(1, n)).toFixed(1)}%`;
const avg = (x: number, n: number) => (x / Math.max(1, n)).toFixed(1);
function row(label: string, a: Agg): string {
  return `${label.padEnd(26)} n=${String(a.n).padStart(5)}  vinte ${pct(a.vinte, a.gare).padStart(6)}  salvi ${pct(a.salvi, a.n).padStart(6)}  primi ${pct(a.primi, a.n).padStart(5)}  ultimi ${pct(a.ultimi, a.n).padStart(6)}  conv ${avg(a.conv, a.n).padStart(4)}  pres ${avg(a.pres, a.n).padStart(4)}  gol ${avg(a.gol, a.n).padStart(4)}  ass ${avg(a.assist, a.n).padStart(4)}  esami ${avg(a.esami, a.n)}  inf ${avg(a.infortuni, a.n)}  u23 ${avg(a.u23, a.n)}  CNU ${pct(a.cnu, a.n).padStart(5)}  Mepo ${pct(a.mepo, a.n).padStart(5)}  dec ${a.decMin}–${a.decMax} (${avg(a.dec, a.n)})  ripet ${avg(a.ripetuti, a.n)}  routine ${avg(a.routine, a.n)}  fid ${avg(a.fiducia, a.n)}  0pres ${pct(a.zeroPres, a.n)}`;
}

console.log(`CUS Career · ${played} stagioni simulate in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log('\nPer modalità e strategia');
for (const m of MODES) for (const st of STRATS) console.log(row(`${m} · ${st}`, get(`${m}|${st}`)));
console.log('\nPer ruolo e strategia');
for (const r of ROLES) for (const st of STRATS) console.log(row(`${r} · ${st}`, get(`ruolo:${r}|${st}`)));
console.log('\nTotali');
for (const st of STRATS) console.log(row(`tutte · ${st}`, get(`tot|${st}`)));
console.log(row('tutte le stagioni', get('tot|tutte')));

console.log('\nDurata stimata per modalità (180–220 parole/minuto, 3–6 secondi a decisione, 2 secondi a resoconto)');
for (const m of MODES) {
  const a = get(`modo:${m}`);
  const w = a.parole / a.n;
  const d = a.dec / a.n;
  const taps = a.tocchi / a.n;
  const lo = w / 220 + (d * 3 + (taps - d) * 2) / 60;
  const hi = w / 180 + (d * 6 + (taps - d) * 2) / 60;
  console.log(`${m.padEnd(8)} parole ${w.toFixed(0).padStart(5)}  tocchi ${taps.toFixed(1)}  decisioni ${d.toFixed(1)}  → ${lo.toFixed(1)}–${hi.toFixed(1)} minuti`);
}

const full = pairs.filter(p => STRATS.every(s => s in p.pos));
const better = (a: Strategy, b: Strategy, f: 'pos' | 'pres' | 'esami') => full.filter(p => (f === 'pos' ? p[f][a] < p[f][b] : p[f][a] > p[f][b])).length;
console.log(`\nStessa stagione, strategie diverse (${full.length} terne a parità di seed)`);
console.log(`posizione finale diversa fra equilibrata e spericolata: ${pct(full.filter(p => p.pos.equilibrata !== p.pos.spericolata).length, full.length)}`);
console.log(`equilibrata meglio piazzata della spericolata: ${pct(better('equilibrata', 'spericolata', 'pos'), full.length)} · peggio: ${pct(better('spericolata', 'equilibrata', 'pos'), full.length)}`);
console.log(`equilibrata con più presenze della casuale: ${pct(better('equilibrata', 'casuale', 'pres'), full.length)} · con più esami: ${pct(better('equilibrata', 'casuale', 'esami'), full.length)}`);

const catalog = [...EVENT_LIST.map(e => e.id), ...MATCH_ACTION_LIST.map(a => a.id)];
const missing = catalog.filter(id => !seen.has(id));
console.log(`\nCatalogo: ${EVENT_LIST.length} situazioni (${EVENT_LIST.filter(e => e.scelte).length} interattive) + ${MATCH_ACTION_LIST.length} azioni di partita`);
console.log(missing.length ? `MAI USCITE nel campione: ${missing.join(', ')}` : 'Tutte le situazioni e le azioni sono uscite almeno una volta.');
console.log('\nSoprannomi: ' + [...nick.entries()].sort((a, b) => b[1] - a[1]).map(([id, n]) => `${id} ${pct(n, played)}`).join(' · '));
console.log(problems.length ? `\nPROBLEMI (${problems.length}):\n${problems.slice(0, 20).join('\n')}` : '\nNessuna stagione bloccata, nessun verdetto aritmetico smentito.');

if (jsonOut) {
  writeFileSync(jsonOut, JSON.stringify({ stagioni: played, gruppi: Object.fromEntries(byKey), soprannomi: Object.fromEntries(nick), maiUscite: missing, problemi: problems }, null, 2));
  console.log(`\nRapporto salvato in ${jsonOut}`);
}
if (problems.length) process.exit(1);
