// Salvataggio nel browser. Solo chiavi con prefisso «cus-career:»; se lo
// storage non funziona (quota, modalità privata) il gioco continua in memoria.
import type { GameState, Mode, Profile } from '../engine/types.ts';
import { SCHEMA_VERSION, SKILL_KEYS } from '../engine/params.ts';

const NS = 'cus-career:v1:';
export const KEYS = { save: NS + 'save', backup: NS + 'backup', profile: NS + 'profile' };
const TAB = Math.random().toString(36).slice(2, 10);

interface Envelope { rev: number; tab: string; state: GameState }
export interface SavedProfile { profile: Profile; mode: Mode }

let memoryOnly = false;
let rev = 0;

function store(): Storage | null {
  try {
    const s = window.localStorage;
    const probe = NS + 'probe';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

/** Controllo di forma: uno stato manomesso o di un'altra versione viene scartato. */
export function isValidState(x: unknown): x is GameState {
  if (!x || typeof x !== 'object') return false;
  const s = x as Record<string, any>;
  if (s.schemaVersion !== SCHEMA_VERSION || typeof s.seed !== 'string') return false;
  if (!['veloce', 'media', 'intensa'].includes(s.mode)) return false;
  if (!s.profile || typeof s.profile.nome !== 'string' || typeof s.profile.cognome !== 'string') return false;
  if (!['portiere', 'centrale', 'laterale', 'pivot'].includes(s.profile.ruolo)) return false;
  if (!s.profile.skills || !SKILL_KEYS.every(k => Number.isInteger(s.profile.skills[k]) && s.profile.skills[k] >= 1 && s.profile.skills[k] <= 5)) return false;
  if (!Array.isArray(s.matches) || s.matches.length !== 132 || !Array.isArray(s.teams) || s.teams.length !== 12) return false;
  if (!Number.isInteger(s.round) || s.round < 1 || s.round > 24) return false;
  if (!s.meters || ['fiducia', 'energia', 'studio', 'morale'].some(k => typeof s.meters[k] !== 'number' || s.meters[k] < 0 || s.meters[k] > 100)) return false;
  if (!Array.isArray(s.diario) || !Array.isArray(s.cusGames) || !Array.isArray(s.flags) || !s.esami || !s.cnu || !s.mepo || !s.stats) return false;
  if (!s.rosa || !Array.isArray(s.rosa.giocatori) || !Array.isArray(s.compagni) || !s.arco) return false;
  if (s.rosa.giocatori.some((p: any) => !p || typeof p.chiave !== 'string' || typeof p.breve !== 'string')) return false;
  if (s.compagni.some((c: any) => !c || typeof c.chiave !== 'string' || typeof c.intesa !== 'number' || !Array.isArray(c.ricordi))) return false;
  if (!s.pending || typeof s.pending.id !== 'string' || !['scena', 'azione', 'resoconto', 'finale'].includes(s.pending.kind)) return false;
  return true;
}

function read(key: string): Envelope | null {
  const s = store();
  if (!s) return null;
  try {
    const raw = s.getItem(key);
    if (!raw) return null;
    const env = JSON.parse(raw) as Envelope;
    return env && typeof env.rev === 'number' && isValidState(env.state) ? env : null;
  } catch {
    return null;
  }
}

export interface LoadResult { state: GameState | null; recovered: boolean; discarded: boolean; memoryOnly: boolean }

/** Carica la carriera; se l'ultimo salvataggio è corrotto torna all'ultimo valido. */
export function load(): LoadResult {
  const s = store();
  if (!s) { memoryOnly = true; return { state: null, recovered: false, discarded: false, memoryOnly: true }; }
  const hadSave = s.getItem(KEYS.save) !== null;
  const main = read(KEYS.save);
  if (main) { rev = main.rev; return { state: main.state, recovered: false, discarded: false, memoryOnly: false }; }
  const backup = read(KEYS.backup);
  if (backup) { rev = backup.rev; return { state: backup.state, recovered: hadSave, discarded: false, memoryOnly: false }; }
  if (hadSave) { try { s.removeItem(KEYS.save); } catch { /* niente */ } }
  return { state: null, recovered: false, discarded: hadSave, memoryOnly: false };
}

export type SaveResult = 'ok' | 'memory' | 'conflict';

export function save(state: GameState): SaveResult {
  const s = store();
  if (!s) { memoryOnly = true; return 'memory'; }
  try {
    const current = read(KEYS.save);
    // Un'altra scheda è andata più avanti: non le passiamo sopra.
    if (current && current.tab !== TAB && current.rev > rev) return 'conflict';
    const raw = s.getItem(KEYS.save);
    if (current && raw) s.setItem(KEYS.backup, raw);
    rev = Math.max(rev, current?.rev ?? 0) + 1;
    s.setItem(KEYS.save, JSON.stringify({ rev, tab: TAB, state } satisfies Envelope));
    memoryOnly = false;
    return 'ok';
  } catch {
    memoryOnly = true;
    return 'memory';
  }
}

/** Riprende lo stato scritto da un'altra scheda. */
export function adopt(): GameState | null {
  const env = read(KEYS.save);
  if (!env) return null;
  rev = env.rev;
  return env.state;
}

export function onForeignSave(handler: () => void): void {
  window.addEventListener('storage', event => {
    if (event.key !== KEYS.save || !event.newValue) return;
    try {
      const env = JSON.parse(event.newValue) as Envelope;
      if (env.tab !== TAB && env.rev > rev) handler();
    } catch { /* salvataggio altrui illeggibile: si ignora */ }
  });
}

export function clearGame(): void {
  const s = store();
  if (!s) return;
  try { s.removeItem(KEYS.save); s.removeItem(KEYS.backup); } catch { /* niente */ }
  rev = 0;
}

/** «Elimina i miei dati di gioco»: solo le chiavi di CUS Career. */
export function clearAll(): void {
  const s = store();
  if (!s) return;
  try {
    const mine: string[] = [];
    for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && k.startsWith('cus-career:')) mine.push(k); }
    mine.forEach(k => s.removeItem(k));
  } catch { /* niente */ }
  rev = 0;
}

export function saveProfile(data: SavedProfile): void {
  const s = store();
  if (!s) return;
  try { s.setItem(KEYS.profile, JSON.stringify(data)); } catch { /* niente */ }
}

export function loadProfile(): SavedProfile | null {
  const s = store();
  if (!s) return null;
  try {
    const data = JSON.parse(s.getItem(KEYS.profile) || 'null') as SavedProfile | null;
    return data && data.profile && typeof data.profile.cognome === 'string' && ['veloce', 'media', 'intensa'].includes(data.mode) ? data : null;
  } catch {
    return null;
  }
}

export function isMemoryOnly(): boolean { return memoryOnly; }
