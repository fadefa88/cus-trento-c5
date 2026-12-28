// Controllo dell'interfaccia: un solo indirizzo (/career/), nessuna rotta.
// Lo stato del gioco cambia soltanto passando da reduce().
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './style.css';
import type { Avatar, GameState, Mode, Role, SkillKey } from '../engine/types.ts';
import { newGame, reduce } from '../engine/season.ts';
import { PRESETS } from '../engine/params.ts';
import { rngFor } from '../engine/rng.ts';
import { SNAPSHOT } from '../data/snapshot.ts';
import { ROSA } from '../data/rosa.ts';
import { applicaRevoche } from '../engine/squadra.ts';
import { AVATAR_COUNT, randomAvatar, validAvatar } from '../content/avatar.ts';
import type { SceneAsset } from '../content/scene.ts';
import { emptyDraft, randomDraft, skillsLeft, toProfile, validateIdentity, validateSkills, type ProfileDraft, type ProfileErrors } from '../engine/profile.ts';
import { screen } from '../engine/view.ts';
import * as storage from './storage.ts';
import * as views from './views.ts';
import { cardBlob, drawCard } from './card.ts';
import { jerseyFit, jersey } from './svg.ts';

type View = 'cover' | 'mode' | 'p1' | 'p2' | 'game';

const DATES: Record<number, string> = Object.fromEntries(SNAPSHOT.rounds.map(r => [r.round, r.date]));
const root = document.getElementById('app')!;
root.innerHTML = `<div id="cc-banner" class="cc-banner" role="status" hidden></div><div id="cc-view"></div>
<div id="cc-live" class="cc-sr" aria-live="polite"></div>
<dialog id="cc-dialog" class="cc-dialog" aria-labelledby="cc-dialog-title"><div class="cc-dialog-body" tabindex="0" role="group" aria-labelledby="cc-dialog-title"></div><button type="button" class="cc-btn cc-btn-ghost cc-dialog-close" data-act="close">Chiudi</button></dialog>`;
const viewEl = document.getElementById('cc-view')!;
const bannerEl = document.getElementById('cc-banner')!;
const liveEl = document.getElementById('cc-live')!;
const dialogEl = document.getElementById('cc-dialog') as HTMLDialogElement;
const dialogBody = dialogEl.querySelector('.cc-dialog-body') as HTMLElement;

const app = {
  view: 'cover' as View,
  mode: 'media' as Mode,
  draft: emptyDraft() as ProfileDraft,
  errors: {} as ProfileErrors,
  game: null as GameState | null,
  showName: false,
  cardUrl: '',
  cardBlob: null as Blob | null,
  opener: null as HTMLElement | null,
  retro: true,
  album: { tab: 'prima', girate: [] } as views.AlbumState,
  /** Scena mostrata per il passo corrente: serve a non ripetere due inquadrature di fila. */
  scena: null as { id: string; asset: SceneAsset; prima: string } | null,
  /** Esito della scelta appena fatta, da mostrare prima della scena successiva. Non si salva: al rientro si riparte dalla scena. */
  brief: false,
  esito: null as { prima: { asset: SceneAsset; nastro: string } | null } | null,
};

function randomSeed(): string {
  const test = (window as unknown as { __CUS_CAREER_TEST__?: { seed?: string } }).__CUS_CAREER_TEST__;
  if (test?.seed) return String(test.seed);
  const buf = new Uint32Array(2);
  try { crypto.getRandomValues(buf); } catch { buf[0] = Date.now() >>> 0; buf[1] = Math.floor(Math.random() * 2 ** 32); }
  return `${buf[0].toString(36)}${buf[1].toString(36)}`;
}

function banner(html: string): void {
  bannerEl.innerHTML = html;
  bannerEl.hidden = !html;
}

function firstMatchLabel(): string {
  const r = SNAPSHOT.rounds[0];
  const name = (id: string) => SNAPSHOT.teams.find(t => t.id === id)!.name;
  return `${name(r.home)} – ${name(r.away)}, 1ª giornata`;
}

function render(focus = true): void {
  const g = app.game;
  let html: string;
  if (app.view === 'game' && g) html = g.pending?.kind === 'finale' || g.finita ? views.finaleView(g, app.showName) : app.esito ? views.esitoView(g, DATES, app.esito.prima) : views.gameView(g, DATES, currentScene(g), { conEsito: app.brief });
  else if (app.view === 'mode') html = views.modeView(app.mode);
  else if (app.view === 'p1') html = views.profileView(app.draft, app.errors, app.retro);
  else if (app.view === 'p2') html = views.skillsView(app.draft, app.errors, firstMatchLabel(), app.retro);
  else html = views.coverView(g, storage.loadProfile()?.profile ?? null);
  viewEl.innerHTML = html;
  document.body.dataset.view = app.view === 'game' && g?.finita ? 'finale' : app.view;
  if (focus) {
    window.scrollTo(0, 0);
    (viewEl.querySelector('h1[tabindex]') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  if (app.view === 'game' && g?.finita) void prepareCard();
}

function currentScene(g: GameState): SceneAsset | null {
  const id = g.pending?.id ?? '';
  if (app.scena?.id === id) return app.scena.asset;
  const asset = views.sceneFor(g, screen(g, DATES), app.scena?.asset.file);
  if (asset) app.scena = { id, asset, prima: app.scena?.asset.file ?? '' };
  return asset;
}

function announce(): void {
  const g = app.game;
  if (!g?.pending) return;
  const sc = screen(g, DATES);
  // Sulla schermata dell'esito si annuncia l'esito; la scena arriva dopo «Avanti».
  liveEl.textContent = (app.esito ? sc.feed.map(f => f.x) : [...(sc.kind === 'resoconto' ? sc.feed.map(f => f.x) : []), sc.titolo, sc.testo, ...sc.righe]).filter(Boolean).join(' ');
}

function persist(): void {
  if (!app.game) return;
  const result = storage.save(app.game);
  if (result === 'conflict') conflictBanner();
  else if (result === 'memory') banner('Il browser non permette di salvare: la carriera resta viva finché tieni aperta questa pagina.');
}

function conflictBanner(): void {
  banner('Questa carriera è andata avanti in un’altra scheda. <button type="button" class="cc-btn cc-btn-small cc-btn-ghost" data-act="adopt">Riprendi da lì</button>');
}

let cardRun = 0;

async function prepareCard(): Promise<void> {
  const canvas = viewEl.querySelector('canvas.cc-canvas') as HTMLCanvasElement | null;
  const g = app.game;
  if (!canvas || !g) return;
  // Ogni richiesta supera le precedenti: conta solo l'ultimo disegno.
  const run = ++cardRun;
  delete canvas.dataset.ready;
  await drawCard(canvas, g, app.showName, () => run === cardRun);
  if (run !== cardRun) return;
  const blob = await cardBlob(canvas);
  if (!blob || run !== cardRun || !canvas.isConnected) return;
  if (app.cardUrl) URL.revokeObjectURL(app.cardUrl);
  app.cardBlob = blob;
  app.cardUrl = URL.createObjectURL(blob);
  viewEl.querySelectorAll<HTMLAnchorElement>('[data-card-link]').forEach(a => { a.href = app.cardUrl; a.removeAttribute('aria-disabled'); });
  const file = new File([blob], 'cus-career-figurina.png', { type: 'image/png' });
  const can = typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  const share = viewEl.querySelector('[data-share]') as HTMLElement | null;
  if (share) share.hidden = !can;
  const note = viewEl.querySelector('[data-share-note]') as HTMLElement | null;
  if (note && !can) note.textContent = 'Questo browser non condivide file direttamente: scarica il PNG e allegalo dove vuoi.';
  canvas.dataset.ready = '1';
}

let lastTrigger: HTMLElement | null = null;

function openDialog(html: string): void {
  // Safari non mette a fuoco i pulsanti al clic: si ricorda quello premuto.
  if (!dialogEl.open) app.opener = lastTrigger?.isConnected ? lastTrigger : document.activeElement as HTMLElement | null;
  dialogBody.innerHTML = html;
  if (!dialogEl.open) dialogEl.showModal();
  dialogBody.scrollTop = 0;
  (dialogBody.querySelector('#cc-dialog-title') as HTMLElement | null)?.focus();
}

/** Aggiorna la finestra aperta senza perdere il punto in cui si era. */
function refreshDialog(html: string, focus: string): void {
  const top = dialogBody.scrollTop;
  dialogBody.innerHTML = html;
  dialogBody.scrollTop = top;
  (dialogBody.querySelector(focus) as HTMLElement | null)?.focus({ preventScroll: true });
}

function closeDialog(): void {
  if (dialogEl.open) dialogEl.close();
}
dialogEl.addEventListener('close', () => { if (app.opener?.isConnected) app.opener.focus(); app.opener = null; });
dialogEl.addEventListener('click', e => { if (e.target === dialogEl) closeDialog(); });

function readForm(): void {
  const form = viewEl.querySelector('form[data-form="p1"]') as HTMLFormElement | null;
  if (!form) return;
  const data = new FormData(form);
  for (const k of ['nome', 'cognome', 'eta', 'maglia', 'corso'] as const) app.draft[k] = String(data.get(k) ?? '');
  app.draft.ruolo = (data.get('ruolo') as Role | null) ?? '';
}

/** La figurina e la maglia seguono quello che scrivi, senza ridisegnare il modulo. */
function updateJersey(): void {
  const num = viewEl.querySelector('[data-jersey="numero"]');
  const name = viewEl.querySelector('[data-jersey="cognome"]');
  const numero = /^\d{1,2}$/.test(app.draft.maglia.trim()) ? app.draft.maglia.trim() : '';
  if (num) num.textContent = numero;
  const figNum = viewEl.querySelector('[data-fig-num]');
  if (figNum) figNum.textContent = numero;
  const figName = viewEl.querySelector('[data-fig-name]');
  if (figName) figName.textContent = app.draft.cognome.trim() || 'Il tuo nome';
  const note = viewEl.querySelector('[data-num-note]');
  if (note) note.textContent = views.notaNumero(app.draft.maglia);
  if (name) {
    const text = app.draft.cognome.trim().toUpperCase();
    name.textContent = text;
    const fit = jerseyFit(text);
    name.setAttribute('font-size', String(fit.size));
    if (fit.length) { name.setAttribute('textLength', String(fit.length)); name.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
    else { name.removeAttribute('textLength'); name.removeAttribute('lengthAdjust'); }
  }
}

function updateFigure(): void {
  const fig = viewEl.querySelector('.cc-preview [data-fig]');
  if (fig) fig.outerHTML = views.figurina({ avatar: app.draft.avatar, cognome: app.draft.cognome, numero: app.draft.maglia, ruolo: app.draft.ruolo });
}

/** Giocatore nuovo: la faccia la sceglie il caso, poi si può cambiare. */
function freshDraft(): ProfileDraft {
  return { ...emptyDraft(), avatar: randomAvatar(rngFor(randomSeed() + Date.now(), 'eventi', 'avatar')) };
}

function startGame(): void {
  const profile = toProfile(app.draft);
  storage.clearGame();
  app.brief = false;
  app.game = newGame(profile, app.mode, randomSeed(), SNAPSHOT);
  storage.saveProfile({ profile, mode: app.mode });
  app.view = 'game';
  app.showName = false;
  persist();
  render();
}

function draftFromSaved(): void {
  const saved = storage.loadProfile();
  if (!saved) return;
  const p = saved.profile;
  app.draft = { nome: p.nome, cognome: p.cognome, eta: String(p.eta), maglia: String(p.maglia), corso: p.corso, ruolo: p.ruolo, skills: { ...p.skills }, avatar: validAvatar(p.avatar) };
  app.mode = saved.mode;
}

const acts: Record<string, (el: HTMLElement) => void> = {
  start() {
    if (app.game && !app.game.finita) {
      openDialog(views.confirmPanel('Ricominciare da capo?', `Hai una carriera ferma alla giornata ${Math.min(app.game.round, 22)} di 22. Se ne inizi un’altra, quella si perde.`, 'Sì, nuova stagione', 'confirm-new'));
      return;
    }
    app.view = 'mode'; render();
  },
  'confirm-new'() { closeDialog(); app.view = 'mode'; render(); },
  resume() { if (app.game) { app.view = 'game'; render(); announce(); } },
  cover() { app.view = 'cover'; render(); },
  'to-mode'() { readForm(); app.view = 'mode'; render(); },
  mode(el) { app.mode = el.dataset.mode as Mode; render(false); (viewEl.querySelector(`[data-mode="${app.mode}"]`) as HTMLElement | null)?.focus(); },
  'to-p1'() { app.errors = {}; app.view = 'p1'; render(); },
  random() {
    const next = rngFor(randomSeed() + Date.now(), 'eventi', 'profilo');
    app.draft = randomDraft(next);
    app.errors = {};
    render(false);
    (viewEl.querySelector('[data-act="random"]') as HTMLElement | null)?.focus();
  },
  skill(el) {
    const k = el.dataset.skill as SkillKey;
    const delta = Number(el.dataset.delta);
    const v = app.draft.skills[k] + delta;
    if (v < 1 || v > 5 || (delta > 0 && skillsLeft(app.draft.skills) <= 0)) return;
    app.draft.skills[k] = v;
    app.errors = {};
    render(false);
    const again = viewEl.querySelector(`[data-skill="${k}"][data-delta="${delta}"]`) as HTMLButtonElement | null;
    (again && !again.disabled ? again : viewEl.querySelector(`[data-skill="${k}"]:not([disabled])`) as HTMLElement | null)?.focus();
    liveEl.textContent = `${k}: ${v} su 5. ${skillsLeft(app.draft.skills)} punti da assegnare.`;
  },
  preset() {
    if (!app.draft.ruolo) return;
    app.draft.skills = { ...PRESETS[app.draft.ruolo] };
    app.errors = {};
    render(false);
    (viewEl.querySelector('[data-act="preset"]') as HTMLElement | null)?.focus();
  },
  begin() {
    app.errors = { ...validateIdentity(app.draft), ...validateSkills(app.draft.skills) };
    if (Object.keys(app.errors).length) {
      if (!app.errors.skills) app.view = 'p1';
      render(false);
      (viewEl.querySelector('.cc-error:not([hidden])') as HTMLElement | null)?.scrollIntoView({ block: 'center' });
      liveEl.textContent = Object.values(app.errors).join(' ');
      return;
    }
    startGame();
  },
  choose(el) { step({ type: 'scegli', id: el.dataset.id!, scelta: Number(el.dataset.choice) }); },
  next(el) { step({ type: 'avanti', id: el.dataset.id! }); },
  'esito-ok'() { app.esito = null; render(); announce(); },
  player() { if (app.game) openDialog(views.playerPanel(app.game)); },
  table() { if (app.game) openDialog(views.tablePanel(app.game, DATES)); },
  album() { openDialog(views.albumPanel(app.game, app.album)); },
  'st-tab'(el) {
    app.album.tab = el.dataset.tab === 'u23' ? 'u23' : 'prima';
    refreshDialog(views.albumPanel(app.game, app.album), `[data-tab="${app.album.tab}"]`);
  },
  'st-flip'(el) {
    const key = el.dataset.key!;
    app.album.girate = app.album.girate.includes(key) ? app.album.girate.filter(k => k !== key) : [...app.album.girate, key];
    refreshDialog(views.albumPanel(app.game, app.album), `[data-act="st-flip"][data-key="${CSS.escape(key)}"]`);
  },
  'flip-kit'() {
    app.retro = !app.retro;
    readForm();
    const kit = viewEl.querySelector('.cc-kit');
    if (!kit) return;
    kit.querySelector('svg')!.outerHTML = jersey(app.draft.maglia, app.draft.cognome, { lato: app.retro ? 'retro' : 'fronte', portiere: app.draft.ruolo === 'portiere' });
    const btn = kit.querySelector('button')!;
    btn.setAttribute('aria-pressed', String(app.retro));
    btn.textContent = app.retro ? 'Vedi il davanti' : 'Vedi il retro';
    updateJersey();
  },
  num(el) {
    const input = viewEl.querySelector('#cc-maglia') as HTMLInputElement | null;
    if (!input) return;
    input.value = el.dataset.num ?? '';
    readForm(); updateJersey();
    liveEl.textContent = `Numero di maglia ${input.value}.`;
  },
  'av-edit'() { readForm(); openDialog(views.avatarPanel(app.draft.avatar, app.draft.ruolo, app.draft.maglia)); },
  'av-random'(el) {
    readForm();
    app.draft.avatar = randomAvatar(rngFor(randomSeed() + Date.now(), 'eventi', 'avatar'));
    updateFigure();
    if (el.dataset.inDialog) refreshDialog(views.avatarPanel(app.draft.avatar, app.draft.ruolo, app.draft.maglia), '[data-act="av-random"]');
    liveEl.textContent = 'Faccia cambiata.';
  },
  av(el) {
    const key = el.dataset.key as keyof Avatar;
    const n = AVATAR_COUNT[key];
    if (!n) return;
    const delta = Number(el.dataset.delta) || 1;
    app.draft.avatar = { ...app.draft.avatar, [key]: (app.draft.avatar[key] + delta + n) % n };
    updateFigure();
    refreshDialog(views.avatarPanel(app.draft.avatar, app.draft.ruolo, app.draft.maglia), `[data-act="av"][data-key="${key}"][data-delta="${delta}"]`);
  },
  diary() { if (app.game) openDialog(views.diaryPanel(app.game)); },
  howto() { openDialog(views.howtoPanel()); },
  info() { openDialog(views.infoPanel(Boolean(app.game) || Boolean(storage.loadProfile()))); },
  close() { closeDialog(); },
  'ask-delete'() { openDialog(views.confirmPanel('Eliminare i dati di gioco?', 'Cancello da questo dispositivo la carriera in corso, il salvataggio di riserva e il giocatore memorizzato. Non si può annullare.', 'Sì, elimina tutto', 'delete')); },
  delete() {
    storage.clearAll();
    app.game = null; app.draft = freshDraft(); app.view = 'cover'; app.errors = {};
    closeDialog(); banner('Dati di gioco eliminati da questo dispositivo.'); render();
  },
  adopt() {
    const state = storage.adopt();
    if (state) { app.game = applicaRevoche(state, ROSA); app.view = 'game'; }
    banner(''); render();
  },
  'toggle-name'(el) {
    app.showName = (el as HTMLInputElement).checked;
    viewEl.querySelectorAll('[data-card-link]').forEach(a => a.setAttribute('aria-disabled', 'true'));
    void prepareCard();
  },
  share() {
    if (!app.cardBlob) return;
    const file = new File([app.cardBlob], 'cus-career-figurina.png', { type: 'image/png' });
    navigator.share({ files: [file], title: 'CUS Career', text: 'La mia stagione in Serie B con il CUS Trento C5.' }).catch(() => { /* condivisione annullata */ });
  },
  'copy-link'(el) {
    const url = `${location.origin}/career/`;
    const done = (ok: boolean) => { el.textContent = ok ? 'Link copiato' : url; liveEl.textContent = ok ? 'Link copiato.' : `Copia a mano: ${url}`; };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(() => done(true), () => done(false));
    else done(false);
  },
  replay() { draftFromSaved(); app.errors = {}; app.view = 'mode'; render(); },
  'new-player'() { app.draft = freshDraft(); app.errors = {}; app.view = 'mode'; render(); },
};

function step(action: Parameters<typeof reduce>[1]): void {
  const g = app.game;
  // Doppio tocco o schermata vecchia: l'azione porta l'id del passo a cui
  // risponde, e il motore ignora quelli già risolti.
  if (!g || g.pending?.id !== action.id) return;
  const vecchia = g.pending?.kind === 'scena' || g.pending?.kind === 'azione' ? currentScene(g) : null;
  const prima = vecchia ? { asset: vecchia, nastro: views.nastroScena(g, DATES, vecchia) } : null;
  const next = reduce(g, action);
  if (next === g) return;
  app.game = next;
  // Verso un'altra scena l'esito ha la sua schermata; resoconto e finale lo raccontano già da soli.
  const k = next.pending?.kind;
  // Un aggiornamento automatico dopo un resoconto non richiede un altro tocco.
  const feed = k === 'scena' || k === 'azione' ? screen(next, DATES).feed : [];
  app.brief = action.type === 'avanti' && feed.length > 0 && feed.every(e => e.k === 'nota' || e.k === 'conv' || e.k === 'partita');
  app.esito = !app.brief && (k === 'scena' || k === 'azione') && feed.length ? { prima } : null;
  persist();
  render();
  announce();
}

document.addEventListener('click', event => {
  const el = (event.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
  if (!el || el.tagName === 'INPUT') return;
  if ((el as HTMLButtonElement).disabled) return;
  if (!dialogEl.contains(el)) lastTrigger = el;
  acts[el.dataset.act!]?.(el);
});
document.addEventListener('click', event => {
  const a = (event.target as HTMLElement).closest('a[aria-disabled="true"]');
  if (a) event.preventDefault();
});
document.addEventListener('change', event => {
  const el = event.target as HTMLElement;
  if (el.dataset?.act === 'toggle-name') acts['toggle-name'](el);
});
viewEl.addEventListener('input', () => { if (app.view === 'p1') { readForm(); updateJersey(); } });
viewEl.addEventListener('change', event => {
  // Cambiato il ruolo: divisa (verde per il portiere) e numeri liberi si aggiornano.
  if (app.view !== 'p1' || (event.target as HTMLInputElement).name !== 'ruolo') return;
  readForm();
  render(false);
  (viewEl.querySelector('input[name="ruolo"]:checked') as HTMLElement | null)?.focus();
});
// Un'immagine mancante o rovinata non blocca nulla: resta il fondo o il ripiego disegnato.
document.addEventListener('error', event => {
  const img = event.target as HTMLElement;
  if (img.tagName !== 'IMG' || !img.hasAttribute('data-fallback')) return;
  img.parentElement?.classList.add('is-missing');
  img.remove();
}, true);
// La festa della coppa si ferma al primo tocco.
document.addEventListener('pointerdown', () => { viewEl.querySelectorAll('[data-party]').forEach(el => el.classList.add('is-still')); }, true);
document.addEventListener('keydown', () => { viewEl.querySelectorAll('[data-party]').forEach(el => el.classList.add('is-still')); }, true);
viewEl.addEventListener('submit', event => {
  event.preventDefault();
  readForm();
  app.errors = validateIdentity(app.draft);
  if (Object.keys(app.errors).length) {
    render(false);
    const first = viewEl.querySelector('[aria-invalid="true"], .has-error input') as HTMLElement | null;
    first?.focus();
    liveEl.textContent = Object.values(app.errors).join(' ');
    return;
  }
  // Abilità ancora tutte a 1: si parte dal profilo tipico del ruolo.
  if (skillsLeft(app.draft.skills) === 10 && app.draft.ruolo) app.draft.skills = { ...PRESETS[app.draft.ruolo] };
  app.view = 'p2';
  render();
});

storage.onForeignSave(() => { if (app.view === 'game') conflictBanner(); else { const s = storage.adopt(); if (s) { app.game = applicaRevoche(s, ROSA); render(false); } } });

const loaded = storage.load();
app.game = loaded.state ? applicaRevoche(loaded.state, ROSA) : null;
app.draft = freshDraft();
draftFromSaved();
if (loaded.recovered) banner('L’ultimo salvataggio era rovinato: ho ripreso quello precedente.');
else if (loaded.discarded) banner('Il salvataggio trovato non era leggibile ed è stato scartato. Puoi iniziare una nuova stagione.');
else if (loaded.memoryOnly) banner('Il browser non permette di salvare: la carriera resta viva finché tieni aperta questa pagina.');
render(false);
