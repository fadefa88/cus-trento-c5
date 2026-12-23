#!/usr/bin/env node
// Inventario degli asset di CUS Career: esistenti, prodotti, sostituiti.
//   node career/scripts/inventario.ts   → career/docs/INVENTARIO.md
import { existsSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { SCENE } from '../src/content/scene.ts';
import { ROSA } from '../src/data/rosa.ts';
import { RITRATTI } from '../src/content/ritratti.ts';
// @ts-expect-error modulo JavaScript senza tipi
import { webpSize } from './sync-roster.mjs';

const career = join(import.meta.dirname, '..');
const repo = join(career, '..');
const semi: Record<string, { seme: number }> = JSON.parse(readFileSync(join(career, 'scripts', 'scene-pubblicate.json'), 'utf8'));
const kb = (n: number) => `${Math.round(n / 1024)} KB`;
const peso = (file: string) => (existsSync(file) ? kb(statSync(file).size) : 'assente');
const out: string[] = ['# CUS Career · Inventario degli asset', '', 'Generato da `node career/scripts/inventario.ts`. Non modificare a mano.', ''];

out.push('## Illustrazioni prodotte (32)', '',
  'Origine: generate in locale, in fase di lavorazione, con FLUX.2 klein 4B (`scripts/illustrazioni.json`); nessun servizio esterno è coinvolto. Ventotto nascono dal solo testo, con personaggi inventati; `video`, `video-bene`, `training` e `mepo-premiazione` usano come riferimento il ritratto a cartone del mister (vedi sotto).' + ' Le figure di sfondo sono inventate. Numeri, nomi, nastro, lavagna e stemmi sono livelli HTML/SVG separati.', '',
  '| Chiave | Variante | Destinazione | Pixel | Peso | Seme | Stato | Alternativa se manca |', '|---|---|---|---|---|---|---|---|');
let totale = 0;
for (const s of SCENE) {
  const file = join(career, 'public', 'scene', `${s.file}.webp`);
  totale += existsSync(file) ? statSync(file).size : 0;
  out.push(`| ${s.chiave} | ${s.variante} | \`/career/scene/${s.file}.webp\` | ${s.w}×${s.h} | ${peso(file)} | ${semi[s.file]?.seme ?? '—'} | ${s.provvisoria ? 'provvisoria' : 'definitiva'} | fondo parquet + nastro |`);
}
out.push('', `Totale scene: ${kb(totale)}. Sulla copertina se ne scarica una sola; le altre arrivano quando servono.`, '');

out.push('## Disegni vettoriali prodotti (nel bundle, nessun file)', '',
  '| Asset | Origine | Dove | Stato | Sostituisce |', '|---|---|---|---|---|',
  '| Avatar a parti (6 carnagioni, 8 acconciature, 6 colori, 4 barbe, 4 espressioni, 5 dettagli) | `src/content/avatar.ts` | profilo, figurina, album, cartolina | definitivo | — |',
  '| Maglia fronte/retro, rossa e verde da portiere | `src/ui/svg.ts` `jersey()` | profilo, album | definitivo | maglia SVG della fase 1 |',
  '| Lavagna tattica (diagonale, controcampo, ritorno) | `src/ui/svg.ts` `tactic()` | partita, sala video | definitivo | campo e lavagna SVG della fase 1 (`pitch`, `board`), rimossi |',
  '| Nastro bianco da spogliatoio | `src/ui/svg.ts` `tape()` + CSS | tutte le viste, cartolina | definitivo | — |',
  '| Simboli delle competizioni | `src/ui/svg.ts` `compMark()` | scheda della scena | definitivo | — |',
  '| Coppa SVG della fase 1 (`cup`) | — | — | rimossa | sostituita dalle scene `mepo` |',
  '| Cartolina 1080×1920, tre composizioni | `src/ui/card.ts` | finale | definitiva | figurina della fase 1 |', '');

out.push('## Asset esistenti del sito riusati (non copiati, non modificati)', '', '| Asset | Percorso | Pixel | Peso | Uso | Alternativa |', '|---|---|---|---|---|---|');
const img = (src: string) => { const f = join(repo, src); if (!existsSync(f)) return ['—', 'assente']; const b = readFileSync(f); let px = '—'; try { const s = webpSize(b); px = `${s.w}×${s.h}`; } catch { /* non WebP */ } return [px, kb(b.length)]; };
{ const [px, w] = img('/img/logo.webp'); out.push(`| Stemma CUS Trento C5 | \`/img/logo.webp\` | ${px} | ${w} | copertina, post «Dal parquet», cartolina | sigla tipografica |`); }
for (const [id, s] of Object.entries(ROSA.stemmi)) { const [px, w] = img(s.src); out.push(`| Stemma ${id} | \`${s.src}\` | ${px} | ${w} | tabellone, classifica | sigla tipografica |`); }
out.push('', '### Ritratti della rosa', '',
  'Il file esiste sul sito per tutti; nel gioco entra solo dove `rosa-editoriale.json` lo consente e la maggiore età è accertata (il motivo di ogni «no» lo stampa `npm run career:sync`, e non viene scritto in nessun file). Compare soltanto sul retro della figurina nell’album, mai nella cartolina.', '',
  '| Tesserato | Gruppo | Ritratto nel gioco | Pixel | Peso | Nome narrativo | Uso social | Alternativa |', '|---|---|---|---|---|---|---|---|');
for (const p of ROSA.giocatori) {
  const [px, w] = p.foto ? img(p.foto.src) : ['—', '—'];
  const perche = p.foto ? 'sì' : 'no';
  out.push(`| ${p.nome} | ${p.gruppo === 'prima' ? 'Prima squadra' : 'Under 23'} | ${perche} | ${px} | ${w} | ${p.permessi.nome ? 'sì' : 'no'} | ${p.permessi.social ? 'sì' : 'no'} | armadietto con iniziali |`);
}
out.push('', `Rosa ${ROSA.versione}: ${ROSA.giocatori.length} tesserati, ${ROSA.giocatori.filter(p => p.foto).length} ritratti utilizzabili.`, '');
out.push('### Ritratti a cartone (prodotti)', '',
  'Ricavati in locale dalla foto ufficiale del sito con `scripts/ritratti.py` (stesso testo di stile per tutti), solo per chi ha foto ammessa e permesso `ritratto` acceso. Usati su retro della figurina, angolo della scena, chat; mai sulla cartolina.', '',
  '| Tesserato | Destinazione | Pixel | Peso | Alternativa |', '|---|---|---|---|---|');
for (const [chiave, r] of Object.entries(RITRATTI)) {
  const chi = ROSA.giocatori.find(p => p.chiave === chiave)?.nome ?? ROSA.staff.find(s => s.chiave === chiave)?.nome ?? chiave;
  out.push(`| ${chi} | \`/career/volti/${r.file}\` | ${r.w}×${r.h} | ${peso(join(career, 'public', 'volti', r.file))} | foto ufficiale se ammessa, poi armadietto |`);
}
out.push('');
out.push('## Font', '', '| Asset | Origine | Peso | Uso |', '|---|---|---|---|',
  '| Barlow Condensed 600/700/800 (latin, woff2) | pacchetto `@fontsource/barlow-condensed`, licenza SIL OFL 1.1, servito dal sito | circa 22 KB ciascuno | titoli, numeri, nastro, cartolina |',
  '| Corpo del testo | font di sistema | 0 | testi |', '');
out.push('## Asset mancanti o provvisori', '',
  '- Nessuna illustrazione è marcata provvisoria nel manifest. Sono però immagini generate: mani, scritte di sfondo e volti secondari vanno riguardati da una persona prima della pubblicazione.',
  '- Nessuno sponsor compare: non ce ne sono di verificati nei dati.',
  '- I ritratti a cartone non sono ancora stati visti dagli interessati.', '');
mkdirSync(join(career, 'docs'), { recursive: true });
writeFileSync(join(career, 'docs', 'INVENTARIO.md'), out.join('\n') + '\n', 'utf8');
console.log(`Inventario scritto: ${SCENE.length} scene (${kb(totale)}), ${ROSA.giocatori.length} tesserati.`);
