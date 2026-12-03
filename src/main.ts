import './style.css';
import { costruisciRosa, type Giocatore } from './data/roster';
import { config } from './data/config';
import { achievements, footer, interfaccia } from './data/testi';
import { makeRng } from './game/rng';
import type { Partita } from './game/match';
import { SchermataGioco } from './ui/gioco';
import { $, mostra, asset, esc } from './ui/dom';
import { audio } from './audio';
import { leggi, scrivi } from './storage';
import { Stagione, COLORI_AVV } from './stagione';
import {
  sblocca, listaAchievement, schermataQuintetto, schermataPrepartita, schermataErrore, schermataPost, schermataFine,
} from './ui/schermate';

const rng = makeRng();
let rosa: Giocatore[] = costruisciRosa(rng);
let stagione = new Stagione(rng, rosa);
let quintetto: Giocatore[] = [];
let nuoviAch: string[] = [];

const logo = new Image();
logo.src = asset('assets/cus/logo.webp');
document.querySelectorAll('.footer').forEach((f) => (f.textContent = footer));
$('#sottotitolo').textContent = interfaccia.sottotitolo;

const gioco = new SchermataGioco(logo);

// ---------- audio ----------
function aggiornaMuto() {
  document.querySelectorAll<HTMLButtonElement>('.b-muto').forEach((b) => {
    b.setAttribute('aria-pressed', String(audio.muto));
    b.textContent = b.classList.contains('mini') ? (audio.muto ? '🔇' : '🔊') : audio.muto ? '🔇 Muto' : '🔊 Audio';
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
    ? `Record dignità: <b>${r.miglioreDignita}/100</b> · Partite: ${r.partiteGiocate} · Achievement: ${n}/${achievements.length}`
    : '';
  mostra('s-titolo');
}

$('#b-gioca').addEventListener('click', () => {
  audio.sblocca();
  nuovaStagione();
});
$('#b-achievement').addEventListener('click', () => {
  listaAchievement();
  mostra('s-ach');
});
$('#b-ach-chiudi').addEventListener('click', titolo);

// ---------- flusso stagione ----------
function nuovaStagione() {
  rosa = costruisciRosa(rng); // tic riassegnati a ogni stagione
  stagione = new Stagione(rng, rosa);
  const salvato = leggi().quintetto ?? config.quintettoIniziale;
  schermataQuintetto(rosa, salvato, (q) => {
    quintetto = q;
    prepartita();
  });
}

function prepartita() {
  const colore = COLORI_AVV[stagione.giornata % COLORI_AVV.length];
  schermataPrepartita(stagione, quintetto, colore, () => gioca(colore), () =>
    schermataQuintetto(rosa, quintetto.map((g) => g.id), (q) => {
      quintetto = q;
      prepartita();
    }),
  );
}

function gioca(colore: string) {
  nuoviAch = [];
  const av = stagione.avversaria;
  mostra('s-partita');
  gioco.avvia(
    { avversario: av.nome, livello: av.difficolta, durata: config.durataPartita, quintetto, rng, coloreAvv: colore },
    {
      onEvento: (e) => {
        if (e.tipo === 'suono') audio.play(e.id);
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
  const e = stagione.chiudiPartita(m, quintetto);
  const s = leggi();
  scrivi((x) => {
    x.record.partiteGiocate++;
    x.record.golTotali += e.gf;
    if (e.vinta) x.record.vittorie++;
    if (e.dignita > x.record.miglioreDignita) {
      x.record.miglioreDignita = e.dignita;
      x.record.miglioreRisultato = `${e.gf}-${e.gs}`;
    }
    x.caffeTotali += m.stat.caffe;
    x.schivateViste = [...new Set([...x.schivateViste, ...m.stat.schivateViste])];
  });
  if (e.vinta) ach('vittoria');
  if (e.gs > e.gf && e.gs - e.gf <= 2) ach('misura');
  if (e.dignita >= 70) ach('dignita70');
  if (s.caffeTotali >= 3) ach('palo_caffe');
  if (s.schivateViste.length >= 8) ach('otto_schivate');
  if (e.gf === 0 && e.gs - e.gf > 2) audio.play('triste');
  const ultima = stagione.finita;
  schermataPost(e, nuoviAch, ultima, () => {
    if (!ultima) {
      prepartita();
      return;
    }
    nuoviAch = [];
    scrivi((x) => {
      x.record.stagioniCompletate++;
      x.record.miglioreDignitaStagione = Math.max(x.record.miglioreDignitaStagione, stagione.dignitaMedia());
    });
    ach('stagione');
    schermataFine(stagione, nuovaStagione);
  });
}

titolo();

// solo in sviluppo: accesso per i test dal browser
if (import.meta.env.DEV) (window as unknown as { __cus: unknown }).__cus = { gioco, get stagione() { return stagione; }, esc };
