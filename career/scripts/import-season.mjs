#!/usr/bin/env node
// Importa la fotografia del calendario 2026/27 per CUS Career.
//
// Legge gli stessi dati che pubblica la build del sito (content/data.json con
// sopra i file CMS dichiarati in js/site-core.js) e scrive
// career/src/data/season-2026-27.json. Dalla stagione reale passano soltanto
// identificativi, nomi dei club, date e fattore campo: punteggi, stati,
// tabellini, formazioni, classifiche e punti restano fuori.
//
//   node career/scripts/import-season.mjs            riscrive la fotografia
//   node career/scripts/import-season.mjs --check    confronta senza scrivere
//
// Un alias sconosciuto o un conflitto fermano il comando con un messaggio
// preciso; la fotografia precedente resta al suo posto.
import { readFileSync, writeFileSync, renameSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const OUT = join(ROOT, 'career', 'src', 'data', 'season-2026-27.json');
const SEASON = '2026/27';
const CUS = 'cus';

// Tabella esplicita degli alias: nome normalizzato -> identificativo stabile.
// «Trento» e «CUS Trento» sono due club diversi: il confronto è per uguaglianza.
export const TEAMS = [
  { id: 'cus', name: 'CUS Trento', short: 'CUS', aliases: ['CUS TRENTO'] },
  { id: 'villorba', name: 'Futsal Villorba', short: 'VIL', aliases: ['FUTSAL VILLORBA', 'VILLORBA'] },
  { id: 'manzano', name: 'Manzano BRN 1988', short: 'MAN', aliases: ['MANZANO BRN 1988', 'MANZANO BRN', 'MANZANO'] },
  { id: 'sestu', name: 'Atletico Sestu', short: 'SES', aliases: ['ATLETICO SESTU', 'SESTU'] },
  { id: 'belluno', name: 'Canottieri Belluno', short: 'BEL', aliases: ['CANOTTIERI BELLUNO'] },
  { id: 'merano', name: 'Real Bubi Merano', short: 'MER', aliases: ['REAL BUBI MERANO'] },
  { id: 'elmas', name: 'Elmas', short: 'ELM', aliases: ['ELMAS'] },
  { id: 'atesina', name: 'Futsal Atesina', short: 'ATE', aliases: ['FUTSAL ATESINA', 'ATESINA'] },
  { id: 'jesolo', name: 'Futsal Jesolo', short: 'JES', aliases: ['FUTSAL JESOLO', 'JESOLO'] },
  { id: 'conegliano', name: 'Futsal Conegliano Montello', short: 'CON', aliases: ['FUTSAL CONEGLIANO MONTELLO', 'FUTSAL CONEGLIANO', 'CONEGLIANOMONTELLO', 'CONEGLIANO MONTELLO'] },
  { id: 'eagles', name: 'Eagles Futsal', short: 'EAG', aliases: ['EAGLES FUTSAL', 'EAGLES'] },
  { id: 'trento', name: 'Trento', short: 'TRE', aliases: ['TRENTO'] },
];

export function normalizeName(value) {
  return String(value ?? '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
}

export function aliasTable(teams = TEAMS) {
  const table = new Map();
  for (const team of teams) {
    for (const alias of team.aliases) {
      const key = normalizeName(alias);
      if (table.has(key) && table.get(key) !== team.id) {
        throw new Error(`Conflitto negli alias: «${alias}» è assegnato sia a ${table.get(key)} sia a ${team.id}`);
      }
      table.set(key, team.id);
    }
  }
  return table;
}

export function resolveTeam(name, table, where) {
  const id = table.get(normalizeName(name));
  if (!id) throw new Error(`Alias sconosciuto: «${name}» (${where}). Aggiungilo alla tabella TEAMS in career/scripts/import-season.mjs`);
  return id;
}

/** Stessa fusione di scripts/site_data.py: base data.json, poi ogni file CMS. */
export function mergedSiteData(root = ROOT) {
  const core = readFileSync(join(root, 'js', 'site-core.js'), 'utf8');
  const match = core.match(/\/\*SITE-CONFIG-START\*\/([\s\S]*?)\/\*SITE-CONFIG-END\*\//);
  if (!match) throw new Error('Blocco SITE-CONFIG non trovato in js/site-core.js');
  const config = JSON.parse(match[1]);
  const data = JSON.parse(readFileSync(join(root, 'content', 'data.json'), 'utf8'));
  for (const rel of config.cmsFiles) {
    const file = join(root, rel);
    if (!existsSync(file)) continue;
    Object.assign(data, JSON.parse(readFileSync(file, 'utf8')));
  }
  return data;
}

export function buildSnapshot(data) {
  const table = aliasTable();
  const standings = Array.isArray(data.standings) ? data.standings : [];
  if (standings.length !== 12) throw new Error(`La classifica ha ${standings.length} squadre, ne servono 12`);
  const seen = new Map();
  for (const row of standings) {
    const id = resolveTeam(row.team, table, 'classifica');
    if (seen.has(id)) throw new Error(`Conflitto: «${row.team}» e «${seen.get(id)}» puntano entrambe a ${id}`);
    seen.set(id, row.team);
  }
  for (const team of TEAMS) {
    if (!seen.has(team.id)) throw new Error(`La squadra ${team.id} non compare in classifica`);
  }

  const league = (Array.isArray(data.fixtures) ? data.fixtures : [])
    .filter(f => f && String(f.competition || '').trim() === 'Campionato');
  if (league.length !== 22) throw new Error(`Trovate ${league.length} gare di Campionato del CUS, ne servono 22`);
  const sorted = [...league].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const rounds = sorted.map((f, i) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(f.date || ''))) throw new Error(`Data non valida nella gara ${f.id || i}: «${f.date}»`);
    const home = resolveTeam(f.home, table, `gara del ${f.date}`);
    const away = resolveTeam(f.away, table, `gara del ${f.date}`);
    if ((home === CUS) === (away === CUS)) throw new Error(`La gara del ${f.date} (${f.home} – ${f.away}) non ha il CUS da un solo lato`);
    return { round: i + 1, date: String(f.date), home, away, fixtureId: String(f.id || f.slug || `g${i + 1}`) };
  });
  for (let i = 1; i < rounds.length; i++) {
    if (rounds[i].date === rounds[i - 1].date) throw new Error(`Due gare nella stessa data ${rounds[i].date}`);
  }
  // Andata e ritorno: stesso ordine degli avversari, campi invertiti.
  for (let i = 0; i < 11; i++) {
    const a = rounds[i], r = rounds[i + 11];
    const oppA = a.home === CUS ? a.away : a.home;
    const oppR = r.home === CUS ? r.away : r.home;
    if (oppA !== oppR) throw new Error(`Il ritorno della giornata ${i + 12} è contro ${oppR}, l'andata della ${i + 1} contro ${oppA}`);
    if ((a.home === CUS) === (r.home === CUS)) throw new Error(`Giornate ${i + 1} e ${i + 12}: il CUS ha lo stesso fattore campo all'andata e al ritorno`);
  }
  const opponents = new Set(rounds.slice(0, 11).map(r => (r.home === CUS ? r.away : r.home)));
  if (opponents.size !== 11) throw new Error("Nell'andata il CUS non incontra 11 avversarie diverse");

  return {
    season: SEASON,
    note: 'Fotografia del calendario del CUS: solo identificativi, nomi, date e fattore campo. Tutto il resto del gioco è simulato.',
    cus: CUS,
    teams: TEAMS.map(({ id, name, short }) => ({ id, name, short })),
    rounds,
  };
}

function main() {
  const check = process.argv.includes('--check');
  const snapshot = buildSnapshot(mergedSiteData());
  const text = JSON.stringify(snapshot, null, 2) + '\n';
  const current = existsSync(OUT) ? readFileSync(OUT, 'utf8') : null;
  if (check) {
    if (current === text) { console.log(`Fotografia ${SEASON} allineata ai dati del sito (22 giornate, 12 squadre).`); return; }
    console.error(current === null ? 'Fotografia assente.' : `La fotografia ${SEASON} è diversa dai dati attuali del sito. Rilancia senza --check per aggiornarla (le carriere in corso tengono il loro calendario).`);
    process.exit(1);
  }
  const tmp = OUT + '.tmp';
  writeFileSync(tmp, text, 'utf8');
  JSON.parse(readFileSync(tmp, 'utf8'));
  renameSync(tmp, OUT);
  console.log(`${current === text ? 'Fotografia invariata' : 'Fotografia aggiornata'}: ${OUT}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { main(); } catch (error) {
    rmSync(OUT + '.tmp', { force: true });
    console.error(`Importazione interrotta: ${error.message}`);
    console.error('La fotografia esistente non è stata toccata.');
    process.exit(1);
  }
}
