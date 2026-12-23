// Manifest delle illustrazioni e mappa situazione → scena.
// Per sostituire un'illustrazione basta cambiare il file (o la riga qui sotto):
// le viste leggono solo questo manifest. Maglia dinamica, stemmi, numeri,
// linee tattiche e nastri restano livelli separati sopra l'immagine.
import type { Categoria } from '../engine/types.ts';

export type SceneKey = 'locker' | 'video' | 'bus' | 'exam' | 'evening' | 'training' | 'injury' | 'second-post' | 'derby' | 'social' | 'cnu' | 'mepo' | 'verdict' | 'match';

export interface SceneAsset {
  chiave: SceneKey;
  variante: string;
  file: string;
  w: number;
  h: number;
  /** Descrizione per chi non vede l'immagine. */
  alt: string;
  /** Punto da tenere in vista quando l'immagine viene ritagliata (percentuali). */
  fuoco: [number, number];
  /** Rettangolo utile per un livello sovrapposto: [sinistra, alto, larghezza, altezza] in percentuale. */
  livello?: [number, number, number, number];
  /** Provvisoria: sotto lo standard, da rifare. */
  provvisoria?: string;
}

const H = { w: 960, h: 600 };
const V = { w: 720, h: 1029 };
const a = (chiave: SceneKey, variante: string, file: string, alt: string, fuoco: [number, number], extra: Partial<SceneAsset> = {}): SceneAsset => ({ chiave, variante, file, alt, fuoco, ...H, ...extra });

export const SCENE: SceneAsset[] = [
  a('locker', 'vuoto', 'locker', 'Un armadietto aperto: una maglia rossa appesa, libri e scarpe sul fondo, un nastro bianco ancora senza nome.', [50, 30], { ...V, livello: [29, 9.6, 42, 3.4] }),
  a('locker', 'vissuto', 'locker-fine', 'Lo stesso armadietto a fine stagione: la maglia, un pallone, una foto attaccata allo sportello.', [50, 35], { ...V, livello: [28, 6, 44, 3.4] }),
  a('locker', 'quotidiano', 'spogliatoio', 'Lo spogliatoio di un giorno qualsiasi: maglie rosse appese, borsoni, la cesta delle casacche.', [45, 55]),
  a('video', 'rimprovero', 'video', 'Sala video al buio: il Mepo, in tuta rossa e con il telecomando in mano, guarda la squadra seduta davanti al fermo immagine.', [30, 40], { livello: [6.4, 9.5, 40.4, 43] }),
  a('video', 'bene', 'video-bene', 'Sala video: il Mepo punta il telecomando verso il fermo immagine e accenna un sorriso.', [30, 40], { livello: [5.5, 9, 41.2, 44.5] }),
  a('bus', 'giorno', 'bus', 'Dentro il pullmino in trasferta: compagni in tuta rossa che sonnecchiano, fuori le montagne.', [55, 45]),
  a('bus', 'sera', 'bus-sera', 'Il pullmino di sera, sulla via del ritorno: luci basse e borsoni sulle cappelliere.', [50, 45]),
  a('exam', 'aula', 'exam', 'Un’aula d’esame: il foglio sul banco, la borsa da calcio infilata sotto la sedia.', [50, 50]),
  a('exam', 'corridoio', 'exam-corridoio', 'Il corridoio del dipartimento prima dell’appello: studenti in attesa, uno con il borsone.', [50, 45]),
  a('evening', 'serata', 'evening', 'Una serata in compagnia, con l’orologio che corre più del previsto.', [50, 45]),
  a('evening', 'sveglia', 'evening-sveglia', 'La mattina dopo: la sveglia, la stanza in disordine, il borsone ancora da fare.', [50, 45]),
  a('training', 'palestra', 'training', 'Allenamento in palestra: casacche arancioni contro maglie rosse, il Mepo a braccia conserte a bordo campo.', [50, 50]),
  a('training', 'under', 'training-u23', 'Allenamento con l’Under 23: ragazzi più giovani, stessi colori, stessa palestra.', [50, 50]),
  a('injury', 'lettino', 'injury', 'Il lettino del fisioterapista: una caviglia fasciata e il ghiaccio.', [50, 50]),
  a('injury', 'rientro', 'injury-rientro', 'Il rientro dopo l’infortunio: nastro alla caviglia e primi passi sul parquet.', [50, 50]),
  a('second-post', 'movimento', 'second-post', 'Azione di futsal vista da dietro la porta: il pallone attraversa l’area verso il secondo palo.', [55, 50]),
  a('second-post', 'porta', 'second-post-porta', 'La stessa diagonale vista dal portiere: il pallone taglia l’area davanti a lui.', [50, 50]),
  a('derby', 'attesa', 'derby', 'Il palazzetto pieno per il derby: tribune colorate e squadre schierate.', [50, 45]),
  a('derby', 'finale', 'derby-finale', 'Fine derby: abbracci in campo sotto la tribuna.', [50, 50]),
  a('social', 'flop', 'social', 'Un telefono inquadra il campo: sullo schermo un giocatore con le mani nei capelli.', [45, 45]),
  a('social', 'rivincita', 'social-rivincita', 'Un telefono riprende l’esultanza in ginocchio dopo il gol.', [50, 45]),
  a('cnu', 'ritrovo', 'cnu', 'Il ritrovo della selezione universitaria: zaini in fila e tute di tutti i colori.', [50, 55]),
  a('cnu', 'gruppo', 'cnu-gruppo', 'La foto di gruppo della selezione universitaria in maglia blu petrolio.', [50, 45]),
  a('mepo', 'coppa', 'mepo', 'La Coppa Mepo: un trofeo enorme su una sedia pieghevole, sotto due fari da palcoscenico.', [50, 40]),
  a('mepo', 'premiazione', 'mepo-premiazione', 'La premiazione più sproporzionata dell’anno: il Mepo consegna la coppa alle casacche arancioni fra i coriandoli.', [45, 45]),
  a('mepo', 'buio', 'mepo-buio', 'I fari puntati su una sedia pieghevole vuota: resta solo una casacca arancione.', [50, 50]),
  a('verdict', 'festa', 'verdict-festa', 'Festa nelle docce: i compagni spruzzano acqua, tu sei seduto sulla panca, di spalle.', [50, 45]),
  a('verdict', 'sollievo', 'verdict-sollievo', 'Spogliatoio dopo la salvezza: la testa appoggiata all’armadietto, due compagni che ridono.', [35, 40]),
  a('verdict', 'silenzio', 'verdict-silenzio', 'Spogliatoio in silenzio: un giocatore di spalle sulla panca, i borsoni già chiusi.', [50, 55]),
  a('match', 'azione', 'azione', 'Un’azione di gioco: maglia rossa palla al piede, un avversario in bianco, un compagno che chiama il pallone.', [45, 50]),
  a('match', 'parata', 'parata', 'Il portiere in verde esce in spaccata sul tiro avversario.', [45, 45]),
  a('match', 'tribuna', 'tribuna', 'La partita vista dalla tribuna: un caffè in mano e il taccuino aperto sulle ginocchia.', [50, 45]),
];

const INDEX = new Map(SCENE.map(s => [`${s.chiave}/${s.variante}`, s]));
export function scena(chiave: SceneKey, variante: string): SceneAsset {
  return INDEX.get(`${chiave}/${variante}`) ?? SCENE.find(s => s.chiave === chiave)!;
}
export const sceneUrl = (s: SceneAsset, base = '/career/') => `${base}scene/${s.file}.webp`;

type Ref = [SceneKey, string];

const PER_CATEGORIA: Record<Categoria, Ref[]> = {
  universita: [['exam', 'aula'], ['exam', 'corridoio']],
  allenamento: [['training', 'palestra'], ['locker', 'quotidiano']],
  trasferta: [['bus', 'giorno'], ['bus', 'sera']],
  // «La mattina dopo» si usa solo dove il testo parla di sveglie e letti: vedi PER_SITUAZIONE.
  serata: [['evening', 'serata'], ['evening', 'serata']],
  infortuni: [['injury', 'lettino'], ['injury', 'rientro']],
  social: [['social', 'flop'], ['social', 'rivincita']],
  u23: [['training', 'under'], ['training', 'palestra']],
  derby: [['derby', 'attesa'], ['derby', 'finale']],
  cnu: [['cnu', 'ritrovo'], ['cnu', 'gruppo']],
  mepo: [['mepo', 'coppa'], ['training', 'palestra']],
  spogliatoio: [['locker', 'quotidiano'], ['training', 'palestra']],
};

/** Situazioni con una scena precisa; le altre seguono la categoria. */
const PER_SITUAZIONE: Record<string, Ref> = {
  apertura: ['bus', 'giorno'],
  sala_video: ['video', 'rimprovero'], video_tiro: ['video', 'rimprovero'], video_fuori: ['video', 'rimprovero'], video_bene: ['video', 'bene'],
  villorba_osserva: ['match', 'tribuna'], tribuna_telecronaca: ['match', 'tribuna'], tribuna_statistiche: ['match', 'tribuna'],
  panchina_riscaldamento: ['match', 'azione'], panchina_borracce: ['match', 'tribuna'],
  ritorno_allenamento: ['training', 'palestra'], schema_angolo: ['second-post', 'movimento'],
  derby_orale: ['exam', 'corridoio'], derby_ritorno: ['derby', 'finale'],
  cnu_semifinale: ['cnu', 'gruppo'], cnu_finale: ['cnu', 'gruppo'], cnu_da_casa: ['social', 'flop'],
  social_capolavoro: ['social', 'rivincita'], foto_squadra: ['cnu', 'gruppo'],
  caviglia_fastidio: ['injury', 'rientro'], divano_streaming: ['evening', 'sveglia'],
  cr_sveglia: ['evening', 'sveglia'], ghiaccio: ['evening', 'sveglia'], mepo_ultimo_gol: ['mepo', 'coppa'],
  pullmino_multa: ['bus', 'sera'], pullmino_cassa: ['bus', 'giorno'], cena_squadra: ['evening', 'serata'], sponsor_pizza: ['evening', 'serata'],
  aperitivo_sponsor: ['evening', 'serata'], camera_doppia: ['evening', 'sveglia'], volo_sardegna: ['bus', 'sera'],
  ritardo_lezione: ['exam', 'corridoio'], cr_arbitro_universita: ['exam', 'corridoio'],
};

const PER_AZIONE: Record<string, Ref> = {
  villorba_diagonale: ['second-post', 'movimento'], villorba_diagonale_gk: ['second-post', 'porta'],
  villorba_ritorno: ['second-post', 'movimento'], villorba_ritorno_gk: ['second-post', 'porta'], secondo_palo: ['second-post', 'movimento'],
  tiro_libero_contro: ['match', 'parata'], uscita_bassa: ['match', 'parata'], parata_plastica: ['match', 'parata'], uno_contro_uno: ['match', 'parata'],
  rinvio_lungo: ['second-post', 'porta'], portiere_all_attacco: ['match', 'azione'], spareggio_finale: ['derby', 'attesa'],
};

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

/** Scena di una situazione: chiave e variante sono fisse per identificativo. */
export function scenaEvento(id: string, cat: Categoria): SceneAsset {
  const ref = PER_SITUAZIONE[id] ?? PER_CATEGORIA[cat][hash(id) % 3 === 0 ? 1 : 0];
  return scena(ref[0], ref[1]);
}

export function scenaAzione(id: string, portiere: boolean): SceneAsset {
  const ref = PER_AZIONE[id] ?? (portiere ? ['match', 'parata'] as Ref : ['match', 'azione'] as Ref);
  return scena(ref[0], ref[1]);
}

/** Inquadratura di ricambio, neutra rispetto all'esito: serve quando la stessa scena capiterebbe due volte di fila. */
const RICAMBIO: Record<string, Ref> = {
  bus: ['bus', 'sera'], 'bus-sera': ['bus', 'giorno'], exam: ['exam', 'corridoio'], 'exam-corridoio': ['exam', 'aula'],
  evening: ['locker', 'quotidiano'], 'evening-sveglia': ['locker', 'quotidiano'], training: ['locker', 'quotidiano'], 'training-u23': ['training', 'palestra'],
  spogliatoio: ['training', 'palestra'], injury: ['injury', 'rientro'], 'injury-rientro': ['injury', 'lettino'],
  'second-post': ['match', 'azione'], 'second-post-porta': ['match', 'parata'], azione: ['second-post', 'movimento'], parata: ['second-post', 'porta'], tribuna: ['match', 'azione'],
  derby: ['match', 'azione'], 'derby-finale': ['derby', 'attesa'], social: ['match', 'tribuna'], 'social-rivincita': ['match', 'azione'],
  cnu: ['cnu', 'gruppo'], 'cnu-gruppo': ['cnu', 'ritrovo'], mepo: ['training', 'palestra'], video: ['locker', 'quotidiano'], 'video-bene': ['locker', 'quotidiano'],
};

/** Mai due inquadrature identiche di fila. */
export function evitaRipetizione(s: SceneAsset, precedente: string | undefined): SceneAsset {
  if (!precedente || s.file !== precedente) return s;
  const ref = RICAMBIO[s.file];
  return ref ? scena(ref[0], ref[1]) : s;
}

export function scenaVerdetto(esito: 'trionfo' | 'salvezza' | 'retrocessione'): SceneAsset {
  return scena('verdict', esito === 'trionfo' ? 'festa' : esito === 'salvezza' ? 'sollievo' : 'silenzio');
}
