# CUS Career · Revisione grafica dell'Addendum 01

Due giri completi, dalla copertina alla cartolina, su schermate reali
(Playwright, 390×844 e 1440×900) e sulla galleria di sviluppo. Le immagini
sono in `addendum-01/`.

## Primo giro

Carriera Veloce da laterale e da pivot giocate fino al finale a 390×844.

| Difetto visto | Correzione |
| --- | --- |
| Persone di passaggio nell'armadietto di copertina e nella scena della coppa; un cuore sul vetro del pullmino | Prompt riscritti, nuove generazioni, scelte le versioni pulite |
| I pulsanti del ruolo andavano a capo («PORTIER / E») | Griglia a due colonne sotto i 560 px |
| Pulsante «Fatto» tagliato nell'editor della faccia | Tolto: la finestra si chiude con «Chiudi» o Esc |
| «CUS» a capo nel binario della classifica | Carattere più piccolo, mai a capo |
| La regola della Coppa Mepo mostrava la palestra | Mostra il trofeo |
| Per evitare una ripetizione poteva uscire una scena d'esito (festa, luci spente) | Mappa esplicita dei ricambi, solo scene neutre |
| Nastro «Derby» sopra lo spareggio | Le azioni di gara dicono sempre «In partita» |
| Font del titolo non caricato in sviluppo | Permesso del server di sviluppo corretto |

## Secondo giro

Galleria completa (32 scene, avatar, due rose, 19 stati limite, 7 cartoline) e
schermate dei test a 320, 390, 430, 768, 1440 px e zoom 200%.

| Difetto visto | Correzione |
| --- | --- |
| Cartolina: con il soprannome su due righe la frase finiva sopra l'invito | La figurina si stringe del 16% e il resto scende di conseguenza; verificato su «La Saracinesca di Povo», «Ministro del Secondo Palo», «Sua Maestà delle Casacche» |
| Lavagna: il nome di chi arriva sul secondo palo finiva sotto il nastro della scena; quello di chi passa toccava il bordo | Nomi spostati di lato ai segnalini |
| «Compleanno del capitano» e altre serate mostravano la sveglia del mattino dopo | La sveglia resta solo dove il testo parla di letti e sveglie |
| «Chiamo {compagno}»: «scala» coincideva con un cognome della rosa («Scala scala e spazza») | Verbo cambiato; un test lo impedisce in futuro |
| Variazioni d'intesa a fine gara senza riga nel diario quando i compagni coinvolti erano due | Ogni variazione ha la sua riga; un test fa tornare i conti su 72 stagioni |
| «Un parata decisiva», «Un presenza» | Concordanza corretta |
| Arco di Villorba senza chiusura per chi era infortunato proprio al ritorno | La lezione si chiude al primo allenamento utile |
| Riga della classifica nel resoconto ripeteva «CUS» accanto al tabellone | Tolta la ripetizione |

## Terzo giro: volti a cartone

Dopo l'indicazione del club («le facce dei giocatori e dello staff veri rese
a caricatura»): 16 ritratti a cartone (15 giocatori con foto ammessa e il
mister) e le quattro scene del mister rifatte con il suo volto. Confronto foto
e disegno in `addendum-01/ritratti-confronto.jpg`.

| Scelta | Motivo |
| --- | --- |
| Solo chi ha foto ammessa e maggiore età accertata | Per gli altri mancano indicazioni: restano maglia e armadietto |
| Compagni come figurina sopra la scena, non dentro l'illustrazione | I compagni cambiano a ogni carriera; la figurina compare solo in carte neutre o positive |
| Il Mepo anche nella sala video del rimprovero | È lui per nome nel testo, e il rimprovero è al protagonista inventato |
| Nessun volto reale sulla cartolina e nelle tre scene del verdetto | La cartolina esce dal gioco: resta con avatar e personaggi inventati |
| Resa a cartone, non deformata | Riconoscibili senza esagerare i tratti |

## Quarto giro: rosa e foto nuove (23/12/2026)

Il club ha caricato le foto ufficiali 2026/27 e cambiato i numeri di maglia.
Tutti i ritratti a cartone sono stati rifatti dalle foto nuove e riguardati
uno per uno; quelli ricavati dalle foto vecchie sono stati tolti.

| Scelta | Motivo |
| --- | --- |
| Foto e ritratti solo alla prima squadra (17 giocatori) e al mister | Indicazione del club; l'Under 23 resta nel gioco con nome, numero e maglia |
| Sei giocatori senza data di nascita nel CMS inclusi | Il club ha confermato che sono maggiorenni: `"maggiorenne": true` nel file editoriale |
| Numeri nuovi anche nelle carriere già iniziate | Tranne quando il numero nuovo è quello scelto dal protagonista |
| Scene del mister non rigenerate | La sua foto non è cambiata |

## Prova finale dell'addendum

`addendum-01/tre-scene-senza-titoli.jpg`: pullmino con le montagne dal
finestrino; il mister in tuta davanti allo schermo con due nuche in primo
piano; un trofeo enorme consegnato a due mani fra coriandoli e faretti in una
palestra. Lette senza titoli: trasferta, davanti al mister, la cerimonia più
sproporzionata dell'anno. Giudizio mio: va confermato da chi non ha visto il
gioco.

## Da riguardare a occhio prima di pubblicare

- Tutte le 32 illustrazioni, una per una (`addendum-01/tavola-scene.jpg`).
- La cartolina su un telefono vero: condivisione nativa e salvataggio.
