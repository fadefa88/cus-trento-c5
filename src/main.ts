import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import './style.css';
import { costruisciRosa, avversarieSerieB, type Giocatore, type Avversaria } from './data/roster';
import { config } from './data/config';
import { achievements, footer, interfaccia } from './data/testi';
import { makeRng } from './game/rng';
import type { Partita } from './game/match';
import { SchermataGioco } from './ui/gioco';
import { $, mostra, asset, esc } from './ui/dom';
import { audio } from './audio';
import { leggi, scrivi } from './storage';
import { Sessione } from './sessione';
import { sblocca, listaAchievement, schermataQuintetto, schermataErrore, schermataPost } from './ui/schermate';
import { aquila } from './ui/aquila';
import { forzaRidotte } from './anim/motion';

const rng = makeRng();
let rosa: Giocatore[] = costruisciRosa(rng);
const sessione = new Sessione(rng, rosa);
let quintetto: Giocatore[] = [];
let avversaria: Avversaria | null = null;
let nuoviAch: string[] = [];

const logo = new Image();
logo.src = asset('assets/cus/logo-grande.webp');
document.querySelectorAll('.footer').forEach((f) => (f.textContent = footer));
$('#sottotitolo').textContent = interfaccia.sottotitolo;

const gioco = new SchermataGioco(logo);
aquila.onEasterEgg = () => ach('aquila');
let primaVolta = true;

// ---------- audio ----------
function aggiornaMuto() {
  document.querySelectorAll<HTMLButtonElement>('.b-muto').forEach((b) => {
    b.setAttribute('aria-pressed', String(audio.muto));
    const ico = `<i class="fa-solid ${audio.muto ? 'fa-volume-xmark' : 'fa-volume-high'}"></i>`;
    b.innerHTML = b.classList.contains('mini') ? ico : `${ico} ${audio.muto ? 'Muto' : 'Audio'}`;
  });
}
document.querySelectorAll<HTMLButtonElement>('.b-muto').forEach((b) =>
  b.addEventListener('click', () => {
    audio.sblocca();
    audio.setMuto(!audio.muto);
    aggiornaMuto();
  }),
);
aggiornaMuto();
document.addEventListener('pointerdown', () => audio.sblocca(), { once: true });

// ---------- titolo ----------
function titolo() {
  const s = leggi();
  const r = s.record;
  const n = Object.keys(s.achievement).length;
  $('#record').innerHTML = r.partiteGiocate
    ? `<div class="metric"><b>${r.miglioreDignita}</b><small>Record dignità</small></div><div class="metric"><b>${r.partiteGiocate}</b><small>Partite</small></div><div class="metric"><b>${n}/${achievements.length}</b><small>Achievement</small></div>`
    : '';
  mostra('s-titolo');
  aquila.monta($('#slot-titolo'), 'titolo');
  if (primaVolta) aquila.vola();
  // si presenta (la voce parte solo dopo il primo tocco: prima il browser tiene l'audio bloccato)
  aquila.dopo(primaVolta ? 1100 : 250, () => aquila.presentati());
  primaVolta = false;
}

$('#b-gioca').addEventListener('click', () => {
  audio.sblocca();
  // la prima volta si sceglie il quintetto, poi si gioca subito
  if (quintetto.length) gioca();
  else scegliQuintetto();
});
$('#b-achievement').addEventListener('click', () => {
  listaAchievement();
  mostra('s-ach');
});
$('#b-ach-chiudi').addEventListener('click', titolo);

// ---------- flusso: una partita alla volta, avversaria a caso ----------
function scegliQuintetto() {
  const salvato = quintetto.length ? quintetto.map((g) => g.id) : leggi().quintetto ?? config.quintettoIniziale;
  schermataQuintetto(rosa, salvato, (q) => {
    quintetto = q;
    gioca();
  });
}

function gioca() {
  nuoviAch = [];
  const av = sessione.scegliAvversaria();
  avversaria = av;
  mostra('s-partita');
  gioco.avvia(
    { avversario: av.nome, livello: av.difficolta, durata: config.durataPartita, quintetto, rng, coloreAvv: av.divisa.maglia, pantaloncinAvv: av.divisa.pantaloncini, logoAvv: av.divisa.logo },
    {
      onEvento: (e) => {
        if (e.tipo === 'suono') audio.play(e.id);
        if (e.tipo === 'fx' && e.id === 'palo') audio.play('palo');
        if (e.tipo === 'achievement') ach(e.id);
      },
      onFine: (m) => {
        gioco.ferma();
        if (m.punteggio.cus > m.punteggio.avv) schermataErrore(() => dopoPartita(m));
        else dopoPartita(m);
      },
    },
  );
}

function ach(id: string) {
  if (sblocca(id)) nuoviAch.push(achievements.find((a) => a.id === id)!.titolo);
}

function dopoPartita(m: Partita) {
  const av = avversaria!;
  const e = sessione.chiudiPartita(m, quintetto, av);
  const s = leggi();
  scrivi((x) => {
    x.record.partiteGiocate++;
    x.record.golTotali += e.gf;
    if (e.vinta) x.record.vittorie++;
    if (e.dignita > x.record.miglioreDignita) {
      x.record.miglioreDignita = e.dignita;
      x.record.miglioreRisultato = `${e.gf}-${e.gs}`;
    }
    for (const id of m.stat.marcatori) x.golPerGiocatore[id] = (x.golPerGiocatore[id] ?? 0) + 1;
    x.caffeTotali += m.stat.caffe;
    x.schivateViste = [...new Set([...x.schivateViste, ...m.stat.schivateViste])];
    x.avversarieAffrontate = [...new Set([...x.avversarieAffrontate, av.nome])];
  });
  if (e.vinta) ach('vittoria');
  if (e.gs > e.gf && e.gs - e.gf <= 2) ach('misura');
  if (e.dignita >= 70) ach('dignita70');
  if (s.caffeTotali >= 3) ach('palo_caffe');
  if (s.schivateViste.length >= 8) ach('otto_schivate');
  if (s.record.partiteGiocate >= 5) ach('abbonato');
  if (avversarieSerieB.every((a) => s.avversarieAffrontate.includes(a.nome))) ach('giro_b');
  if (e.gf === 0 && e.gs - e.gf > 2) audio.play('triste');
  const capo = Object.entries(s.golPerGiocatore).sort((a, b) => b[1] - a[1])[0];
  const capoTesto = capo ? `${rosa.find((g) => g.id === capo[0])?.display ?? '?'} (${capo[1]})` : null;
  schermataPost(e, nuoviAch, sessione.testoCondivisione(e), capoTesto, {
    ancora: () => gioca(),
    cambiaQuintetto: scegliQuintetto,
    menu: titolo,
  });
}

titolo();

// solo in sviluppo: accesso per i test dal browser
if (import.meta.env.DEV) (window as unknown as { __cus: unknown }).__cus = { gioco, sessione, esc, aquila, forzaRidotte, audio };
