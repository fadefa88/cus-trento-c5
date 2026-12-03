// Tutti i testi del gioco. Segnaposto disponibili (dove sensato):
// {giocatore} {portiere} {mister} {marcatore} {avversario} {gf} {gs} {campo} {dignita} {passaggi}
// Tono: autoironia affettuosa. Si scherza su risultati, sfortuna e vita universitaria, mai sulle persone.
// Avversarie e arbitri sempre senza nomi e con rispetto: sono forti loro.

export type EffettoImprevisto =
  | 'esce' // il giocatore lascia il campo per un po': si gioca in 4
  | 'fermo' // il giocatore resta fermo qualche secondo
  | 'vaga' // il giocatore se ne va verso la linea laterale
  | 'palla_persa' // palla agli avversari: contropiede
  | 'palla_sgonfia' // i prossimi passaggi sono lenti (più intercetti)
  | 'cono' // il giocatore viene sostituito da un cono
  | 'cane' // un cane in campo che rincorre il pallone
  | 'porta_piccola' // la porta avversaria si restringe
  | 'porta_grande' // raro: la porta avversaria si allarga
  | 'metro_zero' // azzera il tiki-taka-metro
  | 'metro_bonus' // +2 al tiki-taka-metro
  | 'buio' // salta la luce
  | 'cronometro' // il cronometro va avanti di 5 secondi
  | 'avversari_fermi' // gli avversari si fermano per un attimo
  | 'al_portiere' // la palla torna al nostro portiere
  | 'scambio' // il giocatore si scambia posto con un compagno
  | 'autogol'; // il giocatore segna nella nostra porta: gol per loro

export interface Imprevisto {
  testo: string;
  effetto: EffettoImprevisto;
}

export const imprevisti: Imprevisto[] = [
  { effetto: 'esce', testo: '{giocatore} ha lezione alle 8:30: esce. Si gioca in 4.' },
  { effetto: 'esce', testo: '{giocatore} deve stampare la tesi: la copisteria chiude alle 19. Si gioca in 4.' },
  { effetto: 'esce', testo: '{giocatore} corre al ricevimento del professore: è solo oggi, dalle 18 alle 18:05.' },
  { effetto: 'esce', testo: '{giocatore} va a verbalizzare un esame. Torna con un 18 e tanta serenità.' },
  { effetto: 'palla_sgonfia', testo: 'Il pallone si sgonfia. Rotola con la voglia di un lunedì mattina.' },
  { effetto: 'palla_sgonfia', testo: 'Esce il pallone di riserva: quello del magazzino, annata incerta.' },
  { effetto: 'palla_sgonfia', testo: 'Il pallone ha preso una pallonata. Ora è un po\' giù di morale.' },
  { effetto: 'palla_persa', testo: 'Passaggio perfetto di {giocatore}… al fotografo. Bella foto, palla a loro.' },
  { effetto: 'palla_persa', testo: 'L\'arbitro fischia fallo contro {giocatore}. Non ha visto niente: per sicurezza.' },
  { effetto: 'palla_persa', testo: 'Rimessa laterale nostra. L\'arbitro la dà a loro, per simpatia.' },
  { effetto: 'palla_persa', testo: '{giocatore} si ferma a salutare il pubblico. Il pubblico (3 persone) indica il pallone, che intanto è loro.' },
  { effetto: 'cono', testo: 'Il mister {mister} fa un cambio: esce {giocatore}, entra un cono. Tatticamente regge.' },
  { effetto: 'cono', testo: 'Il mister {mister} prova lo schema col cono. Al posto di {giocatore}. Il cono si smarca meglio.' },
  { effetto: 'cane', testo: 'Invasione di campo: un cane. Tocca il pallone meglio di noi.' },
  { effetto: 'cane', testo: 'Rientra in campo il cane. Pare voglia fare il provino.' },
  { effetto: 'fermo', testo: '{giocatore} si ferma ad allacciarsi la scarpa. Doppio nodo, con calma.' },
  { effetto: 'fermo', testo: '{giocatore} si ferma a ripassare: domani c\'è l\'appello.' },
  { effetto: 'fermo', testo: '{giocatore} risponde a una mail del professore. In campo.' },
  { effetto: 'fermo', testo: '{giocatore} riceve la notifica "Esiti pubblicati". Momento delicato, non disturbare.' },
  { effetto: 'vaga', testo: '{giocatore} controlla l\'orario del treno e si avvia verso l\'uscita.' },
  { effetto: 'vaga', testo: '{giocatore} va a prendere la borraccia. Quella in panchina, dall\'altra parte.' },
  { effetto: 'porta_piccola', testo: 'La porta avversaria ha sentito "CUS Trento" e si è ristretta.' },
  { effetto: 'porta_piccola', testo: 'La porta si mette il cappotto: sembra più piccola. Fa freddo a Trento.' },
  { effetto: 'porta_grande', testo: 'La porta avversaria si distrae col telefono e si allarga. Occasione!' },
  { effetto: 'metro_zero', testo: 'Il tiki-taka-metro va in aggiornamento di sistema. Si riparte da zero.' },
  { effetto: 'metro_zero', testo: '{giocatore} sbaglia l\'orario dello schema: il tiki-taka riparte da capo.' },
  { effetto: 'metro_bonus', testo: '{giocatore} fa una finta così bella che vale due passaggi.' },
  { effetto: 'buio', testo: 'Salta la luce al palazzetto. Quando torna siamo ancora qui, purtroppo.' },
  { effetto: 'cronometro', testo: 'Il cronometrista manda avanti di 5 secondi: ha la cena in forno.' },
  { effetto: 'avversari_fermi', testo: 'Gli avversari si fermano a fare i complimenti a {giocatore}. Che signori.' },
  { effetto: 'avversari_fermi', testo: 'Gli avversari si fermano a rivedere il replay del gol di prima. Comprensibile.' },
  { effetto: 'al_portiere', testo: '{giocatore} chiede palla, la riceve e la ridà subito a {portiere}. Tradizione.' },
  { effetto: 'scambio', testo: '{giocatore} e un compagno si scambiano posizione: hanno letto la lavagna al contrario.' },
  // il social media manager (personaggio inventato: nessuna persona reale)
  { effetto: 'fermo', testo: 'Il social media manager entra in campo: "{giocatore}, rifacciamo la storia? Era mossa."' },
  { effetto: 'buio', testo: 'Il social media manager accende la ring light a bordo campo. Accecati tutti, soprattutto noi.' },
  { effetto: 'palla_persa', testo: '{giocatore} si gira verso il telefono del social media manager. Ottimo profilo. Palla a loro.' },
  { effetto: 'avversari_fermi', testo: 'Il social media manager chiede un selfie agli avversari. Accettano: che signori.' },
  { effetto: 'metro_zero', testo: 'Il social media manager: «Ragazzi, rifate l’azione in verticale, per i reel». Tiki-taka da capo.' },
  { effetto: 'cronometro', testo: "Il social media manager fa partire la diretta: per l'emozione il cronometrista salta 5 secondi." },
  // autogol
  { effetto: 'autogol', testo: 'Autogol di {giocatore}. Un tiro finalmente imparabile: peccato fosse la nostra porta.' },
  { effetto: 'autogol', testo: '{giocatore} anticipa tutti, anche {portiere}. Autogol. Il gesto tecnico era notevole.' },
  { effetto: 'autogol', testo: 'Retropassaggio di {giocatore} a {portiere}. Troppo preciso: autogol.' },
];

export type AnimContropiede = 'corsa' | 'passeggiata' | 'pallonetto' | 'tiki' | 'tunnel';

export interface GagContropiede {
  testo: string;
  anim: AnimContropiede;
}

export const gagContropiede: GagContropiede[] = [
  { anim: 'corsa', testo: 'Contropiede: tre passaggi, gol. Sono forti loro.' },
  { anim: 'passeggiata', testo: 'L\'attaccante avversario arriva in porta camminando. Rispetta il nostro ritmo.' },
  { anim: 'pallonetto', testo: 'Pallonetto da centrocampo. {portiere} lo accompagna con lo sguardo, ammirato.' },
  { anim: 'tiki', testo: 'Fanno tiki-taka loro. A noi il metro, a loro il gol.' },
  { anim: 'tunnel', testo: 'Tunnel a {giocatore}. Poi a un altro. Poi gol.' },
  { anim: 'corsa', testo: '{portiere} esce in uscita bassa. Dalla parte sbagliata.' },
  { anim: 'passeggiata', testo: 'Gol avversario mentre {giocatore} spiega all\'arbitro che era fallo.' },
  { anim: 'pallonetto', testo: 'Il loro portiere rinvia lungo. Rimbalzo, gol. Applausi sinceri.' },
  { anim: 'tiki', testo: 'Azione da manuale. Il manuale gliel\'abbiamo prestato noi.' },
  { anim: 'corsa', testo: 'Contropiede uno contro zero. Lo sbagliano? No.' },
  { anim: 'tunnel', testo: '{giocatore} prova a fermarlo col pensiero. Non funziona.' },
  { anim: 'passeggiata', testo: 'Il nostro pubblico (3 persone) applaude. Applaude il loro gol, ma con affetto.' },
  { anim: 'corsa', testo: '{portiere} chiama "mia!". Era loro.' },
];

export const parateMiracolo = [
  'MIRACOLO di {portiere}! Para anche lui, stupito quanto noi.',
  '{portiere} para! Si guarda le mani per controllare che siano sue.',
  'Parata di {portiere}. Il pubblico (3 persone) è in piedi. Due, uno era già in piedi.',
];

export interface SchivataTesto {
  id: string;
  testo: string;
}

/** una riga del cronista per ogni schivata della porta (vedi game/goal.ts) */
export const schivate: Record<string, string[]> = {
  lato: ['La porta scivola di lato. Con eleganza.', 'La porta fa un passo a sinistra. O a destra. Comunque non lì.'],
  salto: ['La porta salta! Il pallone le passa sotto.', 'La porta fa un salto da pallavolista. Muro.'],
  piccola: ['La porta si rimpicciolisce: adesso è da hockey.', 'La porta trattiene il fiato e diventa minuscola.'],
  spalle: ['La porta si gira di spalle. Non vuole vedere.', 'La porta ci dà le spalle. Lo fanno in tanti.'],
  caffe: ['La porta esce a prendersi un caffè. Macchiato.', 'Pausa caffè della porta. Rientra quando ha finito.'],
  indietro: ['La porta fa retromarcia fino agli spogliatoi.', 'La porta indietreggia. Il pallone esce sul fondo.'],
  sipario: ['La porta si apre a sipario: il pallone passa in mezzo.', 'La porta si divide in due. Tecnicamente non è più una porta.'],
  tuffo: ['La porta si tuffa e para da sola.', 'La porta si tuffa. Il loro portiere applaude.'],
  teletrasporto: ['La porta si teletrasporta dall\'altra parte.', 'La porta sparisce e ricompare altrove. Magia, o regolamento.'],
  svenuta: ['La porta finge uno svenimento. L\'arbitro lascia correre.', 'La porta si sdraia. Il pallone le passa sopra.'],
  nascosta: ['La porta si nasconde dietro il portiere.', 'La porta si fa piccola dietro al portiere. Tattica difensiva raffinata.'],
  paralizzata: ['La porta resta paralizzata dalla paura!', 'La porta si blocca: non se l\'aspettava.'],
};

export const cronaca = {
  inizio: 'Si riparte dal consueto 0-3.',
  calcioInizioCus: 'Palla al centro, tutti fermi. Tocca un compagno per il calcio d’inizio.',
  calcioInizioAvv: 'Calcio d’inizio per {avversario}. Tocca la palla quando se la passano: proviamo a rubarla.',
  rubata: [
    '{giocatore} intercetta! Palla nostra. Increduli anche loro.',
    'Palla rubata da {giocatore}. Il pubblico (3 persone) si alza.',
    '{giocatore} legge il passaggio e se lo prende. Chi l’ha allenato?',
  ],
  rubataFallita: [
    'Troppo lontani: nessuno dei nostri arriva sulla palla.',
    '{giocatore} ci prova, ma il pallone è già passato.',
    'Tentativo di pressing. Gli avversari ringraziano per la compagnia.',
  ],
  caneIntercetta: 'Il cane intercetta! Poi la restituisce. È dei nostri.',
  respintaPorta: 'Respinta della porta. Si è parata da sola.',
  portaNascosta: 'Para il portiere, con la porta nascosta dietro.',
  stordita: 'TIKI-TAKA! La porta è stordita: ferma 2 secondi!',
  passaggioIntercettato: [
    'Passaggio intercettato. Linea di passaggio letta da loro, non da noi.',
    'Il passaggio di {giocatore} trova un avversario. Lo trova benissimo.',
    'Intercetto. Era un passaggio, è diventato un regalo.',
  ],
  palloneRubato: [
    'Pressing avversario: {giocatore} perde palla. Doveva passarla, dice il senno di poi.',
    '{giocatore} tiene palla un secondo di troppo. Anche due.',
    'Palla rubata a {giocatore}. Con educazione, ma rubata.',
  ],
  tiroFuori: ['Tiro di {giocatore}: fuori.', '{giocatore} calcia: sul fondo. Applaude solo lui.', 'Conclusione di {giocatore}. Conclusione è una parola grossa.'],
  parataPortiere: ['Para il loro portiere. Facile, purtroppo.', 'Il portiere avversario blocca. Neanche si sporca.'],
  rimessaNostra: ['Rimessa dal fondo, la riprende {giocatore}. Si ricomincia.', 'Il pallone torna a {giocatore}. Pazienza: proviamo ancora.'],
  tiroIndietro: '{giocatore} ci ripensa: il tiro all\'indietro non vale.',
  passaggioVuoto: 'Passaggio al nulla. Il nulla non c\'era.',
  rientro: '{giocatore} è tornato in campo. Di nuovo in 5!',
  conoEsce: 'Il cono torna in panchina. Rientra {giocatore}. Il cono era meglio in fase difensiva.',
  timeout: [
    'Time-out {mister}: "Ragazzi, l\'obiettivo era non prenderne tre. Ripartiamo."',
    'Time-out {mister}: "Passatevela. Tra di noi, intendo."',
    'Time-out {mister}: "Calma. Il treno parte alle 19, abbiamo tempo."',
    'Time-out {mister}: "Ricordate lo schema? Neanche io. Fate tiki-taka."',
    'Time-out {mister}: "La porta scappa? Allora noi andiamo più veloci di lei."',
    'Time-out {mister}: "Bravi tutti. Davvero. Ma adesso segniamo."',
  ],
  recupero: 'Pareggio! L\'arbitro concede 5 minuti di recupero. Agli altri.',
  fine: ['Triplice fischio. Si torna a studiare.', 'Finisce qui. La sessione invece continua.', 'Fischio finale. Dignità: in elaborazione.'],
  gol: ['GOOOOL! {marcatore}! Non è un errore di stampa!', 'GOL DI {marcatore}! Il palazzetto (3 persone) esplode!', 'RETE DEL CUS! {marcatore}! Qualcuno avverta la segreteria!'],
  tabelloneSbaglia: 'Il tabellone assegna il gol agli altri. Per abitudine.',
  tabelloneCorregge: 'Il tabellone corregge. Controvoglia.',
};

/** fumetti sopra gli omini (oltre a quelli dei tic in config.ts) */
export const fumetti = {
  esultaPresto: 'GOOOL! (forse)',
  guarda: '…',
  esce: '📚 scusate!',
  vaga: '🚆 il treno!',
  autogol: '…ops',
};

/** scritte a tutto schermo durante la partita */
export const sovraimpressioni = {
  gol: 'GOL DI',
  timeout: 'TIME-OUT',
  timeoutSotto: 'Parla il mister',
  recupero: 'PAREGGIO!',
  recuperoSotto: "+5' di recupero (per loro)",
  tempoRecupero: "+5' (loro)",
  hint: 'Tocca un compagno col cerchio verde per passare · Trascina verso la porta per tirare',
  erroreSistema: 'errore di sistema?',
};

/**
 * L'Aquila del CUS, la mascotte. Segnaposto: {giocatore}, {mister}.
 * Stesso tono del resto: autoironia, mai battute su fisico, origini, genere o vita privata.
 */
export const aquila = {
  /** schermata iniziale: si presenta e si scusa in anticipo */
  presentazione: [
    "Ciao! Sono l'Aquila del CUS Trento. Vi chiedo scusa in anticipo per lo 0-3.",
    "Benvenuti! Sono la mascotte. Lo 0-3 non è colpa mia: c'era già quando sono arrivata.",
    'Piacere, Aquila. Volo alto, segno poco. Come la squadra.',
    'Prima che chiediate: sì, si parte da 0-3. No, non so perché. Scusate.',
    "Sono l'Aquila del CUS. Porto fortuna. Più o meno. Soprattutto meno.",
  ],
  /** fischio d'inizio */
  fischio: [
    'Tranquilli, è solo 0-3.',
    'Tranquilli, è solo 0-3. Ne abbiamo visti di peggiori.',
    'Tranquilli, è solo 0-3. Respiriamo tutti insieme.',
    'Tranquilli, è solo 0-3. Si riparte da qui!',
  ],
  /** gol subito: si copre gli occhi con le ali */
  golSubito: [
    'Non guardo. Non guardo!',
    'Ditemi quando è finita.',
    'Ho gli occhi chiusi: per me è ancora 0-3.',
    'Bravi loro. Davvero. Che rabbia.',
    'Questo lo chiamiamo "gol didattico".',
  ],
  /** tiki-taka a 5: tifo e saltelli */
  tiki: [
    'Tiki-taka! Cinque passaggi! Mamma, guarda!',
    'Passaggio, passaggio, passaggio... TIRA!',
    'La porta dorme: è il momento!',
    'Cinque di fila! Chiamate il telegiornale!',
  ],
  /** gol del CUS: piange di gioia, perde piume, fa la ola da sola */
  golCus: [
    'GOOOL! Sto piangendo. Di gioia. Credo.',
    "Abbiamo segnato! Perdo le piume dall'emozione!",
    'Faccio la ola. Da sola. Non importa!',
    'GOL! Qualcuno avvisi il tabellone.',
    'Non ci credo! Pizzicatemi le penne!',
  ],
  /** imprevisto: commenta con il nome del giocatore coinvolto */
  imprevisto: [
    'Ehm... {giocatore}? Tutto bene?',
    '{giocatore}, il campo è da questa parte!',
    'Classico {giocatore}. Gli vogliamo bene lo stesso.',
    'Me lo segno sul taccuino: {giocatore}, imprevisto numero tanti.',
    'Niente paura: {giocatore} ha tutto sotto controllo. Credo.',
    'Applausi per {giocatore}, che comunque ci ha provato.',
  ],
  /** fine partita: legge la scusa del mister con aria solenne */
  fine: [
    'Ehm ehm. Comunicato ufficiale di {mister}.',
    'Silenzio, prego. Leggo le parole di {mister}.',
    'Con la dovuta solennità, il pensiero di {mister}:',
    'Mi sistemo le piume. Parla {mister}:',
  ],
  /** tocco sull'Aquila */
  tocco: {
    starnuto: ['Etciù! Scusate, sono allergica alle sconfitte.', 'Etciù! Sono le piume, giuro.'],
    offesa: ['Ehi! Le penne non si toccano.', 'Hmpf. Non vi parlo più. Per due secondi.', 'Sono una mascotte seria, io.'],
    svenuta: ['Ah... troppa emozione...', 'Un tocco così... non me lo aspettavo...'],
  },
  /** dopo 10 tocchi */
  easterEgg: ["Dieci tocchi! Ecco il mio giro d'onore. Non ditelo al mister.", 'Hai trovato il giro segreto. Ora sai volare anche tu. Quasi.'],
  /** timbro sul giornale del post-partita */
  timbri: { sconfitta: 'SCONFITTA', pareggio: 'PAREGGIO', vittoria: 'VITTORIA?!' },
};

/** schermate fuori dal campo */
export const interfaccia = {
  sottotitolo: 'Serie B 2026/27. Avversaria a sorteggio. Una porta che scappa.',
  giocaAncora: 'Gioca ancora',
  cambiaQuintetto: 'Cambia quintetto',
  menu: 'Menu',
  condividi: 'Condividi',
  capocannoniere: 'Capocannoniere CUS (tutte le tue partite)',
  testata: 'Il Corriere dello 0-3',
  edizione: 'edizione straordinaria',
  marcatoriVuoto: 'Marcatori CUS: nessuno (la porta era in pausa caffè)',
  marcatori: 'Marcatori CUS: ',
  furbizia: 'Furbizia della porta avversaria',
  panchina: 'In panchina: Mister ',
  copiato: 'Testo copiato: incollalo dove vuoi.',
  achievementSegreto: 'Achievement segreto. Sembra impossibile.',
  max4: 'Massimo 4 di movimento: togline uno prima.',
};

/** titoli di giornale satirici dopo la partita (almeno 40 in totale) */
export const titoli = {
  sconfittaLarga: [
    'CUS-{avversario} {gf}-{gs}: "Abbiamo visto la porta", giurano i testimoni',
    '{gs} gol subiti, ma lo 0-3 iniziale era ancora peggio. Più o meno',
    'Il CUS perde {gf}-{gs}, gli statistici chiedono una calcolatrice più grande',
    'Notte fonda al {campo}: il tabellone chiede ferie',
    '{avversario} passeggia, il CUS prende appunti. Esame a febbraio',
    'Goleada {avversario}: il mister {mister} chiede la revisione del calendario',
    '{gf}-{gs}: il CUS Trento mantiene la sua coerenza',
    'Il pallone visto più volte in fondo alla rete: il nostro',
    'Il CUS perde, ma l\'atmosfera in spogliatoio resta ottima. Anche lì si perde la chiave',
    '"Stavamo prendendo le misure": il CUS prende le misure fino al {gs}° gol',
    'Il CUS chiude in 5 contro 5. In 4 contro 5 alcuni minuti. Contro la porta, sempre',
    '{avversario} ringrazia per l\'ospitalità. Il CUS ringrazia per la pazienza',
    'Tiki-taka-metro sotto zero: il CUS chiede di rifare il conteggio',
  ],
  sconfitta: [
    'Ci siamo quasi! Il CUS perde solo {gf}-{gs}, festa in mensa',
    'Sconfitta di misura (della misura sbagliata) col {avversario}',
    '{gf}-{gs}: il CUS si avvicina alla zona dignità',
    'Il CUS Trento lotta, crea, sbaglia. Poi perde, ma con stile',
    'Passivo contenuto: i tifosi (3) parlano di rinascita',
    '"Ottimo secondo tempo": peccato che fosse una partita sola',
    'Il CUS spaventa {avversario}. Per circa quattro secondi',
    'Prove di rimonta al {campo}. Le prove sono andate bene, la rimonta meno',
    'Il CUS Trento perde {gf}-{gs} e lo considera un risultato di prestigio',
    'Sconfitta onorevole: la porta avversaria chiede un time-out per lo spavento',
  ],
  conGol: [
    '{marcatore} segna e chiede il VAR per farselo convalidare',
    'Gol di {marcatore}: la segreteria lo registra come evento straordinario',
    '{marcatore} vede la porta ferma e non se lo fa ripetere. Lo dice a tutti',
    'La porta avversaria non si capacita: "{marcatore} mi ha presa di sorpresa"',
    '{marcatore} in gol: lo striscione "Ci credo" viene finalmente aperto',
    'Rete di {marcatore}, il CUS lo festeggia come uno scudetto. Giustamente',
  ],
  senzaGol: [
    'Zero gol fatti, ma tantissima intenzione',
    'Il CUS tira, la porta scappa: ricorso al giudice sportivo per "porta mobile"',
    'Le porte avversarie si muovono, il CUS resta fermo sullo 0',
    'Ci fanno lezione: 0 gol fatti, ma presenza registrata',
    'Nessun gol, ma {passaggi} passaggi riusciti: è un record? Chiediamo',
    'Il CUS non segna: la porta era impegnata altrove, a prendere un caffè',
  ],
  pareggioFinale: [
    'Pareggio {gf}-{gs}! Il recupero per loro non è bastato: incredulità al {campo}',
    '{gf}-{gs}: il CUS non perde. La segreteria verifica il regolamento',
  ],
  pareggio: [
    'PAREGGIO! Poi il recupero. Poi la realtà',
    'Il CUS pareggia e l\'arbitro concede 5 minuti agli altri: "Era giusto così"',
  ],
  vittoria: [
    'ERRORE DI SISTEMA: il CUS Trento vince {gf}-{gs}. Il tabellone chiede un tecnico',
    'Il CUS batte {avversario}: in città si parla di miracolo, in segreteria di ricorso',
    'Vittoria! Il mister {mister} non trova le scuse già scritte e improvvisa un discorso',
  ],
};

/** scuse post-partita del mister (firmate col suo nome) */
export const scuse = [
  'Abbiamo perso, ma abbiamo perso da squadra. Unita, compatta, sconfitta.',
  'Eravamo partiti bene. Purtroppo dallo 0-3.',
  'La porta si muoveva. Non è una scusa: è un dato.',
  'Il campo era bagnato. Non lo era, ma lo sembrava.',
  'Avevamo tre giocatori in sessione d\'esame. Gli altri due ci pensavano.',
  'Abbiamo preparato la partita nei minimi dettagli. Purtroppo era la partita sbagliata.',
  'Quando giochi alle 21 dopo un laboratorio di 4 ore, il pallone pesa il doppio.',
  'Loro sono forti. Noi siamo simpatici. Ognuno ha i suoi punti di forza.',
  'Il risultato non rispecchia quello che abbiamo visto. Abbiamo visto poco, è vero.',
  'Rifaremo tutto uguale: i ragazzi hanno dato tutto. Il problema è proprio quello.',
  'Ho chiesto tiki-taka e mi hanno capito tiki-take. Prendetene uno, prendetene otto.',
  'Il cono ha fatto il suo. Gli altri ci stanno lavorando.',
  'Abbiamo avuto le nostre occasioni. Le abbiamo anche viste passare.',
  'Il pallone era gonfiato a 0,6 atmosfere. Le nostre speranze a 0,5.',
  'L\'arbitro ha diretto bene. Purtroppo dirigeva anche verso la nostra porta.',
  'Siamo una squadra giovane. Ogni anno, da tanti anni.',
  'Il nostro obiettivo resta la salvezza. Della dignità.',
  'C\'era il sole negli occhi. Siamo al chiuso, ma c\'era.',
  'Abbiamo pagato le assenze: chi a lezione, chi in biblioteca, chi in coda in segreteria.',
  'Abbiamo giocato con la testa. Con la testa altrove, ma con la testa.',
  'Ripartiremo dalle cose buone: il riscaldamento è andato benissimo.',
  'Non cerco alibi. Li ho cercati, non li ho trovati, quindi non li cerco.',
  'Siamo stati puniti da piccoli episodi. Erano tanti, ma piccoli.',
  'Ai ragazzi ho detto: testa alta. Così si vede meglio il tabellone.',
  'Questa sconfitta ci servirà. Ne abbiamo già una collezione, ma questa ci servirà.',
  'Domani tutti in palestra. Prima però la lezione delle 8:30.',
];

export const scusePareggio = [
  'Un punto. Non so cosa farne, ma lo teniamo stretto.',
  'Pareggio. Lo avevamo preparato così, ma per sicurezza avevo scritto anche le scuse.',
];

export const scuseVittoria = [
  'Non ho scuse. Letteralmente: non me ne avevano mai chiesto per una vittoria. Grazie ragazzi.',
  'Non era previsto, ma l\'avevamo preparata così. Quasi.',
];

/** pagelle: scelta per fascia di voto */
export const pagelle: Record<string, string[]> = {
  '4': [
    'Ha visto la porta, la porta ha visto lui ed è scappata.',
    'Più palloni persi che appunti presi a lezione.',
    'Partita da rivedere. Magari con l\'audio spento.',
    'Pressato, ripressato, stirato. Si salva l\'impegno.',
  ],
  '5': [
    'Volenteroso. Il pallone un po\' meno.',
    'Ci prova, ci riprova. Rimandato a settembre.',
    'Il tic di cui sopra lo ha distratto. Anche il resto.',
    'Corre tanto. Spesso nella direzione giusta.',
  ],
  '5.5': [
    'Quasi sufficiente. Come certi esami: si può rifiutare.',
    'Ordinato e generoso. Poi arriva il pressing.',
    'Una buona trama di passaggi, peccato per il finale.',
    'Ha chiesto palla. Gliel\'hanno data. Poi è andata come è andata.',
  ],
  '6': [
    'Sufficiente. In questo contesto è una lode.',
    'Il più ordinato dei nostri. La concorrenza aiuta.',
    'Passaggi puliti. La porta ha comunque preferito scappare.',
    'Diciotto pieno, senza integrazione.',
  ],
  '6.5': [
    'Tiki-taka con personalità. La porta lo teme, e scappa.',
    'Ottimo in fase di possesso. La fase di gol è in aggiornamento.',
    'Ha giocato come se non fosse 0-3. Applausi.',
  ],
  '7': [
    'GOL! Una cosa vista raramente, da celebrare con moderazione. No, senza.',
    'Ha segnato. Lo dirà ai nipoti, che non ci crederanno.',
    'Ha trovato la porta ferma e l\'ha punita. Spietato.',
  ],
  '8': [
    'Doppietta. Il professore gli ha già offerto la tesi.',
    'Più gol lui oggi che noi in un mese. Rispetto.',
  ],
  portiere: [
    'Ha subito tanto, ma da ogni gol ha imparato qualcosa. Ha imparato tanto.',
    'Si è tuffato con convinzione. Spesso nel momento giusto. Ogni tanto.',
    'Ha guardato passare palloni da ogni angolazione. Ora è un esperto.',
    'Il più impegnato di tutti, suo malgrado.',
    'Ha parato quello che si poteva parare. Era poco, l\'ha parato.',
  ],
};

export const errore = {
  titolo: 'Risultato non previsto dal sistema',
  codice: 'ERR_VITTORIA_CUS (0x03)',
  righe: [
    'Il sistema ha rilevato una vittoria del CUS Trento.',
    'Questo evento non è presente nel database.',
    'Il tabellone è stato messo in quarantena per accertamenti.',
  ],
  bottone: 'Accetta l\'impossibile',
};

export interface AchievementDef {
  id: string;
  titolo: string;
  descrizione: string;
  segreto?: boolean;
}

export const achievements: AchievementDef[] = [
  { id: 'aquila', titolo: "Giro d'onore", descrizione: "Tocca l'Aquila 10 volte di fila.", segreto: true },
  { id: 'primo_sorriso', titolo: 'Primo sorriso stagionale', descrizione: 'Segna il tuo primo gol.' },
  { id: 'tiki_completo', titolo: 'Tiki-taka completo', descrizione: 'Riempi il tiki-taka-metro.' },
  { id: 'rubata', titolo: 'Palla rubata', descrizione: 'Ruba palla agli avversari durante il loro calcio d’inizio.' },
  { id: 'porta_ferma', titolo: 'Ho visto la porta ferma', descrizione: 'Tira quando la porta è stordita.' },
  { id: 'palo_caffe', titolo: 'Palo-traversa-caffè', descrizione: 'Fai uscire la porta per il caffè 3 volte.' },
  { id: 'otto_schivate', titolo: 'Collezionista di schivate', descrizione: 'Vedi 8 schivate diverse della porta.' },
  { id: 'cono', titolo: 'Passaggio al cono', descrizione: 'Passa la palla al cono. Ha gestito bene.' },
  { id: 'cane', titolo: 'Il migliore in campo', descrizione: 'Gioca una partita col cane in campo.' },
  { id: 'in_quattro', titolo: 'In 4 si gioca meglio', descrizione: 'Segna mentre un compagno è a lezione.' },
  { id: 'misura', titolo: 'Sconfitta di misura', descrizione: 'Perdi con due gol di scarto o meno.' },
  { id: 'pareggio', titolo: 'Recupero agli altri', descrizione: 'Raggiungi il pareggio. Goditelo, dura poco.' },
  { id: 'abbonato', titolo: 'Abbonato', descrizione: 'Gioca 5 partite. Il pubblico ora sono 4 persone.' },
  { id: 'giro_b', titolo: 'Tour della Serie B', descrizione: 'Affronta tutte le squadre della Serie B. Sono state tutte gentili.' },
  { id: 'dignita70', titolo: 'Dignità ritrovata', descrizione: 'Chiudi una partita con almeno 70 di Dignitometro.' },
  { id: 'vittoria', titolo: 'Errore di sistema', descrizione: 'Vinci una partita. Il sistema non era pronto.', segreto: true },
];

export const condivisione = {
  sconfitta: 'Partivo da 0-3, ho perso solo {gf}-{gs}. Dignità: {dignita}/100',
  pareggio: 'Partivo da 0-3 e ho pareggiato {gf}-{gs}. Poi il recupero. Dignità: {dignita}/100',
  vittoria: 'Partivo da 0-3 e ho VINTO {gf}-{gs}. Il sistema non ci crede. Dignità: {dignita}/100',
  coda: '#CUSTrento C5 – Si riparte dallo 0-3',
};

export const footer = 'Gioco satirico del CUS Trento C5 su se stesso';

/** sostituisce i segnaposto {chiave} */
export function fill(t: string, v: Record<string, string | number | undefined>): string {
  return t.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? String(v[k]) : m));
}
