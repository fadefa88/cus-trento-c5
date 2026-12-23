#!/usr/bin/env node
// Fotografia della rosa per CUS Career (npm run career:sync).
//
// Legge in locale gli stessi dati che pubblica la build del sito (content/data.json
// con sopra i file CMS) e scrive career/src/data/rosa-<stagione>.json. Dalla rosa
// passano solo: chiave stabile, nome mostrato, nome breve, gruppo, numero, ruolo e
// il riferimento locale alla foto se utilizzabile. Date e luoghi di nascita, corsi
// di studio, risultati e statistiche restano fuori. La data di nascita viene letta
// soltanto per decidere se la foto è utilizzabile (maggiore età accertata) e non
// viene scritta da nessuna parte.
//
//   node career/scripts/sync-roster.mjs            riscrive la fotografia
//   node career/scripts/sync-roster.mjs --check    confronta senza scrivere
//
// Le scelte editoriali (nomi brevi, permessi, equivalenze, alias dei gruppi)
// stanno in career/src/data/rosa-editoriale.json.
import { readFileSync, writeFileSync, renameSync, existsSync, rmSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mergedSiteData } from './import-season.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
export const SEASON = '2026/27';
export const SEASON_START = '2026-09-01';
const OUT = join(ROOT, 'career', 'src', 'data', 'rosa-2026-27.json');
const EDITORIAL = join(ROOT, 'career', 'src', 'data', 'rosa-editoriale.json');
const CRESTS_DIR = 'img/standings/serie-b-2026-27';
/** Stemmi locali già presenti nel sito, per identificativo del calendario. */
const CRESTS = {
  cus: 'cus-trento', villorba: 'futsal-villorba', manzano: 'manzano-brn-1988', sestu: 'atletico-sestu',
  belluno: 'canottieri-belluno', merano: 'real-bubi-merano', elmas: 'elmas', atesina: 'futsal-atesina',
  jesolo: 'futsal-jesolo', conegliano: 'futsal-conegliano-montello', eagles: 'eagles-futsal', trento: 'trento-1921',
};

const clean = value => String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
const fold = value => clean(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Dimensioni di un WebP letto dall'intestazione; null se il file non è decodificabile. */
export function webpSize(buffer) {
  if (buffer.length < 30 || buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = buffer.toString('ascii', 12, 16);
  if (kind === 'VP8X') return { w: 1 + buffer.readUIntLE(24, 3), h: 1 + buffer.readUIntLE(27, 3) };
  if (kind === 'VP8 ') {
    if (buffer[23] !== 0x9d || buffer[24] !== 0x01 || buffer[25] !== 0x2a) return null;
    return { w: buffer.readUInt16LE(26) & 0x3fff, h: buffer.readUInt16LE(28) & 0x3fff };
  }
  if (kind === 'VP8L') {
    if (buffer[20] !== 0x2f) return null;
    const bits = buffer.readUInt32LE(21);
    return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
  }
  return null;
}

/** Stato di un'immagine locale: esiste, si decodifica, quanto pesa. */
export function inspectImage(root, path) {
  if (!path || typeof path !== 'string') return { stato: 'assente' };
  if (/^[a-z]+:\/\//i.test(path) || path.startsWith('//')) return { stato: 'remota' };
  const file = join(root, path.replace(/^\//, ''));
  if (!existsSync(file)) return { stato: 'file mancante' };
  const size = webpSize(readFileSync(file));
  if (!size || size.w < 64 || size.h < 64) return { stato: 'non decodificabile' };
  return { stato: 'ok', w: size.w, h: size.h, peso: statSync(file).size };
}

function adultAtSeasonStart(birthDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birthDate ?? ''));
  if (!m) return null;
  const year = Number(m[1]);
  if (year < 1960 || year > Number(SEASON_START.slice(0, 4)) - 14) return null;
  const eighteenth = `${year + 18}-${m[2]}-${m[3]}`;
  return eighteenth <= SEASON_START;
}

export function buildRoster(data, editorial, root = ROOT) {
  const diag = { avvisi: [], senzaFoto: [], etaNonAccertata: [], disattivati: [] };
  const roster = Array.isArray(data.roster) ? data.roster : [];
  if (!roster.length) throw new Error('La rosa del sito è vuota');
  const ids = new Map();
  const keys = new Map();
  const players = [];
  for (const row of roster) {
    const key = clean(row.slug);
    const where = `«${clean(row.name)}»`;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)) throw new Error(`Slug non valido per ${where}: «${row.slug}»`);
    if (keys.has(key)) throw new Error(`Slug duplicato «${key}»: ${where} e «${keys.get(key)}»`);
    const id = clean(row.id);
    if (!id) throw new Error(`Id mancante per ${where}`);
    if (ids.has(id)) throw new Error(`Id duplicato «${id}»: ${where} e «${ids.get(id)}»`);
    keys.set(key, clean(row.name)); ids.set(id, clean(row.name));
    const gruppo = editorial.gruppi[clean(row.team)];
    if (!gruppo) throw new Error(`Gruppo sconosciuto «${row.team}» per ${where}: aggiungilo a "gruppi" in rosa-editoriale.json`);
    const ruolo = editorial.ruoli[clean(row.role)];
    if (!ruolo) throw new Error(`Ruolo sconosciuto «${row.role}» per ${where}: aggiungilo a "ruoli" in rosa-editoriale.json`);
    const numero = Number(row.number);
    if (!Number.isInteger(numero) || numero < 1 || numero > 99) throw new Error(`Numero di maglia non valido per ${where}: «${row.number}»`);
    const nome = clean(row.name);
    const tokens = nome.split(' ');
    const breve = editorial.nomi[key]?.breve ?? (tokens.length === 2 ? tokens[0] : null);
    if (!breve) throw new Error(`Nome ambiguo ${where}: indica il nome breve (il cognome, anche composto) in "nomi" → "${key}" di rosa-editoriale.json`);
    const own = editorial.giocatori[key] ?? {};
    const allow = flag => own[flag] ?? editorial.predefiniti[flag];
    const image = inspectImage(root, row.photo);
    // Maggiore età: dalla data di nascita, oppure confermata dal club nel file editoriale («maggiorenne»).
    const adult = own.maggiorenne === true ? true : adultAtSeasonStart(row.birthDate);
    let fotoOk = image.stato === 'ok';
    let motivo = image.stato === 'ok' ? '' : image.stato;
    const policy = allow('foto');
    // Foto e ritratti solo per i gruppi indicati dal club (oggi la prima squadra).
    if (fotoOk && Array.isArray(editorial.gruppiConFoto) && !editorial.gruppiConFoto.includes(gruppo)) { fotoOk = false; motivo = 'gruppo senza foto nel gioco'; }
    if (fotoOk && policy === false) { fotoOk = false; motivo = 'disattivata nel file editoriale'; }
    if (fotoOk && policy === 'solo-maggiorenni-accertati' && adult !== true) { fotoOk = false; motivo = 'maggiore età non accertata'; diag.etaNonAccertata.push(key); }
    if (!fotoOk) diag.senzaFoto.push(`${key}: ${motivo}`);
    if (image.stato === 'file mancante' || image.stato === 'non decodificabile' || image.stato === 'remota') diag.avvisi.push(`Foto di ${key}: ${image.stato} (${row.photo})`);
    const player = { chiave: key, nome, breve, gruppo, numero, ruolo, permessi: { nome: allow('nome') !== false, social: (adult === true ? allow('social') !== false : own.social === true) } };
    // Senza maggiore età accertata il nome non va sulla cartolina da condividere, salvo consenso scritto nel file editoriale.
    // Ritratto a cartone: solo dove la foto è ammessa (file valido, maggiore età accertata) e il permesso non è spento.
    player.permessi.ritratto = fotoOk && allow('ritratto') !== false;
    if (fotoOk) player.foto = { src: row.photo, w: image.w, h: image.h, pos: editorial.fotoPosizione[key] ?? '50% 22%' };
    if (!player.permessi.nome) diag.disattivati.push(key);
    players.push(player);
  }
  // Omonimi: stesso nome breve nello stesso gruppo. Si distinguono con il numero in interfaccia.
  const byShort = new Map();
  for (const p of players) {
    const k = `${p.gruppo}|${fold(p.breve)}`;
    if (byShort.has(k)) diag.avvisi.push(`Omonimi in ${p.gruppo}: «${p.breve}» (${byShort.get(k)} e ${p.chiave}); nel gioco compaiono con il numero`);
    byShort.set(k, p.chiave);
  }
  for (const [from, to] of Object.entries(editorial.equivalenze)) {
    if (!keys.has(to)) throw new Error(`Equivalenza «${from}» → «${to}»: la chiave di arrivo non è nella rosa`);
    if (keys.has(from)) throw new Error(`Equivalenza «${from}» → «${to}»: la chiave di partenza è ancora nella rosa`);
  }
  players.sort((a, b) => a.gruppo.localeCompare(b.gruppo) || a.numero - b.numero || a.chiave.localeCompare(b.chiave));

  const staff = [];
  for (const row of Array.isArray(data.staff) ? data.staff : []) {
    const conf = editorial.staff[clean(row.slug)];
    if (!conf) continue;
    const image = inspectImage(root, row.photo);
    const entry = { chiave: conf.chiave, nome: clean(row.name).split(' ').reverse().join(' '), breve: conf.breve, ruolo: clean(row.role) };
    if (conf.foto && image.stato === 'ok') entry.foto = { src: row.photo, w: image.w, h: image.h, pos: '50% 22%' };
    entry.ritratto = Boolean(entry.foto) && conf.ritratto !== false && editorial.predefiniti.ritratto !== false;
    staff.push(entry);
  }
  if (!staff.some(s => s.chiave === 'mepo')) diag.avvisi.push('Il mister non è stato trovato nello staff: il gioco usa la scheda senza foto');

  const stemmi = {};
  for (const [id, name] of Object.entries(CRESTS)) {
    const src = `/${CRESTS_DIR}/${name}.webp`;
    const image = inspectImage(root, src);
    if (image.stato === 'ok') stemmi[id] = { src, w: image.w, h: image.h };
    else diag.avvisi.push(`Stemma di ${id}: ${image.stato}; il gioco usa il distintivo con la sigla`);
  }

  const hash = createHash('sha256').update(JSON.stringify({ players, staff, stemmi })).digest('hex').slice(0, 12);
  return {
    stagione: SEASON,
    versione: `${SEASON.replace('/', '-')}.${hash}`,
    provenienza: 'content/data.json + file CMS dichiarati in js/site-core.js (roster, staff); stemmi da ' + CRESTS_DIR,
    nota: 'Solo chiave, nome, gruppo, numero, ruolo e riferimento alla foto. Nessun dato anagrafico, risultato o statistica reale.',
    equivalenze: editorial.equivalenze,
    diagnostica: diag,
    giocatori: players,
    staff,
    stemmi,
  };
}

/** Confronto fra due fotografie: aggiunti, rimossi, cambi di gruppo o numero. */
export function diffRoster(before, after) {
  const map = new Map((before?.giocatori ?? []).map(p => [after.equivalenze?.[p.chiave] ?? p.chiave, p]));
  const out = { aggiunti: [], rimossi: [], cambiati: [] };
  for (const p of after.giocatori) {
    const old = map.get(p.chiave);
    if (!old) { out.aggiunti.push(p.chiave); continue; }
    map.delete(p.chiave);
    const changes = ['gruppo', 'numero', 'ruolo', 'breve'].filter(k => old[k] !== p[k]).map(k => `${k} ${old[k]} → ${p[k]}`);
    if (Boolean(old.foto) !== Boolean(p.foto)) changes.push(p.foto ? 'foto aggiunta' : 'foto tolta');
    if (changes.length) out.cambiati.push(`${p.chiave}: ${changes.join(', ')}`);
  }
  out.rimossi = [...map.keys()];
  return out;
}

function main() {
  const check = process.argv.includes('--check');
  const editorial = JSON.parse(readFileSync(EDITORIAL, 'utf8'));
  const snapshot = buildRoster(mergedSiteData(), editorial);
  // La fotografia finisce nel bundle pubblico: della diagnostica tiene solo i nomi disattivati.
  // Avvisi ed età non accertate si leggono qui, a terminale, e non vengono scritti da nessuna parte.
  const text = JSON.stringify({ ...snapshot, diagnostica: { disattivati: snapshot.diagnostica.disattivati } }, null, 2) + '\n';
  const current = existsSync(OUT) ? readFileSync(OUT, 'utf8') : null;
  const diff = diffRoster(current ? JSON.parse(current) : null, snapshot);
  const groups = g => snapshot.giocatori.filter(p => p.gruppo === g).length;
  console.log(`Rosa ${SEASON}: ${groups('prima')} Prima squadra, ${groups('u23')} Under 23 (chiave storica «Under 21»), ${snapshot.giocatori.filter(p => p.foto).length} foto utilizzabili, ${Object.keys(snapshot.stemmi).length} stemmi locali.`);
  for (const [label, list] of [['Aggiunti', diff.aggiunti], ['Rimossi', diff.rimossi], ['Cambiati', diff.cambiati]]) if (current && list.length) console.log(`${label}: ${list.join(' · ')}`);
  for (const line of snapshot.diagnostica.avvisi) console.log(`Avviso: ${line}`);
  if (snapshot.diagnostica.etaNonAccertata.length) console.log(`Maggiore età non accertata, solo maglia: ${snapshot.diagnostica.etaNonAccertata.join(', ')}`);
  if (check) {
    if (current === text) { console.log('Fotografia della rosa allineata ai dati del sito.'); return; }
    console.error(current === null ? 'Fotografia della rosa assente.' : 'La fotografia della rosa è diversa dai dati attuali. Rilancia senza --check per aggiornarla.');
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
    console.error(`Sincronizzazione interrotta: ${error.message}`);
    console.error('La fotografia esistente non è stata toccata.');
    process.exit(1);
  }
}
