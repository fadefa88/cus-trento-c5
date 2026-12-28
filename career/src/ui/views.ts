// Viste: stringhe HTML derivate dallo stato. Ogni testo che viene dal
// giocatore o dal diario passa da esc(). Testi e controlli restano HTML
// semantico: le illustrazioni sono un livello a parte, sostituibile dal manifest.
import { ritratto, ritrattoUrl } from '../content/ritratti.ts';
import type { Avatar, Compagno, CusGame, DiaryEntry, GameState, Meter, Meters, Mode, Role, RosterPlayer, RosterSnapshot } from '../engine/types.ts';
import type { ProfileDraft, ProfileErrors } from '../engine/profile.ts';
import { LIMITS, ROLES, skillsLeft } from '../engine/profile.ts';
import { MODES, SKILL_HELP, SKILL_KEYS } from '../engine/params.ts';
import { COMP_LABEL, avanzamento, dataBreve, positionLine, riskText, screen, voto, votoTesto, type Screen } from '../engine/view.ts';
import { standings, verdict } from '../engine/league.ts';
import { summary } from '../engine/summary.ts';
import { CUS, cusMatch, teamName } from '../engine/season.ts';
import { compagno, nomeBreve } from '../engine/squadra.ts';
import { RUOLI, commentoMepo } from '../content/texts.ts';
import { CORSI } from '../content/courses.ts';
import { EVENTS } from '../content/events.ts';
import { evitaRipetizione, scena, scenaAzione, scenaEvento, scenaVerdetto, sceneUrl, type SceneAsset, type SceneKey } from '../content/scene.ts';
import { ROSA } from '../data/rosa.ts';
import { AVATAR_COUNT, AVATAR_KEYS, AVATAR_LABEL, AVATAR_OPTIONS, DEFAULT_AVATAR, avatarSvg } from '../content/avatar.ts';
import { crest, esc, jersey, tactic, tape } from './svg.ts';

export const PROMESSA = 'Riuscirai a salvare il CUS, dare gli esami e convincere il Mepo che avevi visto il secondo palo?';
export const NOTA_FANTASIA = 'Scene e dialoghi di fantasia: situazioni, battute, chat e risultati sono inventati e non raccontano fatti reali.';
export const NOTA_STAGIONE = 'Stagione simulata: del calendario vero restano date e avversarie del CUS. Gli altri accoppiamenti sono sorteggiati e tutti i risultati sono di fantasia.';
export const NOTA_ROSA = 'Nomi, numeri e ruoli vengono dalla rosa del club; i ritratti a cartone sono disegnati dalle foto ufficiali. Intesa, azioni, distinte e ricordi appartengono alla simulazione.';

const BASE = import.meta.env.BASE_URL;
const METER_LABEL: Record<Meter, string> = { fiducia: 'Fiducia', energia: 'Energia', studio: 'Studio', morale: 'Morale' };
const METER_HELP: Record<Meter, string> = {
  fiducia: 'Quanto il Mepo si fida di te: pesa sulla convocazione.',
  energia: 'Le gambe: sotto 35 rischi l’infortunio.',
  studio: 'Quanto sei pronto per il prossimo appello.',
  morale: 'L’umore: aiuta nelle giocate difficili.',
};
const KIND_LABEL: Record<string, string> = { conv: 'Convocazione', partita: 'Partita', esame: 'Appello', cnu: 'CNU', mepo: 'Coppa Mepo', nota: 'Spogliatoio', u23: 'Under 23', salute: 'Infermeria', verdetto: 'Verdetto' };
const LUOGO: Record<SceneKey, string> = {
  locker: 'Spogliatoio', video: 'Sala video', bus: 'In trasferta', exam: 'Università', evening: 'Fuori sede', training: 'Palestra', injury: 'Infermeria',
  'second-post': 'In partita', derby: 'Derby', social: 'Dal parquet', cnu: 'CNU', mepo: 'Coppa Mepo', verdict: 'Spogliatoio', match: 'In partita',
};
const FUNZIONE: Record<Compagno['funzione'], string> = { palo: 'Sul secondo palo', reparto: 'Compagno di reparto', giovane: 'Dall’Under 23' };

const stemma = (id: string) => ROSA.stemmi[id]?.src;

const BACK = '<a class="cc-back" href="/" aria-label="Torna al sito del CUS">← <span>Torna al </span>CUS</a>';
const INFO = '<button type="button" class="cc-tool cc-tool-i" data-act="info" aria-label="Informazioni">i</button>';

function topbar(extra = ''): string {
  return `<header class="cc-top"><div class="cc-top-in">
  ${BACK}
  <p class="cc-brand">CUS Career</p>
  <nav class="cc-tools" aria-label="Strumenti del gioco">${extra}${INFO}</nav>
</div></header>`;
}

const ICONE = {
  fiducia: '<path d="M8 1.5 13.5 3.5v4.2c0 3.2-2.2 5.6-5.5 6.8-3.3-1.2-5.5-3.6-5.5-6.8V3.5z"/><path d="m5.6 7.8 1.8 1.8 3.2-3.4"/>',
  energia: '<path d="M9.2 1.5 3.5 9h4l-.9 5.5L12.5 7h-4z"/>',
  studio: '<path d="M2 3.5h4.2c.8 0 1.4.3 1.8.9.4-.6 1-.9 1.8-.9H14v9H9.6c-.7 0-1.2.3-1.6.8-.4-.5-.9-.8-1.6-.8H2z"/><path d="M8 4.4v8.9"/>',
  morale: '<circle cx="8" cy="8" r="6.3"/><path d="M5.3 9.6c1.5 1.8 3.9 1.8 5.4 0M5.9 6.3v.4M10.1 6.3v.4"/>',
  giocatore: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.6-4.2 3.4-6.4 7.5-6.4s6.9 2.2 7.5 6.4"/>',
  classifica: '<path d="M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7"/>',
  diario: '<path d="M6 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6zM6 3.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2M9.5 8h5M9.5 12h5"/>',
  album: '<rect x="3.5" y="5.5" width="12" height="15" rx="1.5"/><path d="M8 5.5v-2h11a1.5 1.5 0 0 1 1.5 1.5v12h-5"/><circle cx="9.5" cy="11" r="2"/><path d="M6 17c.5-1.8 1.7-2.7 3.5-2.7s3 .9 3.5 2.7"/>',
} as const;
const icona = (k: keyof typeof ICONE, box = 16) => `<svg class="cc-ico" viewBox="0 0 ${box} ${box}" width="${box}" height="${box}" fill="none" stroke="currentColor" stroke-width="${box === 16 ? 1.5 : 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE[k]}</svg>`;

/** Le sezioni da consultare, sempre in fondo allo schermo: fuori dalla scena, a un tocco. */
const GAME_NAV = `<nav class="cc-nav" aria-label="Sezioni"><div class="cc-nav-in">${([['player', 'giocatore', 'Giocatore'], ['table', 'classifica', 'Classifica'], ['diary', 'diario', 'Diario'], ['album', 'album', 'Album']] as const)
  .map(([act, ico, nome]) => `<button type="button" class="cc-nav-btn" data-act="${act}">${icona(ico, 24)}<span>${nome}</span></button>`).join('')}</div></nav>`;

/** Illustrazione con dimensioni esplicite; i livelli (nastro, lavagna) stanno sopra, in HTML e SVG. */
function sceneFigure(a: SceneAsset, opts: { nastro?: string; livello?: string; angolo?: string; eager?: boolean; cls?: string; extra?: string } = {}): string {
  const box = a.livello && opts.livello ? `<div class="cc-scene-layer" style="left:${a.livello[0]}%;top:${a.livello[1]}%;width:${a.livello[2]}%;height:${a.livello[3]}%">${opts.livello}</div>` : '';
  return `<figure class="cc-scene cc-scene-${a.chiave} ${opts.cls ?? ''}" data-scene="${a.file}">
  <img src="${sceneUrl(a, BASE)}" alt="${esc(a.alt)}" width="${a.w}" height="${a.h}" style="object-position:${a.fuoco[0]}% ${a.fuoco[1]}%" ${opts.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" data-fallback/>
  ${box}${opts.angolo ? `<div class="cc-scene-inset">${opts.angolo}</div>` : ''}${opts.extra ?? ''}${opts.nastro ? tape(opts.nastro, 'cc-scene-tape') : ''}
</figure>`;
}

/** Figurina del protagonista: mezzo busto, numero e cognome sul nastro. */
export function figurina(d: { avatar?: Avatar; cognome: string; numero: string; ruolo: Role | '' }, cls = ''): string {
  const gk = d.ruolo === 'portiere';
  return `<div class="cc-fig ${gk ? 'is-gk' : ''} ${cls}" data-fig>
  <div class="cc-fig-field">${avatarSvg(d.avatar ?? DEFAULT_AVATAR, { ruolo: d.ruolo || 'laterale', title: 'Il tuo giocatore, a mezzo busto' })}</div>
  <span class="cc-fig-num" data-fig-num>${esc(d.numero)}</span>
  <span class="cc-fig-name" data-fig-name>${esc(d.cognome.trim() || 'Il tuo nome')}</span>
  <span class="cc-fig-role" data-fig-role>${d.ruolo ? RUOLI[d.ruolo] : 'Ruolo da scegliere'} · <b>Tu</b></span>
</div>`;
}

export function coverView(saved: GameState | null, profilo: { cognome: string } | null): string {
  const resume = saved
    ? saved.finita
      ? '<button type="button" class="cc-btn cc-btn-ghost" data-act="resume">Rivedi il finale</button>'
      : `<button type="button" class="cc-btn cc-btn-ghost" data-act="resume">Riprendi · Giornata ${Math.min(saved.round, 22)}/22</button>`
    : '';
  // A stagione finita nell'armadietto ricompaiono gli oggetti conquistati.
  const locker = scena('locker', saved?.finita ? 'vissuto' : 'vuoto');
  const nome = (saved?.profile.cognome ?? profilo?.cognome ?? '').trim();
  return `<div class="cc-cover">
  <header class="cc-top cc-top-clear"><div class="cc-top-in">
    ${BACK}
    <nav class="cc-tools" aria-label="Strumenti del gioco"><button type="button" class="cc-tool" data-act="album">Album</button>${INFO}</nav>
  </div></header>
  <main id="cc-main" class="cc-cover-main">
    ${sceneFigure(locker, { eager: true, cls: 'cc-cover-art', livello: tape(nome || 'Il tuo nome?', 'cc-locker-tape') })}
    <div class="cc-cover-text">
      <p class="cc-kicker"><img src="/img/logo.webp" alt="" width="42" height="30"/> CUS Trento C5 · Stagione simulata 2026/27</p>
      <h1 class="cc-title" tabindex="-1">CUS Career<span>Una stagione in Serie B</span></h1>
      <p class="cc-promise">${PROMESSA}</p>
      <div class="cc-actions">
        <button type="button" class="cc-btn cc-btn-primary" data-act="start">Inizia la stagione</button>
        ${resume}
        <button type="button" class="cc-btn cc-btn-link" data-act="howto">Come si gioca</button>
      </div>
      <p class="cc-small">${NOTA_FANTASIA}</p>
    </div>
  </main>
</div>`;
}

export function modeView(current: Mode): string {
  const cards = (Object.keys(MODES) as Mode[]).map(m => {
    const d = MODES[m];
    const what = m === 'veloce' ? 'Solo i bivi che contano.' : m === 'media' ? 'Due giornate per volta.' : 'Tutte le 22 giornate, una per una.';
    return `<button type="button" class="cc-mode${m === current ? ' is-on' : ''}" data-act="mode" data-mode="${m}" aria-pressed="${m === current}">
      <span class="cc-mode-name">${d.nome}</span>
      <span class="cc-mode-time">${d.durata}</span>
      <span class="cc-mode-what">${what}</span>
      <span class="cc-sr">Circa ${d.decisioni} decisioni</span>
    </button>`;
  }).join('');
  return `${topbar()}
<main id="cc-main" class="cc-page">
  <p class="cc-step">Passo 1 di 3</p>
  <h1 class="cc-h1" tabindex="-1">Quanto tempo hai?</h1>
  <p class="cc-lead">Stessa stagione, più o meno scelte. Nessun cronometro.</p>
  <div class="cc-modes">${cards}</div>
  <div class="cc-actions">
    <button type="button" class="cc-btn cc-btn-primary" data-act="to-p1">Avanti: il tuo giocatore</button>
    <button type="button" class="cc-btn cc-btn-link" data-act="cover">Indietro</button>
  </div>
</main>`;
}

function field(id: keyof ProfileErrors, label: string, input: string, errors: ProfileErrors, hint = ''): string {
  const err = errors[id];
  return `<div class="cc-field${err ? ' has-error' : ''}" data-field="${id}">
  <label for="cc-${id}">${label}</label>
  ${input}
  ${hint ? `<p class="cc-hint" id="cc-${id}-hint">${hint}</p>` : ''}
  <p class="cc-error" id="cc-${id}-err" ${err ? '' : 'hidden'}>${esc(err ?? '')}</p>
</div>`;
}

/** Numeri liberi nella Prima squadra: un suggerimento, non un obbligo. */
export function numeriLiberi(ruolo: Role | '', rosa: RosterSnapshot = ROSA): number[] {
  const presi = new Set(rosa.giocatori.filter(p => p.gruppo === 'prima').map(p => p.numero));
  const classici = ruolo === 'portiere' ? [1, 12, 22, 30, 33, 99] : [2, 6, 8, 13, 15, 18, 19, 20, 23, 24, 77, 79, 88];
  return classici.filter(n => !presi.has(n)).slice(0, 4);
}

/** Il doppione è ammesso: si dice solo di chi è quel numero, senza cambiare nulla al tesserato. */
export function notaNumero(maglia: string, rosa: RosterSnapshot = ROSA): string {
  const n = Number(maglia);
  if (!/^\d{1,2}$/.test(maglia.trim())) return '';
  const altro = rosa.giocatori.find(p => p.gruppo === 'prima' && p.numero === n && p.permessi.nome);
  return altro ? `In rosa il ${n} è di ${altro.breve}. Puoi tenerlo lo stesso: il tuo sarà segnato «Tu».` : '';
}

function preview(d: ProfileDraft, retro: boolean, edit: boolean): string {
  return `<aside class="cc-preview" aria-label="La tua figurina">
  ${figurina({ avatar: d.avatar, cognome: d.cognome, numero: d.maglia, ruolo: d.ruolo })}
  <div class="cc-kit">
    ${jersey(d.maglia, d.cognome, { lato: retro ? 'retro' : 'fronte', portiere: d.ruolo === 'portiere' })}
    <button type="button" class="cc-btn cc-btn-small cc-btn-ghost" data-act="flip-kit" aria-pressed="${retro}">${retro ? 'Vedi il davanti' : 'Vedi il retro'}</button>
  </div>
  ${edit ? `<div class="cc-preview-actions">
    <button type="button" class="cc-btn cc-btn-small cc-btn-ghost" data-act="av-random">Cambia faccia</button>
    <button type="button" class="cc-btn cc-btn-small cc-btn-ghost" data-act="av-edit">Personalizza</button>
  </div>` : ''}
</aside>`;
}

export function profileView(d: ProfileDraft, errors: ProfileErrors, retro = true): string {
  const aria = (id: keyof ProfileErrors) => `aria-describedby="cc-${id}-err" ${errors[id] ? 'aria-invalid="true"' : ''}`;
  const roles = ROLES.map(r => `<label class="cc-role"><input type="radio" name="ruolo" value="${r}" ${d.ruolo === r ? 'checked' : ''}/><span>${RUOLI[r]}</span></label>`).join('');
  const liberi = numeriLiberi(d.ruolo).map(n => `<button type="button" class="cc-chip" data-act="num" data-num="${n}">${n}</button>`).join('');
  return `${topbar()}
<main id="cc-main" class="cc-page cc-page-split">
  <div>
    <p class="cc-step">Passo 2 di 3</p>
    <h1 class="cc-h1" tabindex="-1">Chi sei?</h1>
    <p class="cc-lead">Resta tutto su questo dispositivo: va bene anche un nome inventato.</p>
    <button type="button" class="cc-btn cc-btn-ghost cc-btn-small" data-act="random">Inventami un giocatore</button>
    <form class="cc-form" data-form="p1" novalidate>
      <div class="cc-row">
        ${field('nome', 'Nome', `<input id="cc-nome" name="nome" type="text" autocomplete="off" autocapitalize="words" maxlength="${LIMITS.nome}" value="${esc(d.nome)}" ${aria('nome')}/>`, errors)}
        ${field('cognome', 'Cognome', `<input id="cc-cognome" name="cognome" type="text" autocomplete="off" autocapitalize="words" maxlength="${LIMITS.cognome}" value="${esc(d.cognome)}" ${aria('cognome')}/>`, errors)}
      </div>
      <fieldset class="cc-field${errors.ruolo ? ' has-error' : ''}" data-field="ruolo">
        <legend>Ruolo</legend>
        <div class="cc-roles">${roles}</div>
        <p class="cc-error" id="cc-ruolo-err" ${errors.ruolo ? '' : 'hidden'}>${esc(errors.ruolo ?? '')}</p>
      </fieldset>
      <div class="cc-row">
        ${field('eta', 'Età', `<input id="cc-eta" name="eta" type="text" inputmode="numeric" maxlength="2" value="${esc(d.eta)}" ${aria('eta')}/>`, errors)}
        ${field('maglia', 'Numero di maglia', `<input id="cc-maglia" name="maglia" type="text" inputmode="numeric" maxlength="2" value="${esc(d.maglia)}" ${aria('maglia')}/>`, errors)}
      </div>
      <div class="cc-free" data-free><span class="cc-free-label">Numeri liberi in Prima squadra</span><span class="cc-chips" data-free-list>${liberi}</span><p class="cc-hint" data-num-note aria-live="polite">${esc(notaNumero(d.maglia))}</p></div>
      ${field('corso', 'Corso di laurea', `<input id="cc-corso" name="corso" type="text" autocomplete="off" list="cc-corsi" maxlength="${LIMITS.corso}" value="${esc(d.corso)}" ${aria('corso')}/><datalist id="cc-corsi">${Object.keys(CORSI).map(c => `<option value="${esc(c)}"></option>`).join('')}</datalist>`, errors)}
      <div class="cc-actions">
        <button type="submit" class="cc-btn cc-btn-primary">Avanti: le abilità</button>
        <button type="button" class="cc-btn cc-btn-link" data-act="to-mode">Indietro</button>
      </div>
    </form>
  </div>
  ${preview(d, retro, true)}
</main>`;
}

export function skillsView(d: ProfileDraft, errors: ProfileErrors, firstMatch: string, retro = true): string {
  const left = skillsLeft(d.skills);
  const rows = SKILL_KEYS.map(k => {
    const v = d.skills[k];
    const name = k[0].toUpperCase() + k.slice(1);
    return `<div class="cc-skill" role="group" aria-label="${name}: ${v} su 5">
    <div class="cc-skill-head"><span class="cc-skill-name">${name}</span><span class="cc-skill-help">${SKILL_HELP[k]}</span></div>
    <div class="cc-stepper">
      <button type="button" class="cc-step-btn" data-act="skill" data-skill="${k}" data-delta="-1" aria-label="Togli un punto a ${name}" ${v <= 1 ? 'disabled' : ''}>−</button>
      <span class="cc-pips" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= v ? 'on' : ''}"></i>`).join('')}</span>
      <span class="cc-skill-val">${v}</span>
      <button type="button" class="cc-step-btn" data-act="skill" data-skill="${k}" data-delta="1" aria-label="Aggiungi un punto a ${name}" ${v >= 5 || left <= 0 ? 'disabled' : ''}>+</button>
    </div>
  </div>`;
  }).join('');
  return `${topbar()}
<main id="cc-main" class="cc-page cc-page-split">
  <div>
    <p class="cc-step">Passo 3 di 3</p>
    <h1 class="cc-h1" tabindex="-1">Cosa sai fare?</h1>
    <p class="cc-lead">Hai 10 punti da distribuire, al massimo 5 per abilità.</p>
    <p class="cc-points" data-points><strong>${left}</strong> ${left === 1 ? 'punto' : 'punti'} da assegnare</p>
    <button type="button" class="cc-btn cc-btn-ghost cc-btn-small" data-act="preset">Profilo tipico da ${RUOLI[d.ruolo || 'laterale'].toLowerCase()}</button>
    <div class="cc-skills">${rows}</div>
    <p class="cc-error" ${errors.skills ? '' : 'hidden'}>${esc(errors.skills ?? '')}</p>
    <div class="cc-actions">
      <button type="button" class="cc-btn cc-btn-primary" data-act="begin">Inizia la stagione</button>
      <p class="cc-small cc-first">Si parte da ${esc(firstMatch)}.</p>
      <button type="button" class="cc-btn cc-btn-link" data-act="to-p1">Indietro</button>
    </div>
  </div>
  ${preview(d, retro, false)}
</main>`;
}

/** Editor dell'aspetto: solo identificativi di componenti, nessun effetto sul gioco. */
export function avatarPanel(a: Avatar, ruolo: Role | '', numero: string): string {
  const nome = (k: keyof Avatar, v: number) => k === 'pelle' ? `tono ${v + 1} di ${AVATAR_COUNT.pelle}` : k === 'colore' ? AVATAR_OPTIONS.coloreNome[v] : (AVATAR_OPTIONS[k] as readonly string[])[v];
  const rows = AVATAR_KEYS.map(k => `<div class="cc-av-row" role="group" aria-label="${AVATAR_LABEL[k]}: ${esc(nome(k, a[k]))}">
    <button type="button" class="cc-step-btn" data-act="av" data-key="${k}" data-delta="-1" aria-label="${AVATAR_LABEL[k]}: precedente">‹</button>
    <span class="cc-av-what"><b>${AVATAR_LABEL[k]}</b><span>${k === 'pelle' ? `<i class="cc-swatch" style="background:${AVATAR_OPTIONS.pelle[a.pelle]}"></i>` : k === 'colore' ? `<i class="cc-swatch" style="background:${AVATAR_OPTIONS.colore[a.colore]}"></i>` : ''}${esc(nome(k, a[k]))}</span></span>
    <button type="button" class="cc-step-btn" data-act="av" data-key="${k}" data-delta="1" aria-label="${AVATAR_LABEL[k]}: successivo">›</button>
  </div>`).join('');
  return `<h2 id="cc-dialog-title" tabindex="-1">La tua faccia</h2>
<p class="cc-small">Un personaggio inventato: non cambia abilità né risultati. Sul dispositivo restano solo i numeri delle parti scelte.</p>
<div class="cc-av">
  <div class="cc-av-preview">${figurina({ avatar: a, cognome: '', numero, ruolo }, 'cc-fig-plain')}</div>
  <div class="cc-av-rows">${rows}</div>
</div>
<div class="cc-actions"><button type="button" class="cc-btn cc-btn-ghost" data-act="av-random" data-in-dialog="1">A caso</button></div>`;
}

/** Il triangolo dice «rischio»; il testo dice che cosa si rischia. */
function riskTag(rischio: string): string {
  // Una riga che si spiega da sola: «Rischio alto» con tre tacche, «Rischio: il voto», «Costa energia».
  const r = riskText(rischio);
  const livello = ({ basso: 1, medio: 2, alto: 3 } as Record<string, number>)[r.testo];
  if (r.icona && livello) return `<span class="cc-choice-risk"><span class="cc-risk-dots cc-risk-${livello}" aria-hidden="true"><i></i><i></i><i></i></span>Rischio ${esc(r.testo)}</span>`;
  const testo = r.icona ? `Rischio: ${r.testo}` : r.testo.charAt(0).toUpperCase() + r.testo.slice(1);
  return `<span class="cc-choice-risk">${esc(testo)}</span>`;
}

function deltas(e: DiaryEntry, s?: GameState): string {
  const d = e.d ?? {};
  const items = (Object.keys(METER_LABEL) as Meter[]).filter(k => d[k]).map(k => {
    const v = d[k]!;
    return `<li class="cc-delta ${v > 0 ? 'up' : 'down'}"><span aria-hidden="true">${v > 0 ? '▲' : '▼'}</span> ${METER_LABEL[k]} ${v > 0 ? '+' : '−'}${Math.abs(v)}</li>`;
  });
  // L'intesa cambia per la riga stessa: la causa è scritta lì accanto.
  if (s) for (const i of e.i ?? []) items.push(`<li class="cc-delta cc-delta-intesa ${i.delta > 0 ? 'up' : 'down'}"><span aria-hidden="true">${i.delta > 0 ? '▲' : '▼'}</span> Intesa con ${esc(nomeBreve(s, i.chiave))} ${i.delta > 0 ? '+' : '−'}${Math.abs(i.delta)}</li>`);
  return items.length ? `<ul class="cc-deltas" aria-label="Variazioni">${items.join('')}</ul>` : '';
}

function entry(e: DiaryEntry, s?: GameState): string {
  if (e.k === 'esito') {
    return `<li class="cc-entry cc-entry-esito">
    <p class="cc-entry-tag">${esc(e.titolo ?? 'Scelta')}</p>
    ${e.scelta ? `<p class="cc-entry-choice">Hai scelto: <strong>${esc(e.scelta)}</strong></p>` : ''}
    <p>${esc(e.x)}</p>${deltas(e, s)}</li>`;
  }
  return `<li class="cc-entry cc-entry-${e.k}"><p class="cc-entry-tag">${esc(e.titolo ?? KIND_LABEL[e.k] ?? '')}</p><p>${esc(e.x)}</p>${deltas(e, s)}</li>`;
}

function meters(m: Meters, cls = ''): string {
  return `<section class="cc-meters ${cls}" aria-label="I tuoi indicatori">${(Object.keys(METER_LABEL) as Meter[]).map(k => `
  <div class="cc-meter cc-meter-${k}${m[k] < 35 ? ' is-low' : ''}" title="${METER_HELP[k]}">
    <span class="cc-meter-label">${icona(k)}${METER_LABEL[k]}</span>
    <span class="cc-meter-val">${m[k]}</span>
    <span class="cc-meter-bar" role="meter" aria-label="${METER_LABEL[k]}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${m[k]}"><i style="width:${m[k]}%"></i></span>
  </div>`).join('')}</section>`;
}

/**
 * Intestazione di gioco: dove sei nella stagione e i quattro indicatori.
 * Tutto il resto (scheda, classifica, diario, album) sta nelle sezioni in basso.
 */
function hud(s: GameState, sc: Screen): string {
  const p = s.profile;
  const pct = avanzamento(s);
  return `<header class="cc-top cc-hud"><div class="cc-top-in">
  ${BACK}
  <p class="cc-brand">CUS Career <span>Stagione ${esc(s.season)}</span></p>
  <nav class="cc-tools" aria-label="Strumenti del gioco">${INFO}</nav>
</div>
<div class="cc-hud-prog">
  <span class="cc-hud-av${p.ruolo === 'portiere' ? ' is-gk' : ''}" aria-hidden="true">${avatarSvg(p.avatar ?? DEFAULT_AVATAR, { ruolo: p.ruolo })}</span>
  <p class="cc-hud-day"><strong>${esc(sc.giornata)}</strong><span>${esc(p.cognome)} · n. ${p.maglia}</span></p>
  <p class="cc-hud-pct"><strong>${pct}%</strong> completato</p>
  <span class="cc-hud-bar" role="progressbar" aria-label="Stagione completata" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></span>
</div>
${meters(sc.meters)}
</header>`;
}

/** Riga del CUS: posizione, zona salvezza e distacco, prima della tabella completa. */
function track(s: GameState): string {
  const table = standings(s.matches, s.teams.map(t => t.id));
  const v = verdict(s.matches, s.teams.map(t => t.id), CUS);
  const cells = table.map(r => `<li class="${r.id === CUS ? 'is-cus' : ''}${r.pos === 1 ? ' z-c' : r.pos >= 12 ? ' z-r' : r.pos >= 10 ? ' z-s' : ''}"><span class="cc-sr">${r.pos}° ${esc(teamName(s, r.id))}, ${r.pt} punti</span><b aria-hidden="true">${r.id === CUS ? 'CUS' : r.pos}</b></li>`).join('');
  return `<div class="cc-track">
  <p class="cc-track-line"><strong>${v.pos}°</strong><span>${esc(positionLine(s).replace(/^CUS \d+°, /, ''))}</span></p>
  <ol class="cc-track-dots" aria-label="La classifica in una riga: salvezza diretta fino al 9° posto">${cells}</ol>
  <p class="cc-track-key" aria-hidden="true"><span>1° titolo</span><span>fino al 9° salvi</span><span>10°–11° spareggio</span><span>12° giù</span></p>
</div>`;
}

/** Scheda «Giocatore»: figurina, indicatori spiegati, numeri della stagione, abilità e intesa. */
export function playerPanel(s: GameState): string {
  const p = s.profile;
  const gk = p.ruolo === 'portiere';
  const legami = s.compagni.map(c => `<li><span>${esc(nomeBreve(s, c.chiave))}</span><span class="cc-bond-bar" role="meter" aria-label="Intesa con ${esc(nomeBreve(s, c.chiave))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${c.intesa}"><i style="width:${c.intesa}%"></i></span><b>${c.intesa}</b></li>`).join('');
  const numeri: Array<[string, string | number]> = [['Presenze', s.stats.presenze], gk ? ['Parate', s.stats.parate] : ['Gol', s.stats.gol], ['Assist', s.stats.assist], ['Esami', `${s.esami.superati.length}/4`]];
  const abilita = SKILL_KEYS.map(k => `<li><span>${k[0].toUpperCase() + k.slice(1)}</span><span class="cc-pips" role="img" aria-label="${p.skills[k]} su 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= p.skills[k] ? 'on' : ''}"></i>`).join('')}</span></li>`).join('');
  return `<h2 id="cc-dialog-title" tabindex="-1">Giocatore</h2>
<div class="cc-pl-head">
  ${figurina({ avatar: p.avatar, cognome: p.cognome, numero: String(p.maglia), ruolo: p.ruolo }, 'cc-fig-plain')}
  <div><p class="cc-pl-name">${esc(p.nome)} ${esc(p.cognome)}</p><p class="cc-small">${RUOLI[p.ruolo]} · n. ${p.maglia} · ${p.eta} anni</p><p class="cc-small">${esc(p.corso)}</p></div>
</div>
<dl class="cc-tiles">${numeri.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
<h3>Indicatori</h3>
<ul class="cc-pl-meters">${(Object.keys(METER_LABEL) as Meter[]).map(k => `<li class="${s.meters[k] < 35 ? 'is-low' : ''}"><span class="cc-pl-meter-name">${icona(k)}${METER_LABEL[k]}</span><b>${s.meters[k]}</b><span class="cc-meter-bar" role="meter" aria-label="${METER_LABEL[k]}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s.meters[k]}"><i style="width:${s.meters[k]}%"></i></span><span class="cc-small">${METER_HELP[k]}</span></li>`).join('')}</ul>
<h3>Abilità</h3>
<ul class="cc-pl-skills">${abilita}</ul>
${legami ? `<h3>Intesa con i compagni</h3><div class="cc-bonds"><ul>${legami}</ul></div>` : ''}`;
}

/** Tabellone: squadre, stemmi locali (o sigla), punteggio e tempo. */
function board(s: GameState, home: string, away: string, hg: number, ag: number, meta: string, sopra = '', stato = ''): string {
  const team = (id: string) => `<span class="cc-board-team">${crest(stemma(id), s.teams.find(t => t.id === id)?.short ?? id, 40)}<span>${esc(teamName(s, id))}</span></span>`;
  return `<div class="cc-board" role="group" aria-label="${esc(teamName(s, home))} ${hg}, ${esc(teamName(s, away))} ${ag}. ${esc([sopra, stato, meta].filter(Boolean).join(' · '))}">
  ${sopra ? `<span class="cc-board-comp">${esc(sopra)}</span>` : ''}
  ${team(home)}<strong class="cc-board-score" aria-hidden="true">${hg}<i>:</i>${ag}</strong>${team(away)}
  <span class="cc-board-meta">${stato ? `<b>${esc(stato)}</b>` : ''}${esc(meta)}</span>
</div>`;
}

const POSTO: Record<string, string> = { campo: 'eri in campo', panchina: 'eri in panchina' };

/**
 * Il risultato come si guarda a fine gara: tabellone, i tuoi numeri in grande
 * e una battuta del mister. Con più gare nel blocco il tabellone è l'ultima,
 * i numeri sono di tutto il blocco.
 */
function fullTime(s: GameState, from: number, to: number): { html: string; gara?: string; numeri: boolean } {
  const gare = s.cusGames.filter(x => x.round >= from && x.round <= to);
  const g: CusGame | undefined = gare[gare.length - 1];
  if (!g) return { html: '', numeri: false };
  const m = cusMatch(s, g.round);
  if (m.hg === null || m.ag === null) return { html: '', numeri: false };
  const gk = s.profile.ruolo === 'portiere';
  const inCampo = gare.filter(x => x.posto === 'campo');
  const voti = inCampo.map(x => voto(x, s.profile.ruolo)!);
  const media = voti.length ? Math.round((voti.reduce((a, b) => a + b, 0) / voti.length) * 2) / 2 : null;
  const somma = (k: 'gol' | 'assist' | 'parate') => inCampo.reduce((n, x) => n + x[k], 0);
  const celle: Array<[string, string | number]> = inCampo.length
    ? [gk ? ['Parate', somma('parate')] : ['Gol', somma('gol')], ['Assist', somma('assist')], [voti.length > 1 ? 'Voto medio' : 'Voto', votoTesto(media!)], ...(gare.length > 1 ? [['Presenze', `${inCampo.length}/${gare.length}`] as [string, string]] : [])]
    : [];
  const tabellone = board(s, m.home, m.away, m.hg, m.ag, POSTO[g.posto] ?? 'non eri della gara', `Serie B · ${g.round}ª giornata`, 'Finale');
  const numeri = celle.length
    ? `<p class="cc-sr">${gare.length > 1 ? `I tuoi numeri nelle ${gare.length} gare` : 'I tuoi numeri'}</p><dl class="cc-tiles">${celle.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
    : '';
  // La battuta commenta il voto che si legge nei numeri: mai un altro.
  const battuta = commentoMepo(media, g.posto === 'panchina', g.round);
  return { gara: g.matchId, numeri: celle.length > 0, html: `<section class="cc-result">${tabellone}${numeri}
<figure class="cc-quote"><figcaption>Il commento del Mepo <em>di fantasia</em></figcaption><blockquote>«${esc(battuta)}»</blockquote></figure></section>` };
}

/**
 * Sotto il tabellone le righe di gara non ripetono ciò che si è appena letto:
 * via il punteggio della gara mostrata, via il conto personale già nei numeri.
 * Il diario conserva le righe intere.
 */
function senzaRipetizioni(e: DiaryEntry, ft: { gara?: string; numeri: boolean }): DiaryEntry {
  if (e.k !== 'partita') return e;
  if (e.m && e.m === ft.gara) { const resto = e.x.split(' · ').slice(1).join(' · '); return resto ? { ...e, x: resto.charAt(0).toUpperCase() + resto.slice(1) } : e; }
  if (!e.m && ft.numeri && e.x.includes(' · tu: ')) return { ...e, x: e.x.split(' · tu: ')[0] };
  return e;
}

/** «7°, 24 punti · +3 sullo spareggio»: il piazzamento in una riga; la tabella sta in «Classifica». */
function posizione(riga: string): string {
  const [pos, ...resto] = riga.split(', ');
  if (!resto.length) return riga ? `<p class="cc-pos"><span>${esc(riga)}</span></p>` : '';
  return `<p class="cc-pos"><strong>${esc(pos)}</strong><span>${esc(resto.join(', '))}</span></p>`;
}

/** Ritratto a cartone di un tesserato: piccolo, pigro, e se manca sparisce senza lasciare buchi. */
function volto(chiave: string, nome: string, size: number, cls = 'cc-volto'): string {
  const r = ritratto(chiave, ROSA);
  return r ? `<img class="${cls}" src="${ritrattoUrl(r, BASE)}" alt="Ritratto a cartone di ${esc(nome)}" width="${size}" height="${size}" loading="lazy" decoding="async" data-fallback/>` : '';
}

/** Il compagno dell'azione, come figurina appoggiata sull'angolo della scena. Solo in carte neutre o positive. */
function mateSticker(s: GameState, sc: Screen): string {
  const p = s.pending;
  if (!p || !sc.compagno || !sc.testo.includes(sc.compagno)) return '';
  const chiave = p.kind === 'azione' ? p.compagno : p.kind === 'scena' && EVENTS[p.eventId]?.compagno ? compagno(s, EVENTS[p.eventId].compagno!)?.chiave : undefined;
  if (!chiave) return '';
  const img = volto(chiave, sc.compagno, 64, 'cc-mate-img');
  return img ? `<span class="cc-scene-mate">${img}${tape(sc.compagno, 'cc-mate-tape')}</span>` : '';
}

/** «Gruppo squadra»: chat interna inventata, sempre contrassegnata. */
function chatBlock(sc: Screen): string {
  if (!sc.chat?.length) return '';
  return `<section class="cc-chat" aria-label="Gruppo squadra, chat di fantasia">
  <p class="cc-chat-head"><span>Gruppo squadra</span><em>chat di fantasia</em></p>
  <ul>${sc.chat.map(m => { const v = m.da.startsWith('Mepo ·') ? volto('mepo', 'Mepo, il mister', 36, 'cc-chat-volto') : ''; return `<li${v ? ' class="has-volto"' : ''}>${v}<b>${esc(m.da)}</b><span>${esc(m.x)}</span><time>${esc(m.ora)}</time></li>`; }).join('')}</ul>
</section>`;
}

function feedPost(sc: Screen): string {
  if (!sc.feedPost) return '';
  return `<section class="cc-post" aria-label="Dal parquet, post di fantasia">
  <p class="cc-chat-head"><span>${crest('/img/logo.webp', 'CUS', 22)} Dal parquet</span><em>post di fantasia</em></p>
  <p>${esc(sc.feedPost)}</p>
</section>`;
}

/** La festa della Coppa Mepo: si vede subito e si ferma al primo tocco. */
function mepoReveal(s: GameState, feed: DiaryEntry[]): string {
  if (!feed.some(e => e.k === 'mepo' && e.titolo === 'Coppa Mepo · finale')) return '';
  const a = scena('mepo', s.mepo.vinta ? 'premiazione' : 'buio');
  const pezzi = s.mepo.vinta ? `<span class="cc-confetti" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>` : '';
  return `<div class="cc-reveal ${s.mepo.vinta ? 'is-party' : 'is-dark'}" data-party>${sceneFigure(a, { nastro: s.mepo.vinta ? 'La Coppa Mepo è vostra' : 'Coppa Mepo · luci spente' })}${pezzi}</div>`;
}

const ESITO_OK = new Set(['gol', 'assist', 'velo', 'parata', 'chiamata']);

/** Scena della schermata: fissa per situazione, mai uguale alla precedente. */
export function sceneFor(s: GameState, sc: Screen, precedente?: string): SceneAsset | null {
  if (sc.kind === 'scena' && sc.eventId) return evitaRipetizione(scenaEvento(sc.eventId, EVENTS[sc.eventId].cat), precedente);
  if (sc.kind === 'azione' && sc.actionId) return evitaRipetizione(scenaAzione(sc.actionId, s.profile.ruolo === 'portiere'), precedente);
  return null;
}

/**
 * «Com'è andata»: dopo una scelta l'esito ha la sua schermata, sulla stessa
 * illustrazione, e la scena successiva arriva pulita dopo «Avanti».
 */
export function esitoView(s: GameState, dates: Record<number, string>, prima: { asset: SceneAsset; nastro: string } | null): string {
  const sc: Screen = screen(s, dates);
  return `${hud(s, sc)}
<div class="cc-game cc-game-esito">
  <main id="cc-main" class="cc-sheet">
    ${prima ? sceneFigure(prima.asset, { nastro: prima.nastro, eager: true }) : ''}
    ${mepoReveal(s, sc.feed)}
    <section class="cc-card cc-card-esito">
      <h1 class="cc-h1 cc-h1-esito" tabindex="-1">Com’è andata</h1>
      <ul class="cc-feed-list">${sc.feed.map(e => entry(e, s)).join('')}</ul>
      <div class="cc-actions"><button type="button" class="cc-btn cc-btn-primary" data-act="esito-ok">Avanti</button></div>
    </section>
  </main>
</div>
${GAME_NAV}`;
}

export function nastroScena(s: GameState, dates: Record<number, string>, asset: SceneAsset): string {
  const sc = screen(s, dates);
  return sc.kind === 'azione' ? 'In partita' : LUOGO[asset.chiave];
}

export function gameView(s: GameState, dates: Record<number, string>, asset: SceneAsset | null = null, opts: { conEsito?: boolean } = { conEsito: true }): string {
  const sc: Screen = screen(s, dates);
  const feed = sc.feed.length ? `<section class="cc-feed" aria-label="Cosa è appena successo"><ul>${sc.feed.map(e => entry(e, s)).join('')}</ul></section>` : '';
  const gk = s.profile.ruolo === 'portiere';
  let body: string;
  if (sc.kind === 'resoconto') {
    const p = s.pending as { from: number; to: number };
    const festa = mepoReveal(s, sc.feed);
    const ft = festa ? { html: festa, numeri: false } : fullTime(s, p.from, p.to);
    const righe = sc.feed.length ? `<section class="cc-feed" aria-label="Cosa è appena successo"><ul>${sc.feed.map(e => entry(senzaRipetizioni(e, ft), s)).join('')}</ul></section>` : '';
    body = `<section class="cc-card cc-card-report">
      <p class="cc-meta">Stagione simulata</p>
      <h1 class="cc-h1" tabindex="-1">${esc(sc.sub)}</h1>
      ${ft.html}
      ${righe}
      ${posizione(sc.righe[0] ?? '')}
      ${sc.righe.slice(1).map(r => `<p class="cc-warn">${esc(r)}</p>`).join('')}
      <div class="cc-actions"><button type="button" class="cc-btn cc-btn-primary" data-act="next" data-id="${esc(sc.id)}">${esc(sc.primary ?? 'Avanti')}</button></div>
    </section>`;
  } else {
    const a = asset ?? sceneFor(s, sc)!;
    const video = a.chiave === 'video';
    const names = { tu: 'TU', compagno: sc.compagno || 'compagno' };
    // Sala video: stesse coordinate dell'andata, con l'esito vero. Il fermo immagine non si muove.
    const proiezione = video ? tactic(gk ? 'diagonale_porta' : 'diagonale', { ...names, esito: s.arco.andata && s.arco.andata !== 'fuori' ? (ESITO_OK.has(s.arco.andata) ? 'ok' : 'ko') : null, ferma: true, titolo: 'Fermo immagine' }) : '';
    // Chi è in campo nella sequenza si legge nella descrizione della lavagna, senza allungare il testo.
    const lavagna = sc.schema ? tactic(gk && sc.schema === 'ritorno' ? 'diagonale_porta' : sc.schema, { ...names, titolo: `Lavagna tattica${sc.inCampo?.length ? `. In campo: ${sc.inCampo.join(', ')}` : ''}` }) : '';
    const score = sc.score ? (() => {
      const m = s.pending!.kind === 'azione' && s.pending!.comp === 'SPAREGGIO' ? s.playout! : cusMatch(s, (s.pending as { round: number }).round);
      return board(s, m.home, m.away, sc.score!.hg, sc.score!.ag, 'possesso decisivo', COMP_LABEL[sc.comp], sc.score!.minuto);
    })() : '';
    body = `${sceneFigure(a, { nastro: sc.kind === 'azione' ? 'In partita' : LUOGO[a.chiave], livello: proiezione, angolo: lavagna, eager: true, extra: mateSticker(s, sc) })}
    ${score}
    ${opts.conEsito && feed ? `<details class="cc-details cc-brief"><summary>Aggiornamenti · ${sc.feed.length}</summary>${mepoReveal(s, sc.feed)}${feed}</details>` : ''}
    <section class="cc-card cc-card-scene">
      <p class="cc-sr">${COMP_LABEL[sc.comp]} · ${esc(sc.sub)}</p>
      ${chatBlock(sc)}${feedPost(sc)}
      <h1 class="cc-h1" tabindex="-1">${esc(sc.titolo)}</h1>
      <p class="cc-scene-text">${esc(sc.testo)}</p>
      ${sc.righe.map(r => `<p class="cc-warn">${esc(r)}</p>`).join('')}
      <div class="cc-choices" role="group" aria-label="Cosa fai?">${sc.scelte.map((c, i) => `
        <button type="button" class="cc-choice" data-act="choose" data-id="${esc(sc.id)}" data-choice="${i}">
          <span class="cc-choice-key" aria-hidden="true">${'ABC'[i] ?? i + 1}</span>
          <span class="cc-choice-body"><span class="cc-choice-label">${esc(c.label)}</span>${riskTag(c.rischio)}</span>
        </button>`).join('')}</div>
    </section>`;
  }
  return `${hud(s, sc)}
<div class="cc-game cc-game-${sc.kind}">
  <main id="cc-main" class="cc-sheet">${body}</main>
</div>
${GAME_NAV}`;
}

export function finaleView(s: GameState, showName: boolean): string {
  const sum = summary(s);
  const stats = [...sum.campionato, ...sum.extra].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  const last = s.diario.slice(s.feedFrom);
  const a = scenaVerdetto(sum.esito);
  return `${topbar()}
<main id="cc-main" class="cc-page cc-finale cc-finale-${sum.esito}">
  <p class="cc-step">Fine stagione ${esc(s.season)} · stagione simulata</p>
  <h1 class="cc-h1 cc-verdict" tabindex="-1">${esc(sum.verdetto)}</h1>
  <p class="cc-lead">${esc(positionLine(s))}</p>
  <section class="cc-share" aria-labelledby="cc-share-h">
    <div class="cc-share-grid">
      <div class="cc-card-wrap"><canvas class="cc-canvas" width="1080" height="1920" role="img" aria-label="La tua figurina: ${esc(sum.nickname.nome)}, ${esc(sum.verdetto)}. ${esc(a.alt)}"></canvas></div>
      <div class="cc-share-actions">
        <h2 id="cc-share-h" class="cc-nick-h">${tape(sum.nickname.nome, 'cc-nick-tape')}</h2>
        <p><strong>Perché:</strong> ${esc(sum.nickname.perche)}</p>
        <p class="cc-phrase">${esc(sum.nastro)}</p>
        <button type="button" class="cc-btn cc-btn-primary" data-act="share" data-share hidden>Condividi la figurina</button>
        <a class="cc-btn cc-btn-ghost" data-card-link="download" download="cus-career-figurina.png" aria-disabled="true">Scarica il PNG</a>
        <a class="cc-btn cc-btn-ghost" data-card-link="open" target="_blank" rel="noopener" aria-disabled="true">Apri l’immagine</a>
        <label class="cc-check"><input type="checkbox" data-act="toggle-name" ${showName ? 'checked' : ''}/> <span>Mostra nome e cognome sulla figurina</span></label>
        <p class="cc-small" data-share-note>Di base la figurina non mostra il tuo nome. Si crea qui, sul tuo dispositivo: la condivisione apre il menu del telefono e decidi tu dove mandarla. Nessun post parte da solo.</p>
        <button type="button" class="cc-btn cc-btn-link" data-act="copy-link">Copia il link del gioco</button>
      </div>
    </div>
  </section>
  <div class="cc-actions">
    <button type="button" class="cc-btn cc-btn-primary" data-act="replay">Nuova stagione, stesso giocatore</button>
    <button type="button" class="cc-btn cc-btn-ghost" data-act="diary">Rileggi il diario</button>
    <button type="button" class="cc-btn cc-btn-ghost" data-act="new-player">Cambia giocatore</button>
  </div>
  ${last.length ? `<section class="cc-feed" aria-label="Le ultime notizie"><ul>${last.map(e => entry(e, s)).join('')}</ul></section>` : ''}
  <p class="cc-phrase cc-phrase-long">${esc(sum.frase)}</p>
  <h2 class="cc-h2">Il riepilogo completo</h2>
  <dl class="cc-final-stats">${stats}</dl>
  <p class="cc-small">${NOTA_FANTASIA}</p>
</main>
${GAME_NAV}`;
}

export function tablePanel(s: GameState, dates: Record<number, string>): string {
  const table = standings(s.matches, s.teams.map(t => t.id));
  const zone = (pos: number) => (pos === 1 ? ['C', 'Primo posto'] : pos >= 10 && pos <= 11 ? ['S', 'Spareggio'] : pos === 12 ? ['R', 'Retrocessione'] : ['', '']);
  const rows = table.map(r => {
    const [z, zl] = zone(r.pos);
    return `<tr class="${r.id === CUS ? 'is-cus' : ''}${r.pos === 9 ? ' cut' : ''}"><td>${r.pos}</td><th scope="row">${esc(teamName(s, r.id))}${z ? ` <abbr class="cc-zone" title="${zl}">${z}</abbr>` : ''}</th><td>${r.g}</td><td>${r.v}</td><td>${r.n}</td><td>${r.p}</td><td>${r.dr > 0 ? '+' : ''}${r.dr}</td><td><strong>${r.pt}</strong></td></tr>`;
  }).join('');
  const games = Array.from({ length: 22 }, (_, i) => i + 1).map(r => {
    const m = cusMatch(s, r);
    const played = m.hg !== null;
    const mine = s.cusGames.find(g => g.round === r);
    return `<li class="${played ? '' : 'todo'}"><span class="cc-cal-r">${r}ª</span><span class="cc-cal-d">${dates[r] ? dataBreve(dates[r]) : ''}</span><span class="cc-cal-m">${esc(teamName(s, m.home))} – ${esc(teamName(s, m.away))}</span><span class="cc-cal-s">${played ? `${m.hg}–${m.ag}` : '·'}</span>${mine ? `<span class="cc-cal-p">${esc(mine.posto)}</span>` : ''}</li>`;
  }).join('');
  const others = s.matches.filter(m => m.round === Math.min(s.round, 22) && m.home !== CUS && m.away !== CUS)
    .map(m => `<li><span class="cc-cal-m">${esc(teamName(s, m.home))} – ${esc(teamName(s, m.away))}</span><span class="cc-cal-s">${m.hg !== null ? `${m.hg}–${m.ag}` : '·'}</span></li>`).join('');
  return `<h2 id="cc-dialog-title" tabindex="-1">Classifica</h2>
${track(s)}
<details class="cc-details" data-details="tabella"><summary>Tabella completa</summary>
<div class="cc-table-wrap" tabindex="0" role="group" aria-label="Classifica, scorre in orizzontale"><table class="cc-table">
  <thead><tr><th scope="col"><abbr title="Posizione">#</abbr></th><th scope="col">Squadra</th><th scope="col"><abbr title="Giocate">G</abbr></th><th scope="col"><abbr title="Vinte">V</abbr></th><th scope="col"><abbr title="Pareggiate">N</abbr></th><th scope="col"><abbr title="Perse">P</abbr></th><th scope="col"><abbr title="Differenza reti">DR</abbr></th><th scope="col"><abbr title="Punti">Pt</abbr></th></tr></thead>
  <tbody>${rows}</tbody></table></div>
<p class="cc-small">C primo posto · fino al 9° posto salvezza diretta (linea spessa) · S spareggio secco fra 10ª e 11ª · R retrocessione. A pari punti: differenza reti, poi gol fatti.</p>
</details>
<details class="cc-details"><summary>Le gare del CUS</summary><ul class="cc-cal">${games}</ul></details>
<details class="cc-details"><summary>Le altre gare della ${Math.min(s.round, 22)}ª giornata</summary><ul class="cc-cal">${others}</ul></details>
<p class="cc-small">${NOTA_STAGIONE}</p>`;
}

export function diaryPanel(s: GameState): string {
  const rounds = new Map<number, DiaryEntry[]>();
  for (const e of s.diario) { if (!rounds.has(e.r)) rounds.set(e.r, []); rounds.get(e.r)!.push(e); }
  const blocks = [...rounds.entries()].reverse().map(([r, list]) => `<section><h3>${r > 22 ? 'Spareggio e verdetti' : `Giornata ${r}`}</h3><ul class="cc-feed-list">${list.map(e => entry(e, s)).join('')}</ul></section>`).join('');
  const cups = `<p class="cc-small">Esami: ${s.esami.superati.length}/4${s.esami.superati.length ? ' (' + s.esami.superati.map(esc).join(', ') + ')' : ''} · Coppa Mepo: ${esc(s.mepo.squadra)}, ${s.mepo.punti[s.mepo.squadra] ?? 0} punti · CNU: ${s.cnu.vinto ? 'vinti' : s.cnu.eliminato ? 'eliminati' : `${s.cnu.gare.length} gare`}</p>`;
  return `<h2 id="cc-dialog-title" tabindex="-1">Diario della stagione</h2>${cups}${blocks || '<p>Ancora niente da raccontare.</p>'}`;
}

const iniziali = (nome: string) => nome.split(/\s+/).filter(Boolean).map(w => w[0]!.toUpperCase()).slice(0, 3).join('.') + '.';

/** Retro senza ritratto: lo sportello dell'armadietto con iniziali e numero. Nessun volto inventato: chi non ha un ritratto ammesso resta così. */
function lockerBack(p: { nome: string; numero: number }, gk: boolean): string {
  return `<svg class="cc-lockerback" viewBox="0 0 160 200" role="img" aria-label="Armadietto numero ${p.numero}, iniziali ${esc(iniziali(p.nome))}">
  <rect x="8" y="6" width="144" height="188" fill="#8E97A3" stroke="#191D24" stroke-width="4"/>
  <rect x="18" y="16" width="124" height="168" fill="#A7AFBA" stroke="#191D24" stroke-width="3"/>
  <path d="M34 34h44M34 44h44M34 54h44" stroke="#191D24" stroke-width="4" stroke-linecap="round" opacity=".55"/>
  <rect x="124" y="92" width="8" height="24" rx="3" fill="#191D24"/>
  <g transform="rotate(-4 80 92)"><rect x="30" y="76" width="92" height="30" fill="#fff" stroke="#191D24" stroke-width="2.5"/><text x="76" y="98" text-anchor="middle" class="cc-lockerback-tape">${esc(iniziali(p.nome))}</text></g>
  <path d="M52 124c6 8 16 12 28 12s22-4 28-12l22 8-10 22-12-6v40H52v-40l-12 6-10-22z" fill="${gk ? '#2E9A5B' : '#C8201F'}" stroke="#191D24" stroke-width="3.5" stroke-linejoin="round"/>
  <text x="80" y="176" text-anchor="middle" class="cc-lockerback-num">${p.numero}</text>
</svg>`;
}

export interface AlbumState { tab: 'prima' | 'u23'; girate: string[] }

/**
 * Album «Spogliatoio». In carriera usa la rosa salvata con la partita; i
 * ritratti arrivano dalla fotografia attuale e solo se ancora permessi.
 */
export function albumPanel(s: GameState | null, st: AlbumState, rosa: RosterSnapshot = ROSA): string {
  const lista: RosterPlayer[] = s ? s.rosa.giocatori : rosa.giocatori.filter(p => p.permessi.nome);
  const foto = new Map(rosa.giocatori.filter(p => p.foto && p.permessi.nome).map(p => [p.chiave, p.foto!]));
  const compagni = new Map((s?.compagni ?? []).map(c => [c.chiave, c]));
  const gruppo = lista.filter(p => p.gruppo === st.tab).sort((a, b) => a.numero - b.numero);
  const card = (p: RosterPlayer): string => {
    const girata = st.girate.includes(p.chiave);
    const gk = p.ruolo === 'portiere';
    const f = foto.get(p.chiave);
    const c = compagni.get(p.chiave);
    const ruolo = p.ruolo === 'universale' ? 'Universale' : RUOLI[p.ruolo];
    // Retro: ritratto a cartone se permesso, altrimenti la foto ufficiale ammessa, altrimenti l'armadietto.
    const cartone = volto(p.chiave, p.nome, 320, 'cc-st-photo cc-st-cartoon');
    const back = cartone ? `${cartone}${lockerBack(p, gk)}` : f
      ? `<img class="cc-st-photo" src="${esc(f.src)}" alt="Ritratto di ${esc(p.nome)}" width="${f.w}" height="${f.h}" style="object-position:${esc(f.pos)}" loading="lazy" decoding="async" data-fallback/>${lockerBack(p, gk)}`
      : lockerBack(p, gk);
    const stagione = c ? `<div class="cc-st-season"><p class="cc-entry-tag">Nella tua stagione · ${FUNZIONE[c.funzione]}</p>
      <p class="cc-st-bond"><span>Intesa</span><span class="cc-bond-bar" role="meter" aria-label="Intesa con ${esc(p.breve)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${c.intesa}"><i style="width:${c.intesa}%"></i></span><b>${c.intesa}</b></p>
      <p>Assist tuoi per lui: <b>${c.assistA}</b> · suoi per te: <b>${c.assistDa}</b></p>
      ${c.ricordi.length ? `<ul class="cc-st-mem">${c.ricordi.slice(-3).map(r => `<li>G${r.r}: ${esc(r.x)}</li>`).join('')}</ul>` : '<p class="cc-small">Ancora nessun ricordo insieme.</p>'}</div>` : '';
    return `<li class="cc-st${girata ? ' is-back' : ''}${c ? ' is-bond' : ''}" data-st="${esc(p.chiave)}">
    <div class="cc-st-card">
      ${girata ? `<div class="cc-st-face cc-st-b">${back}</div>` : `<div class="cc-st-face cc-st-f">${jersey(String(p.numero), '', { lato: 'fronte', portiere: gk, muta: true })}</div>`}
      <p class="cc-st-name">${esc(p.breve)}</p>
      <p class="cc-st-role">${ruolo} · n. ${p.numero}</p>
      ${c ? tape('con te', 'cc-st-tape') : ''}
    </div>
    <button type="button" class="cc-btn cc-btn-small cc-btn-ghost" data-act="st-flip" data-key="${esc(p.chiave)}" aria-pressed="${girata}" aria-label="${girata ? 'Mostra il davanti' : 'Gira'} la figurina di ${esc(p.breve)}">${girata ? 'Davanti' : 'Gira'}</button>
    ${stagione}
  </li>`;
  };
  const tu = s && ((st.tab === 'prima') !== Boolean(s.u23)) ? `<li class="cc-st is-tu"><div class="cc-st-card"><div class="cc-st-face cc-st-f">${avatarSvg(s.profile.avatar ?? DEFAULT_AVATAR, { ruolo: s.profile.ruolo, title: 'Tu' })}</div><p class="cc-st-name">${esc(s.profile.cognome)}</p><p class="cc-st-role">${RUOLI[s.profile.ruolo]} · n. ${s.profile.maglia}</p>${tape('Tu', 'cc-st-tape')}</div></li>` : '';
  const tabs = (['prima', 'u23'] as const).map(t => `<button type="button" class="cc-tab" role="tab" data-act="st-tab" data-tab="${t}" aria-selected="${st.tab === t}">${t === 'prima' ? 'Prima squadra' : 'Under 23'}</button>`).join('');
  return `<h2 id="cc-dialog-title" tabindex="-1">Spogliatoio</h2>
<p class="cc-small">${NOTA_ROSA}${s ? '' : ' Inizia una stagione per vedere con chi leghi.'}</p>
<div class="cc-tabs" role="tablist" aria-label="Gruppo">${tabs}</div>
<ul class="cc-album" data-album="${st.tab}">${tu}${gruppo.map(card).join('')}</ul>
${s ? `<p class="cc-small">Vedi i giocatori in distinta nel diario. Rosa di questa carriera: versione ${esc(s.rosa.versione)}.</p>` : ''}`;
}

export function howtoPanel(): string {
  return `<h2 id="cc-dialog-title" tabindex="-1">Come si gioca</h2>
<ul class="cc-howto">
  <li><strong>Leggi la scena e scegli.</strong> Due o tre risposte: sotto ognuna leggi che cosa rischi. I numeri esatti li vedi subito dopo.</li>
  <li><strong>Quattro indicatori.</strong> Fiducia del Mepo (il mister), energia, studio e morale: vanno da 0 a 100.</li>
  <li><strong>La convocazione non è garantita.</strong> Dipende da fiducia, energia e forma. Se resti a casa, il gioco ti dice perché.</li>
  <li><strong>I compagni tornano.</strong> Con due o tre di loro cresce l’intesa: aiuta, di poco, nelle azioni che fate insieme. Li trovi nell’album.</li>
  <li><strong>Il resto è in basso.</strong> Giocatore, Classifica, Diario e Album si aprono dalla barra in fondo, quando vuoi.</li>
  <li><strong>Tre fronti.</strong> Serie B con il CUS, i CNU con la selezione dell’ateneo e la Coppa Mepo in allenamento. Più quattro appelli d’esame.</li>
  <li><strong>Si salva da solo.</strong> Puoi chiudere e riprendere dallo stesso punto, su questo dispositivo.</li>
</ul>
<p class="cc-small">${NOTA_STAGIONE}</p>`;
}

export function infoPanel(hasData: boolean): string {
  return `<h2 id="cc-dialog-title" tabindex="-1">Informazioni</h2>
<p>${NOTA_FANTASIA}</p>
<p>${NOTA_STAGIONE}</p>
<p>${NOTA_ROSA} Chat e post che compaiono nel gioco sono inventati: non sono schermate di conversazioni vere.</p>
<p><strong>I tuoi dati.</strong> Nome, faccia, scelte e salvataggio restano nel browser di questo dispositivo: il gioco non li invia a nessun server e non aggiunge tracciamenti.</p>
<div class="cc-actions">
  <button type="button" class="cc-btn cc-btn-ghost" data-act="howto">Come si gioca</button>
  <button type="button" class="cc-btn cc-btn-danger" data-act="ask-delete" ${hasData ? '' : 'disabled'}>Elimina i miei dati di gioco</button>
</div>
${hasData ? '' : '<p class="cc-small">Su questo dispositivo non ci sono dati di gioco salvati.</p>'}`;
}

export function confirmPanel(title: string, text: string, yes: string, act: string): string {
  return `<h2 id="cc-dialog-title" tabindex="-1">${esc(title)}</h2><p>${esc(text)}</p>
<div class="cc-actions"><button type="button" class="cc-btn cc-btn-danger" data-act="${act}">${esc(yes)}</button><button type="button" class="cc-btn cc-btn-ghost" data-act="close">Annulla</button></div>`;
}

