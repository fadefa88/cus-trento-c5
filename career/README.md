# CUS Career — Una stagione in Serie B

Gioco web del sito CUS Trento C5, pubblicato in `/career/`. Il giocatore crea
uno studente-atleta e vive una stagione **simulata** di Serie B fra esami,
trasferte, CNU e Coppa Mepo. Gira tutto nel browser: nessun backend, nessun
dato inviato, nessuna chiamata a servizi esterni.

Situazioni, battute e risultati sono di fantasia. Dalla stagione vera arrivano
soltanto identificativi, nomi dei club, date e fattore campo delle 22 gare del
CUS: gli altri accoppiamenti sono sorteggiati e ogni punteggio è simulato.

## Comandi

Si lanciano dalla radice del repository, con le dipendenze già installate
(`npm ci`). Il gioco usa TypeScript, Vite, Vitest e Playwright già presenti nel
`package.json` del sito: non aggiunge pacchetti.

| Comando | Cosa fa |
| --- | --- |
| `npm run career:dev` | Sviluppo con ricarica, su `http://localhost:5180/career/` |
| `npm run career:typecheck` | Controllo dei tipi |
| `npm run career:test` | Test del motore e dei contenuti (Vitest, senza browser) |
| `npm run career:sim -- --n 10800` | Simulazione di massa con tabelle per modalità, ruolo e strategia |
| `npm run build` | Build del sito intero: il gioco finisce in `_site/career` |
| `npm run career:e2e` | Prove nel browser contro `_site` (serve prima `npm run build`) |
| `npm run career:import:check` | Verifica che la fotografia del calendario sia allineata al sito |
| `npm run career:import` | Riscrive la fotografia del calendario |
| `npm run career:sync:check` | Verifica che la fotografia della rosa sia allineata al sito |
| `npm run career:sync` | Riscrive la fotografia della rosa (nomi, numeri, ruoli, foto ammesse, stemmi) |
| `npm run career:tavola` | Fotografa la galleria di sviluppo (serve `npm run career:dev` acceso) |
| `node career/scripts/inventario.ts` | Riscrive `career/docs/INVENTARIO.md` |
| `node career/scripts/serve-site.mjs` | Serve `_site` in locale su `http://127.0.0.1:4179/` |

Le prove nel browser usano Chromium e WebKit: `npx playwright install chromium webkit`.
Le schermate di controllo finiscono in `career/schermate/` (non versionata).

Su Windows la build del sito vuole Git Bash e un comando `python3`: il gioco
non cambia questa richiesta.

## Com'è fatto

```
career/
  index.html            pagina di ingresso (titolo, descrizione, anteprima social)
  public/og-career.png  anteprima social generica (rigenerabile con scripts/make-og.mjs)
  galleria.html         galleria di sviluppo: non entra nella build pubblica
  public/scene/         le 32 illustrazioni WebP pubblicate
  src/data/             fotografie versionate: calendario 2026/27, rosa, scelte editoriali
  src/content/          testi, manifest delle scene (scene.ts), parti dell'avatar (avatar.ts)
  src/dev/              codice della galleria
  docs/                 inventario, revisione grafica, tavole di contatto, cartoline d'esempio
  src/engine/           regole pure: calendario, partite, stagione, classifica, riepilogo
  src/ui/               interfaccia, salvataggio nel browser, figurina su Canvas
  scripts/              importazione di calendario e rosa, illustrazioni, simulazione, tavole
  tests/                Vitest
  e2e/                  Playwright
```

- **Motore** (`src/engine`): funzioni pure su uno stato serializzabile.
  `newGame()` crea la carriera, `reduce(state, action)` è l'unico modo di
  farla avanzare. Un'azione porta l'identificativo del passo a cui risponde:
  se quel passo è già risolto (doppio tocco, scheda vecchia) lo stato torna
  indietro identico. Nessun sorteggio avviene durante il disegno.
- **Casualità**: ogni estrazione nasce da seme + flusso (`calendario`,
  `partite`, `eventi`) + chiave del momento. Lo stato salva seme e contatori,
  quindi dopo un aggiornamento della pagina la storia prosegue uguale, e le
  gare delle altre squadre non dipendono dalle scelte del giocatore.
- **Schermate** (`src/engine/view.ts`): un modello di solo testo derivato
  dallo stato. L'interfaccia lo disegna; test e simulazione lo usano per
  contare parole e tocchi senza browser.
- **Salvataggio** (`src/ui/storage.ts`): `localStorage`, chiavi con prefisso
  `cus-career:v1:`. Ogni scrittura tiene una copia di riserva; uno stato che
  non supera la validazione viene scartato e si riprende l'ultimo valido. Se
  il browser rifiuta di scrivere il gioco continua in memoria e lo dice. Due
  schede aperte: quella rimasta indietro viene avvisata e non sovrascrive.

## Grafica, rosa e album (Addendum 01)

Identità: interfaccia da gioco sportivo, scura e asciutta. Colori e caratteri
sono variabili CSS in cima a `src/ui/style.css`: antracite `#141416` di fondo,
grigio scuro `#252529` per le schede, bianco `#F5F5F5` per il testo, rosso CUS
`#B3001D` per pulsanti e accenti (oro `#F2BB45` solo per la Coppa Mepo vinta).
Il rosso CUS su antracite non è leggibile come testo: per le scritte rosse si
usa la tinta chiara `--cc-red-hi`, per barre e segni `--cc-accent`. Testi in
Inter, titoli, numeri e risultati in Barlow Condensed (entrambi ospitati in
locale con `@fontsource`, nessuna chiamata esterna).

Com'è fatta una schermata di gioco, pensata prima per il telefono:

- in alto giornata, percentuale di stagione giocata e i quattro indicatori;
- al centro un solo evento: illustrazione piccola, testo breve, due o tre
  risposte (A, B, C). L'esito arriva nella schermata dopo;
- a fine blocco il tabellone «Finale» con i tuoi numeri, il voto e una battuta
  del mister. Il voto (`voto()` in `src/engine/view.ts`) si ricava dai fatti
  già registrati della gara, la battuta (`commentoMepo()` in
  `src/content/texts.ts`) dal voto: nessun sorteggio, nessun dato nuovo nel
  salvataggio;
- in basso la barra delle sezioni: Giocatore, Classifica, Diario, Album. Si
  aprono sopra la partita e si chiudono con «Chiudi» o Esc.

### Cambiare un'illustrazione

Le scene sono file WebP in `public/scene/`, descritte una per una in
`src/content/scene.ts` (chiave, variante, file, pixel, testo alternativo,
punto di fuoco per il ritaglio da telefono, eventuale riquadro per i livelli).
Nessun componente conosce i nomi dei file: tutto passa dal manifest.

1. Sostituisci il file mantenendo nome e formato (orizzontali 960×600,
   armadietti 720×1029, sotto i 130 KB). Niente testo, numeri o stemmi dentro
   l'immagine: nastro, lavagna, nomi e punteggi sono livelli HTML/SVG.
2. Se cambiano i pixel aggiorna `w`/`h` nel manifest; ritocca `fuoco` se a
   390 px il soggetto finisce tagliato; riscrivi `alt` se cambia ciò che si vede.
3. `npm run career:test` controlla che ogni voce abbia il suo file con le
   misure dichiarate, che non ci siano file orfani e che ogni situazione abbia
   una scena; `npm run career:tavola` mostra il ritaglio reale.

Per una variante nuova: aggiungi il file, una voce in `SCENE` e il punto in
cui usarla (`PER_SITUAZIONE`, `PER_CATEGORIA`, `PER_AZIONE` o `RICAMBIO`).

Le 32 scene attuali sono state generate in locale con
`scripts/illustra.py` (FLUX.2 klein, solo testo: prompt in
`scripts/illustrazioni.json`, seme scelto in `scripts/scene-scelte.json`) e
pubblicate con `scripts/pubblica-scene.py`. Servono Python con torch e una
scheda grafica: non fanno parte della build e a runtime non c'è alcun
modello. Ventotto scene nascono dal solo testo, con personaggi inventati.
Le quattro in cui compare il mister (`video`, `video-bene`, `training`,
`mepo-premiazione`) usano come riferimento il suo ritratto a cartone.

### Ritratti a cartone dei tesserati

Su indicazione del club, giocatori e staff possono comparire a cartone.
`scripts/ritratti.py` ridisegna in locale la foto ufficiale già pubblicata
sul sito, con un solo testo di stile uguale per tutti (nessuna descrizione
scritta della persona); `scripts/pubblica-ritratti.py` porta il risultato in
`public/volti/` con nomi di file opachi e scrive `src/data/ritratti.json`.
La foto non lascia mai il computer.

- Chi: solo la prima squadra (`"gruppiConFoto": ["prima"]` nel file
  editoriale), con foto valida, maggiore età accertata e permesso `ritratto`
  acceso. La maggiore età viene dalla data di nascita del CMS oppure dalla
  conferma del club (`"maggiorenne": true` sulla persona). Oggi i 17 della
  prima squadra e il mister; l'Under 23 resta con maglia e armadietto.
- Dove: retro della figurina nell'album, figurina sull'angolo della scena
  quando un compagno è nominato in una carta neutra o positiva, faccina del
  Mepo nella chat, il Mepo nelle sue quattro scene. Mai sulla cartolina.
- Spegnere una persona: `"giocatori": { "slug-atleta": { "ritratto": false } }`
  (per il mister in `"staff"`), poi `npm run career:sync` e
  `python career/scripts/pubblica-ritratti.py`, che cancella anche il file.
  Torna la foto ufficiale se ammessa, altrimenti l'armadietto. Per il mister
  vanno anche rigenerate le quattro scene senza `"rif"` in `illustrazioni.json`.
- Persona nuova o foto cambiata: `career:sync`, `ritratti.py <slug> 0,1`,
  scegli il seme in `scripts/ritratti-scelte.json` (predefinito 0), pubblica.

### Aggiornare la rosa

`npm run career:sync` legge i dati del sito (gli stessi file che la build
unisce in `content/data.json`) e riscrive `src/data/rosa-2026-27.json` con
soli: chiave, nome, nome breve, gruppo, numero, ruolo, foto ammessa, permessi,
stemmi locali. Date di nascita, statistiche e risultati non entrano. Stampa
aggiunti, rimossi e cambi di gruppo; se qualcosa non torna (slug doppio, nome
ambiguo) si ferma senza toccare la fotografia esistente. Poi:

1. guarda il diff del JSON e i messaggi «Avviso»;
2. `npm run career:test` e `npm run build`.

Le carriere già salvate tengono la rosa con cui sono nate: un atleta rimosso
resta nel loro album. Una revoca di permesso, invece, vale subito anche per
loro (`applicaRevoche`): il nome sparisce da diario, ricordi e cartolina.
«Under 21» è la chiave storica del sito: nel gioco si legge sempre «Under 23».

### Aggiungere o togliere una foto, un nome, l'uso social

Tutto passa da `src/data/rosa-editoriale.json`, poi `npm run career:sync`.

- Chi non ha la maggiore età accertata dai dati del sito resta senza foto e
  non viene mai nominato sulla cartolina (`social` spento): per accenderlo
  serve scriverlo a mano, `"giocatori": { "slug-atleta": { "social": true } }`.
  L'elenco lo stampa `npm run career:sync` e non viene salvato in nessun file.
- Una foto entra nel gioco solo se il file è locale e leggibile, il permesso
  non è stato tolto e la maggiore età è accertata dai dati del sito. Per
  aggiungerla: carica la foto nel sito come sempre e rilancia la
  sincronizzazione. Se serve spostare l'inquadratura:
  `"fotoPosizione": { "slug-atleta": "50% 20%" }`.
- Per spegnere separatamente: `"giocatori": { "slug-atleta": { "foto": false } }`,
  oppure `"nome": false` (diventa «un compagno» ovunque), `"social": false`
  (mai per nome nella cartolina), `"ritratto": false` (niente ritratto a
  cartone: vedi sopra).
- Il nome breve mostrato sulle figurine si corregge in `"nomi"`.
- Le foto restano sul sito: il gioco non le copia, non le manda altrove e non
  ne ricava nulla. Compaiono solo sul retro della figurina nell'album.

### Nomi reali e testi di fantasia

I compagni veri entrano solo in azioni sportive neutre o positive, tramite il
segnaposto `{compagno}` in carte marcate `tono: 'positivo' | 'neutro'`.
Serate, rimproveri e scene imbarazzanti usano il protagonista o le riserve di
fantasia (`RISERVE_FANTASIA`). Chat e post portano sempre l'etichetta «di
fantasia». Un test rifiuta cognomi scritti a mano nei testi.

### Galleria e tavola di contatto

`npm run career:dev`, poi `http://localhost:5180/career/galleria.html?vista=`
`scene` · `avatar` · `rose` · `stati` · `finali`. Mostra ogni scena e variante
nel ritaglio da telefono, le combinazioni dell'avatar, le due rose, gli stati
limite (seed fissi `galleria-N`) e le tre composizioni della cartolina con i
casi difficili (`tests/stati.ts`). `npm run career:tavola` la fotografa in
`career/schermate/addendum/tavola`. Il primo posto capita in meno di una
carriera su mille: lo stato «trionfo» della galleria è costruito apposta.

Consegna dell'addendum in `docs/`: `INVENTARIO.md`, `REVISIONE.md`,
`addendum-01/` (tavole, schermate telefono e desktop, cartoline d'esempio).

## Aggiungere una situazione

1. Apri `src/content/events.ts` e aggiungi una voce alla lista, con `id`
   unico, categoria (`cat`), `titolo`, `testo` in seconda persona di 2–4 righe
   e `peso` (più alto = esce più spesso).
2. Dai 2 o 3 `scelte` con l'aiuto `c(etichetta, rischio, esiti, abilità?)`.
   Ogni esito è `e(probabilità, testo, effetti)`: le probabilità di una
   scelta devono sommare a 1. Per una situazione senza scelta usa `auto`.
3. Limita quando può uscire con `cond` (giornate, ruoli, condizione fisica,
   soglie degli indicatori, trasferta o casa). Con `soloRichiamo: true` la
   scena esce solo se pianificata o richiamata da un `seguito`.
4. Effetti disponibili (`Fx` in `src/engine/types.ts`): indicatori, `forma`,
   `flag`, `u23`, `infortunio`, `squalifica`, `malattia`, `seguito` (scena
   promessa fra N giornate), `cnu`, `mepo`, `memo` (frase per il racconto
   finale, da scrivere dopo «La stagione in cui…»).
5. Segnaposto ammessi nei testi: `{nome}`, `{cognome}`, `{maglia}`, `{corso}`,
   `{avversario}`, `{esame}`, `{squadra}`, `{noi}`, `{loro}`.
6. Lancia `npm run career:test`: controlla identificativi, probabilità,
   segnaposto, richiami e che ogni situazione esca davvero in 360 stagioni.

Le azioni di partita stanno in `src/content/actions.ts`: minuto in cui la gara
si ferma, differenza reti ammessa, 2–3 scelte con esito riuscito e fallito.
Il motore simula solo il tempo che resta.

Niente persone reali, niente dichiarazioni attribuite come autentiche: sono
scene di fantasia e devono restare riconoscibili come tali.

## Cambiare i pesi

Tutti i numeri regolabili sono in `src/engine/params.ts`:

- `MATCH`: reti attese, fattore campo, forze delle avversarie (`profili`),
  forza del CUS (`cus`), peso del protagonista per ruolo, probabilità di gol
  e assist;
- `RULES`: formula della convocazione, soglia e durata dell'Under 23,
  energia, esami, infortuni;
- `MODES`: blocchi di giornate e peso delle scelte per modalità;
- `AGENDA`: giornate di appelli, CNU e Coppa Mepo.

Il piano delle decisioni per modalità (in quali giornate c'è una scena o
un'azione di gara) è in `src/engine/plan.ts`.

Dopo ogni modifica:

```
npm run career:test
npm run career:sim -- --n 10800
```

Obiettivi per la strategia equilibrata: 20–35% di gare vinte, 35–55% di
salvezze, meno dell'1% di primi posti ma titolo possibile. Se cambiano i
pesi, i seed di prova in `tests/seeds.ts` possono dare esiti diversi: il test
«i seed di prova danno ancora gli esiti dichiarati» lo segnala, e la tabella
va aggiornata.

Chi cambia regole o contenuti in modo incompatibile con i salvataggi esistenti
deve alzare `SCHEMA_VERSION`: le carriere vecchie vengono scartate con un
avviso invece di rompersi.

## Rinnovare il calendario

La fotografia `src/data/season-2026-27.json` è versionata e il gioco legge
solo quella: non importa `js/app.js` e non legge i contenuti a runtime.

1. `npm run career:import:check` dice se i dati del sito sono cambiati.
2. `npm run career:import` la riscrive, leggendo `content/data.json` con sopra
   i file CMS dichiarati in `js/site-core.js` (la stessa fusione della build).
3. Un nome di squadra non previsto ferma il comando con il nome esatto: va
   aggiunto alla tabella `TEAMS` in `scripts/import-season.mjs`. Il confronto
   è per uguaglianza: «Trento» e «CUS Trento» sono due club diversi. In caso
   di errore la fotografia precedente resta al suo posto.
4. Per una stagione nuova: aggiorna `SEASON` e il nome del file nello script,
   l'import in `src/data/snapshot.ts`, e alza `CONTENT_VERSION`.

Le carriere già iniziate tengono il calendario con cui sono partite.

## Integrazione con il sito

| Dove | Cosa |
| --- | --- |
| `scripts/build_cloudflare_pages.sh` | passo «CUS Career»: Vite scrive in `_site/career` e svuota solo quella cartella; regole di cache per `/career/` |
| `scripts/generate_static_pages.py` | `STANDALONE_APP_PATHS`: `/career/` nella sitemap |
| `js/app.js` | `CAREER_PATH`, `careerCallout()`, voce «CUS Career» nel menu desktop e mobile, richiamo in home dopo il blocco partite |
| `css/home-structure.css` | stile del richiamo in home (`.home-career-*`) |
| `package.json` | script `career:*` |
| `.github/workflows/site-validation.yml` | controllo dei tipi, test e presenza di `_site/career` (la fotografia del calendario non è controllata in CI: uno spostamento di gara nel CMS non deve bloccare il sito) |
| `.gitignore` | cartelle di lavoro del gioco |

`/career/` non è una pagina del generatore e non va aggiunta alle pagine in
`js/site-core.js`: il generatore cancella e ricrea le cartelle delle sue
pagine, mentre questa rotta appartiene soltanto al passo di build del gioco.
Dal sito ci si arriva con link normali (`<a href="/career/">`), non con il
router.

La build del gioco è bloccante: menu e sitemap puntano a `/career/`, quindi
un errore ferma la pubblicazione invece di lasciare un link morto.

### Togliere l'integrazione

1. In `js/app.js` elimina `CAREER_PATH`, `careerCallout()`, la chiamata
   `${careerCallout()}` in `home()` e i due link aggiunti in `renderNav()`.
2. In `css/home-structure.css` elimina il blocco «CUS Career».
3. In `scripts/build_cloudflare_pages.sh` elimina il passo «CUS Career» e le
   due regole `/career/` negli header.
4. In `scripts/generate_static_pages.py` svuota `STANDALONE_APP_PATHS`.
5. In `package.json` elimina gli script `career:*`; nel workflow i passi del
   gioco; in `.gitignore` le righe `career/…`.
6. Elimina la cartella `career/` e rilancia `npm run build`.

## Limiti noti

- Le durate sono stime: parole lette a 180–220 al minuto più 3–6 secondi per
  decisione. `npm run career:sim` le ricalcola. Su 10.800 stagioni (con
  intesa e compagni): Veloce 4,5–5,9 minuti (851 parole, 9–10 decisioni),
  Media 8,6–11,2 (1.610 parole, 18–20 decisioni), Intensa 15,3–20,0 (2.792
  parole, 36–40 decisioni). Vittorie 25,9%, salvezze 50,1%, primi posti sotto
  lo 0,1%, Coppa Mepo 37%. Veloce
  e Media restano sopra gli obiettivi di 3–5 e 5–10 minuti per chi legge
  piano: per questo in copertina sono indicate come «circa 5» e «circa 10»
  minuti. Per rientrare servirebbe accorciare i testi delle scene, non le
  regole. Un test tiene fermi questi tetti.
- WebKit di Playwright non è un iPhone vero: condivisione nativa e
  salvataggio dell'immagine vanno provati su un dispositivo.
- `/career` senza barra finale dipende dal reindirizzamento di Cloudflare
  Pages: in locale lo imita `serve-site.mjs`.
- Le illustrazioni sono generate: vanno riguardate da una persona (mani,
  volti di sfondo, scritte casuali) prima di pubblicare. Le figure di sfondo
  sono inventate; i ritratti a cartone vanno approvati dagli interessati.
- Il peso del primo ingresso è misurato sui file non compressi serviti in
  locale; in produzione Cloudflare comprime testo e script.

## Pubblicazione

Il sito va online con Cloudflare Pages a ogni commit su `main`, ma la build
parte solo se il commit tocca i percorsi osservati dal progetto (per esempio
`css/`, `js/`, le pagine): un commit che cambia soltanto `career/` non la
avvia. Dopo una modifica al solo gioco, aggiungi `career/*` ai percorsi
osservati nelle impostazioni di Cloudflare Pages, oppure rilancia la build
dalla dashboard, oppure accompagna il commit con una modifica al sito.
