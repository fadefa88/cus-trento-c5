// Testi di servizio del motore e sostituzione dei segnaposto.

export const PLACEHOLDERS = ['nome', 'cognome', 'maglia', 'corso', 'avversario', 'esame', 'squadra', 'noi', 'loro', 'compagno'] as const;

/** Sostituisce {segnaposto}; quelli sconosciuti restano visibili, così i test li trovano. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}

export function placeholdersIn(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]);
}

/** Perché il Mepo ti ha lasciato a casa. */
export const CONV_MOTIVI = {
  fiducia: [
    'Il Mepo: «Ti devo rivedere in allenamento».',
    'Il Mepo non si fida ancora: il tuo magnete resta nel sacchetto.',
  ],
  energia: [
    'Il Mepo: «Ti ho visto fare le scale. Riposa».',
    'Il Mepo ti vede cotto: «Con quelle occhiaie non marchi nessuno».',
  ],
  scelta: [
    'Scelta tecnica: quattordici giocatori, dodici maglie.',
    'Il Mepo: «Tocca a rotazione, e la rotazione sei tu».',
  ],
};

/** Spareggi comici della Coppa Mepo in caso di parità. */
export const MEPO_SPAREGGI = [
  'Si decide al VAR. Il VAR è il telefono del mister. Ha il 3% di batteria. Si spegne sul replay: il Mepo decide a memoria.',
  'Si decide alla traversa: un tiro a testa da metà campo. Il Mepo tira per primo, in ciabatte, e la prende.',
  'Si decide a morra cinese fra capitani, al meglio delle tre, con il Mepo che arbitra e cambia le regole alla seconda.',
  'Si decide con un rigore tirato a occhi chiusi. L’idea è del Mepo, la responsabilità di nessuno.',
];

/**
 * La battuta del mister sotto il tabellone: inventata, scelta dal voto e dalla
 * giornata (mai a caso), così la stessa partita dice sempre la stessa cosa.
 */
export const COMMENTI_MEPO = {
  top: ['Oggi non ho niente da dire. Non abituarti.', 'Bravo. L’ho detto una volta, non lo ripeto.'],
  bene: ['Finalmente qualcuno che arriva sul secondo palo.', 'Bene. Adesso rifallo sabato prossimo.'],
  sufficiente: ['Sufficiente. Come il libretto, immagino.', 'Compitino fatto. Io però chiedo la lode.'],
  male: ['Lunedì sala video. Porta i popcorn: il film sei tu.', 'Il secondo palo era lì. Tu no.'],
  panchina: ['La panchina l’hai scaldata bene. Prima o poi ti chiamo.', 'Pronto eri pronto. Resta pronto.'],
  fuori: ['Dalla tribuna il secondo palo si vede benissimo. Prendi appunti.', 'Sabato hai guardato. Lunedì corri.'],
} as const;

/** `voto` nullo: non sei entrato; `inPanchina` distingue la panchina dalla tribuna. */
export function commentoMepo(voto: number | null, inPanchina: boolean, giornata: number): string {
  const k = voto === null ? (inPanchina ? 'panchina' : 'fuori') : voto >= 8 ? 'top' : voto >= 7 ? 'bene' : voto >= 6 ? 'sufficiente' : 'male';
  const lista = COMMENTI_MEPO[k];
  return lista[Math.abs(giornata) % lista.length];
}

export const RUOLI: Record<string, string> = { portiere: 'Portiere', centrale: 'Centrale', laterale: 'Laterale', pivot: 'Pivot' };

export const NOMI = ['Luca', 'Matteo', 'Giulia', 'Davide', 'Sara', 'Tommaso', 'Elia', 'Marta', 'Pietro', 'Nicolò', 'Chiara', 'Samuele', 'Anna', 'Jacopo', 'Irene', 'Gabriele'];
export const COGNOMI = ['Dalpiaz', 'Zanetti', 'Tomasi', 'Bertoldi', 'Pedrotti', 'Moser', 'Degasperi', 'Ferrari', 'Nardelli', 'Giovannini', 'Sartori', "D'Amico", 'Lorenzi', 'Zeni', 'Pisoni', 'Fontana'];
