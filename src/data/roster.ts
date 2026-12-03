import cus from './cus.json';
import { config, type Tic } from './config';
import type { Rng } from '../game/rng';

export type Ruolo = 'portiere' | 'centrale' | 'laterale' | 'pivot' | 'universale';

export interface Giocatore {
  id: string;
  nome: string;
  cognome: string;
  /** nome mostrato in campo e nei testi (cognome, o soprannome se escluso) */
  display: string;
  /** nome completo per i titoli a tutto schermo */
  completo: string;
  /** nome esattamente come lo scrive il sito (Cognome Nome) */
  nomeSito: string;
  numero: number;
  ruolo: Ruolo;
  ruoloSito: string;
  soprannome: boolean;
  tic: Tic;
}

export const squadra = cus.squadra;
export const colori = cus.colori;
export const divisa = cus.divisa;
export const mister = {
  nome: cus.mister.nome,
  cognome: cus.mister.cognome,
  completo: `${cus.mister.nome} ${cus.mister.cognome}`,
};

function escluso(id: string, numero: number): boolean {
  return config.esclusi.some((e) => e === id || e === numero || e === String(numero));
}

/** Costruisce la rosa applicando config (nomi reali, esclusi, tic). */
export function costruisciRosa(rng: Rng): Giocatore[] {
  const tics = rng.shuffle([...config.tic]);
  const soprannomi = [...config.soprannomi];
  let s = 0;
  return cus.rosa.map((p, i) => {
    const nasc = !config.usaNomiReali || escluso(p.id, p.numero);
    const sopr = nasc ? soprannomi[s++ % soprannomi.length] : '';
    const ticId = config.ticPersonalizzati[p.id];
    const tic = config.tic.find((t) => t.id === ticId) ?? tics[i % tics.length];
    return {
      id: p.id,
      nome: nasc ? '' : p.nome,
      cognome: nasc ? sopr : p.cognome,
      display: nasc ? sopr : p.cognome,
      completo: nasc ? sopr : `${p.nome} ${p.cognome}`,
      nomeSito: nasc ? sopr : p.nomeCompletoSito,
      numero: p.numero,
      ruolo: p.ruolo as Ruolo,
      ruoloSito: p.ruoloSito,
      soprannome: nasc,
      tic,
    };
  });
}

const norm = (x: string) => x.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** stessa squadra anche se il sito la chiama in due modi (es. "Futsal Conegliano" / "Futsal Conegliano Montello") */
const stessaSquadra = (a: string, b: string) => {
  const x = norm(a), y = norm(b);
  return x === y || x.includes(y) || y.includes(x);
};

export interface Avversaria {
  nome: string;
  /** 0..4: più è in alto nella classifica reale, più la porta è furba */
  difficolta: number;
  posizione: number | null;
  /** colori sociali della squadra (cus.json → diviseAvversarie) */
  divisa: DivisaAvversaria;
}

export interface DivisaAvversaria {
  maglia: string;
  pantaloncini: string;
  colori: string;
  /** logo della pagina Classifica del sito (percorso dentro public/) */
  logo?: string;
}

type DiviseJson = Record<string, DivisaAvversaria | string>;
const DIVISA_NEUTRA: DivisaAvversaria = { maglia: '#64748b', pantaloncini: '#27272a', colori: '' };
const divisaDi = (nome: string): DivisaAvversaria => {
  const tutte = cus.diviseAvversarie as DiviseJson;
  const k = Object.keys(tutte).find((n) => !n.startsWith('_') && stessaSquadra(n, nome));
  const d = k ? tutte[k] : null;
  return d && typeof d === 'object' ? d : DIVISA_NEUTRA;
};

/** tutte le avversarie della Serie B dal calendario reale (o la lista in config.avversarie) */
export const avversarieSerieB: Avversaria[] = (() => {
  const nomi = config.avversarie.length ? config.avversarie : cus.avversarie;
  // stessa squadra scritta in due modi (es. "Futsal Conegliano" / "Futsal Conegliano Montello"): si tiene il nome più lungo
  const unici = nomi.filter((n) => !nomi.some((m) => m !== n && m.length > n.length && stessaSquadra(m, n)));
  return unici.map((nome) => {
    const r = cus.classifica.find((c) => c.squadra !== 'CUS TRENTO' && stessaSquadra(c.squadra, nome));
    const pos = r ? r.pos : null;
    const difficolta = pos ? Math.round(((11 - Math.min(pos, 11)) / 10) * 4) : 2;
    return { nome, difficolta, posizione: pos, divisa: divisaDi(nome) };
  });
})();

export const classificaReale = cus.classifica;
