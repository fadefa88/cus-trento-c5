// Piano statico della stagione per modalità: dove cadono le scene obbligate,
// le scene libere, le decisioni di coppa e le azioni di partita. Il numero di
// decisioni resta così nel budget (9–12, 18–24, 36–46) qualunque cosa accada.
import type { Mode } from './types.ts';
import { AGENDA, MODES } from './params.ts';

export type Slot =
  | { t: 'fissa'; id: string }
  | { t: 'pool' }
  | { t: 'cnu'; fase: number; scena: boolean }
  | { t: 'mepo'; prova: number; scena: boolean };

export interface RoundPlan { pre: Slot[]; azione: boolean }

const FISSE: Record<number, string> = { 1: 'apertura', [AGENDA.video]: 'sala_video', [AGENDA.appelloDerby]: 'derby_orale' };

const PRE: Record<Mode, number[]> = {
  veloce: [1, 2, 11, 17],
  media: [1, 2, 5, 7, 9, 11, 13, 15, 17, 19, 21],
  intensa: Array.from({ length: 22 }, (_, i) => i + 1),
};

const AZIONI: Record<Mode, number[]> = {
  // Villorba all'andata (1) e al ritorno (12) in ogni modalità; il riscatto sul secondo palo alla 4ª.
  veloce: [1, 12, 22],
  media: [1, 4, 12, 22],
  intensa: [1, 4, 5, 7, 9, 11, 12, 16, 19, 21, 22],
};

/** Per ogni coppa: quali tappe hanno una decisione dedicata. */
const SCENE_COPPA: Record<Mode, { cnu: number[]; mepo: number[] }> = {
  veloce: { cnu: [0], mepo: [1] },
  media: { cnu: [0, 2], mepo: [1, 2] },
  intensa: { cnu: [0, 1, 2], mepo: [1, 2, 3] },
};

export function roundPlan(mode: Mode, round: number): RoundPlan {
  const pre: Slot[] = [];
  if (PRE[mode].includes(round)) {
    if (FISSE[round]) pre.push({ t: 'fissa', id: FISSE[round] });
    else if (round === 22 && mode === 'intensa') pre.push({ t: 'fissa', id: 'derby_ritorno' });
    else pre.push({ t: 'pool' });
  }
  const mepo = AGENDA.mepo.indexOf(round);
  if (mepo >= 0) pre.push({ t: 'mepo', prova: mepo + 1, scena: SCENE_COPPA[mode].mepo.includes(mepo + 1) });
  const cnu = AGENDA.cnu.indexOf(round);
  if (cnu >= 0) pre.push({ t: 'cnu', fase: cnu, scena: SCENE_COPPA[mode].cnu.includes(cnu) });
  return { pre, azione: AZIONI[mode].includes(round) };
}

/** Ultima giornata di ogni blocco: lì si ferma il resoconto. */
export function blockEnds(mode: Mode): number[] {
  const ends: number[] = [];
  let total = 0;
  for (const size of MODES[mode].blocchi) { total += size; ends.push(total); }
  return ends;
}

export function blockOf(mode: Mode, round: number): { index: number; from: number; to: number; total: number } {
  const ends = blockEnds(mode);
  const index = ends.findIndex(end => round <= end);
  const i = index < 0 ? ends.length - 1 : index;
  return { index: i, from: i === 0 ? 1 : ends[i - 1] + 1, to: ends[i], total: ends.length };
}
