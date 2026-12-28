// Galleria di sviluppo: solo con `npm run career:dev`
// (http://localhost:5180/career/galleria.html?vista=scene|avatar|rose|stati|finali).
// Non entra nella build pubblica: Vite costruisce soltanto index.html.
// I seed sono fissi: la stessa vista mostra sempre le stesse cose.
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '../ui/style.css';
import type { Avatar, GameState, Mode, Role } from '../engine/types.ts';
import { AVATAR_COUNT, avatarSvg } from '../content/avatar.ts';
import { SCENE, sceneUrl } from '../content/scene.ts';
import { playSeason } from '../engine/bot.ts';
import { screen } from '../engine/view.ts';
import { EVENTS } from '../content/events.ts';
import { SNAPSHOT } from '../data/snapshot.ts';
import { ROSA } from '../data/rosa.ts';
import { albumPanel, finaleView, gameView, figurina, profileView } from '../ui/views.ts';
import { jersey, tactic, tape } from '../ui/svg.ts';
import { drawCard } from '../ui/card.ts';
import { FINALI, profilo } from '../../tests/stati.ts';

const root = document.getElementById('galleria')!;
const params = new URLSearchParams(location.search);
const view = params.get('vista') ?? 'scene';
const DATES: Record<number, string> = Object.fromEntries(SNAPSHOT.rounds.map(r => [r.round, r.date]));
const box = (title: string, html: string, w = 390) => `<section class="g-box" style="width:${w}px"><h2>${title}</h2><div class="g-frame">${html}</div></section>`;

/** Primo passo di una carriera automatica che soddisfa la condizione: seed e strategia fissi. */
function trova(test: (s: GameState) => boolean, ruolo: Role = 'laterale', mode: Mode = 'media'): GameState | null {
  for (let i = 0; i < 150; i++) {
    let hit: GameState | null = null;
    playSeason(profilo(ruolo, { cognome: 'Bertoldi', maglia: 79 }), mode, `galleria-${i}`, SNAPSHOT, (['casuale', 'equilibrata', 'spericolata'] as const)[i % 3], s => { if (!hit && s.pending && test(s)) hit = JSON.parse(JSON.stringify(s)); });
    if (hit) return hit;
  }
  return null;
}
const evento = (id: string) => (s: GameState) => s.pending?.kind === 'scena' && s.pending.eventId === id;
const azione = (id: string) => (s: GameState) => s.pending?.kind === 'azione' && s.pending.actionId === id;

const sections: Record<string, () => string | Promise<string>> = {
  scene() {
    const cells = SCENE.map(a => `<figure class="g-scene ${a.h > a.w ? 'g-v' : ''}"><div class="cc-scene" style="aspect-ratio:${a.h > a.w ? '390/420' : '23/10'}"><img src="${sceneUrl(a, import.meta.env.BASE_URL)}" alt="" width="${a.w}" height="${a.h}" style="object-position:${a.fuoco[0]}% ${a.fuoco[1]}%"/>${a.livello ? `<div class="cc-scene-layer" style="left:${a.livello[0]}%;top:${a.livello[1]}%;width:${a.livello[2]}%;height:${a.livello[3]}%">${a.chiave === 'video' ? tactic('diagonale', { tu: 'TU', compagno: 'Compagno', esito: a.variante === 'bene' ? 'ok' : 'ko', ferma: true }) : tape('Il tuo nome', 'cc-locker-tape')}</div>` : ''}${tape(`${a.chiave} / ${a.variante}`, 'cc-scene-tape')}</div><figcaption>${a.file}.webp · ritaglio in gioco (23:10)</figcaption></figure>`).join('');
    return `<h1>Scene e varianti (${SCENE.length}): ritaglio reale della scheda evento (23:10), con i livelli sovrapposti</h1><div class="g-grid">${cells}</div>`;
  },
  avatar() {
    const cells: string[] = [];
    const base: Avatar = { pelle: 1, capelli: 1, colore: 1, barba: 0, espressione: 0, dettaglio: 0 };
    for (let c = 0; c < AVATAR_COUNT.capelli; c++) cells.push(`<div class="g-av">${avatarSvg({ ...base, capelli: c, pelle: c % 6, colore: c % 6 })}</div>`);
    for (let b = 0; b < AVATAR_COUNT.barba; b++) for (let e = 0; e < AVATAR_COUNT.espressione; e++) cells.push(`<div class="g-av">${avatarSvg({ ...base, barba: b, espressione: e, capelli: (b * 2 + e) % 8, pelle: (b + e * 2) % 6, colore: (b + e) % 6 })}</div>`);
    for (let d = 0; d < AVATAR_COUNT.dettaglio; d++) cells.push(`<div class="g-av">${avatarSvg({ ...base, dettaglio: d, capelli: [0, 3, 4, 7, 5][d], pelle: 5 - d, colore: d, barba: d % 4 }, { ruolo: d % 2 ? 'portiere' : 'laterale' })}</div>`);
    const figs = [
      figurina({ avatar: { ...base, capelli: 3, pelle: 4 }, cognome: 'Bertoldi', numero: '79', ruolo: 'laterale' }),
      figurina({ avatar: { ...base, capelli: 0, barba: 2, pelle: 5, dettaglio: 4 }, cognome: 'Della Rovere-Montefeltro', numero: '1', ruolo: 'portiere' }),
      figurina({ avatar: { ...base, capelli: 4, colore: 4, espressione: 2 }, cognome: '', numero: '', ruolo: '' }),
    ].map(f => `<div style="width:170px">${f}</div>`).join('');
    const maglie = [jersey('79', 'Bertoldi'), jersey('79', 'Bertoldi', { lato: 'fronte' }), jersey('1', 'Della Rovere-Montefeltro', { portiere: true, tu: true }), jersey('1', '', { lato: 'fronte', portiere: true }), jersey('', '')].map(j => `<div style="width:150px">${j}</div>`).join('');
    return `<h1>Avatar: 8 acconciature, barba × espressione, dettagli, portiere</h1><div class="g-row g-paper">${cells.join('')}</div><h1>Figurina e maglia (fronte, retro, portiere, vuota)</h1><div class="g-row g-paper" style="gap:40px;padding:30px">${figs}${maglie}</div>`;
  },
  rose() {
    const senzaFoto = ROSA.giocatori.filter(p => !p.foto).map(p => p.chiave);
    const conFoto = params.get('foto') ? ROSA.giocatori.filter(p => p.foto).map(p => p.chiave) : [];
    const carriera = FINALI.salvezza();
    return `<h1>Album «Spogliatoio»: entrambe le rose, fronte e retro senza ritratto, e la scheda «Nella tua stagione»</h1><div class="g-row">${box('Prima squadra · fronte', albumPanel(null, { tab: 'prima', girate: conFoto }), 620)}${box('Under 23 · retro (armadietto)', albumPanel(null, { tab: 'u23', girate: senzaFoto }), 620)}${box('In carriera · compagni', albumPanel(carriera, { tab: 'prima', girate: [] }), 620)}</div>`;
  },
  stati() {
    const casi: Array<[string, GameState | null]> = [
      ['Villorba in campo: il diagonale', trova(azione('villorba_diagonale'))],
      ['Villorba in porta: controcampo', trova(azione('villorba_diagonale_gk'), 'portiere')],
      ['Villorba da fuori: osservi lo schema', trova(evento('villorba_osserva'))],
      ['Lunedì: «Bene. Adesso dimostrami…»', trova(evento('video_bene'))],
      ['Lunedì: tiro sbagliato', trova(evento('video_tiro'))],
      ['Lunedì: uomo perso', trova(evento('sala_video'))],
      ['Ritorno a ruoli invertiti', trova(azione('villorba_ritorno'))],
      ['Ritorno con il sostituto', trova(s => s.pending?.kind === 'azione' && !!s.pending.sostituto)],
      ['Ritorno chiuso in allenamento', trova(evento('ritorno_allenamento'))],
      ['Chat «Gruppo squadra»', trova(evento('cena_squadra'))],
      ['Feed «Dal parquet»', trova(evento('social_capolavoro'), 'laterale', 'intensa')],
      ['Coppa Mepo: la regola', trova(evento('mepo_ultimo_gol'))],
      ['Coppa Mepo vinta', trova(s => s.mepo.vinta && screen(s).feed.some(e => e.titolo === 'Coppa Mepo · finale'))],
      ['Coppa Mepo: sedia vuota', trova(s => !!s.mepo.finale && !s.mepo.vinta && screen(s).feed.some(e => e.titolo === 'Coppa Mepo · finale'))],
      ['Non convocato', trova(s => s.pending?.kind !== 'finale' && screen(s).feed.some(e => e.k === 'conv' && e.p === 'tribuna'))],
      ['Infortunio', trova(s => s.pending?.kind === 'scena' && !!s.indisponibile)],
      ['Under 23', trova(s => s.pending?.kind === 'scena' && EVENTS[s.pending.eventId]?.cat === 'u23', 'laterale', 'intensa')],
      ['Spareggio', trova(azione('spareggio_finale'), 'pivot', 'veloce')],
    ];
    const draft = { nome: 'Massimiliano', cognome: 'Della Rovere-Montefeltro', eta: '21', maglia: '10', corso: 'Ingegneria', ruolo: 'portiere' as Role, skills: { tecnica: 2, tiro: 1, difesa: 3, resistenza: 3, riflessi: 5 }, avatar: { pelle: 3, capelli: 5, colore: 2, barba: 1, espressione: 0, dettaglio: 3 } };
    return `<h1>Stati limite del gioco (seed fissi «galleria-N»)</h1><div class="g-row">${casi.map(([t, s]) => box(t + (s ? '' : ' · NON TROVATO'), s ? gameView(s, DATES) : '')).join('')}${box('Profilo: cognome lungo, numero doppio, portiere', profileView(draft, {}, true))}</div>`;
  },
  async finali() {
    const names = Object.keys(FINALI);
    setTimeout(async () => {
      for (const name of names) {
        const canvas = document.querySelector(`canvas[data-finale="${name}"]`) as HTMLCanvasElement;
        await drawCard(canvas, FINALI[name](), name === 'cognome lungo');
        canvas.dataset.ready = '1';
      }
      document.body.dataset.cards = '1';
    }, 0);
    const pagine = (['trionfo', 'salvezza', 'retrocessione'] as const).map(n => box(`Schermata finale · ${n}`, finaleView(FINALI[n](), false))).join('');
    return `<h1>Le tre composizioni della cartolina e gli stati limite (1080 × 1920, stesso disegno dell’anteprima)</h1><div class="g-row">${names.map(n => `<figure class="g-card"><canvas data-finale="${n}" width="1080" height="1920"></canvas><figcaption>${n}</figcaption></figure>`).join('')}</div><h1>Schermata finale</h1><div class="g-row">${pagine}</div>`;
  },
};

const style = document.createElement('style');
style.textContent = `
.cc-gallery { padding: 16px; }
.g-grid { display: grid; grid-template-columns: repeat(auto-fill, 390px); gap: 16px; }
.g-scene figcaption, .g-card figcaption { font: 700 13px/1.6 var(--cc-display); letter-spacing: .06em; text-transform: uppercase; }
.g-scene .cc-scene { width: 390px; border: 1px solid var(--cc-line); }
.g-row { display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start; }
.g-paper { background: var(--cc-surface); padding: 12px; }
.g-av { width: 132px; }
.g-av svg { width: 100%; height: auto; display: block; }
.g-box h2 { font-size: 15px; margin: 0 0 4px; }
.g-frame { background: var(--cc-bg); border: 1px solid var(--cc-line); max-height: 844px; overflow: hidden; position: relative; }
.g-frame .cc-game { display: block; padding: 0; }
.g-frame .cc-nav { position: static; }
.g-frame .cc-scene-inset { width: min(40%, 170px); right: 8px; bottom: 8px; }
.g-frame .cc-roles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.g-frame .cc-page-split { display: grid; grid-template-columns: 1fr; }
.g-frame .cc-preview { position: static; order: -1; grid-template-columns: 116px 84px; }
.g-frame .cc-share-grid { grid-template-columns: 1fr; }
.g-frame .cc-card-wrap { width: 260px; }
.g-frame > h2, .g-frame > p, .g-frame > .cc-tabs, .g-frame > ul { margin: 12px; }
.g-card canvas { width: 270px; height: 480px; display: block; border: 1px solid var(--cc-line); }
`;
document.head.append(style);
document.addEventListener('error', event => {
  const img = event.target as HTMLElement;
  if (img.tagName !== 'IMG' || !img.hasAttribute('data-fallback')) return;
  img.parentElement?.classList.add('is-missing');
  img.remove();
}, true);
// Solo le viste dichiarate: il parametro dell'indirizzo non sceglie mai un metodo ereditato.
const vista = Object.hasOwn(sections, view) ? sections[view] : sections.scene;
root.innerHTML = await vista();
if (view === 'finali') {
  // Le anteprime dentro le schermate finali usano lo stesso disegno della cartolina.
  const wrap = [...document.querySelectorAll('.g-frame canvas.cc-canvas')] as HTMLCanvasElement[];
  const order = ['trionfo', 'salvezza', 'retrocessione'];
  await Promise.all(wrap.map((c, i) => drawCard(c, FINALI[order[i]](), false)));
}
await document.fonts.ready;
await Promise.all([...document.images].map(img => (img.complete ? null : new Promise(r => { img.onload = img.onerror = r; }))));
// Le immagini «decoding=async» vanno decodificate prima dello scatto.
await Promise.all([...document.images].map(img => img.decode().catch(() => null)));
document.body.dataset.ready = '1';
