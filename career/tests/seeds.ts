// Seed di prova condivisi fra test unitari ed end-to-end. Non compaiono
// nell'interfaccia pubblica: le prove li passano con window.__CUS_CAREER_TEST__.
// Il loro esito vale con la regola «scegli sempre la prima risposta» ed è
// verificato da tests/seeds.test.ts: se cambi contenuti o pesi e quel test
// fallisce, cerca seed nuovi e aggiorna questa tabella.
import type { Mode, Profile, Role } from '../src/engine/types.ts';
import { PRESETS } from '../src/engine/params.ts';

export const TEST_IDENTITY = { nome: 'Ada', cognome: "D'Amico-Rossi", eta: 21, maglia: 7, corso: 'Fisica' };

export function testProfile(ruolo: Role): Profile {
  return { ...TEST_IDENTITY, ruolo, skills: { ...PRESETS[ruolo] } };
}

export interface SeedCase { nome: string; seed: string; mode: Mode; ruolo: Role; salvo: boolean; mepo: boolean; cnu: boolean; pos?: number }

export const SEED_CASES: SeedCase[] = [
  { nome: 'Veloce, laterale: salvo al nono posto, CNU e Coppa Mepo vinti', seed: 'e2e-2', mode: 'veloce', ruolo: 'laterale', salvo: true, mepo: true, cnu: true, pos: 9 },
  { nome: 'Veloce, laterale: spareggio perso ma Coppa Mepo vinta', seed: 'e2e-0', mode: 'veloce', ruolo: 'laterale', salvo: false, mepo: true, cnu: false, pos: 11 },
  { nome: 'Veloce, portiere: salvo al nono posto e Coppa Mepo vinta', seed: 'e2e-0', mode: 'veloce', ruolo: 'portiere', salvo: true, mepo: true, cnu: false, pos: 9 },
  { nome: 'Media, pivot: ultimo posto', seed: 'e2e-1', mode: 'media', ruolo: 'pivot', salvo: false, mepo: false, cnu: false, pos: 12 },
  { nome: 'Intensa, centrale: salvo, CNU e Coppa Mepo vinti', seed: 'e2e-2', mode: 'intensa', ruolo: 'centrale', salvo: true, mepo: true, cnu: true, pos: 9 },
];
