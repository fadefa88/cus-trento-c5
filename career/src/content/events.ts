// Catalogo delle situazioni di CUS Career. Tutto immaginario: nessuna scena
// racconta fatti realmente accaduti né frasi realmente pronunciate.
//
// Per aggiungere una scena: nuova voce con id unico, categoria, titolo, testo
// in seconda persona (2–4 righe), peso nel sorteggio, eventuali condizioni e
// 2–3 scelte. Ogni scelta ha un'indicazione di rischio e uno o più esiti
// pesati con i loro effetti. `soloRichiamo` la tiene fuori dal sorteggio:
// compare solo se pianificata o promessa da un'altra scena (fx.seguito).
// Gli effetti sono riferiti alla modalità Media e vengono scalati dalle altre.
// Dopo ogni modifica: `npm run career:test` (controlla id, segnaposto, richiami).
import type { Choice, EventCard, Fx, Outcome, SkillKey } from '../engine/types.ts';

const e = (p: number, testo: string, fx: Fx = {}): Outcome => ({ p, testo, fx });
const c = (label: string, rischio: string, esiti: Outcome[], abil?: SkillKey, labelPortiere?: string): Choice => ({ label, rischio, esiti, abil, labelPortiere });
const TUTTI = ['ok', 'squal', 'u23', 'ko'] as const;

export const ROUTINE_ID = 'settimana_libera';

const LIST: EventCard[] = [
  // ═════════════ Scene obbligate ═════════════
  {
    id: 'apertura', cat: 'universita', peso: 1, soloRichiamo: true, cond: { stati: [...TUTTI] },
    titolo: 'Partenza 12.15',
    chat: [{ da: 'Mepo · il mister', ora: '11.58', x: 'Partenza 12.15.' }],
    testo: 'Sono le 12.10 e hai ancora il professore davanti. Ha appena detto «ultima domanda».',
    scelte: [
      c('Rispondo di corsa e scappo', 'rischio: il voto', [
        e(0.55, 'Rispondi in apnea e sei già sulle scale. Sul pullmino sali per ultimo, ma sali.', { studio: 5, fiducia: 2, energia: -3 }),
        e(0.45, 'Confondi due teoremi, ma arrivi puntuale: il Mepo guarda l’orologio e tace. È un complimento.', { studio: -4, fiducia: 5 }),
      ]),
      c('Chiedo di finire lunedì', 'rischio: il prof', [
        e(0.5, '«Vada, vada.» Sul pullmino sei il primo. Il Mepo ti dà pure il posto davanti.', { fiducia: 7, studio: -2 }),
        e(0.5, '«Lunedì ripartiamo da zero.» Puntualissimo a Villorba, con un orale tutto da rifare.', { fiducia: 6, studio: -7, morale: -2 }),
      ]),
      c('Scrivo «tenete il motore acceso»', 'rischio: il Mepo', [
        e(1, 'Finisci con calma. Il pullmino aspetta quattro minuti: il Mepo te li conta fino a Villorba.', { studio: 9, fiducia: -8, flag: 'ritardo', memo: 'hai fatto aspettare il pullmino per un’ultima domanda', memoPeso: 6 }),
      ]),
    ],
  },
  {
    id: 'sala_video', cat: 'allenamento', peso: 1, soloRichiamo: true, cond: { stati: [...TUTTI] }, storia: 'secondo-palo',
    titolo: 'Lunedì, sala video',
    testo: 'Il Mepo ferma il video sul contropiede di Villorba. Sul secondo palo ci sono un avversario, il pallone e moltissimo spazio. «Tu dove sei?»',
    testoPortiere: 'Il Mepo ferma il video. Sul secondo palo ci sono un avversario, il pallone e moltissimo spazio. «Tu, dalla porta, chi hai chiamato?»',
    scelte: [
      c('«Ho perso l’uomo, mister»', 'nessun rischio', [
        e(1, 'Silenzio. Poi: «Almeno lo sai». Il video riparte. Sabato, dice, il secondo palo è tuo.', { fiducia: 10, flag: 'video_visto' }),
      ], undefined, '«Non ho chiamato nessuno, mister»'),
      c('«Era del mio compagno»', 'rischio: il Mepo', [
        e(1, 'Il Mepo riavvolge. Tre volte. Alla terza anche il compagno guarda te.', { fiducia: -15, morale: -3, flag: 'video_visto', memo: 'hai dato la colpa del secondo palo a un compagno', memoPeso: 7 }),
      ]),
      c('«Sono uno studente, mica un professionista»', 'rischio alto: Under 23', [
        e(0.4, '«Giusto. Allora studia: da domani ti alleni con l’Under 23.»', { fiducia: -6, u23: 2, flag: 'video_visto', memo: 'hai ricordato al Mepo che sei uno studente, e lui ti ha mandato a studiare con l’Under 23', memoPeso: 8 }),
        e(0.6, '«Uno studente dovrebbe saper contare fino a due. Due pali.» La sala ride. Anche tu, dopo.', { fiducia: -3, morale: 4, flag: 'video_visto' }),
      ]),
    ],
  },
  // ── L'arco di Villorba: andata, lunedì in sala video, ritorno ──
  {
    id: 'villorba_osserva', cat: 'trasferta', peso: 1, soloRichiamo: true, cond: { stati: [...TUTTI] }, storia: 'secondo-palo', compagno: 'palo', tono: 'neutro',
    titolo: 'Villorba, da fuori',
    testo: 'Da fuori vedi tutto lo schema: diagonale, secondo palo, {compagno} che arriva da dietro. In campo non se ne accorge nessuno.',
    scelte: [
      c('Lo disegno sul quaderno', 'costa gli appunti', [
        e(1, 'Tra due integrali adesso c’è un campo da futsal. Lo schema è tuo: alla prima occasione lo sai a memoria.', { studio: -2, fiducia: 2, flag: 'schema_visto' }),
      ]),
      c('Lo filmo col telefono', 'rischio: la batteria', [
        e(0.55, 'Quaranta secondi nitidi. Lunedì, in sala video, ne avrai uno anche tu.', { fiducia: 3, flag: 'schema_visto' }),
        e(0.45, 'Hai filmato il soffitto. Bellissimo soffitto, a Villorba.', { morale: 2 }),
      ]),
      c('Guardo la partita e basta', 'nessun rischio', [
        e(1, 'Tifi, soffri, mangi un panino. Lo schema lo rivedrai lunedì, dal divano della sala video.', { morale: 4, energia: 3 }),
      ]),
    ],
  },
  {
    id: 'video_bene', cat: 'allenamento', peso: 1, soloRichiamo: true, cond: { stati: [...TUTTI] }, storia: 'secondo-palo', compagno: 'palo', tono: 'positivo',
    titolo: 'Lunedì, sala video',
    testo: 'Il Mepo ferma il video sul diagonale di Villorba. Riavvolge. Ti guarda. «Bene. Adesso dimostrami che era voluto.»',
    scelte: [
      c('«Voluto, mister»', 'rischio: la prova', [
        e(0.5, 'Te lo fa rifare lì, tra le sedie. Viene uguale. Il Mepo non dice niente: è il massimo.', { fiducia: 9, flag: 'video_visto' }),
        e(0.5, '«Allora sabato lo rifai.» Lo scrive sulla lavagna. Con la data.', { fiducia: 4, forma: 0.03, flag: 'video_visto' }),
      ]),
      c('«Merito di {compagno}»', 'nessun rischio', [
        e(1, 'Il Mepo annuisce. Anche {compagno}, senza girarsi. Il video riparte.', { fiducia: 5, intesa: 3, flag: 'video_visto' }),
      ]),
      c('«Ho chiuso gli occhi»', 'rischio: il Mepo', [
        e(0.5, '«Almeno è onesto.» Riavvolge ancora: vuole vedere quando.', { fiducia: 2, morale: 4, flag: 'video_visto' }),
        e(0.5, 'Mette in pausa. Sul fermo immagine hai davvero gli occhi chiusi.', { fiducia: -3, morale: 3, flag: 'video_visto' }),
      ]),
    ],
  },
  {
    id: 'video_tiro', cat: 'allenamento', peso: 1, soloRichiamo: true, cond: { stati: [...TUTTI] }, storia: 'secondo-palo', compagno: 'palo', tono: 'neutro',
    titolo: 'Lunedì, sala video',
    testo: 'Il Mepo ferma il video. Il tuo tiro è a mezz’aria, diretto in tribuna. Sul secondo palo c’è {compagno}, libero. «Qui cosa hai visto?»',
    scelte: [
      c('«La porta, mister»', 'nessun rischio', [
        e(1, '«E il secondo palo?» Silenzio. «Appunto.» Sabato, dice, prima guardi.', { fiducia: 7, flag: 'video_visto' }),
      ]),
      c('«Il parquet era scivoloso»', 'rischio: il Mepo', [
        e(1, 'Riavvolge. Tre volte. Il parquet, in tutte e tre, sta fermo.', { fiducia: -12, morale: -2, flag: 'video_visto', memo: 'hai dato la colpa di un tiro in tribuna al parquet', memoPeso: 7 }),
      ]),
      c('«Sono uno studente, mica un professionista»', 'rischio alto: Under 23', [
        e(0.4, '«Giusto. Allora studia: da domani ti alleni con l’Under 23.»', { fiducia: -6, u23: 2, flag: 'video_visto', memo: 'hai ricordato al Mepo che sei uno studente, e lui ti ha mandato a studiare con l’Under 23', memoPeso: 8 }),
        e(0.6, '«Uno studente dovrebbe saper contare fino a due. Due pali.» La sala ride. Anche tu, dopo.', { fiducia: -3, morale: 4, flag: 'video_visto' }),
      ]),
    ],
  },
  {
    id: 'video_fuori', cat: 'allenamento', peso: 1, soloRichiamo: true, cond: { stati: [...TUTTI] }, storia: 'secondo-palo',
    titolo: 'Lunedì, sala video',
    testo: 'Il Mepo ferma il video: sul secondo palo c’è moltissimo spazio. A Villorba non eri in campo. Si gira lo stesso. «Tu, da fuori, cosa hai visto?»',
    scelte: [
      c('«Che il secondo palo era libero»', 'nessun rischio', [
        e(1, '«Allora sabato ci vai tu.» Lo dice come una minaccia. È una promozione.', { fiducia: 9, forma: 0.03, flag: 'video_visto' }),
      ]),
      c('«Ero in fila al bar»', 'rischio: la sincerità', [
        e(0.5, 'Ride soltanto il vice. Poi smette.', { fiducia: -7, flag: 'video_visto' }),
        e(0.5, '«Almeno il caffè?» «Buono.» «Sabato me ne porti uno. In panchina.»', { fiducia: 3, morale: 3, flag: 'video_visto' }),
      ]),
      c('«Sono uno studente, mica un professionista»', 'rischio alto: Under 23', [
        e(0.4, '«Giusto. Allora studia: da domani ti alleni con l’Under 23.»', { fiducia: -6, u23: 2, flag: 'video_visto', memo: 'hai ricordato al Mepo che sei uno studente, e lui ti ha mandato a studiare con l’Under 23', memoPeso: 8 }),
        e(0.6, '«Uno studente dovrebbe saper contare fino a due. Due pali.» La sala ride. Anche tu, dopo.', { fiducia: -3, morale: 4, flag: 'video_visto' }),
      ]),
    ],
  },
  {
    id: 'ritorno_allenamento', cat: 'allenamento', peso: 1, soloRichiamo: true, cond: { stati: ['ok', 'squal', 'u23'] }, storia: 'secondo-palo', compagno: 'palo', tono: 'positivo',
    titolo: 'Martedì, i coni di Villorba',
    testo: 'Il Mepo rimette i coni come a Villorba. Stavolta servi tu: diagonale, e {compagno} arriva sul secondo palo. «Finché non viene dieci volte.»',
    scelte: [
      c('Dieci di fila, piano', 'costa energia', [
        e(1, 'Alla decima {compagno} non guarda nemmeno più: sa dove arriva. Il Mepo toglie i coni.', { energia: -5, fiducia: 5, intesa: 6 }),
      ], 'tecnica'),
      c('Ne provo una di tacco', 'rischio: il Mepo', [
        e(0.4, 'Di tacco, sul secondo palo, perfetta. Il Mepo finge di non aver visto. {compagno} no.', { fiducia: 3, morale: 6, intesa: 6 }),
        e(0.6, 'Di tacco, sul cono. «Undici volte», dice il Mepo.', { fiducia: -4, energia: -4, intesa: 3 }),
      ], 'tecnica'),
      c('Chiedo di invertire i ruoli', 'nessun rischio', [
        e(1, 'Sul secondo palo ci vai tu, e ci arrivi. Lo schema adesso lo sapete da tutti e due i lati.', { fiducia: 4, intesa: 3 }),
      ]),
    ],
  },
  {
    id: 'derby_orale', cat: 'derby', peso: 1, soloRichiamo: true, cond: { stati: [...TUTTI] }, storia: 'favore',
    titolo: 'Sessione invernale',
    testo: 'L’orale di {esame} è venerdì. Anche il derby con il Trento. Il professore ha appena scritto «procediamo in ordine alfabetico».',
    scelte: [
      c('Studio tutta la notte', 'rischio: le gambe', [
        e(1, 'Alle quattro sai tutto. Alle venti, in riscaldamento, sai tutto ma non senti i polpacci.', { studio: 16, energia: -18 }),
      ]),
      c('Chiedo uno scambio di turno', 'rischio: un favore', [
        e(0.7, 'Una collega ti cede il posto delle nove. «Mi devi un favore.» Lo dice sorridendo, ed è questo che preoccupa.', { studio: 6, energia: -4, seguito: { id: 'favore_restituire', dopo: 3 }, flag: 'favore' }),
        e(0.3, 'Nessuno scambia. Passi alle 18.40 e arrivi al palazzetto con il libretto in mano.', { studio: 4, energia: -8, fiducia: -4, flag: 'ritardo' }),
      ]),
      c('Rimando l’esame a gennaio', 'rischio: gennaio', [
        e(1, 'Testa libera, gambe fresche. Gennaio, però, adesso ha un esame in più e lo sa.', { energia: 6, morale: 4, fiducia: 3, flag: 'appello_rimandato' }),
      ]),
    ],
  },
  {
    id: 'derby_ritorno', cat: 'derby', peso: 1, soloRichiamo: true,
    titolo: 'Ultima giornata: il derby',
    testo: 'Ultima di campionato, in casa del Trento. Nello spogliatoio c’è un silenzio da esame scritto. Il Mepo guarda te: «Due parole?»',
    scelte: [
      c('Faccio il discorso', 'rischio: la figuraccia', [
        e(0.55, 'Parli trenta secondi, quasi tutti sensati. Qualcuno batte le mani sul borsone.', { morale: 10, fiducia: 5, memo: 'hai fatto il discorso prima dell’ultimo derby', memoPeso: 7 }),
        e(0.45, 'Parti bene, poi citi Seneca. Il capitano ti salva con un «dai, andiamo».', { morale: 3, fiducia: -2 }),
      ]),
      c('«Parla il campo»', 'rischio basso', [
        e(1, 'Tre parole. Il Mepo annuisce: non ne servivano quattro.', { fiducia: 4, morale: 4 }),
      ]),
      c('Metto la playlist', 'rischio: i gusti', [
        e(0.5, 'Parte il pezzo giusto. Per due minuti sembrate una squadra di Serie A.', { morale: 9 }),
        e(0.5, 'Parte la pubblicità di un materasso. Si ride: tensione sciolta lo stesso.', { morale: 5, fiducia: -1 }),
      ]),
    ],
  },
  // ── CNU ──
  {
    id: 'cnu_qualificazione', cat: 'cnu', peso: 1, soloRichiamo: true,
    titolo: 'CNU: la selezione',
    testo: 'CNU, i Campionati Nazionali Universitari: gioca la selezione d’ateneo, non il CUS. Il selezionatore chiede libretto e «due righe di motivazione».',
    scelte: [
      c('Scrivo la verità', 'rischio medio', [
        e(0.6, '«Voglio una medaglia che mia nonna possa capire.» Il selezionatore la appende in bacheca.', { cnu: 0.15, morale: 3 }),
        e(0.4, 'La verità, a quanto pare, era troppo lunga: l’ha letta a metà.', { cnu: 0.02 }),
      ]),
      c('Allego il libretto e basta', 'conta lo studio', [
        e(1, 'Parlano gli esami. Quelli che ci sono.', { cnu: 0.06, studio: 3 }),
      ]),
      c('Mi faccio raccomandare dal Mepo', 'rischio: il Mepo', [
        e(0.5, 'Il Mepo telefona. Dura sei secondi: «È uno che corre». Basta.', { cnu: 0.2, fiducia: -2 }),
        e(0.5, 'Il Mepo telefona, ma per chiedere indietro i coni prestati. Di te non parla.', { cnu: -0.05, fiducia: -3 }),
      ]),
    ],
  },
  {
    id: 'cnu_semifinale', cat: 'cnu', peso: 1, soloRichiamo: true,
    titolo: 'CNU: semifinale',
    testo: 'Semifinale dei CNU, di mercoledì. Giovedì c’è allenamento con il CUS e il Mepo ha detto «facoltativo» con la faccia di chi non lo pensa.',
    scelte: [
      c('Do tutto con la selezione', 'rischio: giovedì', [
        e(1, 'Esci dal campo svuotato. Giovedì ti presenti lo stesso, a guardare.', { cnu: 0.12, energia: -8, fiducia: -2 }),
      ]),
      c('Mi gestisco', 'rischio: il selezionatore', [
        e(1, 'Giochi con il freno a mano. Il selezionatore se ne accorge, il Mepo ringrazia.', { cnu: -0.08, energia: 2, fiducia: 3 }),
      ]),
    ],
  },
  {
    id: 'cnu_finale', cat: 'cnu', peso: 1, soloRichiamo: true,
    titolo: 'CNU: la finale',
    testo: 'Finale dei CNU. In tribuna c’è mezzo dipartimento, incluso il tutor che ti crede «uno che fa sport, tipo padel».',
    scelte: [
      c('Gioco per la medaglia', 'rischio: le energie', [
        e(1, 'Entri con gli occhi di chi ha saltato tre lezioni per essere qui.', { cnu: 0.15, energia: -6, morale: 4 }),
      ]),
      c('Gioco per il tutor', 'rischio: la tensione', [
        e(0.5, 'Lo saluti dal campo. Lui alza il pollice: ha capito che non è padel.', { cnu: 0.1, morale: 6 }),
        e(0.5, 'Lo cerchi in tribuna per tutto il riscaldamento. Era al bar.', { cnu: 0, morale: -2 }),
      ]),
    ],
  },
  {
    id: 'cnu_da_casa', cat: 'cnu', peso: 1, soloRichiamo: true, cond: { stati: ['ko'] },
    titolo: 'CNU dal divano',
    testo: 'La selezione universitaria gioca i CNU e tu sei fuori uso. Il selezionatore ti scrive: «Almeno fai lo scout degli avversari dal video?»',
    scelte: [
      c('Tre pagine di relazione', 'costa studio', [
        e(1, 'Consegni un’analisi con i grafici. Nessuno l’aveva mai fatto: resti nel giro.', { studio: -4, morale: 4, cnu: 0.1 }),
      ]),
      c('Un vocale da quaranta secondi', 'rischio basso', [
        e(1, '«Il 7 è mancino, credo.» Era destro. Ma ti ringraziano lo stesso.', { morale: 2 }),
      ]),
    ],
  },
  // ── Coppa Mepo ──
  {
    id: 'mepo_ultimo_gol', cat: 'mepo', peso: 1, soloRichiamo: true,
    titolo: 'Coppa Mepo: ultimo gol vince',
    testo: 'Coppa Mepo, il trofeo dell’allenamento. Mancano dieci secondi, il Mepo urla «ultimo gol vince». Siete avanti 6–1.',
    scelte: [
      c('Difendiamo', 'rischio basso', [
        e(0.85, 'Dieci secondi di muro. Nessun altro gol: vale il 6–1 e sono tre punti.', { mepo: 3, fiducia: 2 }),
        e(0.15, 'Un rimpallo, un ginocchio, gol loro. Regola annunciata: hanno vinto. Con un tiro in porta.', { mepo: 0, morale: -4, memo: 'hai perso una partitella che vincevi 6–1', memoPeso: 8 }),
      ], 'difesa'),
      c('Attacchiamo', 'rischio alto', [
        e(0.45, 'Segnate voi: 7–1 e ultimo gol. Il Mepo assegna un punto di stile, appena inventato.', { mepo: 4, morale: 5 }),
        e(0.3, 'Niente gol: resta il 6–1. Tre punti e fiatone inutile.', { mepo: 3, energia: -2 }),
        e(0.25, 'Contropiede loro, gol. 6–2, cioè sconfitta. Il regolamento è una persona.', { mepo: 0, morale: -4, memo: 'hai perso una partitella che vincevi 6–1', memoPeso: 8 }),
      ], 'tiro'),
      c('Invoco il regolamento', 'rischio: il Mepo', [
        e(0.5, '«Il regolamento sono io.» Poi ci pensa: «Ma ha ragione». Resta il 6–1.', { mepo: 3, fiducia: -3 }),
        e(0.5, 'Controlla al VAR, cioè il suo telefono: 3% di batteria, si spegne. «Si rigioca.» Pareggiate.', { mepo: 1, fiducia: -2 }),
      ]),
    ],
  },
  {
    id: 'mepo_prova2', cat: 'mepo', peso: 1, soloRichiamo: true,
    titolo: 'Coppa Mepo: le casacche',
    testo: 'Seconda prova di Coppa Mepo. Mancano due casacche: per il Mepo giocate «a memoria». Il primo pallone arriva a te e non sai chi è con chi.',
    scelte: [
      c('Passo al più vicino', 'rischio medio', [
        e(0.5, 'Era dei tuoi. Da lì nasce il gol: vittoria e tre punti.', { mepo: 3 }),
        e(0.5, 'Era degli altri. Ringrazia e segna. Zero punti.', { mepo: 0, fiducia: -2 }),
      ], 'tecnica'),
      c('Chiedo «chi è con me?»', 'rischio: il ridicolo', [
        e(1, 'Rispondono in nove. Nel caos finisce pari: un punto, e un soprannome in arrivo.', { mepo: 1, morale: 2 }),
      ]),
      c('Tiro in porta', 'rischio alto', [
        e(0.4, 'Nel dubbio hai segnato. Nella porta giusta. Tre punti.', { mepo: 3, morale: 4 }),
        e(0.6, 'Nel dubbio hai tirato. Il portiere era dei tuoi: non l’ha presa bene.', { mepo: 0, morale: -2 }),
      ], 'tiro'),
    ],
  },
  {
    id: 'mepo_finale', cat: 'mepo', peso: 1, soloRichiamo: true,
    titolo: 'Coppa Mepo: la finale',
    testo: 'Finale di Coppa Mepo. La coppa è sulla panchina, alta mezzo metro e storta. Il Mepo: «Chi sbaglia stasera, lo sa per un anno».',
    scelte: [
      c('La gioco come una finale vera', 'rischio: le energie', [
        e(0.5, 'Segni tu, due volte, esultando troppo per un giovedì sera.', { mepo: 2, energia: -6, flag: 'mepo_firma' }),
        e(0.5, 'Corri per tutti. Non segni, ma la squadra gira intorno a te.', { mepo: 1, energia: -6 }),
      ], 'tiro'),
      c('La butto sullo scherzo', 'rischio: il Mepo', [
        e(0.4, 'Tunnel al capitano, gol di punta. Ride persino il Mepo. Un attimo.', { mepo: 1, morale: 5, flag: 'mepo_firma' }),
        e(0.6, 'Il tunnel lo subisci tu. Il Mepo prende nota, a penna.', { mepo: -1, fiducia: -3 }),
      ], 'tecnica'),
      c('Marco il loro più forte', 'rischio basso', [
        e(1, 'Gli stai addosso anche durante la pausa acqua. Non tocca palla.', { mepo: 1, fiducia: 3 }),
      ], 'difesa'),
    ],
  },
  {
    id: 'mepo_arbitro', cat: 'mepo', peso: 1, soloRichiamo: true, cond: { stati: ['ko'] },
    titolo: 'Coppa Mepo: arbitri tu',
    testo: 'Coppa Mepo, il trofeo che si gioca in allenamento. Sei fuori uso, quindi arbitri. Ultimo minuto: gol dubbio per la tua squadra di casacche.',
    scelte: [
      c('Convalido', 'rischio: la credibilità', [
        e(1, 'Tre punti ai tuoi e sei persone che ti seguono fino alla macchina.', { mepo: 3, fiducia: -3, memo: 'hai arbitrato la Coppa Mepo a favore della tua squadra', memoPeso: 7 }),
      ]),
      c('Annullo', 'rischio: i compagni', [
        e(1, 'Pari. Il Mepo: «Onesto». I tuoi compagni usano un’altra parola.', { mepo: 1, fiducia: 4, morale: -2 }),
      ]),
      c('Vado al VAR', 'rischio: la batteria', [
        e(1, 'Il VAR è il telefono del mister. Ha il 3% di batteria e si spegne. Si decide a maggioranza: pari.', { mepo: 1, morale: 3 }),
      ]),
    ],
  },
  // ═════════════ Richiami (storie a episodi) ═════════════
  {
    id: 'ricevimento', cat: 'universita', peso: 1, soloRichiamo: true, cond: { stati: [...TUTTI] }, storia: 'bocciatura',
    titolo: 'Ricevimento',
    testo: 'Dopo la bocciatura vai a ricevimento. Il professore ha il tuo compito davanti e una domanda sola: «Lei come studia, esattamente?»',
    scelte: [
      c('«Tra un allenamento e l’altro»', 'rischio: la sincerità', [
        e(0.5, '«Almeno è onesto.» Ti segna tre capitoli: quelli che contano.', { studio: 9, flag: 'ricevimento_fatto' }),
        e(0.5, '«Si vede.» Ti segna tutti i capitoli. Anche l’indice.', { studio: 4, morale: -2, flag: 'ricevimento_fatto' }),
      ]),
      c('«Posso rifare gli esercizi qui?»', 'costa energia', [
        e(1, 'Due ore alla lavagna. Esci distrutto, ma adesso l’esercizio 4 lo sai.', { studio: 12, energia: -6, flag: 'ricevimento_fatto' }),
      ]),
      c('Annuisco e basta', 'rischio basso', [
        e(1, 'Annuisci per dieci minuti. Lui parla, tu impari soprattutto come annuire.', { studio: 3, flag: 'ricevimento_fatto' }),
      ]),
    ],
  },
  {
    id: 'favore_restituire', cat: 'universita', peso: 1, soloRichiamo: true, storia: 'favore',
    titolo: 'Il favore',
    testo: 'La collega dello scambio di turno riscuote: le servono i tuoi appunti in bella copia. Per domani. Stasera c’è la rifinitura.',
    scelte: [
      c('Li ricopio stanotte', 'costa energia', [
        e(1, 'Quattordici pagine in stampatello. Ricopiandoli, li hai pure capiti.', { studio: 7, energia: -9, unflag: 'favore', memo: 'hai restituito un favore ricopiando appunti fino all’alba', memoPeso: 5 }),
      ]),
      c('Le mando le foto del quaderno', 'rischio: la reputazione', [
        e(0.5, 'Le decifra. «La tua grafia è un reato.» Debito estinto.', { unflag: 'favore', morale: 2 }),
        e(0.5, 'Non le decifra. In aula, da oggi, sei «quello dei geroglifici».', { unflag: 'favore', morale: -4 }),
      ]),
      c('Salto la rifinitura', 'rischio: il Mepo', [
        e(1, 'Appunti perfetti, consegnati a mano. Sul gruppo il Mepo scrive solo «visto».', { studio: 5, fiducia: -7, unflag: 'favore' }),
      ]),
    ],
  },
  {
    id: 'social_seguito', cat: 'social', peso: 9, cond: { flag: ['gol_dopo_gaffe'], stati: [...TUTTI] }, storia: 'video',
    titolo: 'Capolavoro social, parte seconda',
    testo: 'Hai segnato. Il social media manager vuole montare il gol dopo la papera: «Dalla caduta alla rinascita. Musica epica?»',
    scelte: [
      c('Musica epica', 'rischio: la retorica', [
        e(1, 'Parte un coro gregoriano sul tuo piattone. Lo condivide pure tua zia.', { morale: 8, fiducia: 2, unflag: 'gol_dopo_gaffe', memo: 'la tua papera è diventata la prima metà di un video epico', memoPeso: 8 }),
      ]),
      c('Solo il gol, senza la papera', 'rischio basso', [
        e(1, 'Video sobrio, dodici cuori. La papera resta in archivio, come un’assicurazione.', { morale: 3, unflag: 'gol_dopo_gaffe' }),
      ]),
    ],
  },
  {
    id: 'caviglia_ricaduta', cat: 'infortuni', peso: 1, soloRichiamo: true, storia: 'caviglia',
    titolo: 'La caviglia, di nuovo',
    testo: 'La caviglia che avevi ignorato torna a farsi sentire sulle scale di Mesiano. Stasera c’è allenamento.',
    scelte: [
      c('Mi fermo e lo dico', 'salti lavoro', [
        e(1, 'Lo staff ti ferma una settimana. Il Mepo: «Finalmente uno che parla prima».', { fiducia: 2, infortunio: 1 }),
      ]),
      c('Fascio stretto e vado', 'rischio alto', [
        e(0.45, 'Tiene. Miracoli del nastro bianco, e di una certa incoscienza.', { fiducia: 4, energia: -4 }),
        e(0.55, 'Al primo cambio di direzione senti un «tac». Lo sentono anche in tribuna.', { infortunio: 3, morale: -5, memo: 'hai giocato sopra una caviglia che ti aveva avvisato due volte', memoPeso: 6 }),
      ], 'resistenza'),
    ],
  },
  {
    id: 'pullmino_multa', cat: 'spogliatoio', peso: 1, soloRichiamo: true, cond: { flag: ['autista'], stati: [...TUTTI] }, storia: 'pullmino',
    titolo: 'La busta verde',
    testo: 'In sede arriva una busta verde: ZTL, il giorno in cui guidavi tu il pullmino. Il dirigente la appoggia sul tavolo e ti guarda.',
    scelte: [
      c('Pago io', 'costa morale', [
        e(1, 'Addio a tre settimane di mensa. Però nessuno potrà dire niente, e lo dicono lo stesso.', { morale: -5, fiducia: 3 }),
      ]),
      c('Propongo la cassa multe', 'rischio: lo spogliatoio', [
        e(1, 'Si vota. Passa per un voto, con riserva: «Ma la prossima volta guida un altro».', { morale: 2, seguito: { id: 'pullmino_cassa', dopo: 2 } }),
      ]),
      c('«Il navigatore diceva di lì»', 'rischio: la credibilità', [
        e(1, 'Il dirigente apre il navigatore. Diceva tutt’altro.', { fiducia: -5, morale: -2 }),
      ]),
    ],
  },
  {
    id: 'pullmino_cassa', cat: 'spogliatoio', peso: 1, soloRichiamo: true, storia: 'pullmino',
    titolo: 'Cassa multe in rosso',
    testo: 'Dopo la tua ZTL la cassa multe è vuota, e la cena di squadra era pagata con quella. Lo spogliatoio aspetta una proposta. Da te.',
    scelte: [
      c('Cucino io per tutti', 'costa energia', [
        e(0.6, 'Pasta al forno per quindici. Finisce tutto: debito saldato in besciamella.', { morale: 8, energia: -5, memo: 'hai ripagato una multa cucinando per quindici persone', memoPeso: 6 }),
        e(0.4, 'Pasta scotta per quindici. Mangiano per affetto.', { morale: 3, energia: -5 }),
      ]),
      c('Multa a chi arriva in ritardo', 'rischio: te stesso', [
        e(0.5, 'In due settimane la cassa rifiorisce. Tu, stranamente, arrivi puntuale.', { fiducia: 4, morale: 2 }),
        e(0.5, 'Il primo ritardatario sei tu. La cassa ti ringrazia.', { morale: -3, fiducia: -2, flag: 'ritardo' }),
      ]),
    ],
  },
  {
    id: 'prof_tifoso_2', cat: 'universita', peso: 1, soloRichiamo: true, cond: { stati: [...TUTTI] }, storia: 'prof-tifoso',
    titolo: 'Il prof in tribuna',
    testo: 'Il professore che ti aveva riconosciuto è venuto davvero a Sanbàpolis. A fine gara ti aspetta fuori, con la sciarpa e un’opinione tattica.',
    scelte: [
      c('Lo ascolto', 'costa pazienza', [
        e(1, 'Venti minuti sul pressing alto, con citazioni. Ti saluta dicendo «ci vediamo all’appello».', { morale: 2, flag: 'prof_amico', seguito: { id: 'prof_tifoso_3', dopo: 3 } }),
      ]),
      c('Gli presento il Mepo', 'rischio alto', [
        e(0.5, 'Parlano mezz’ora di diagonali. Ora hai due allenatori, uno dei quali ti dà i voti.', { fiducia: 3, flag: 'prof_amico', seguito: { id: 'prof_tifoso_3', dopo: 3 } }),
        e(0.5, 'Il prof suggerisce al Mepo un cambio di modulo. Il Mepo poi chiede a te chi fosse.', { fiducia: -4, flag: 'prof_nemico' }),
      ]),
      c('Fingo una telefonata', 'rischio: l’appello', [
        e(1, 'Te ne vai parlando con nessuno. Lui lo nota: è un professore, osserva.', { flag: 'prof_nemico', morale: -1 }),
      ]),
    ],
  },
  {
    id: 'prof_tifoso_3', cat: 'universita', peso: 1, soloRichiamo: true, cond: { stati: [...TUTTI] }, storia: 'prof-tifoso',
    titolo: 'La slide',
    testo: 'A lezione il professore-tifoso proietta una slide: il tuo ultimo passaggio sbagliato, come esempio di «decisione subottimale». Duecento persone in aula.',
    scelte: [
      c('Alzo la mano e spiego', 'rischio medio', [
        e(0.6, 'Difendi la scelta con tre argomenti. Applauso. Lui: «Questo, all’esame, lo voglio scritto».', { studio: 6, morale: 6 }),
        e(0.4, 'Difendi la scelta. Lui manda avanti: c’è il replay.', { morale: -4 }),
      ]),
      c('Sprofondo nella sedia', 'rischio basso', [
        e(1, 'Sprofondi con metodo. A fine lezione tre sconosciuti ti chiedono quando giocate.', { morale: 2 }),
      ]),
    ],
  },
  {
    id: 'divisa_rosa', cat: 'spogliatoio', peso: 1, soloRichiamo: true, storia: 'divisa',
    titolo: 'Rosso CUS, più o meno',
    testo: 'Dopo il lavaggio del coinquilino la tua maglia numero {maglia} è rosa salmone. Si gioca fra due giorni e il magazziniere non lo sa.',
    scelte: [
      c('Confesso al magazziniere', 'rischio: la ramanzina', [
        e(1, 'Dieci minuti sul rispetto del materiale. Poi ti dà la maglia di riserva: una XL.', { fiducia: 2, morale: -2, seguito: { id: 'magazziniere', dopo: 3 } }),
      ]),
      c('La tingo io', 'rischio alto', [
        e(0.4, 'Colorante, pentola, preghiere. Esce un rosso credibile. Di spalle.', { morale: 5 }),
        e(0.6, 'Ora è bordeaux a chiazze. In riscaldamento ti chiedono se sei dell’altra squadra.', { fiducia: -4, morale: 3, memo: 'hai giocato con una maglia tinta in pentola', memoPeso: 7 }),
      ]),
      c('Dico che è la terza maglia', 'rischio: l’arbitro', [
        e(0.5, 'Regge fino all’appello dell’arbitro. Poi no.', { fiducia: -3, morale: 4 }),
        e(0.5, 'Il social media manager la fotografa: «Edizione limitata». Piace.', { morale: 6 }),
      ]),
    ],
  },
  {
    id: 'magazziniere', cat: 'spogliatoio', peso: 1, soloRichiamo: true, storia: 'divisa',
    titolo: 'Il conto del magazziniere',
    testo: 'Il magazziniere non dimentica. Per riavere una maglia della tua taglia propone uno scambio: sabato sistemi tu i palloni. Tutti e quaranta.',
    scelte: [
      c('Gonfio i quaranta palloni', 'costa energia', [
        e(1, 'Quaranta palloni, una pompa, un’ora. Lunedì nell’armadietto c’è la tua maglia, piegata.', { energia: -6, fiducia: 3, morale: 3 }),
      ]),
      c('Tengo la XL', 'rischio: l’estetica', [
        e(1, 'Giochi con una vela addosso. In contropiede, dicono, fai ombra.', { morale: -2 }),
      ]),
    ],
  },
  {
    id: 'cassa_ammanco', cat: 'spogliatoio', peso: 1, soloRichiamo: true, storia: 'cassa',
    titolo: 'Mancano dodici euro',
    testo: 'Sei tesoriere da un mese e mancano dodici euro. Nel barattolo c’è uno scontrino: «2 spritz». Non ricordi di chi fossero. Forse tuoi.',
    scelte: [
      c('Li rimetto di tasca mia', 'costa morale', [
        e(1, 'Dodici euro e la coscienza a posto. Nessuno saprà mai niente, tranne il barattolo.', { morale: -2, fiducia: 2 }),
      ]),
      c('Apro un’inchiesta', 'rischio: lo spogliatoio', [
        e(0.5, 'Confessa il capitano: erano suoi. Paga doppio, per regolamento.', { morale: 5, fiducia: 2 }),
        e(0.5, 'L’inchiesta arriva a te. Lo scontrino era tuo. Paghi triplo e ti dimetti.', { morale: -4, fiducia: -2, memo: 'ti sei dimesso da tesoriere della cassa multe per due spritz', memoPeso: 7 }),
      ]),
    ],
  },
  // ═════════════ Allenamento ═════════════
  {
    id: 'casacche_scelta', cat: 'allenamento', peso: 5,
    titolo: 'Titolari contro casacche',
    testo: 'Il Mepo distribuisce le casacche: chi le riceve, di solito, sabato parte dalla panchina. Te ne lancia una. Poi ci ripensa: «Scegli tu».',
    scelte: [
      c('La metto e li faccio ammattire', 'rischio medio', [
        e(0.55, 'Con le riserve batti i titolari 4–2. Il Mepo guarda il campo, poi il foglio.', { fiducia: 8, energia: -4 }),
        e(0.45, 'Con le riserve ne prendi sei. Il foglio resta com’era.', { fiducia: -2, energia: -4 }),
      ], 'tecnica'),
      c('La restituisco', 'rischio: la presunzione', [
        e(0.5, '«Personalità.» Ti mette con i titolari, e ti guarda per un’ora.', { fiducia: 5 }),
        e(0.5, '«Presunzione.» Ti mette con i titolari, e ti toglie dopo dieci minuti.', { fiducia: -5 }),
      ]),
    ],
  },
  {
    id: 'cambio_volante', cat: 'allenamento', peso: 5, cond: { ruoli: ['centrale', 'laterale', 'pivot'] },
    titolo: 'Cambi volanti',
    testo: 'Esercitazione sui cambi volanti. Il Mepo: «Esce uno, entra uno. È matematica». Al terzo giro siete in sei in campo, e uno sei tu.',
    scelte: [
      c('Esco di corsa', 'rischio basso', [
        e(1, 'Esci dalla parte sbagliata, ma esci. Il conto torna.', { fiducia: 1 }),
      ]),
      c('Indico un altro', 'rischio: lo sguardo', [
        e(0.5, 'L’altro esce, confuso. Ti deve ancora delle spiegazioni.', { fiducia: 2, morale: -1 }),
        e(0.5, 'Il Mepo aveva contato. «Cinque giri di campo. A chi sa contare.»', { fiducia: -4, energia: -5 }),
      ]),
      c('Chiedo di rifare lo schema', 'costa energia', [
        e(1, 'Lo rifate dodici volte. Alla tredicesima viene. Il Mepo: «Sabato così».', { fiducia: 6, energia: -6 }),
      ]),
    ],
  },
  {
    id: 'torello', cat: 'allenamento', peso: 4,
    titolo: 'Torello',
    testo: 'Torello d’inizio allenamento. Sei in mezzo da quattro minuti. I compagni contano i passaggi ad alta voce: sono a trentuno.',
    scelte: [
      c('Scivolata', 'rischio: le caviglie altrui', [
        e(0.5, 'Prendi palla, piede e applausi. Esci dal mezzo a testa alta.', { morale: 4, fiducia: 2 }),
        e(0.5, 'Prendi solo il piede. Del capitano.', { fiducia: -4, morale: -2 }),
      ], 'riflessi'),
      c('Aspetto l’errore', 'costa orgoglio', [
        e(1, 'Arrivano a cinquantaquattro. Poi sbagliano, per noia.', { morale: -3, energia: -3 }),
      ]),
      c('Fingo un crampo', 'rischio: il fisio', [
        e(0.5, 'Ti fanno uscire. Il fisio ti guarda il polpaccio, poi te, poi di nuovo il polpaccio.', { energia: 3, fiducia: -2 }),
        e(0.5, 'Il Mepo: «I crampi a ottobre?» Resti in mezzo, da solo, per principio.', { fiducia: -4, energia: -4 }),
      ]),
    ],
  },
  {
    id: 'schema_angolo', cat: 'allenamento', peso: 4,
    titolo: 'Lo schema «Bolzano»',
    testo: 'Il Mepo spiega lo schema su calcio d’angolo. Si chiama «Bolzano», ha sette movimenti e tu devi fare il terzo. O il quinto.',
    scelte: [
      c('Chiedo di rispiegarlo', 'rischio: la figura', [
        e(1, 'Lo rispiega, guardando solo te. Adesso lo sai: era il quinto.', { fiducia: 2, studio: -1 }),
      ]),
      c('Copio quello davanti', 'rischio medio', [
        e(0.5, 'Quello davanti lo sapeva. Lo schema riesce, e nessuno saprà mai.', { fiducia: 5 }),
        e(0.5, 'Quello davanti copiava te.', { fiducia: -5, memo: 'hai fatto lo schema «Bolzano» finendo a Merano', memoPeso: 6 }),
      ]),
      c('Lo disegno sul quaderno', 'costa studio', [
        e(1, 'Tra Analisi e Statistica ora c’è una pagina di frecce. Lo schema lo sai meglio del Mepo.', { fiducia: 6, studio: -3 }),
      ]),
    ],
  },
  {
    id: 'ritardo_lezione', cat: 'allenamento', peso: 5,
    titolo: 'Lezione fino alle 19',
    testo: 'La lezione finisce alle 19.00 a Povo, l’allenamento comincia alle 19.15 a Sanbàpolis. In mezzo ci sono una collina e l’autobus 5.',
    scelte: [
      c('Esco venti minuti prima', 'costa studio', [
        e(1, 'Puntuale, cambiato, con i parastinchi. Degli ultimi venti minuti di lezione non saprai mai niente.', { fiducia: 4, studio: -4 }),
      ]),
      c('Resto fino alla fine e corro', 'rischio: il ritardo', [
        e(0.45, 'L’autobus 5 per una volta è puntuale. Tu anche.', { studio: 3, energia: -3 }),
        e(0.55, 'Entri al quarto d’ora. Il Mepo indica la linea di fondo: «Scaldati là. Da solo».', { studio: 3, fiducia: -6, flag: 'ritardo' }),
      ], 'resistenza'),
      c('Scrivo che ho laboratorio', 'rischio: la bugia', [
        e(0.6, 'Regge. Recuperi con una seduta in palestra, da solo, alle 22.', { studio: 4, energia: -5 }),
        e(0.4, 'Un compagno di corso gioca con te. E parla.', { fiducia: -8, memo: 'hai inventato un laboratorio che non esisteva', memoPeso: 6 }),
      ]),
    ],
  },
  {
    id: 'test_atletici', cat: 'allenamento', peso: 4, cond: { maxR: 12 },
    titolo: 'Test atletici',
    testo: 'Test atletici a sorpresa: navette fino allo sfinimento. Il preparatore ha un fischietto, una tabella e nessuna pietà.',
    scelte: [
      c('Do tutto', 'costa energia', [
        e(0.6, 'Ultimo a fermarti. Il preparatore scrive un numero e lo cerchia due volte.', { fiducia: 8, energia: -10 }),
        e(0.4, 'Dai tutto. Anche la colazione.', { fiducia: 3, energia: -12 }),
      ], 'resistenza'),
      c('Mi fermo con il gruppo', 'rischio basso', [
        e(1, 'Nella media. Nessuno ricorda chi è arrivato sesto.', { energia: -5, fiducia: 1 }),
      ]),
      c('«Ho l’esame domani»', 'rischio: il Mepo', [
        e(1, 'Il Mepo: «Allora corri piano, ma corri». Corri piano. Lo scrive.', { energia: -3, fiducia: -4, studio: 2 }),
      ]),
    ],
  },
  {
    id: 'porta_piccola', cat: 'allenamento', peso: 4, cond: { ruoli: ['portiere'] },
    titolo: 'Il secondo portiere',
    testo: 'Il Mepo prova il portiere di movimento e in porta mette il tuo vice: «Così respiri». Il vice para tutto, anche il riscaldamento.',
    scelte: [
      c('Chiedo di giocare fuori', 'rischio: i piedi', [
        e(0.5, 'Da laterale fai un assist di esterno. Il Mepo: «Resta portiere, ma bravo».', { fiducia: 5, morale: 4 }),
        e(0.5, 'Da laterale scopri perché fai il portiere.', { morale: -2, energia: -4 }),
      ], 'tecnica'),
      c('Lo alleno io', 'rischio: la concorrenza', [
        e(1, 'Gli spieghi due trucchi sulle uscite. Il Mepo nota chi fa gruppo. E chi para.', { fiducia: 6, morale: 2 }),
      ]),
    ],
  },
  // ═════════════ Università ═════════════
  {
    id: 'appunti', cat: 'universita', peso: 5,
    titolo: 'Gli appunti',
    testo: 'Hai saltato tre lezioni di {esame} per le trasferte. Gli appunti buoni li ha uno solo, in prima fila, e in cambio vuole due biglietti per sabato.',
    scelte: [
      c('Affare fatto', 'rischio basso', [
        e(1, 'Sabato è in tribuna con la fidanzata. Gli appunti hanno pure gli evidenziatori.', { studio: 10 }),
      ]),
      c('Studio dal libro', 'costa energia', [
        e(1, 'Seicento pagine. Ne leggi centoventi, tutte necessarie, nessuna sufficiente.', { studio: 6, energia: -6 }),
      ]),
      c('Chiedo alla chat del corso', 'rischio medio', [
        e(0.5, 'Arrivano quattro PDF. Uno è giusto.', { studio: 7 }),
        e(0.5, 'Arrivano quattro PDF. Sono di un altro corso, ma molto ben fatti.', { studio: 1, morale: -1 }),
      ]),
    ],
  },
  {
    id: 'laboratorio', cat: 'universita', peso: 4, cond: { fuori: true },
    titolo: 'Frequenza obbligatoria',
    testo: 'Laboratorio con firma, sabato mattina. Sabato pomeriggio si gioca fuori contro {avversario}, e il pullmino parte alle 11.',
    scelte: [
      c('Firmo e scappo all’intervallo', 'rischio medio', [
        e(0.6, 'Firma, mezz’ora di presenza scenica, fuga. Nessuno alza la testa.', { studio: 3, energia: -2 }),
        e(0.4, 'L’assistente fa l’appello anche alla fine. Assenza, e una mail molto formale.', { studio: -6, morale: -2 }),
      ]),
      c('Resto e raggiungo in treno', 'rischio: il treno', [
        e(0.5, 'Regionale, coincidenza, taxi diviso con una signora. Entri al riscaldamento.', { studio: 8, energia: -7, fiducia: -1 }),
        e(0.5, 'Il regionale si ferma a Mezzocorona, e ci resta. Vedi il secondo tempo in streaming.', { studio: 8, fiducia: -7, flag: 'ritardo', memo: 'hai seguito una trasferta dal binario 2 di Mezzocorona', memoPeso: 7 }),
      ]),
      c('Salto il laboratorio', 'costa studio', [
        e(1, 'Sul pullmino sei il primo. La firma, dicono, si può recuperare. Dicono.', { fiducia: 4, studio: -7 }),
      ]),
    ],
  },
  {
    id: 'prof_tifoso', cat: 'universita', peso: 4, cond: { maxR: 14 }, storia: 'prof-tifoso',
    titolo: 'Ti ho visto sabato',
    testo: 'A fine lezione il professore di {esame} ti ferma: «Lei gioca a calcio a cinque, vero? Ho visto la diretta. Posso dirle una cosa?»',
    scelte: [
      c('«Certo, professore»', 'rischio: la lezione', [
        e(1, 'Ti spiega come avrebbe difeso lui. Ha torto, ma dà i voti. Sabato viene a vedervi.', { morale: 1, seguito: { id: 'prof_tifoso_2', dopo: 2 } }),
      ]),
      c('«Non ero io»', 'rischio alto', [
        e(0.5, 'Ci crede. Peccato: sembrava averla presa in simpatia.', {}),
        e(0.5, '«Strano: il cognome sulla maglia era il suo.» Sorride. Non bene.', { flag: 'prof_nemico', morale: -2 }),
      ]),
      c('Lo invito a Sanbàpolis', 'rischio medio', [
        e(1, 'Accetta subito. Chiede se ci sono le sciarpe.', { morale: 3, flag: 'prof_amico', seguito: { id: 'prof_tifoso_2', dopo: 2 } }),
      ]),
    ],
  },
  {
    id: 'biblioteca', cat: 'universita', peso: 4,
    titolo: 'BUC, ore 8.05',
    testo: 'Biblioteca già piena. Resta un posto, accanto a uno che mangia taralli con metodo. Tu hai sei ore e la borsa da allenamento sotto il tavolo.',
    scelte: [
      c('Mi siedo e resisto', 'costa pazienza', [
        e(0.6, 'Sei ore di crunch e concentrazione. Ne esci preparato e nervoso.', { studio: 11, morale: -3 }),
        e(0.4, 'Alla terza ora ti offre un tarallo. Alla quarta studiate insieme.', { studio: 9, morale: 3 }),
      ]),
      c('Studio a casa', 'rischio: il divano', [
        e(0.45, 'A casa studi davvero. Non succede spesso: segnalo sul calendario.', { studio: 8, energia: 2 }),
        e(0.55, 'A casa c’è il coinquilino con la Play. «Una sola.»', { studio: 1, morale: 4 }),
      ]),
    ],
  },
  {
    id: 'progetto_gruppo', cat: 'universita', peso: 4,
    titolo: 'Lavoro di gruppo',
    testo: 'Progetto di gruppo, consegna lunedì. I tuoi tre colleghi propongono di lavorare sabato sera: «Tanto tu la partita ce l’hai di pomeriggio».',
    scelte: [
      c('Lavoro sabato sera', 'costa energia', [
        e(1, 'Dalle 21 all’una, con le gambe che fumano. La tua slide è l’unica con un grafico.', { studio: 9, energia: -8 }),
      ]),
      c('Faccio la mia parte prima', 'rischio medio', [
        e(0.6, 'Consegni giovedì. I colleghi ti guardano come un extraterrestre.', { studio: 7, energia: -4 }),
        e(0.4, 'Consegni giovedì la parte sbagliata: era quella di un altro.', { studio: 2, morale: -3 }),
      ]),
      c('«Metto il nome e porto le pizze»', 'rischio: la reputazione', [
        e(1, 'Quattro pizze, zero slide. Il tuo nome è in fondo, in corpo otto.', { morale: 2, studio: -3 }),
      ]),
    ],
  },
  {
    id: 'mensa', cat: 'universita', peso: 3,
    titolo: 'Pranzo prepartita',
    testo: 'Giorno di gara, mensa. Oggi c’è il gulasch con la polenta. Il preparatore aveva detto «riso in bianco» e ti sta guardando dall’altra fila.',
    scelte: [
      c('Riso in bianco', 'costa morale', [
        e(1, 'Lo mangi fissando il gulasch degli altri. Disciplina: sa di poco.', { energia: 5, morale: -3, fiducia: 1 }),
      ]),
      c('Gulasch', 'rischio: il secondo tempo', [
        e(0.5, 'Doppia razione. In campo corri come un uomo felice.', { morale: 6, energia: 2 }),
        e(0.5, 'Doppia razione. Al quinto minuto il gulasch chiede il cambio.', { morale: 3, energia: -8 }),
      ]),
    ],
  },
  // ═════════════ Trasferte ═════════════
  {
    id: 'pullmino_guida', cat: 'trasferta', peso: 5, storia: 'pullmino',
    titolo: 'Chi guida?',
    testo: 'Trasferta contro {avversario}. Il dirigente ha la febbre e le chiavi del pullmino sono sul tavolo. Tutti si guardano le scarpe.',
    scelte: [
      c('Guido io', 'rischio: la ZTL', [
        e(0.55, 'Tre ore al volante e parcheggio a spina perfetto. In campo arrivi con le braccia stanche.', { fiducia: 5, energia: -6, flag: 'autista', seguito: { id: 'pullmino_multa', dopo: 3 } }),
        e(0.45, 'Guidi bene. Solo a un certo punto, in centro, una telecamera ti fa una foto.', { fiducia: 4, energia: -6, flag: 'autista', seguito: { id: 'pullmino_multa', dopo: 3 } }),
      ]),
      c('Mi guardo le scarpe', 'rischio basso', [
        e(1, 'Guida il capitano. Arrivate, ma lui se lo ricorderà.', { fiducia: -2 }),
      ]),
      c('Propongo il treno', 'rischio: gli orari', [
        e(1, 'Votate. Perdi 11 a 1. Guida il portiere, con le ciabatte.', { morale: 2 }),
      ]),
    ],
  },
  {
    id: 'autogrill', cat: 'trasferta', peso: 5,
    titolo: 'Autogrill',
    testo: 'Sosta di dieci minuti. Il Mepo ha detto «solo acqua e banane». Dietro il vetro c’è un panino che si chiama come un imperatore.',
    scelte: [
      c('Acqua e banana', 'costa morale', [
        e(1, 'Mastichi la banana guardando l’imperatore. Lui ricambia.', { energia: 4, morale: -2, fiducia: 1 }),
      ]),
      c('Il panino, di nascosto', 'rischio medio', [
        e(0.5, 'Mangiato in bagno, in novanta secondi. Record personale.', { morale: 5, energia: 1 }),
        e(0.5, 'Sul pullmino il Mepo annusa l’aria. «Chi.» Non è una domanda.', { morale: 2, fiducia: -5 }),
      ]),
      c('Un panino anche al Mepo', 'rischio alto', [
        e(0.5, 'Lo guarda. Lo scarta. Lo mangia. «Non una parola.»', { fiducia: 6, morale: 4, memo: 'hai corrotto il Mepo con un panino dell’autogrill', memoPeso: 7 }),
        e(0.5, 'Lo guarda. Lo dà al dirigente. Tu oggi parti dalla panchina, per coerenza.', { fiducia: -6 }),
      ]),
    ],
  },
  {
    id: 'volo_sardegna', cat: 'trasferta', peso: 9, cond: { giornate: [3, 17] },
    titolo: 'Volo delle 6.10',
    testo: 'Trasferta in Sardegna: ritrovo alle 3.40 per il volo delle 6.10. Tu hai finito la relazione di laboratorio all’1.15.',
    scelte: [
      c('Non vado a dormire', 'rischio: il crollo', [
        e(0.5, 'Dritto fino all’imbarco. In volo dormi sulla spalla del Mepo. Lui non si muove.', { energia: -8, studio: 4 }),
        e(0.5, 'Dritto fino all’imbarco. Dopo, il buio: ti svegliano per la riunione tecnica.', { energia: -12, studio: 4, fiducia: -2 }),
      ], 'resistenza'),
      c('Due ore e tre sveglie', 'rischio: le sveglie', [
        e(0.7, 'La terza sveglia funziona. Arrivi con il cuscino stampato in faccia.', { energia: -4 }),
        e(0.3, 'Nessuna delle tre. Ti sveglia il capitano, dal citofono, alle 3.52.', { energia: -3, fiducia: -5, flag: 'ritardo' }),
      ]),
    ],
  },
  {
    id: 'playlist', cat: 'trasferta', peso: 4,
    titolo: 'La cassa del pullmino',
    testo: 'Tre ore di viaggio e la cassa bluetooth è collegata al tuo telefono. Per sbaglio, dici tu. Lo spogliatoio aspetta il primo pezzo.',
    scelte: [
      c('Cantautori', 'rischio alto', [
        e(0.3, 'Al terzo pezzo cantano tutti. Persino il Mepo muove un dito.', { morale: 8 }),
        e(0.7, 'Al secondo pezzo ti scollegano. Con violenza democratica.', { morale: -2 }),
      ]),
      c('Reggaeton', 'rischio basso', [
        e(1, 'Nessuno si lamenta, nessuno è felice. È la democrazia.', { morale: 3 }),
      ]),
      c('Il podcast di {esame}', 'rischio: i compagni', [
        e(1, 'Ripassi per quaranta minuti. Poi il telefono vola verso il fondo del pullmino.', { studio: 6, morale: -3 }),
      ]),
    ],
  },
  {
    id: 'navigatore', cat: 'trasferta', peso: 4,
    titolo: 'Zona industriale',
    testo: 'Il palazzetto di {avversario} è «dietro il capannone giallo». Ci sono undici capannoni gialli. Hai tu il navigatore, e mancano venti minuti.',
    scelte: [
      c('Seguo il navigatore', 'rischio medio', [
        e(0.6, 'Ti porta all’ingresso. Delle merci, ma è un ingresso.', { fiducia: 2 }),
        e(0.4, 'Ti porta a un mobilificio. Riscaldamento di sette minuti.', { fiducia: -3, energia: -3 }),
      ]),
      c('Chiedo a un passante', 'rischio basso', [
        e(1, '«Sempre dritto, poi chiedete.» Chiedete altre due volte. Arrivate.', { morale: 2 }),
      ]),
      c('Seguo il pullman avversario', 'rischio alto', [
        e(0.5, 'Geniale. Vi porta dritti al parcheggio.', { fiducia: 4, morale: 3 }),
        e(0.5, 'Era il pullman di una gita parrocchiale. Bella chiesa, comunque.', { fiducia: -5, morale: 4, memo: 'hai seguito il pullman sbagliato fino a una chiesa', memoPeso: 7 }),
      ]),
    ],
  },
  {
    id: 'camera_doppia', cat: 'trasferta', peso: 3, cond: { giornate: [3, 17, 9, 19] },
    titolo: 'Camera 104',
    testo: 'Notte in albergo prima della gara. In camera con te c’è il compagno che russa come un compressore. Lui dorme già.',
    scelte: [
      c('Tappi e pazienza', 'rischio medio', [
        e(0.5, 'I tappi tengono. Sei ore pulite.', { energia: 5 }),
        e(0.5, 'I tappi non tengono. Conosci ogni crepa del soffitto.', { energia: -7 }),
      ]),
      c('Dormo nella hall', 'rischio: la schiena', [
        e(1, 'Divanetto, luce al neon, portiere di notte che ti rimbocca il giubbotto.', { energia: -2, morale: 2 }),
      ]),
      c('Ripasso finché crollo', 'costa energia', [
        e(1, 'Due capitoli al ritmo del compressore. Stranamente, li ricordi.', { studio: 7, energia: -5 }),
      ]),
    ],
  },
  // ═════════════ Serate ═════════════
  {
    id: 'serata_breve', cat: 'serata', peso: 6,
    titolo: 'La serata breve',
    testo: 'Hai detto che torni alle undici. Non hai specificato di quale giorno. Domani mattina c’è la rifinitura, e sono le 23.40.',
    scelte: [
      c('Torno adesso', 'costa morale', [
        e(1, 'A letto a mezzanotte, con le storie degli altri sul telefono. Domani hai le gambe.', { energia: 4, morale: -4 }),
      ]),
      c('Ancora una', 'rischio medio', [
        e(0.55, 'L’una e mezza, onesto. Al mattino sei solo un po’ pallido.', { morale: 5, energia: -6, flag: 'serata' }),
        e(0.45, 'Le tre. Alla rifinitura arrivi con gli occhiali da sole. Piove.', { morale: 6, energia: -12, fiducia: -5, flag: ['serata', 'ritardo'], memo: 'sei arrivato alla rifinitura con gli occhiali da sole, e pioveva', memoPeso: 7 }),
      ]),
      c('Chiudo il locale', 'rischio alto', [
        e(0.3, 'Alle sei fai colazione con il fornaio. Alla rifinitura, incredibilmente, voli.', { morale: 10, energia: -9, flag: 'serata' }),
        e(0.7, 'La sveglia suona in un’altra dimensione. Il Mepo ti chiama. Tre volte.', { morale: 6, energia: -14, fiducia: -10, flag: ['serata', 'ritardo'], memo: 'hai chiuso un locale la notte prima della rifinitura', memoPeso: 8 }),
      ], 'resistenza'),
    ],
  },
  {
    id: 'compleanno_capitano', cat: 'serata', peso: 5,
    titolo: 'Compleanno del capitano',
    testo: 'Il capitano fa trent’anni e festeggia giovedì, cioè due giorni prima della gara. Ha detto «una cosa tranquilla» prenotando per trenta.',
    scelte: [
      c('Brindisi e a casa', 'rischio basso', [
        e(1, 'Un’ora, un brindisi, un regalo di gruppo. Il capitano apprezza chi c’è.', { morale: 4, fiducia: 1 }),
      ]),
      c('Resto fino alla torta', 'rischio medio', [
        e(0.6, 'La torta arriva all’una. Ne valeva la pena: c’era il video delle sue papere.', { morale: 7, energia: -6, flag: 'serata' }),
        e(0.4, 'La torta arriva alle due e mezza, insieme al Mepo. Era invitato anche lui.', { morale: 4, energia: -8, fiducia: -3, flag: 'serata' }),
      ]),
      c('Non vado: studio', 'costa lo spogliatoio', [
        e(1, 'Due capitoli in più. Venerdì ti chiamano «il notaio».', { studio: 8, morale: -4 }),
      ]),
    ],
  },
  {
    id: 'aperitivo_sponsor', cat: 'serata', peso: 4,
    titolo: 'Aperitivo con lo sponsor',
    testo: 'Lo sponsor invita la squadra a un aperitivo. Servono due giocatori «presentabili». Il dirigente ha guardato tutti, poi ha scelto te.',
    scelte: [
      c('Vado e sorrido', 'costa una serata', [
        e(1, 'Due ore di strette di mano. Lo sponsor crede che tu sia il capitano. Non lo correggi.', { fiducia: 4, energia: -3 }),
      ]),
      c('Vado e parlo di tattica', 'rischio medio', [
        e(0.5, 'Spieghi il 3-1 con le olive. Lo sponsor è conquistato.', { fiducia: 6, morale: 3 }),
        e(0.5, 'Spieghi il 3-1 con le olive. Lo sponsor voleva solo le olive.', { fiducia: -1 }),
      ]),
      c('«Ho l’appello»', 'rischio: il dirigente', [
        e(1, 'È vero, più o meno. Al tuo posto va il portiere, in tuta.', { studio: 6, fiducia: -3 }),
      ]),
    ],
  },
  {
    id: 'festa_erasmus', cat: 'serata', peso: 4, cond: { minR: 4 },
    titolo: 'Festa Erasmus',
    testo: 'Mercoledì, festa Erasmus in studentato. Uno studente spagnolo scopre che giochi a futsal e ti sfida: due contro due in corridoio, adesso.',
    scelte: [
      c('Accetto', 'rischio: le ginocchia', [
        e(0.6, 'Vinci 10–8 su parquet di linoleum. Ti chiedono la maglia.', { morale: 8, energia: -5, flag: 'serata' }),
        e(0.4, 'Perdi 10–3 contro uno in ciabatte. Giocava in terza divisione. Spagnola.', { morale: -3, energia: -5, flag: 'serata', memo: 'hai perso 10–3 in un corridoio contro uno in ciabatte', memoPeso: 7 }),
      ], 'tecnica'),
      c('Arbitro io', 'rischio basso', [
        e(1, 'Arbitri con un cucchiaio come fischietto. Nessuna contestazione.', { morale: 4 }),
      ]),
    ],
  },
  // ═════════════ Infortuni e malattie ═════════════
  {
    id: 'caviglia_fastidio', cat: 'infortuni', peso: 5, storia: 'caviglia',
    titolo: 'Un fastidio',
    testo: 'A fine allenamento la caviglia fa un rumore nuovo. Non fa male: avvisa. Il fisioterapista è ancora in palestra, con la luce accesa.',
    scelte: [
      c('Vado dal fisio', 'salti lavoro', [
        e(1, 'Ghiaccio, bendaggio, due giorni di scarico. La caviglia torna a non avere opinioni.', { energia: 4, fiducia: -1 }),
      ]),
      c('Non è niente', 'rischio alto', [
        e(0.45, 'Infatti non era niente. Stavolta.', { fiducia: 1 }),
        e(0.55, 'Per ora regge. Ma ogni tanto, sulle scale, manda un messaggio.', { seguito: { id: 'caviglia_ricaduta', dopo: 2 } }),
      ]),
    ],
  },
  {
    id: 'influenza_coinquilino', cat: 'infortuni', peso: 4, cond: { minR: 5, maxR: 18 },
    titolo: 'Il coinquilino tossisce',
    testo: 'Il coinquilino ha trentanove di febbre e gira per casa avvolto in un plaid, toccando tutto. Sabato si gioca.',
    scelte: [
      c('Mi barrico in camera', 'rischio basso', [
        e(0.8, 'Tre giorni di isolamento e pasta in bianco. Ne esci sano e preparato.', { studio: 5, morale: -3 }),
        e(0.2, 'Il virus passa sotto la porta. Sabato lo passi a letto.', { malattia: true, morale: -3 }),
      ]),
      c('Dormo da un compagno', 'rischio: il divano', [
        e(1, 'Divano corto, cane lungo. Sano, ma con la schiena a punto interrogativo.', { energia: -5 }),
      ]),
      c('Gli faccio il brodo', 'rischio alto', [
        e(0.5, 'Guarisce in due giorni e ti deve la vita. Tu, niente: anticorpi da trasferta.', { morale: 6 }),
        e(0.5, 'Lui guarisce. Tu sabato hai trentotto e mezzo.', { malattia: true, morale: 2, memo: 'ti sei preso l’influenza per aver fatto il brodo al coinquilino', memoPeso: 6 }),
      ]),
    ],
  },
  {
    id: 'fisioterapista', cat: 'infortuni', peso: 6, cond: { stati: ['ko'] }, max: 2, cooldown: 3,
    titolo: 'Lettino',
    testo: 'Sei fermo. Il fisioterapista ti dà un elastico e una scheda di esercizi «da fare tre volte al giorno». La scheda ha due facciate.',
    scelte: [
      c('Tre volte al giorno, davvero', 'costa pazienza', [
        e(1, 'Fai gli esercizi anche a lezione, sotto il banco. Rientrerai con un tono migliore.', { energia: 8, fiducia: 2 }),
      ]),
      c('Una volta, bene', 'rischio basso', [
        e(1, 'Il fisio controlla l’elastico: è ancora nuovo. Non dice niente. Lo scrive.', { energia: 4, studio: 4 }),
      ]),
      c('Ne approfitto per studiare', 'rischio: il rientro', [
        e(1, 'Con la gamba sul cuscino fai più pagine che in tutto ottobre.', { studio: 10, fiducia: -2 }),
      ]),
    ],
  },
  {
    id: 'divano_streaming', cat: 'infortuni', peso: 5, cond: { stati: ['ko'] },
    titolo: 'La diretta',
    testo: 'Fermo ai box, guardi la squadra in streaming. Il telecronista ti nomina: «Assenza pesante». La connessione si blocca subito dopo.',
    scelte: [
      c('Scrivo sul gruppo a ogni azione', 'rischio: i compagni', [
        e(0.5, 'Quaranta messaggi. Li leggono all’intervallo: uno, sul loro pivot, era giusto.', { fiducia: 3, morale: 3 }),
        e(0.5, 'Quaranta messaggi. Il capitano ti silenzia per otto ore.', { morale: -2 }),
      ]),
      c('Vado al palazzetto in stampelle', 'costa energia', [
        e(1, 'Tribuna, sciarpa, voce. Il Mepo ti vede e fa un cenno: vale una convocazione.', { fiducia: 6, energia: -4, morale: 3 }),
      ]),
      c('Spengo e ripasso', 'costa morale', [
        e(1, 'Studi con un occhio al telefono. Il risultato lo scopri dalle storie.', { studio: 7, morale: -3 }),
      ]),
    ],
  },
  {
    id: 'ghiaccio', cat: 'infortuni', peso: 8, cond: { max: { energia: 62 } },
    titolo: 'Gambe di legno',
    testo: 'Ti svegli con le gambe di legno e quattro piani di scale davanti. Il preparatore consiglia «bagno freddo»: in casa hai solo la doccia e il coraggio.',
    scelte: [
      c('Doccia gelata', 'costa coraggio', [
        e(1, 'Tre minuti di urla. Il coinquilino bussa per sapere se va tutto bene. Dopo, sì.', { energia: 10, morale: -2 }),
      ]),
      c('Giornata sul divano', 'salti l’allenamento', [
        e(1, 'Recuperi tutto. Il Mepo riceve un tuo messaggio e risponde con un pollice. Uno solo.', { energia: 14, fiducia: -4 }),
      ]),
      c('Mi alleno lo stesso', 'rischio alto', [
        e(0.5, 'Passa correndo. Il corpo è un mistero.', { energia: 2, fiducia: 4 }),
        e(0.5, 'Al terzo scatto il polpaccio presenta le dimissioni.', { infortunio: 1, fiducia: 1 }),
      ], 'resistenza'),
    ],
  },
  // ═════════════ Social ═════════════
  {
    id: 'social_capolavoro', cat: 'social', peso: 9, cond: { flag: ['errore_recente'], stati: [...TUTTI] }, storia: 'video',
    titolo: 'Capolavoro social',
    testo: 'Il social media manager ti ha chiesto come si scrive il cognome. Pessimo segno. Manca solo il titolo.',
    feed: 'In bozza: «Sabato è successo anche questo». Video, dodici secondi.',
    scelte: [
      c('Autoironia: lo commento io', 'rischio basso', [
        e(1, '«Assist per loro: sono un uomo generoso.» Trecento cuori. Il Mepo no, ma l’ha visto.', { morale: 6, unflag: 'errore_recente', flag: 'video_gaffe' }),
      ]),
      c('Chiedo di tagliarlo', 'rischio: l’effetto contrario', [
        e(0.5, 'Lo taglia. Resta solo nel gruppo squadra, per sempre.', { morale: -1, unflag: 'errore_recente' }),
        e(0.5, 'Lo taglia dal video e lo mette nelle storie, al rallentatore.', { morale: -5, unflag: 'errore_recente', flag: 'video_gaffe' }),
      ]),
      c('Propongo di rifare il tiro', 'rischio alto', [
        e(0.4, 'Lo rifate a porta vuota, a fine allenamento. Gol. Il video diventa «la rivincita».', { morale: 7, fiducia: 2, unflag: 'errore_recente' }),
        e(0.6, 'Lo rifate a porta vuota. Palo. Ora i video sono due.', { morale: -4, unflag: 'errore_recente', flag: 'video_gaffe', memo: 'hai sbagliato anche il rifacimento del tuo errore, a porta vuota', memoPeso: 8 }),
      ], 'tiro'),
    ],
  },
  {
    id: 'intervista', cat: 'social', peso: 4, cond: { minR: 3 },
    titolo: 'Due domande',
    testo: 'A fine gara ti mettono un microfono davanti. «Due domande veloci per i social.» La prima: «Cosa vi ha detto il mister all’intervallo?»',
    scelte: [
      c('La verità', 'rischio alto', [
        e(0.4, '«Che dovevamo svegliarci.» Semplice, vero, pubblicabile.', { fiducia: 2, morale: 2 }),
        e(0.6, 'Ripeti le parole esatte. Il video esce con quattro «bip».', { fiducia: -6, morale: 5, memo: 'hai citato il Mepo testualmente in un’intervista', memoPeso: 7 }),
      ]),
      c('Frasi fatte', 'rischio basso', [
        e(1, '«Testa alla prossima, un passo alla volta.» Perfetto: non hai detto niente.', { fiducia: 3 }),
      ]),
      c('Saluto mia nonna', 'rischio: la serietà', [
        e(1, 'La nonna lo vede. Il video fa più visualizzazioni della partita.', { morale: 7, fiducia: -1 }),
      ]),
    ],
  },
  {
    id: 'foto_squadra', cat: 'social', peso: 3, cond: { maxR: 10, stati: ['ok', 'squal', 'u23'] },
    titolo: 'Foto ufficiale',
    testo: 'Giorno della foto di squadra. Il fotografo ha un solo scatto buono in mente e tu sei in seconda fila, dietro al più alto.',
    scelte: [
      c('Mi alzo in punta di piedi', 'rischio medio', [
        e(0.6, 'Spunti con mezza fronte. Sul sito, comunque, ci sei.', { morale: 2 }),
        e(0.4, 'Perdi l’equilibrio allo scatto. Nella foto ufficiale stai cadendo.', { morale: 4, memo: 'nella foto ufficiale stai cadendo', memoPeso: 6 }),
      ]),
      c('Chiedo di cambiare posto', 'rischio: il fotografo', [
        e(1, 'Ti mette davanti, accovacciato, con il pallone. Come nel 1987.', { morale: 3, fiducia: 1 }),
      ]),
    ],
  },
  {
    id: 'statistiche_sito', cat: 'social', peso: 3, cond: { minR: 6 },
    titolo: 'La tua scheda',
    testo: 'Sul sito del club la tua scheda dice «{cognome}, n. {maglia}». Sotto «segni particolari» il social media manager ha scritto una cosa. Vuole la tua approvazione.',
    scelte: [
      c('«Studia {corso}»', 'rischio basso', [
        e(1, 'Sobrio. Tua madre stampa la pagina.', { morale: 3 }),
      ]),
      c('«Non ha mai perso a torello»', 'rischio: lo spogliatoio', [
        e(0.5, 'Falso, ma ormai è pubblicato. Al prossimo torello vogliono le prove.', { morale: 5, fiducia: -1 }),
        e(0.5, 'Il Mepo la legge e ti mette in mezzo per dieci minuti. A scopo di verifica.', { morale: 2, energia: -4 }),
      ]),
    ],
  },
  // ═════════════ Under 23 ═════════════
  {
    id: 'u23_tunnel', cat: 'u23', peso: 8,
    titolo: 'Allenamento Under 23',
    testo: 'Ti hanno detto di portare esperienza. Dopo due minuti ti hanno fatto un tunnel. Ha diciassette anni e non ha nemmeno esultato.',
    scelte: [
      c('Aiuto un compagno', 'rischio basso', [
        e(1, 'Spieghi al centrale come si accorcia. Funziona. L’allenatore dei ragazzi lo riferisce al Mepo.', { fiducia: 9, morale: 3, forma: 0.05 }),
      ]),
      c('Tento la giocata', 'rischio alto', [
        e(0.45, 'Elastico, sombrero, gol. I ragazzi fanno «ooh». Arriva fino al Mepo.', { fiducia: 12, morale: 6, forma: 0.08, memo: 'ti sei ripreso la prima squadra con un sombrero in Under 23', memoPeso: 7 }),
        e(0.55, 'Elastico, palla persa, contropiede. Secondo tunnel, stesso ragazzino.', { fiducia: -3, morale: -4, memo: 'hai subito due tunnel dallo stesso diciassettenne', memoPeso: 7 }),
      ], 'tecnica'),
    ],
  },
  {
    id: 'u23_discorso', cat: 'u23', peso: 5,
    titolo: 'Il veterano',
    testo: 'Prima della gara dell’Under 23 l’allenatore ti indica: «Lui ha giocato in Serie B. Dite pure». Dodici ragazzi ti guardano. Uno mastica.',
    scelte: [
      c('Parlo del secondo palo', 'rischio: la credibilità', [
        e(1, 'Dieci minuti sul secondo palo, con disegni. Capiscono in tre. Sono tre in più di prima.', { fiducia: 5, morale: 3 }),
      ]),
      c('«Divertitevi»', 'rischio basso', [
        e(1, 'Si divertono. Tu meno: corrono il doppio.', { morale: 4, energia: -3 }),
      ]),
      c('Racconto la Serie B com’è', 'rischio: lo spavento', [
        e(0.5, 'Pullmini, sveglie alle tre, esami. Due sorridono: è quello che vogliono.', { morale: 5, fiducia: 3 }),
        e(0.5, 'Pullmini, sveglie alle tre, esami. Uno chiede se si può fare solo l’università.', { morale: 1 }),
      ]),
    ],
  },
  // ═════════════ Derby ═════════════
  {
    id: 'derby_amico', cat: 'derby', peso: 9, cond: { giornate: [9, 10, 20, 21, 22] },
    titolo: 'L’amico dall’altra parte',
    testo: 'Nel Trento gioca il tuo ex compagno di liceo. Ti scrive: «Chi perde il derby paga le pizze fino a giugno». Poi aggiunge un pollice.',
    scelte: [
      c('Accetto', 'rischio: giugno', [
        e(1, 'Scommessa accettata. Adesso il derby ha anche un bilancio.', { morale: 5, fiducia: 1 }),
      ]),
      c('Rilancio: «anche le birre»', 'rischio alto', [
        e(1, 'Risponde con un vocale di risate. Dormirai male tutta la settimana.', { morale: 7, energia: -3 }),
      ]),
      c('Non rispondo: concentrazione', 'rischio basso', [
        e(1, 'Doppia spunta blu, nessuna risposta. Lui capisce: è già guerra psicologica.', { fiducia: 3 }),
      ]),
    ],
  },
  {
    id: 'derby_biglietti', cat: 'derby', peso: 9, cond: { giornate: [9, 10] },
    titolo: 'Sanbàpolis esaurito',
    testo: 'Per il derby di dicembre il palazzetto è già pieno. Hai due biglietti omaggio e cinque richieste: coinquilino, tutor, nonna, un compagno di corso, il fisioterapista.',
    scelte: [
      c('Nonna e coinquilino', 'rischio: il tutor', [
        e(1, 'La nonna arriva un’ora prima e saluta l’arbitro. Il tutor ti scrive «capisco». Non capisce.', { morale: 7 }),
      ]),
      c('Tutor e fisioterapista', 'rischio: la nonna', [
        e(1, 'Investimento sul futuro. La nonna segue in streaming e commenta in maiuscolo.', { studio: 3, energia: 3, morale: -2 }),
      ]),
      c('Li metto all’asta nel gruppo', 'rischio: l’etica', [
        e(1, 'Vince il compagno di corso: una settimana di appunti. La nonna non deve saperlo.', { studio: 8, morale: -1 }),
      ]),
    ],
  },
  // ═════════════ Spogliatoio ═════════════
  {
    id: 'lavatrice', cat: 'spogliatoio', peso: 5, cond: { maxR: 15 }, storia: 'divisa',
    titolo: 'Lavaggio a 60 gradi',
    testo: 'Il coinquilino, per gentilezza, ha fatto la lavatrice: la tua maglia da gara con i suoi jeans nuovi, a sessanta gradi. Dice: «Sorpresa».',
    scelte: [
      c('Apro l’oblò', 'nessuna alternativa', [
        e(1, 'La maglia è più piccola e di un altro colore. Il numero {maglia} si legge ancora, volendo.', { morale: -3, seguito: { id: 'divisa_rosa', dopo: 1 } }),
      ]),
      c('Rilavo tutto con la candeggina', 'rischio alto', [
        e(0.3, 'Miracolo: torna quasi rossa. I jeans del coinquilino, invece, no.', { morale: 4 }),
        e(0.7, 'Ora è a pois. Bianchi.', { morale: -2, seguito: { id: 'divisa_rosa', dopo: 1 } }),
      ]),
    ],
  },
  {
    id: 'cassa_multe', cat: 'spogliatoio', peso: 4, cond: { minR: 2, maxR: 16 }, storia: 'cassa',
    titolo: 'Il barattolo',
    testo: 'Elezioni nello spogliatoio: serve un tesoriere per la cassa multe. Un euro a ritardo, due a tunnel subito. Hanno votato tutti te: studi, quindi sai contare.',
    scelte: [
      c('Accetto con rigore', 'rischio: l’impopolarità', [
        e(1, 'Tieni un foglio di calcolo con le formule. Ti temono. Il barattolo si riempie.', { fiducia: 4, morale: -2, seguito: { id: 'cassa_ammanco', dopo: 4 } }),
      ]),
      c('Accetto, ma con indulgenza', 'rischio: l’ammanco', [
        e(1, 'Condoni a tutti il primo ritardo. Ti amano. Il barattolo suona vuoto.', { morale: 5, seguito: { id: 'cassa_ammanco', dopo: 3 } }),
      ]),
      c('Rifiuto', 'rischio basso', [
        e(1, 'Tocca al portiere, che tiene i soldi nei guanti.', { morale: 1 }),
      ]),
    ],
  },
  {
    id: 'cena_squadra', cat: 'spogliatoio', peso: 4, cond: { minR: 4 },
    titolo: 'Cena di squadra',
    testo: 'Cena di squadra in pizzeria. Due posti liberi.',
    chat: [{ da: 'Mepo · il mister', ora: '20.31', x: 'C’è un posto vicino a me.' }, { da: 'Pedrotti · compagno di fantasia', ora: '20.32', x: 'In fondo si ride.' }],
    scelte: [
      c('Accanto al Mepo', 'rischio: due ore di tattica', [
        e(0.6, 'Due ore di diagonali disegnate sulla tovaglia. Te la porti a casa: è tua.', { fiducia: 8, morale: -2 }),
        e(0.4, 'Gli rovesci addosso una media chiara. Ride. Forse.', { fiducia: -2, morale: 3 }),
      ]),
      c('Al tavolo che ride', 'rischio basso', [
        e(1, 'Ridi fino al conto. Che dividono alla romana, anche se hai preso una margherita.', { morale: 8 }),
      ]),
    ],
  },
  {
    id: 'borsone', cat: 'spogliatoio', peso: 4,
    titolo: 'Il borsone',
    testo: 'Apri il borsone nello spogliatoio, a mezz’ora dalla gara. Ci sono il libro di {esame}, l’evidenziatore e una scarpa. Una.',
    scelte: [
      c('Chiedo in prestito un paio', 'rischio: il numero', [
        e(0.5, 'Il vice ha il tuo numero. E scarpe migliori delle tue.', { fiducia: -1 }),
        e(0.5, 'Sono un 46. Tu porti il 42. Giochi con tre paia di calze.', { fiducia: -2, energia: -3, memo: 'hai giocato con scarpe quattro numeri più grandi', memoPeso: 6 }),
      ]),
      c('Chiamo il coinquilino', 'rischio: il traffico', [
        e(0.5, 'Arriva in bici con la scarpa nello zaino, al fischio d’inizio. Eroe civile.', { morale: 5 }),
        e(0.5, 'Arriva all’intervallo. Con la scarpa sbagliata: quella da ginnastica.', { fiducia: -4, morale: 2 }),
      ]),
      c('Confesso al Mepo', 'rischio: il Mepo', [
        e(1, 'Ti guarda la scarpa, poi il libro. «Almeno quello portalo all’esame.»', { fiducia: -5, studio: 2 }),
      ]),
    ],
  },
  {
    id: 'sponsor_pizza', cat: 'spogliatoio', peso: 3, cond: { minR: 3 },
    titolo: 'Il migliore in campo',
    testo: 'Il premio «migliore in campo» è una pizza offerta dallo sponsor. Lo assegna lo spogliatoio per alzata di mano, e il voto è aperto.',
    scelte: [
      c('Voto il portiere', 'rischio basso', [
        e(1, 'Il portiere vince e la divide. Con te.', { morale: 4, fiducia: 1 }),
      ]),
      c('Voto me stesso', 'rischio alto', [
        e(0.3, 'Alzano la mano in tre, per solidarietà. Vinci. La pizza sa di vergogna, ma è buona.', { morale: 4, fiducia: -2 }),
        e(0.7, 'Un solo voto: il tuo. Ti chiameranno «il candidato».', { morale: -4, memo: 'ti sei votato da solo come migliore in campo', memoPeso: 7 }),
      ]),
      c('Propongo il Mepo', 'rischio medio', [
        e(1, 'Passa all’unanimità. Il Mepo la mangia in piedi, senza dire grazie. È commosso.', { fiducia: 5, morale: 3 }),
      ]),
    ],
  },
  // ═════════════ Tribuna e panchina ═════════════
  {
    id: 'tribuna_telecronaca', cat: 'spogliatoio', peso: 5, cond: { posto: ['tribuna'], stati: ['ok', 'squal'] },
    titolo: 'Seconda voce',
    testo: 'Sei in tribuna e il telecronista dello streaming è solo. Ti passa una cuffia: «Fai tu il commento tecnico?»',
    scelte: [
      c('Commento sincero', 'rischio: il Mepo', [
        e(0.5, 'Analisi lucida. Il Mepo la riguarda a casa: «Allora le cose le vedi».', { fiducia: 6 }),
        e(0.5, '«Qui io avrei messo me.» Il Mepo la riguarda a casa.', { fiducia: -5, morale: 3, memo: 'in telecronaca hai detto che al posto loro avresti messo te', memoPeso: 7 }),
      ]),
      c('Commento da tifoso', 'rischio basso', [
        e(1, 'Urli «andiamo!» ogni novanta secondi. Lo spogliatoio apprezza.', { morale: 5, fiducia: 2 }),
      ]),
      c('Rifiuto e ripasso', 'costa lo spettacolo', [
        e(1, 'In tribuna con il libro. Una signora ti chiede se sei il figlio dell’arbitro.', { studio: 6 }),
      ]),
    ],
  },
  {
    id: 'tribuna_statistiche', cat: 'spogliatoio', peso: 5, cond: { posto: ['tribuna'], stati: ['ok', 'squal'] },
    titolo: 'Il foglio dei falli',
    testo: 'Non sei in distinta, ma il dirigente ha un compito per te: contare i falli. Al quinto bisogna avvisare la panchina. Sei al quarto. O al quinto.',
    scelte: [
      c('Dico «quinto»', 'rischio medio', [
        e(0.5, 'Era il quinto. La squadra difende pulito: il tuo contributo, non a referto.', { fiducia: 5 }),
        e(0.5, 'Era il quarto. Hanno difeso con le mani in tasca per niente.', { fiducia: -3 }),
      ]),
      c('Chiedo al tavolo', 'rischio basso', [
        e(1, 'Il cronometrista ti guarda come si guarda un bambino. Ma te lo dice.', { fiducia: 2 }),
      ]),
    ],
  },
  {
    id: 'panchina_riscaldamento', cat: 'spogliatoio', peso: 5, cond: { posto: ['panchina'] },
    titolo: '«Scaldati»',
    testo: 'Il Mepo ti dice «scaldati» al decimo del primo tempo. Al decimo del secondo ti stai ancora scaldando. Conosci ogni piastrella del fondo campo.',
    scelte: [
      c('Continuo, zitto', 'costa energia', [
        e(1, 'Trenta minuti di skip. A fine gara il Mepo: «Bravo che non hai mollato». Non sei entrato.', { fiducia: 6, energia: -6 }),
      ]),
      c('Mi siedo', 'rischio: lo sguardo', [
        e(0.5, 'Non se ne accorge nessuno. Triste, ma comodo.', { energia: 2 }),
        e(0.5, 'Si gira proprio in quel momento. Cercava uno pronto.', { fiducia: -6 }),
      ]),
      c('Chiedo quando entro', 'rischio alto', [
        e(0.3, '«Adesso.» Erano gli ultimi quaranta secondi. A referto non ci vai, ma li giochi come una finale.', { fiducia: 4, morale: 4 }),
        e(0.7, '«Quando lo dico io.» Non lo dice.', { fiducia: -4 }),
      ]),
    ],
  },
  {
    id: 'panchina_borracce', cat: 'spogliatoio', peso: 4, cond: { posto: ['panchina', 'tribuna'] },
    titolo: 'Il timeout',
    testo: 'Timeout. Il Mepo disegna sulla lavagnetta, ma il pennarello è scarico. Tu hai in tasca l’evidenziatore giallo dell’università.',
    scelte: [
      c('Glielo passo', 'rischio: il giallo', [
        e(0.6, 'Schema disegnato in giallo fluo. Funziona. La lavagnetta resta così per sempre.', { fiducia: 6, morale: 3 }),
        e(0.4, 'Il giallo sul bianco non si legge. Trenta secondi di frecce invisibili.', { fiducia: -2, morale: 3 }),
      ]),
      c('Lo tengo: mi serve domani', 'rischio basso', [
        e(1, 'Il Mepo mima lo schema a gesti. Tu domani evidenzi con la coscienza sporca.', { studio: 2, fiducia: -1 }),
      ]),
    ],
  },
  // ═════════════ Settimana libera (ripiego) ═════════════
  {
    id: ROUTINE_ID, cat: 'allenamento', peso: 1, max: 99, cond: { stati: [...TUTTI] },
    titolo: 'Settimana senza scosse',
    testo: 'Nessun imprevisto in agenda. Hai una sera libera vera: come la usi?',
    scelte: [
      c('Seduta extra', 'costa energia', [e(1, 'Tiri in porta fino a che spengono le luci. Qualcuno, dall’ufficio, ha visto.', { fiducia: 5, energia: -6 })]),
      c('Biblioteca', 'costa energia', [e(1, 'Tre ore filate. Il libretto ringrazia in anticipo.', { studio: 9, energia: -3 })]),
      c('Divano', 'nessun rischio', [e(1, 'Dormi dieci ore. Ti svegli con le gambe di un altro.', { energia: 12, morale: 2 })]),
    ],
  },
  // ═════════════ Cronaca (situazioni senza scelta) ═════════════
  { id: 'cr_pullmino_gomma', cat: 'trasferta', peso: 3, titolo: 'Gomma a terra', testo: 'Il pullmino buca a Rovereto.', auto: [e(1, 'Cambiate la ruota in sei. Riscaldamento già fatto.', { energia: -3, morale: 2 })] },
  { id: 'cr_palestra_occupata', cat: 'allenamento', peso: 3, titolo: 'Palestra occupata', testo: 'La palestra è prenotata dal corso di zumba.', auto: [e(1, 'Allenamento ridotto a metà campo. Tre di voi ormai sanno la coreografia.', { energia: 3, morale: 2 })] },
  { id: 'cr_neve', cat: 'allenamento', peso: 2, cond: { minR: 9, maxR: 17 }, titolo: 'Neve', testo: 'Trenta centimetri di neve su Trento.', auto: [e(1, 'L’allenamento salta. Studi, per mancanza di alternative.', { studio: 4, energia: 4 })] },
  { id: 'cr_mensa_chiusa', cat: 'universita', peso: 3, titolo: 'Mensa chiusa', testo: 'Sciopero in mensa.', auto: [e(1, 'Pranzi con un panino sulle scale del dipartimento, ripassando.', { studio: 2, energia: -2 })] },
  { id: 'cr_coinquilino_festa', cat: 'serata', peso: 3, titolo: 'Festa in casa', testo: 'Il coinquilino dà una festa. Di martedì.', auto: [e(1, 'Dormi quattro ore, con i tappi e un rancore nuovo.', { energia: -6, morale: 1 })] },
  { id: 'cr_complimento', cat: 'allenamento', peso: 3, titolo: 'Un complimento', testo: 'A fine allenamento il Mepo dice «bene».', auto: [e(1, 'A te. Davanti a tutti. Non era mai successo.', { fiducia: 4, morale: 4 })] },
  { id: 'cr_lezione_annullata', cat: 'universita', peso: 3, titolo: 'Lezione annullata', testo: 'Il professore è a un convegno.', auto: [e(1, 'Due ore regalate. Ne studi una e ne dormi una: bilancio in pari.', { studio: 3, energia: 3 })] },
  { id: 'cr_articolo', cat: 'social', peso: 2, cond: { minR: 4 }, titolo: 'Sul giornale', testo: 'Il quotidiano locale scrive della partita.', auto: [e(1, 'Il tuo cognome ha una lettera in più. La nonna lo ritaglia lo stesso.', { morale: 4 })] },
  { id: 'cr_borraccia', cat: 'spogliatoio', peso: 2, titolo: 'La borraccia', testo: 'Qualcuno ha bevuto dalla borraccia del Mepo.', auto: [e(1, 'Dieci giri di campo per tutti, in attesa di un colpevole. Non esce.', { energia: -5, morale: 2 })] },
  { id: 'cr_parcheggio', cat: 'spogliatoio', peso: 3, titolo: 'Parcheggio', testo: 'A Sanbàpolis non c’è un posto libero.', auto: [e(1, 'Parcheggi a Povo e scendi di corsa. Sei già caldo.', { energia: -2 })] },
  { id: 'cr_scarpe_nuove', cat: 'spogliatoio', peso: 2, titolo: 'Scarpe nuove', testo: 'Sono arrivate le scarpe nuove.', auto: [e(1, 'Fluo. Il Mepo le guarda a lungo. Poi guarda te.', { morale: 4, fiducia: -1 })] },
  { id: 'cr_ripetizioni', cat: 'universita', peso: 2, titolo: 'Ripetizioni', testo: 'Un compagno di squadra ti chiede una mano per un esame.', auto: [e(1, 'Spiegando a lui, capisci anche tu.', { studio: 4, morale: 2 })] },
  { id: 'cr_fisio_massaggio', cat: 'infortuni', peso: 3, cond: { stati: ['ok', 'squal', 'u23'] }, titolo: 'Massaggio', testo: 'Il fisioterapista ha un buco in agenda.', auto: [e(1, 'Venti minuti sul lettino. Ti rialzi più alto.', { energia: 6 })] },
  { id: 'cr_arbitro_universita', cat: 'universita', peso: 2, cond: { minR: 5 }, titolo: 'Corridoi', testo: 'In facoltà incroci l’arbitro di sabato.', auto: [e(1, 'Studia nel tuo stesso corso. Vi salutate, con rispetto e rancore.', { morale: 2 })] },
  { id: 'cr_sveglia', cat: 'allenamento', peso: 2, titolo: 'Sveglia', testo: 'La sveglia non suona.', auto: [e(1, 'Arrivi a lezione al secondo tempo e all’allenamento con il fiatone.', { studio: -2, energia: -3 })] },
  { id: 'cr_tifosi', cat: 'social', peso: 2, cond: { minR: 6 }, titolo: 'Striscione', testo: 'In tribuna compare uno striscione.', auto: [e(1, 'C’è scritto il tuo numero, {maglia}. L’ha fatto il coinquilino, per farsi perdonare.', { morale: 5 })] },
];

export const EVENT_LIST = LIST;
export const EVENTS: Record<string, EventCard> = Object.fromEntries(LIST.map(card => [card.id, card]));
