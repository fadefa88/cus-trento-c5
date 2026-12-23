// Tutti i pesi del gioco in un posto solo. Per ribilanciare: cambia qui,
// poi `npm run career:sim` e confronta con gli obiettivi nel README.
import type { Meters, Mode, Role, SkillKey } from './types.ts';

export const SCHEMA_VERSION = 2;
export const CONTENT_VERSION = '2026.27-2';

export const METERS_START: Meters = { fiducia: 50, energia: 80, studio: 35, morale: 60 };

export interface ModeDef {
  nome: string;
  durata: string;
  decisioni: string;
  /** Giornate per blocco: a fine blocco arriva il resoconto. */
  blocchi: number[];
  /** Moltiplicatore degli effetti delle scelte: meno tocchi, effetti più larghi. */
  impatto: number;
}

export const MODES: Record<Mode, ModeDef> = {
  veloce: { nome: 'Veloce', durata: 'circa 5 min', decisioni: '9–12', blocchi: [4, 4, 3, 4, 4, 3], impatto: 1.9 },
  media: { nome: 'Media', durata: 'circa 10 min', decisioni: '18–24', blocchi: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2], impatto: 1.15 },
  intensa: { nome: 'Intensa', durata: '15–20 min', decisioni: '36–46', blocchi: Array.from({ length: 22 }, () => 1), impatto: 0.62 },
};

/** Calendario delle coppe e degli appelli (giornate di campionato). */
export const AGENDA = {
  appelli: [5, 11, 15, 19],
  appelloDerby: 11,
  cnu: [8, 16, 20],
  mepo: [6, 12, 18],
  /** Lunedì dopo Villorba. */
  video: 2,
  /** Ritorno con il Villorba: l'arco del diagonale si chiude qui. */
  ritorno: 12,
  pausaInvernale: 12,
};

export const MATCH = {
  /** Reti attese per squadra a gara fra due squadre medie. */
  base: 3.0,
  casa: 1.07,
  /** Forze di fantasia: 11 profili assegnati a sorte alle avversarie. */
  profili: [
    { att: 1.3, dif: 0.8 }, { att: 1.22, dif: 0.84 }, { att: 1.16, dif: 0.88 }, { att: 1.1, dif: 0.92 },
    { att: 1.05, dif: 0.96 }, { att: 1.0, dif: 1.0 }, { att: 0.96, dif: 1.04 }, { att: 0.92, dif: 1.08 },
    { att: 0.88, dif: 1.12 }, { att: 0.84, dif: 1.17 }, { att: 0.8, dif: 1.22 },
  ],
  /** Il CUS parte nella parte bassa, in compagnia: la lotta salvezza è a tre o quattro. */
  cus: { att: 0.79, dif: 1.235 },
  /** Quanto pesa il protagonista in campo sulle reti attese (qualità da −1 a +1). */
  peso: {
    portiere: { noi: 0.0, loro: 0.24 },
    centrale: { noi: 0.07, loro: 0.2 },
    laterale: { noi: 0.2, loro: 0.11 },
    pivot: { noi: 0.27, loro: 0.0 },
  } as Record<Role, { noi: number; loro: number }>,
  /** Abilità che contano per ruolo (pesi a somma 1). */
  qualita: {
    portiere: { riflessi: 0.55, difesa: 0.2, tecnica: 0.15, resistenza: 0.1 },
    centrale: { difesa: 0.5, tecnica: 0.2, resistenza: 0.2, tiro: 0.1 },
    laterale: { tecnica: 0.4, resistenza: 0.3, tiro: 0.15, difesa: 0.15 },
    pivot: { tiro: 0.5, tecnica: 0.3, resistenza: 0.1, difesa: 0.1 },
  } as Record<Role, Partial<Record<SkillKey, number>>>,
  /** Probabilità di segnare o servire l'assist su una rete del CUS, da in campo. */
  firma: {
    portiere: { gol: 0.005, assist: 0.03 },
    centrale: { gol: 0.05, assist: 0.07 },
    laterale: { gol: 0.08, assist: 0.11 },
    pivot: { gol: 0.13, assist: 0.07 },
  } as Record<Role, { gol: number; assist: number }>,
  parateBase: 0.9,
  erroreBase: 0.07,
};

export const RULES = {
  conv: { base: 0.12, fiducia: 0.007, energia: 0.003, min: 0.05, max: 0.95 },
  ingresso: { base: 0.3, fiducia: 0.006, energia: 0.002, min: 0.15, max: 0.95 },
  /** Sotto questa fiducia il Mepo ti manda con l'Under 23. */
  u23Soglia: 28,
  u23Eta: 23,
  u23Rientro: 42,
  energia: { recupero: 8, recuperoMedio: 6, recuperoAlto: 3, extraSotto40: 4, pausa: 18, partita: 13, panchina: 1, u23: 5 },
  fiduciaCentro: 50,
  fiduciaRitorno: 0.1,
  studioRoutine: 1,
  esame: { base: 0.02, studio: 0.011, energia: 0.001, min: 0.08, max: 0.96, costoPromosso: 28, costoBocciato: 8 },
  infortunio: { base: 0.015, sotto40: 0.04, sotto25: 0.1 },
  morale: { vittoria: 6, pari: 2, sconfitta: -2, centro: 55, ritorno: 0.08 },
  cnu: { base: 0.45, fiducia: 0.003, studio: 0.003, noi: 3.1, loro: [2.7, 3.1, 3.4] },
};

export const MEPO_SQUADRE = ['Casacche Arancioni', 'Casacche Gialle', 'Fratini Verdi', 'Quelli Senza Casacca'];

export const CNU_AVVERSARI = [
  ['CUS Valdoria', 'CUS Borgofermo', 'Ateneo di Montechiaro'],
  ['Politecnico di Rivalta', 'CUS Altopiano', 'Università di Portosale'],
  ['CUS Serravalle', 'Ateneo di Castelvento', 'Politecnico di Fiumelungo'],
];

export const SKILL_KEYS: SkillKey[] = ['tecnica', 'tiro', 'difesa', 'resistenza', 'riflessi'];
export const SKILL_POINTS = 10;

export const PRESETS: Record<Role, Record<SkillKey, number>> = {
  portiere: { tecnica: 2, tiro: 1, difesa: 3, resistenza: 4, riflessi: 5 },
  centrale: { tecnica: 3, tiro: 2, difesa: 5, resistenza: 3, riflessi: 2 },
  laterale: { tecnica: 4, tiro: 3, difesa: 2, resistenza: 4, riflessi: 2 },
  pivot: { tecnica: 4, tiro: 5, difesa: 1, resistenza: 3, riflessi: 2 },
};

export const SKILL_HELP: Record<SkillKey, string> = {
  tecnica: 'Stop, dribbling e passaggi: più assist, meno palloni persi.',
  tiro: 'Quanto spesso il pallone finisce dentro invece che sulla tribuna.',
  difesa: 'Marcature, anticipi e chiusure sul secondo palo.',
  resistenza: 'Ogni partita ti costa meno energia.',
  riflessi: 'Parate per il portiere, palle rubate per tutti gli altri.',
};
