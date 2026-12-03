# CUS Trento – Si riparte dallo 0-3

Gioco browser satirico del CUS Trento C5 su se stesso. Vista dall'alto, futsal 5 contro 5,
si parte sempre da 0-3 e la porta avversaria scappa.

Vite + TypeScript + Canvas 2D. Nessun game engine, nessun backend, audio sintetizzato con WebAudio.

## Comandi

```bash
npm install        # una volta sola
npm run dev        # server di sviluppo: http://localhost:5173
npm run build      # build statica in dist/
npm run preview    # prova la build in locale
npm run sim        # simula 300 partite headless: durata, risultati, schivate (bilanciamento)
LENTO=1 npm run sim  # come sopra, con un giocatore lento e distratto
```

Per provare il layout da telefono durante lo sviluppo apri `http://localhost:5173/dev/frame380.html`:
mostra il gioco in un riquadro largo 380 px. Questa pagina non finisce nella build.

## Pubblicazione: https://calcioa5.custrento.it/game/

Il gioco vive nel repository del sito (`fadefa88/cus-trento-c5`), nella cartella `gioco-src/`.
Lo script di build del sito (`scripts/build_cloudflare_pages.sh`) lo compila e copia `dist/` in `/game/`:
a ogni push su `main` Cloudflare Pages lo ripubblica insieme al sito. Se la build del gioco fallisce,
il sito viene pubblicato lo stesso (senza il gioco, finché non si corregge) e nel log di Cloudflare compare un avviso.

Per modificarlo: lavora in `gioco-src/`, prova con `npm run dev`, poi commit e push sul repository del sito.
La build usa percorsi relativi (`base: './'`), quindi funziona in qualsiasi sottocartella.

## Come si gioca

- **Calcio d'inizio come nel calcio a 5:** palla al centro e tutti fermi (cronometro compreso) finché non
  tocchi un compagno. Inizia il CUS; dopo un gol riparte la squadra che l'ha subito.
- **Tocca un compagno** (o cliccalo): la palla va da lui, e lui la aspetta fermo. Il cerchio sotto ai compagni
  dice come andrà: **verde** = linea libera, il passaggio arriva; **rosso** = c'è un avversario sulla linea,
  lo intercettano. Nessun tiro di dado: decide solo la posizione degli avversari, che si muovono e aprono e chiudono le linee.
- Chi ha la palla ha un **anello giallo**. Se un avversario gli sta addosso si riempie un **arco arancione/rosso**:
  quando è pieno ti rubano palla. Passa prima.
- **Trascina verso la porta** per tirare (almeno 30 px: un tocco un po' mosso resta un passaggio).
  Più sei vicino, più la porta è nervosa e scappa.
- **Tiki-taka-metro:** 5 passaggi riusciti di fila e la porta resta stordita per 2 secondi. È l'unica vera occasione.
- **Quando hanno palla loro** (il loro calcio d'inizio, o metà delle palle perse) se la passano un po' prima di attaccare:
  la palla ha un cerchio giallo tratteggiato, **toccala** mentre viaggia e il nostro più vicino prova a rubarla
  (ci riesce se è abbastanza vicino; un tentativo per passaggio). Altrimenti contropiede.
- Partita da 90 secondi di gioco (il cronometro si ferma solo sui calci d'inizio) contro una squadra della Serie B sorteggiata a caso (mai la stessa due volte di fila).
  Finita la partita, "Gioca ancora" ne fa partire subito un'altra. La porta è più furba contro le squadre più in alto nella classifica reale.

## L'Aquila e le animazioni

- **L'Aquila del CUS** (`src/ui/aquila.ts`): SVG a parti separate (ali, corpo con la fascia "CUS TRENTO C5",
  testa, sopracciglia, occhi con palpebre, becco in due pezzi) ricalcato sul logo nitido del sito.
  Le ali non sono nel logo: a riposo restano nascoste dietro lo scudo e si aprono solo per esultare e volare.
  Respira, sbatte le ciglia, gira la testa verso la palla, apre il becco a ogni lettera con una voce
  sintetizzata (un verso per lettera, stile animaletti parlanti). Parla nella schermata iniziale, al fischio
  d'inizio, sui gol (subiti e fatti), sul tiki-taka a 5, sugli imprevisti e nel post-partita, dove legge la
  scusa del mister. Toccala: starnutisce, si offende o sviene. Dopo 10 tocchi c'è una sorpresa.
  Le battute sono in `testi.ts` → `aquila`.
- **Partita** (`src/game/render.ts`): corsa con squash & stretch, esultanza diversa per ogni giocatore,
  mani nei capelli dopo un gol subito, sudore e fiatone che crescono col passare del tempo, porta che va
  in ansia, sfotte e quando è stordita dorme (stelline e uccellini), palla con scia, rimbalzi e faccina
  spaventata nei tiri forti, 3 spettatori (bandiera, popcorn, uno che dorme) e la folla che compare
  solo sui gol del CUS, shake sui gol, flash sul tiro, ralenti di mezzo secondo sui pali.
  Gli effetti non usano il random della partita: le regole e il bilanciamento non cambiano
  (`npm run sim` dà gli stessi numeri di prima).
- **Tabellone**: cifre a paletta, sfarfallio con "errore di sistema?" quando segna il CUS, crepe sul passivo pesante.
- **Schermate**: tendina nei colori sociali a ogni cambio, pulsanti che rimbalzano, giornale che arriva roteando,
  timbro (SCONFITTA / PAREGGIO / VITTORIA?!), pagelle scritte a macchina. Un tocco salta le animazioni.
- **Animazioni ridotte**: `animazioni: 'ridotte'` in `config.ts`, oppure automatiche se il telefono ha
  "riduci movimento" attivo. Niente shake, flash, ralenti, tendine e coriandoli; testi mostrati subito.
- In sviluppo, dalla console: `__cus.forzaRidotte(true)` per provarle, `__cus.gioco.frameMs` per i tempi dei frame.

## Aggiornare i dati

### Rosa, mister, risultati: `src/data/cus.json`

Il file viene da `https://calcioa5.custrento.it/content/data.json`, il JSON che alimenta il sito, e contiene
solo i campi che servono al gioco. Per aggiornarlo a mano:

- **giocatori** in `rosa`: `id` (slug del sito), `nome`, `cognome`, `ruolo` (`portiere` | `centrale` |
  `laterale` | `pivot` | `universale`), `numero`;
- **mister** in `mister`;
- **avversarie** in `avversarie`: le squadre della Serie B tra cui si sorteggia;
- **colori delle avversarie** in `diviseAvversarie`: maglia e pantaloncini di ogni squadra della Serie B
  (colori sociali dalle pagine squadra di divisionecalcioa5.it o, dove mancano, dal logo; `certezza` dice quanto sono sicuri);
- **classifica reale** in `classifica` (decide quanto è furba la porta di ogni avversaria).

Se un giocatore nuovo entra nel quintetto proposto, aggiorna anche `quintettoIniziale` in `config.ts`.

### Escludere un giocatore, soprannomi, tic: `src/data/config.ts`

```ts
usaNomiReali: true,                 // false = tutti con soprannome
esclusi: ['tesser-alvise', 27],     // per id (slug) o numero di maglia: compaiono con un soprannome
soprannomi: ['Il Fuorisede', ...],  // pool dei soprannomi inventati
tic: [...],                         // elenco dei tic (descrizione, fumetto, riga del cronista)
ticPersonalizzati: { 'davide-filippi': 'treno' },  // tic fisso per un giocatore; gli altri sono a caso
quintettoIniziale: [...],           // quintetto proposto la prima volta
avversarie: [],                     // vuoto = tutta la Serie B; oppure solo alcune: ['Trento', 'Elmas']
animazioni: 'piene',               // oppure 'ridotte'
durataPartita: 90,
```

I tic vengono assegnati a caso a ogni apertura del gioco. Regola: solo gioco o vita universitaria,
mai aspetto fisico, origini, genere o vita privata.

### Testi: `src/data/testi.ts`

Tutti i testi del gioco sono qui: imprevisti (42, ognuno con il suo effetto sul gioco), gag dei contropiedi (13),
battute del cronista e del mister, schivate della porta, fumetti, scritte a tutto schermo, titoli di giornale (42),
scuse del mister (26 + pareggio e vittoria), pagelle, achievement, testi delle schermate, condivisione e footer.
I tic dei giocatori sono in `config.ts`. Restano in `index.html` solo le etichette fisse dei pulsanti
e dei titoli delle schermate (es. "Gioca", "Conferma quintetto").
Segnaposto: `{giocatore}`, `{portiere}`, `{mister}`, `{marcatore}`, `{avversario}`, `{gf}`, `{gs}`,
`{campo}`, `{passaggi}`, `{dignita}`. Vengono riempiti con i dati veri.

Per aggiungere un imprevisto scegli un `effetto` già esistente: `esce`, `fermo`, `vaga`,
`palla_persa`, `palla_sgonfia`, `cono`, `cane`, `porta_piccola`, `porta_grande`, `metro_zero`,
`metro_bonus`, `buio`, `cronometro`, `avversari_fermi`, `al_portiere`, `scambio`, `autogol`.
Tra gli imprevisti c'è anche il social media manager (personaggio inventato, senza nome).

### Asset grafici: `public/assets/cus/`

- `logo-grande.webp`: il logo nitido del sito (`/img/uploads/cus-trento.webp`, 250×236), usato ovunque nel gioco.
  L'Aquila parlante (`src/ui/aquila.ts`) è ridisegnata in SVG ricalcando questo logo.
- `logo.webp`: il logo piccolo (`/img/logo.webp`, 84×59), non più usato.
- `../avversarie/`: i loghi delle 11 avversarie, presi dalla pagina Classifica del sito (tabellone e giornale).
  Il percorso di ogni logo è in `cus.json` → `diviseAvversarie`.
- `favicon.webp`: la favicon del sito (è lo stesso logo).
- Font come nel sito: Barlow Condensed 600 (licenza OFL, l'unico peso che il sito carica) per titoli, pulsanti,
  etichette e punteggi, in `src/assets/fonts/`; Helvetica Neue di sistema per il testo.
- Icone: Font Awesome Free 6.5.2, la stessa versione del sito (pacchetto npm `@fortawesome/fontawesome-free`).
- Card, badge, pill, pulsanti e card giocatore copiano i componenti del sito (`css/style.css`, pagina Rosa):
  le card dei giocatori hanno l'omino disegnato al posto della foto, come richiesto.
- Palette in `src/style.css` (`:root`), presa dalle variabili CSS del sito. I colori della divisa
  sono in `cus.json` → `divisa`.

## Struttura

```
src/
  data/cus.json        dati reali (rosa, mister, risultati, classifica)
  data/config.ts       nomi reali, esclusi, tic, quintetto, avversarie
  data/testi.ts        tutti i testi
  data/roster.ts       costruisce la rosa dai dati + config
  game/match.ts        simulazione della partita (nessun DOM, testabile)
  game/goal.ts         la porta con vita propria: 12 schivate ed espressioni
  game/render.ts       disegno su canvas
  game/rng.ts          random con seme
  ui/gioco.ts          schermata di gioco, input touch/mouse, tabellone, cronaca
  ui/schermate.ts      quintetto, dopo partita (con animazioni), achievement, condivisione
  ui/aquila.ts         la mascotte: SVG animato, fumetti, voce, reazioni al tocco
  anim/motion.ts       animazioni piene/ridotte ed easing (back, elastic, molla)
  sessione.ts          sorteggio avversaria, Dignitometro, pagelle, testi post-partita
  audio.ts             fischio, pallone, pubblico di 3 persone (WebAudio)
  storage.ts           record e achievement in localStorage (sempre in try/catch)
scripts/sim-test.ts    simulazione headless per il bilanciamento
```

## Note

- Tono: autoironia affettuosa. Avversarie e arbitri senza nomi di persone, trattati con rispetto.
- Footer: "Gioco satirico del CUS Trento C5 su se stesso".
