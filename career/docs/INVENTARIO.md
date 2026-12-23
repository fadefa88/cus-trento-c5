# CUS Career · Inventario degli asset

Generato da `node career/scripts/inventario.ts`. Non modificare a mano.

## Illustrazioni prodotte (32)

Origine: generate in locale, in fase di lavorazione, con FLUX.2 klein 4B (`scripts/illustrazioni.json`); nessun servizio esterno è coinvolto. Ventotto nascono dal solo testo, con personaggi inventati; `video`, `video-bene`, `training` e `mepo-premiazione` usano come riferimento il ritratto a cartone del mister (vedi sotto). Le figure di sfondo sono inventate. Numeri, nomi, nastro, lavagna e stemmi sono livelli HTML/SVG separati.

| Chiave | Variante | Destinazione | Pixel | Peso | Seme | Stato | Alternativa se manca |
|---|---|---|---|---|---|---|---|
| locker | vuoto | `/career/scene/locker.webp` | 720×1029 | 63 KB | 3 | definitiva | fondo parquet + nastro |
| locker | vissuto | `/career/scene/locker-fine.webp` | 720×1029 | 63 KB | 3 | definitiva | fondo parquet + nastro |
| locker | quotidiano | `/career/scene/spogliatoio.webp` | 960×600 | 71 KB | 2 | definitiva | fondo parquet + nastro |
| video | rimprovero | `/career/scene/video.webp` | 960×600 | 27 KB | 10 | definitiva | fondo parquet + nastro |
| video | bene | `/career/scene/video-bene.webp` | 960×600 | 27 KB | 10 | definitiva | fondo parquet + nastro |
| bus | giorno | `/career/scene/bus.webp` | 960×600 | 44 KB | 3 | definitiva | fondo parquet + nastro |
| bus | sera | `/career/scene/bus-sera.webp` | 960×600 | 63 KB | 0 | definitiva | fondo parquet + nastro |
| exam | aula | `/career/scene/exam.webp` | 960×600 | 64 KB | 1 | definitiva | fondo parquet + nastro |
| exam | corridoio | `/career/scene/exam-corridoio.webp` | 960×600 | 78 KB | 1 | definitiva | fondo parquet + nastro |
| evening | serata | `/career/scene/evening.webp` | 960×600 | 80 KB | 1 | definitiva | fondo parquet + nastro |
| evening | sveglia | `/career/scene/evening-sveglia.webp` | 960×600 | 63 KB | 0 | definitiva | fondo parquet + nastro |
| training | palestra | `/career/scene/training.webp` | 960×600 | 80 KB | 10 | definitiva | fondo parquet + nastro |
| training | under | `/career/scene/training-u23.webp` | 960×600 | 91 KB | 1 | definitiva | fondo parquet + nastro |
| injury | lettino | `/career/scene/injury.webp` | 960×600 | 62 KB | 1 | definitiva | fondo parquet + nastro |
| injury | rientro | `/career/scene/injury-rientro.webp` | 960×600 | 94 KB | 2 | definitiva | fondo parquet + nastro |
| second-post | movimento | `/career/scene/second-post.webp` | 960×600 | 96 KB | 0 | definitiva | fondo parquet + nastro |
| second-post | porta | `/career/scene/second-post-porta.webp` | 960×600 | 92 KB | 0 | definitiva | fondo parquet + nastro |
| derby | attesa | `/career/scene/derby.webp` | 960×600 | 87 KB | 0 | definitiva | fondo parquet + nastro |
| derby | finale | `/career/scene/derby-finale.webp` | 960×600 | 106 KB | 2 | definitiva | fondo parquet + nastro |
| social | flop | `/career/scene/social.webp` | 960×600 | 78 KB | 1 | definitiva | fondo parquet + nastro |
| social | rivincita | `/career/scene/social-rivincita.webp` | 960×600 | 87 KB | 0 | definitiva | fondo parquet + nastro |
| cnu | ritrovo | `/career/scene/cnu.webp` | 960×600 | 92 KB | 1 | definitiva | fondo parquet + nastro |
| cnu | gruppo | `/career/scene/cnu-gruppo.webp` | 960×600 | 68 KB | 1 | definitiva | fondo parquet + nastro |
| mepo | coppa | `/career/scene/mepo.webp` | 960×600 | 49 KB | 4 | definitiva | fondo parquet + nastro |
| mepo | premiazione | `/career/scene/mepo-premiazione.webp` | 960×600 | 66 KB | 10 | definitiva | fondo parquet + nastro |
| mepo | buio | `/career/scene/mepo-buio.webp` | 960×600 | 54 KB | 3 | definitiva | fondo parquet + nastro |
| verdict | festa | `/career/scene/verdict-festa.webp` | 960×600 | 66 KB | 1 | definitiva | fondo parquet + nastro |
| verdict | sollievo | `/career/scene/verdict-sollievo.webp` | 960×600 | 55 KB | 0 | definitiva | fondo parquet + nastro |
| verdict | silenzio | `/career/scene/verdict-silenzio.webp` | 960×600 | 33 KB | 1 | definitiva | fondo parquet + nastro |
| match | azione | `/career/scene/azione.webp` | 960×600 | 90 KB | 1 | definitiva | fondo parquet + nastro |
| match | parata | `/career/scene/parata.webp` | 960×600 | 115 KB | 2 | definitiva | fondo parquet + nastro |
| match | tribuna | `/career/scene/tribuna.webp` | 960×600 | 86 KB | 1 | definitiva | fondo parquet + nastro |

Totale scene: 2291 KB. Sulla copertina se ne scarica una sola; le altre arrivano quando servono.

## Disegni vettoriali prodotti (nel bundle, nessun file)

| Asset | Origine | Dove | Stato | Sostituisce |
|---|---|---|---|---|
| Avatar a parti (6 carnagioni, 8 acconciature, 6 colori, 4 barbe, 4 espressioni, 5 dettagli) | `src/content/avatar.ts` | profilo, figurina, album, cartolina | definitivo | — |
| Maglia fronte/retro, rossa e verde da portiere | `src/ui/svg.ts` `jersey()` | profilo, album | definitivo | maglia SVG della fase 1 |
| Lavagna tattica (diagonale, controcampo, ritorno) | `src/ui/svg.ts` `tactic()` | partita, sala video | definitivo | campo e lavagna SVG della fase 1 (`pitch`, `board`), rimossi |
| Nastro bianco da spogliatoio | `src/ui/svg.ts` `tape()` + CSS | tutte le viste, cartolina | definitivo | — |
| Simboli delle competizioni | `src/ui/svg.ts` `compMark()` | scheda della scena | definitivo | — |
| Coppa SVG della fase 1 (`cup`) | — | — | rimossa | sostituita dalle scene `mepo` |
| Cartolina 1080×1920, tre composizioni | `src/ui/card.ts` | finale | definitiva | figurina della fase 1 |

## Asset esistenti del sito riusati (non copiati, non modificati)

| Asset | Percorso | Pixel | Peso | Uso | Alternativa |
|---|---|---|---|---|---|
| Stemma CUS Trento C5 | `/img/logo.webp` | 84×59 | 2 KB | copertina, post «Dal parquet», cartolina | sigla tipografica |
| Stemma cus | `/img/standings/serie-b-2026-27/cus-trento.webp` | 64×64 | 3 KB | tabellone, classifica | sigla tipografica |
| Stemma villorba | `/img/standings/serie-b-2026-27/futsal-villorba.webp` | 64×64 | 3 KB | tabellone, classifica | sigla tipografica |
| Stemma manzano | `/img/standings/serie-b-2026-27/manzano-brn-1988.webp` | 64×64 | 3 KB | tabellone, classifica | sigla tipografica |
| Stemma sestu | `/img/standings/serie-b-2026-27/atletico-sestu.webp` | 64×64 | 4 KB | tabellone, classifica | sigla tipografica |
| Stemma belluno | `/img/standings/serie-b-2026-27/canottieri-belluno.webp` | 64×64 | 5 KB | tabellone, classifica | sigla tipografica |
| Stemma merano | `/img/standings/serie-b-2026-27/real-bubi-merano.webp` | 64×64 | 2 KB | tabellone, classifica | sigla tipografica |
| Stemma elmas | `/img/standings/serie-b-2026-27/elmas.webp` | 64×64 | 3 KB | tabellone, classifica | sigla tipografica |
| Stemma atesina | `/img/standings/serie-b-2026-27/futsal-atesina.webp` | 64×64 | 4 KB | tabellone, classifica | sigla tipografica |
| Stemma jesolo | `/img/standings/serie-b-2026-27/futsal-jesolo.webp` | 64×64 | 5 KB | tabellone, classifica | sigla tipografica |
| Stemma conegliano | `/img/standings/serie-b-2026-27/futsal-conegliano-montello.webp` | 64×64 | 5 KB | tabellone, classifica | sigla tipografica |
| Stemma eagles | `/img/standings/serie-b-2026-27/eagles-futsal.webp` | 64×64 | 4 KB | tabellone, classifica | sigla tipografica |
| Stemma trento | `/img/standings/serie-b-2026-27/trento-1921.webp` | 64×64 | 4 KB | tabellone, classifica | sigla tipografica |

### Ritratti della rosa

Il file esiste sul sito per tutti; nel gioco entra solo dove `rosa-editoriale.json` lo consente e la maggiore età è accertata (il motivo di ogni «no» lo stampa `npm run career:sync`, e non viene scritto in nessun file). Compare soltanto sul retro della figurina nell’album, mai nella cartolina.

| Tesserato | Gruppo | Ritratto nel gioco | Pixel | Peso | Nome narrativo | Uso social | Alternativa |
|---|---|---|---|---|---|---|---|
| Safi Saif Edine | Prima squadra | sì | 800×1000 | 32 KB | sì | sì | armadietto con iniziali |
| Filippi Davide | Prima squadra | sì | 800×1000 | 29 KB | sì | sì | armadietto con iniziali |
| Tesser Alvise | Prima squadra | sì | 800×1000 | 30 KB | sì | sì | armadietto con iniziali |
| Ceola Michele | Prima squadra | sì | 800×1000 | 27 KB | sì | sì | armadietto con iniziali |
| Loperfido Damiano | Prima squadra | sì | 800×1000 | 29 KB | sì | sì | armadietto con iniziali |
| Martinelli Andrea | Prima squadra | sì | 800×1000 | 30 KB | sì | sì | armadietto con iniziali |
| Vaia Mattia | Prima squadra | sì | 800×1000 | 31 KB | sì | sì | armadietto con iniziali |
| Baccaro Zeni Lucca | Prima squadra | sì | 800×1000 | 25 KB | sì | sì | armadietto con iniziali |
| Cirasola Luca | Prima squadra | sì | 800×1000 | 30 KB | sì | sì | armadietto con iniziali |
| Zampedri Daniele | Prima squadra | sì | 800×1000 | 25 KB | sì | sì | armadietto con iniziali |
| Sarcletti Paolo | Prima squadra | sì | 800×1000 | 26 KB | sì | sì | armadietto con iniziali |
| Scala Luca | Prima squadra | sì | 800×1000 | 24 KB | sì | sì | armadietto con iniziali |
| Gobbetti Fabio | Prima squadra | sì | 800×1000 | 26 KB | sì | sì | armadietto con iniziali |
| Vettorazzi Cesare | Prima squadra | sì | 800×1000 | 35 KB | sì | sì | armadietto con iniziali |
| Zago Alessandro | Prima squadra | sì | 800×1000 | 33 KB | sì | sì | armadietto con iniziali |
| Cuman Mattia | Prima squadra | sì | 800×1000 | 25 KB | sì | sì | armadietto con iniziali |
| Conti Diego | Prima squadra | sì | 800×1000 | 27 KB | sì | sì | armadietto con iniziali |
| Battaglia Edoardo | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Materia Matteo | Under 23 | no | — | — | sì | sì | armadietto con iniziali |
| Sgraffetto Lorenzo | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| De Nardis Andrea | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Betti Alessandro | Under 23 | no | — | — | sì | sì | armadietto con iniziali |
| Medeghini Riccardo | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Grippa Michele | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Harmeet Singh | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Soriaso Tommaso | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Piovesan Niccolò | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Dancus Adrian Gavril | Under 23 | no | — | — | sì | sì | armadietto con iniziali |
| Zanrosso Matteo | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Doro Francesco | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Caldonazzi Federico | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Kervalishvili Saba | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Laquale Giuseppe | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Paoli Jacopo | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Amendola Tommaso | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| El Mahi Rida | Under 23 | no | — | — | sì | no | armadietto con iniziali |
| Buda Samuele | Under 23 | no | — | — | sì | sì | armadietto con iniziali |
| Bigonzi Paolo | Under 23 | no | — | — | sì | sì | armadietto con iniziali |

Rosa 2026-27.dc060381c198: 38 tesserati, 17 ritratti utilizzabili.

### Ritratti a cartone (prodotti)

Ricavati in locale dalla foto ufficiale del sito con `scripts/ritratti.py` (stesso testo di stile per tutti), solo per chi ha foto ammessa e permesso `ritratto` acceso. Usati su retro della figurina, angolo della scena, chat; mai sulla cartolina.

| Tesserato | Destinazione | Pixel | Peso | Alternativa |
|---|---|---|---|---|
| Martinelli Andrea | `/career/volti/v-4eb67c0958.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Baccaro Zeni Lucca | `/career/volti/v-462312b974.webp` | 320×320 | 7 KB | foto ufficiale se ammessa, poi armadietto |
| Ceola Michele | `/career/volti/v-397cdb7ee1.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Cuman Mattia | `/career/volti/v-387b6675b6.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Loperfido Damiano | `/career/volti/v-26e0ee9c18.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Zampedri Daniele | `/career/volti/v-2a7935ee31.webp` | 320×320 | 7 KB | foto ufficiale se ammessa, poi armadietto |
| Filippi Davide | `/career/volti/v-88133610b0.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Conti Diego | `/career/volti/v-9f823c8e46.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Gobbetti Fabio | `/career/volti/v-3b518dfaa5.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Cirasola Luca | `/career/volti/v-3f8d0c55b2.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Vaia Mattia | `/career/volti/v-69dabbf7cd.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Emiliano Piazza | `/career/volti/v-e20bac2429.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Safi Saif Edine | `/career/volti/v-226a2770ce.webp` | 320×320 | 9 KB | foto ufficiale se ammessa, poi armadietto |
| Sarcletti Paolo | `/career/volti/v-66c0e4eb4a.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Scala Luca | `/career/volti/v-8e99d53cae.webp` | 320×320 | 7 KB | foto ufficiale se ammessa, poi armadietto |
| Tesser Alvise | `/career/volti/v-ee506bdb14.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Vettorazzi Cesare | `/career/volti/v-69eae9c2f0.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |
| Zago Alessandro | `/career/volti/v-a8e887a9ef.webp` | 320×320 | 8 KB | foto ufficiale se ammessa, poi armadietto |

## Font

| Asset | Origine | Peso | Uso |
|---|---|---|---|
| Barlow Condensed 600/700/800 (latin, woff2) | pacchetto `@fontsource/barlow-condensed`, licenza SIL OFL 1.1, servito dal sito | circa 22 KB ciascuno | titoli, numeri, nastro, cartolina |
| Corpo del testo | font di sistema | 0 | testi |

## Asset mancanti o provvisori

- Nessuna illustrazione è marcata provvisoria nel manifest. Sono però immagini generate: mani, scritte di sfondo e volti secondari vanno riguardati da una persona prima della pubblicazione.
- Nessuno sponsor compare: non ce ne sono di verificati nei dati.
- I ritratti a cartone non sono ancora stati visti dagli interessati.

