// Stati di prova condivisi da test e galleria di sviluppo: carriere giocate
// dal bot con seed fissi e alcuni stati limite costruiti apposta.
import type { GameState, Mode, Profile, Role } from '../src/engine/types.ts';
import { playSeason } from '../src/engine/bot.ts';
import { newGame, reduce } from '../src/engine/season.ts';
import { PRESETS } from '../src/engine/params.ts';
import { SNAPSHOT } from '../src/data/snapshot.ts';

export function profilo(ruolo: Role, extra: Partial<Profile> = {}): Profile {
  return { nome: 'Ada', cognome: 'Rossi', eta: 21, maglia: 7, corso: 'Fisica', ruolo, skills: { ...PRESETS[ruolo] }, avatar: { pelle: 2, capelli: 3, colore: 1, barba: 0, espressione: 0, dettaglio: 1 }, ...extra };
}

export function primaScelta(s: GameState): GameState {
  const p = s.pending!;
  return reduce(s, p.kind === 'resoconto' ? { type: 'avanti', id: p.id } : { type: 'scegli', id: p.id, scelta: 0 });
}

export function finoAllaFine(profile: Profile, mode: Mode, seed: string): GameState {
  let s = newGame(profile, mode, seed, SNAPSHOT);
  while (!s.finita) s = primaScelta(s);
  return s;
}

/**
 * Stato limite costruito: il titolo capita in meno di una carriera su mille,
 * quindi per vedere la composizione del trionfo si riscrivono i risultati del
 * CUS in vittorie su una stagione già finita. Solo per test e galleria.
 */
export function statoTrionfo(): GameState {
  const s: GameState = JSON.parse(JSON.stringify(playSeason(profilo('pivot', { cognome: 'Bertoldi', maglia: 9 }), 'veloce', 'galleria-trionfo', SNAPSHOT, 'equilibrata')));
  for (const m of s.matches) {
    if (m.home === 'cus') { m.hg = 5; m.ag = 2; }
    if (m.away === 'cus') { m.hg = 2; m.ag = 5; }
  }
  return s;
}

/** I tre finali, più gli stati limite della cartolina. */
export const FINALI: Record<string, () => GameState> = {
  trionfo: statoTrionfo,
  salvezza: () => finoAllaFine(profilo('laterale', { cognome: 'Bertoldi', maglia: 79 }), 'veloce', 'e2e-2'),
  retrocessione: () => finoAllaFine(profilo('pivot', { cognome: 'Bertoldi', maglia: 9, avatar: { pelle: 4, capelli: 0, colore: 0, barba: 2, espressione: 1, dettaglio: 0 } }), 'media', 'e2e-1'),
  'retrocessione con Coppa Mepo': () => finoAllaFine(profilo('laterale', { cognome: 'Bertoldi', maglia: 79, avatar: { pelle: 1, capelli: 4, colore: 4, barba: 0, espressione: 2, dettaglio: 0 } }), 'veloce', 'e2e-0'),
  'portiere': () => finoAllaFine(profilo('portiere', { cognome: 'Bertoldi', maglia: 1, avatar: { pelle: 5, capelli: 6, colore: 0, barba: 1, espressione: 0, dettaglio: 4 } }), 'veloce', 'e2e-0'),
  'cognome lungo': () => finoAllaFine(profilo('centrale', { nome: 'Massimiliano Giuseppe', cognome: 'Della Rovere-Montefeltro', maglia: 88, avatar: { pelle: 0, capelli: 7, colore: 3, barba: 0, espressione: 3, dettaglio: 3 } }), 'veloce', 'e2e-5'),
  'nessuna presenza': () => {
    const s: GameState = JSON.parse(JSON.stringify(finoAllaFine(profilo('laterale', { cognome: 'Bertoldi', maglia: 30 }), 'veloce', 'e2e-9')));
    Object.assign(s.stats, { presenze: 0, gol: 0, assist: 0, parate: 0, porteInviolate: 0 });
    for (const c of s.compagni) { c.assistA = 0; c.assistDa = 0; c.primoAssist = null; }
    return s;
  },
};
