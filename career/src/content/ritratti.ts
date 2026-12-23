// Ritratti a cartone dei tesserati (scripts/ritratti.py + pubblica-ritratti.py).
// Derivano in locale dalla foto ufficiale del sito, solo per chi ha foto ammessa
// e permesso «ritratto» acceso. Il permesso si legge sempre dalla fotografia
// attuale della rosa: una revoca vale subito anche per le carriere già salvate.
import type { RosterSnapshot } from '../engine/types.ts';
import data from '../data/ritratti.json' with { type: 'json' };

export interface Ritratto { file: string; w: number; h: number }
export const RITRATTI = data as Record<string, Ritratto>;

export function ritratto(chiave: string, rosa: RosterSnapshot): Ritratto | undefined {
  const r = RITRATTI[chiave];
  if (!r) return undefined;
  const p = rosa.giocatori.find(g => g.chiave === chiave);
  if (p) return p.permessi.nome && p.permessi.ritratto ? r : undefined;
  return rosa.staff.find(s => s.chiave === chiave)?.ritratto ? r : undefined;
}

export const ritrattoUrl = (r: Ritratto, base = '/career/') => `${base}volti/${r.file}`;
