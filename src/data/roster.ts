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
      // se la divisione nome/cognome è incerta si usa il nome come lo scrive il sito
      completo: nasc ? sopr : 'divisioneNomeIncerta' in p && p.divisioneNomeIncerta ? p.nomeCompletoSito : `${p.nome} ${p.cognome}`,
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

export const avversarieStagione = config.stagione.map((nome, i) => {
  const precedente = cus.risultati.filter((r) => {
    const avv = r.casa === 'CUS Trento' ? r.trasferta : r.casa;
    return stessaSquadra(avv, nome) && 'risultato' in r && r.risultato;
  }) as Array<(typeof cus.risultati)[number] & { risultato: string }>;
  return { nome, difficolta: i, precedenti: precedente };
});

export const classificaReale = cus.classifica;
