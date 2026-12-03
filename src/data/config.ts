// Configurazione del gioco: modifica qui senza toccare il resto del codice.

export interface Tic {
  id: string;
  /** descrizione per pagelle e scheda giocatore */
  descrizione: string;
  /** fumetto che compare sopra l'omino in campo */
  fumetto: string;
  /** riga del cronista; {giocatore} viene sostituito */
  cronaca: string;
}

export const config = {
  /** true = nomi veri della rosa; false = tutti con soprannome inventato */
  usaNomiReali: true,

  /**
   * Giocatori che preferiscono restare fuori: id (slug del sito, es. "tesser-alvise")
   * oppure numero di maglia. Compariranno con un soprannome inventato.
   */
  esclusi: [] as (string | number)[],

  /** soprannomi usati per gli esclusi (o per tutti se usaNomiReali è false) */
  soprannomi: [
    'Il Fuorisede', 'Matricola', 'Erasmus', 'Il Laureando', 'Fuoricorso', 'Il Pendolare',
    'Mensa', 'Biblioteca', 'Appello', 'Sessione', 'Il Tesista', 'Crediti', 'Libretto',
    'Aula Magna', 'Lo Stagista', 'Tirocinio', 'Il Rappresentante',
  ],

  /**
   * Tic assegnati a caso all'apertura del gioco.
   * Solo gioco e vita universitaria: mai fisico, origini, genere o vita privata.
   */
  tic: [
    { id: 'treno', descrizione: "controlla l'orario del treno", fumetto: '🚆 17:42?', cronaca: "{giocatore} controlla l'orario del treno. Il regionale non aspetta." },
    { id: 'esame', descrizione: "si ferma a ripassare per l'esame", fumetto: '📖 Analisi 2', cronaca: '{giocatore} ripassa le derivate tra un passaggio e l\'altro.' },
    { id: 'esulta', descrizione: 'esulta troppo presto', fumetto: 'GOOOL! (forse)', cronaca: '{giocatore} esulta già. Il pallone non è ancora partito.' },
    { id: 'dammela', descrizione: 'chiede sempre palla e poi la passa indietro', fumetto: 'Dammela! …tieni', cronaca: '{giocatore} chiede palla con convinzione. Per ridarla indietro.' },
    { id: 'appunti', descrizione: 'prende appunti sugli schemi del mister', fumetto: '✏️ schema 4', cronaca: '{giocatore} prende appunti. Lo schema 4 non esiste.' },
    { id: 'mensa', descrizione: 'pensa a cosa c\'è in mensa', fumetto: '🍝 pasta al pomodoro?', cronaca: '{giocatore} pensa al menù della mensa. Oggi pasta.' },
    { id: 'wifi', descrizione: 'cerca il Wi-Fi del palazzetto', fumetto: '📶 eduroam…', cronaca: '{giocatore} cerca eduroam. Nemmeno il Wi-Fi prende.' },
    { id: 'tattico', descrizione: 'spiega la tattica agli avversari', fumetto: 'Voi due qui, ok?', cronaca: '{giocatore} spiega la tattica. Agli avversari, che ringraziano.' },
    { id: 'tacco', descrizione: 'vuole fare sempre il colpo di tacco', fumetto: 'Di tacco!', cronaca: '{giocatore} medita un colpo di tacco. Meditazione lunga.' },
    { id: 'crediti', descrizione: 'conta i CFU mancanti', fumetto: '🎓 mancano 12 CFU', cronaca: '{giocatore} conta i CFU che mancano. Sono più dei gol subiti.' },
    { id: 'saluta', descrizione: 'saluta il pubblico (tre persone)', fumetto: '👋 ciao mamma', cronaca: '{giocatore} saluta il pubblico: tutti e tre ricambiano.' },
    { id: 'parastinchi', descrizione: 'sistema i parastinchi nei momenti chiave', fumetto: 'un attimo…', cronaca: '{giocatore} sistema i parastinchi. Proprio adesso.' },
  ] as Tic[],

  /**
   * Tic fissi per giocatore (id → id del tic). Se vuoto i tic sono assegnati a caso.
   * Esempio: { 'tesser-alvise': 'treno' }
   */
  ticPersonalizzati: {} as Record<string, string>,

  /** quintetto proposto alla prima partita (id dei giocatori) */
  quintettoIniziale: ['safi-saif-edine', 'tesser-alvise', 'davide-filippi', 'mattia-vaia', 'damiano-loperfido'],

  /**
   * Avversarie tra cui si sorteggia (nomi come in cus.json → avversarie).
   * Vuoto = tutte le squadre della Serie B del calendario reale.
   */
  avversarie: [] as string[],

  /**
   * Animazioni: 'piene' oppure 'ridotte' (niente shake, flash, ralenti, tendine e coriandoli).
   * Se il telefono chiede "riduci movimento" (prefers-reduced-motion) diventano comunque ridotte.
   */
  animazioni: 'piene' as 'piene' | 'ridotte',

  /** durata di una partita, in secondi */
  durataPartita: 90,
};
