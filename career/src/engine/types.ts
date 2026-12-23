// Tipi condivisi del motore. Solo sintassi cancellabile: il file gira anche
// con Node senza compilazione (simulazioni) oltre che in Vite e Vitest.

export type Role = 'portiere' | 'centrale' | 'laterale' | 'pivot';
export type Mode = 'veloce' | 'media' | 'intensa';
export type SkillKey = 'tecnica' | 'tiro' | 'difesa' | 'resistenza' | 'riflessi';
export type Skills = Record<SkillKey, number>;
export type Meter = 'fiducia' | 'energia' | 'studio' | 'morale';
export type Meters = Record<Meter, number>;

/** Aspetto del protagonista: solo identificativi dei componenti, nessun effetto sulle capacità. */
export interface Avatar { pelle: number; capelli: number; colore: number; barba: number; espressione: number; dettaglio: number }

export type Gruppo = 'prima' | 'u23';
export type RuoloRosa = Role | 'universale';
/** Tesserato nella fotografia della rosa (vedi scripts/sync-roster.mjs). */
export interface RosterPlayer {
  chiave: string;
  nome: string;
  /** Nome breve per racconto e maglia: il cognome, anche composto. */
  breve: string;
  gruppo: Gruppo;
  numero: number;
  ruolo: RuoloRosa;
  /** Riserva inventata, dichiarata come tale quando manca un interprete. */
  fantasia?: boolean;
  /** Falso se il nome non può uscire dal gioco (figurina condivisa). */
  social?: boolean;
}
export interface RosterPhoto { src: string; w: number; h: number; pos: string }
export interface RosterSnapshot {
  stagione: string;
  versione: string;
  equivalenze: Record<string, string>;
  /** Nel file pubblicato resta solo l'elenco dei nomi disattivati: avvisi ed età restano nel terminale di chi sincronizza. */
  diagnostica: { disattivati: string[] };
  giocatori: Array<RosterPlayer & { permessi: { nome: boolean; social: boolean; ritratto?: boolean }; foto?: RosterPhoto }>;
  staff: Array<{ chiave: string; nome: string; breve: string; ruolo: string; foto?: RosterPhoto; ritratto?: boolean }>;
  stemmi: Record<string, { src: string; w: number; h: number }>;
}

/** Funzione narrativa di un compagno ricorrente: appartiene alla simulazione. */
export type Funzione = 'palo' | 'reparto' | 'giovane';
export interface Compagno {
  chiave: string;
  funzione: Funzione;
  /** Intesa 0–100, parte da 50. */
  intesa: number;
  /** Assist del protagonista per lui, e suoi per il protagonista. */
  assistA: number;
  assistDa: number;
  primoAssist: number | null;
  ricordi: Array<{ r: number; x: string }>;
}

/** Arco di Villorba: andata, lunedì in sala video, ritorno. */
export interface Arco {
  /** Com'è andata l'azione dell'andata. */
  andata: null | 'gol' | 'assist' | 'velo' | 'parata' | 'chiamata' | 'tiro_ko' | 'uomo_perso' | 'fuori';
  /** Vantaggio tenuto da parte per la prima azione condivisa. */
  schema: boolean;
  video: number | null;
  ritorno: null | 'riuscito' | 'fallito' | 'allenamento';
}

export interface Profile {
  avatar?: Avatar;
  nome: string;
  cognome: string;
  eta: number;
  maglia: number;
  corso: string;
  ruolo: Role;
  skills: Skills;
}

export interface Team { id: string; name: string; short: string }
export interface SnapshotRound { round: number; date: string; home: string; away: string; fixtureId: string }
export interface Snapshot { season: string; note: string; cus: string; teams: Team[]; rounds: SnapshotRound[] }

/** Gara di campionato: hg/ag restano null finché non è giocata. */
export interface MatchRec { id: string; round: number; home: string; away: string; hg: number | null; ag: number | null }

/** `con`: il compagno dell'azione, marcatore se l'assist è tuo, assistente se il gol è tuo. */
export interface Goal { min: number; noi: boolean; io?: 'gol' | 'assist'; con?: string }

/** Come il protagonista ha vissuto una giornata. */
export type Posto = 'campo' | 'panchina' | 'tribuna' | 'u23' | 'infortunato' | 'squalificato' | 'malato';

export interface CusGame {
  round: number;
  matchId: string;
  posto: Posto;
  goals: Goal[];
  gol: number;
  assist: number;
  parate: number;
  errore: boolean;
  nota: string;
  /** Distinta simulata: chiavi della rosa, «tu» per il protagonista. */
  convocati?: string[];
  quintetto?: string[];
}

/** Condizione al momento di una scena. */
export type Condizione = 'ok' | 'u23' | 'ko' | 'squal';

export interface Fx {
  fiducia?: number;
  energia?: number;
  studio?: number;
  morale?: number;
  /** Bonus forma per la prossima convocazione (−0,10…+0,10). */
  forma?: number;
  flag?: string | string[];
  unflag?: string;
  /** Giornate con il gruppo Under 23. */
  u23?: number;
  infortunio?: number;
  squalifica?: number;
  malattia?: boolean;
  /** Richiamo differito: scena promessa fra «dopo» giornate. */
  seguito?: { id: string; dopo: number };
  /** Bonus alla convocazione CNU. */
  cnu?: number;
  /** Punti extra alla propria squadra di casacche. */
  mepo?: number;
  /** Variazione dell'intesa con il compagno della scena. */
  intesa?: number;
  /** Frase breve per il racconto finale («l'anno in cui…»). */
  memo?: string;
  /** Peso dell'episodio nel racconto finale. */
  memoPeso?: number;
}

export interface Outcome { p: number; testo: string; fx: Fx }

export interface Choice {
  label: string;
  labelPortiere?: string;
  /** Indicazione qualitativa del rischio, mostrata prima di scegliere. */
  rischio: string;
  /** Abilità che sposta il peso del primo esito. */
  abil?: SkillKey;
  esiti: Outcome[];
}

export type Categoria = 'allenamento' | 'universita' | 'trasferta' | 'serata' | 'infortuni' | 'social' | 'u23' | 'derby' | 'cnu' | 'mepo' | 'spogliatoio';

export interface Cond {
  minR?: number;
  maxR?: number;
  /** Solo in queste giornate. */
  giornate?: number[];
  ruoli?: Role[];
  flag?: string[];
  noFlag?: string[];
  stati?: Condizione[];
  /** Solo se la prossima gara è in trasferta (true) o in casa (false). */
  fuori?: boolean;
  /** Scena da tribuna o da panchina, dopo la convocazione. */
  posto?: Array<'tribuna' | 'panchina'>;
  min?: Partial<Meters>;
  max?: Partial<Meters>;
}

export interface EventCard {
  id: string;
  cat: Categoria;
  titolo: string;
  testo: string;
  /** Variante del testo per il portiere. */
  testoPortiere?: string;
  peso: number;
  cond?: Cond;
  cooldown?: number;
  max?: number;
  /** Fuori dal pool: compare solo se pianificata o richiamata. */
  soloRichiamo?: boolean;
  scelte?: Choice[];
  /** Situazione non interattiva: esito automatico. */
  auto?: Outcome[];
  storia?: string;
  /** Compagno reale citato con {compagno}: solo in scene neutre o positive. */
  compagno?: Funzione;
  tono?: 'positivo' | 'neutro';
  /** Messaggi simulati del «Gruppo squadra», mostrati prima del testo. */
  chat?: ChatMsg[];
  /** Post simulato di «Dal parquet». */
  feed?: string;
}

/** Messaggio di fantasia: mittenti solo il Mepo o compagni inventati. */
export interface ChatMsg { da: string; ora: string; x: string }

export interface MatchOutcome {
  testo: string;
  /** Rete del CUS nata dall'azione; `compagno` = segna lui senza un tuo assist. */
  gol?: 'io' | 'assist' | 'squadra' | 'compagno';
  /** Esito dell'arco di Villorba. */
  arco?: NonNullable<Arco['andata']> | 'riuscito' | 'fallito';
  /** Rete subita per l'azione. */
  subito?: boolean;
  parata?: boolean;
  errore?: boolean;
  /** Moltiplicatori dei gol attesi nel tempo che resta. */
  noi?: number;
  loro?: number;
  fx: Fx;
}

export interface MatchChoice {
  label: string; rischio: string; abil: SkillKey; base: number; ok: MatchOutcome; ko: MatchOutcome;
  /** La riuscita dipende dall'intesa con il compagno, non da un'abilità. */
  intesa?: boolean;
}

export interface MatchAction {
  id: string;
  ruoli: Role[] | 'tutti';
  /** Minuto di gioco in cui si ferma la partita (futsal: 40 minuti). */
  minuto: number;
  /** Differenza reti ammessa (noi − loro) al momento dell'azione. */
  diff: [number, number];
  titolo: string;
  testo: string;
  testoPortiere?: string;
  peso: number;
  soloRichiamo?: boolean;
  scelte: MatchChoice[];
  compagno?: Funzione;
  tono?: 'positivo' | 'neutro';
  /** Schema da disegnare sulla miniatura tattica. */
  schema?: 'diagonale' | 'diagonale_porta' | 'ritorno';
}

export type DiaryKind = 'esito' | 'conv' | 'partita' | 'esame' | 'cnu' | 'mepo' | 'nota' | 'u23' | 'salute' | 'verdetto';
export interface IntesaDelta { chiave: string; delta: number; valore: number }

export interface DiaryEntry {
  r: number;
  k: DiaryKind;
  x: string;
  /** Variazioni esatte degli indicatori. */
  d?: Partial<Meters>;
  /** Gara collegata. */
  m?: string;
  /** Posto del protagonista (voci di convocazione). */
  p?: Posto;
  titolo?: string;
  /** Scelta fatta dal giocatore (voci di esito). */
  scelta?: string;
  /** Variazioni dell'intesa: la causa è la riga stessa. */
  i?: IntesaDelta[];
}

export interface Memo { r: number; x: string; peso: number }

export interface PendingScene {
  kind: 'scena';
  id: string;
  eventId: string;
  round: number;
  comp: 'B' | 'CNU' | 'MEPO' | 'U23' | 'UNI';
}
export interface PendingAction {
  kind: 'azione';
  id: string;
  actionId: string;
  round: number;
  matchId: string;
  minuto: number;
  noi: number;
  loro: number;
  comp: 'B' | 'SPAREGGIO';
  /** Chi è in campo in questa sequenza (chiavi della rosa, «tu» compreso). */
  inCampo?: string[];
  /** Compagno dell'azione; `sostituto` se il titolare del ruolo narrativo manca. */
  compagno?: string;
  sostituto?: boolean;
}
export interface PendingReport { kind: 'resoconto'; id: string; round: number; from: number; to: number }
export interface PendingEnd { kind: 'finale'; id: string }
export type Pending = PendingScene | PendingAction | PendingReport | PendingEnd;

export interface CupGame { fase: string; avversario: string; noi: number; loro: number; rigori?: [number, number]; posto: Posto | 'assente'; gol: number; assist: number; parate: number }

export interface CnuState {
  attivo: boolean;
  eliminato: boolean;
  vinto: boolean;
  bonus: number;
  gare: CupGame[];
  convocazioni: number;
  presenze: number;
  gol: number;
  assist: number;
}

export interface MepoState {
  squadra: string;
  punti: Record<string, number>;
  prove: Array<{ prova: number; presente: boolean; punti: Record<string, number>; nota: string }>;
  finale: null | { avversaria: string; noi: number; loro: number; spareggio?: string; vinta: boolean; presente: boolean };
  vinta: boolean;
  decisivo: boolean;
  presenze: number;
  gol: number;
}

export interface ExamState {
  materie: string[];
  superati: string[];
  tentativi: number;
  bocciature: number;
  /** Giornate con un appello ancora da sostenere. */
  appelli: number[];
  recuperi: number;
  /** L'appello della giornata è già stato sostenuto in una scena. */
  fatto: number[];
}

export interface Stats {
  convocazioni: number;
  presenze: number;
  panchine: number;
  tribune: number;
  gol: number;
  assist: number;
  parate: number;
  porteInviolate: number;
  errori: number;
  u23Passaggi: number;
  u23Presenze: number;
  infortuni: number;
  squalifiche: number;
  serate: number;
  ritardi: number;
}

export interface Playout { home: string; away: string; hg: number; ag: number; rigori?: [number, number]; vincente: string }

export interface GameState {
  schemaVersion: number;
  contentVersion: string;
  seed: string;
  /** Stato del generatore: estrazioni fatte per ciascun flusso. */
  rng: { calendario: number; partite: number; eventi: number };
  profile: Profile;
  mode: Mode;
  season: string;
  /** Rosa congelata all'inizio della carriera. */
  rosa: { versione: string; giocatori: RosterPlayer[] };
  compagni: Compagno[];
  arco: Arco;
  teams: Team[];
  /** Forze di fantasia, sorteggiate a inizio carriera. */
  forza: Record<string, { att: number; dif: number }>;
  matches: MatchRec[];
  /** Giornata in lavorazione (1…22), 23 = spareggio, 24 = stagione finita. */
  round: number;
  step: number;
  /** Passi risolti della giornata, per non ripeterli. */
  phase: string;
  meters: Meters;
  forma: number;
  flags: string[];
  /** Scene già uscite: id -> giornate in cui sono comparse. */
  usati: Record<string, number[]>;
  ultimaCat: string;
  coda: Array<{ id: string; round: number }>;
  indisponibile: null | { tipo: 'infortunio' | 'squalifica' | 'malattia'; gare: number };
  u23: null | { gare: number; obiettivo: string };
  u23Cooldown: number;
  tribuneDiFila: number;
  cusGames: CusGame[];
  live: null | { matchId: string; round: number; posto: Posto; goals: Goal[]; minuto: number; spareggio?: boolean; convocati?: string[]; quintetto?: string[] };
  cnu: CnuState;
  mepo: MepoState;
  esami: ExamState;
  stats: Stats;
  diario: DiaryEntry[];
  memi: Memo[];
  /** Indice del diario da cui parte la schermata corrente. */
  feedFrom: number;
  pending: Pending | null;
  playout: Playout | null;
  decisioni: number;
  storico: Array<{ r: number; id: string; scelta: number }>;
  finita: boolean;
}

export type Action =
  | { type: 'scegli'; id: string; scelta: number }
  | { type: 'avanti'; id: string };
