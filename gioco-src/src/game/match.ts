// Simulazione della partita: nessun DOM, nessun canvas. update(dt) è deterministico dato l'Rng.
// Campo: x 0..20 (larghezza), y 0..40 (lunghezza). Il CUS attacca verso y = 0.

import type { Giocatore } from '../data/roster';
import { mister } from '../data/roster';
import {
  imprevisti, gagContropiede, parateMiracolo, schivate as testiSchivate, cronaca, fumetti, fill,
  type Imprevisto, type GagContropiede, type AnimContropiede,
} from '../data/testi';
import { Porta, SCHIVATE_PER_LIVELLO, clamp, type SchivataId } from './goal';
import { Deck, type Rng } from './rng';

export const W = 20;
export const H = 40;

export type Team = 'cus' | 'avv';

export interface Omino {
  team: Team;
  idx: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  portiere: boolean;
  g?: Giocatore; // solo CUS
  fermo: number;
  fuori: number; // >0: a bordo campo (lezione)
  vaga: number;
  cono: number;
  fumetto: { testo: string; t: number } | null;
  passo: number; // animazione corsa
  dir: number; // -1 sinistra, 1 destra
  slot: number;
  rumore: { x: number; y: number; t: number };
  /** >0: aspetta fermo un passaggio in arrivo */
  attende: number;
}

export interface Palla {
  x: number;
  y: number;
  z: number;
  owner: Omino | null;
  volo: null | {
    tipo: 'passaggio' | 'tiro' | 'contropiede';
    sx: number; sy: number; ex: number; ey: number;
    t: number; dur: number;
    target: Omino | null;
    intercetto: Omino | null;
    cane: boolean;
    vx?: number; vy?: number;
    pallonetto?: boolean;
  };
}

export type Scena =
  | { tipo: 'calcio_inizio'; t: number; dur: number }
  | { tipo: 'contropiede'; t: number; dur: number; gag: GagContropiede; testo: string; att: Omino; miracolo: boolean; sx: number; sy: number; recupero: boolean }
  | { tipo: 'festa'; t: number; dur: number; marcatore: Giocatore; sbaglia: boolean; corretto: boolean }
  | { tipo: 'timeout'; t: number; dur: number; testo: string }
  | { tipo: 'recupero'; t: number; dur: number }
  | { tipo: 'palla_ferma'; t: number; dur: number; contropiede: boolean }
  // calcio d'inizio degli avversari: qualche passaggio tra loro, il giocatore può rubare palla toccandola
  | { tipo: 'possesso_avv'; t: number; passaggi: number; max: number; tentato: boolean; da: Omino; a: Omino | null; k: number; dur: number; pausa: number };

export type Evento =
  | { tipo: 'cronaca'; testo: string; stile?: 'normale' | 'imprevisto' | 'gol' | 'male' | 'mister' }
  | { tipo: 'suono'; id: 'fischio' | 'fischio_lungo' | 'calcio' | 'gol_noi' | 'gol_loro' | 'tiki' | 'stordita' | 'boing' | 'imprevisto' | 'pubblico' | 'cane' | 'triste' }
  | { tipo: 'achievement'; id: string }
  | { tipo: 'tabellone' }
  | { tipo: 'fine' }
  // solo grafica: non cambiano nulla nella partita
  | { tipo: 'fx'; id: 'tiro'; forte: boolean }
  | { tipo: 'fx'; id: 'palo' | 'gol_noi' | 'gol_loro' | 'tiki5' }
  | { tipo: 'imprevisto'; giocatore: string };

export interface StatGiocatore {
  passaggi: number;
  persi: number;
  tiri: number;
  gol: number;
  tocchi: number;
  imprevisti: number;
}

export interface Statistiche {
  passaggiRiusciti: number;
  passaggiTentati: number;
  palloniPersi: number;
  tiri: number;
  marcatori: string[]; // id giocatori
  subiti: number; // in partita (oltre allo 0-3)
  stordite: number;
  tiriPortaFerma: number;
  schivateViste: SchivataId[];
  caffe: number;
  imprevisti: number;
  pareggio: boolean;
  perGiocatore: Record<string, StatGiocatore>;
  maxTiki: number;
}

export interface ConfigPartita {
  avversario: string;
  livello: number; // 0..4
  durata: number;
  quintetto: Giocatore[]; // [portiere, 4 di movimento]
  rng: Rng;
  coloreAvv: string;
  /** pantaloncini dell'avversaria (facoltativo) */
  pantaloncinAvv?: string;
  /** logo dell'avversaria per il tabellone (facoltativo) */
  logoAvv?: string;
}

const VEL_PASSAGGIO = 17;

export class Partita {
  cfg: ConfigPartita;
  rng: Rng;
  noi: Omino[] = [];
  loro: Omino[] = [];
  palla: Palla = { x: 10, y: 21, z: 0, owner: null, volo: null };
  porta = new Porta();
  punteggio = { cus: 0, avv: 3 };
  tabellone = { cus: 0, avv: 3 };
  tempo: number;
  tiki = 0;
  fase: 'gioco' | 'scena' | 'finita' = 'scena';
  scena: Scena | null = null;
  eventi: Evento[] = [];
  stat: Statistiche;
  tempoTotale = 0;
  // effetti
  pallaSgonfia = 0;
  buio = 0;
  avversariFermi = 0;
  portaEffetto = 0;
  cane: { x: number; y: number; t: number; vx: number; vy: number } | null = null;
  coriandoli: { x: number; y: number; vx: number; vy: number; c: string; r: number }[] = [];
  invasori: { x: number; y: number; vx: number; vy: number; c: string }[] = [];
  misterFumetto: { testo: string; t: number } | null = null;
  timeoutFatto = false;
  recuperoFatto = false;
  private pressione = 0;
  private sogliaPressione = 1.6;
  private grazia = 0;
  /** palla al centro: tutti fermi (e cronometro fermo) finché il CUS non passa o tira */
  attesaCalcio = false;
  private cooldownImprevisto = 2;
  private prossimoTic = 4;
  private deckImprevisti: Deck<Imprevisto>;
  private deckGag: Deck<GagContropiede>;
  private deckSchivate: Deck<SchivataId>;
  private subitiConsecutivi = 0;
  ultimoTiratore: Omino | null = null;

  constructor(cfg: ConfigPartita) {
    this.cfg = cfg;
    this.rng = cfg.rng;
    this.tempo = cfg.durata;
    this.deckImprevisti = new Deck(imprevisti, 10);
    this.deckGag = new Deck(gagContropiede, 8);
    this.deckSchivate = new Deck(SCHIVATE_PER_LIVELLO[clamp(cfg.livello, 0, 4)], 3);
    this.stat = {
      passaggiRiusciti: 0, passaggiTentati: 0, palloniPersi: 0, tiri: 0, marcatori: [], subiti: 0,
      stordite: 0, tiriPortaFerma: 0, schivateViste: [], caffe: 0, imprevisti: 0, pareggio: false,
      perGiocatore: {}, maxTiki: 0,
    };
    const mk = (team: Team, idx: number, portiere: boolean, g?: Giocatore): Omino => ({
      team, idx, x: 10, y: 20, tx: 10, ty: 20, portiere, g, fermo: 0, fuori: 0, vaga: 0, cono: 0,
      fumetto: null, passo: this.rng.range(0, 6), dir: 1, slot: idx, rumore: { x: 0, y: 0, t: 0 }, attende: 0,
    });
    cfg.quintetto.forEach((g, i) => {
      this.noi.push(mk('cus', i, i === 0, g));
      this.stat.perGiocatore[g.id] = { passaggi: 0, persi: 0, tiri: 0, gol: 0, tocchi: 0, imprevisti: 0 };
    });
    this.assegnaSlot();
    for (let i = 0; i < 5; i++) this.loro.push(mk('avv', i, i === 0));
    this.calcioDInizio('cus', true);
  }

  // ---------- utilità ----------
  private emit(e: Evento) {
    this.eventi.push(e);
  }
  private say(t: string, stile: 'normale' | 'imprevisto' | 'gol' | 'male' | 'mister' = 'normale') {
    this.emit({ tipo: 'cronaca', testo: t, stile });
  }
  private nomi(o?: Omino | null) {
    return {
      giocatore: o?.g?.display ?? '',
      portiere: this.noi[0].g?.display ?? 'il portiere',
      mister: mister.completo,
      avversario: this.cfg.avversario,
    };
  }
  get portatore(): Omino | null {
    return this.palla.owner;
  }
  attivi(team: Team) {
    return (team === 'cus' ? this.noi : this.loro).filter((o) => o.fuori <= 0);
  }
  get livello() {
    return this.cfg.livello;
  }
  get velAvv() {
    return (3.4 + 0.32 * this.livello) * (this.avversariFermi > 0 ? 0 : 1);
  }

  private assegnaSlot() {
    // slot: 0 portiere, 1 dietro (centrale), 2 sinistra, 3 destra, 4 avanti (pivot)
    const movimento = this.noi.slice(1);
    const pr = (r: string) => (r === 'centrale' ? 0 : r === 'pivot' ? 3 : r === 'universale' ? 1.5 : 1.6);
    movimento.sort((a, b) => pr(a.g!.ruolo) - pr(b.g!.ruolo));
    const slots = [1, 2, 3, 4];
    movimento.forEach((o, i) => (o.slot = slots[i]));
    this.noi[0].slot = 0;
  }

  /** calcio d'inizio come nel calcio a 5: palla al centro, ogni squadra nella sua metà, avversari a 3 m.
   *  Inizia il CUS; dopo un gol riparte la squadra che l'ha subito. */
  private calcioDInizio(chi: Team = 'cus', prima = false, muto = false) {
    const pos: [number, number][] = chi === 'cus'
      ? [[10, 38.6], [10, 25], [4, 23.5], [16, 23.5], [10, 20.5]]
      : [[10, 38.6], [10, 30], [5, 25], [15, 25], [10, 23.4]];
    for (const o of this.noi) {
      const [x, y] = pos[o.slot];
      if (o.fuori <= 0) {
        o.x = x; o.y = y;
      }
      o.tx = o.x; o.ty = o.y;
      o.attende = 0;
    }
    const posA: [number, number][] = chi === 'avv'
      ? [[10, 1], [10, 9], [5, 15], [15, 15], [10, 19.5]]
      : [[10, 1], [10, 9], [5, 15], [15, 15], [10, 16.6]];
    this.loro.forEach((o, i) => {
      o.x = posA[i][0]; o.y = posA[i][1]; o.tx = o.x; o.ty = o.y;
    });
    this.palla.volo = null;
    this.palla.z = 0;
    this.tiki = 0;
    this.pressione = 0;
    this.porta.stordita = 0;
    if (chi === 'cus') {
      const partenza = this.noi.find((o) => o.slot === 4 && o.fuori <= 0 && o.cono <= 0)
        ?? this.attivi('cus').find((o) => !o.portiere && o.cono <= 0) ?? this.noi[0];
      partenza.x = 10; partenza.y = 20.5;
      this.daiPalla(partenza);
      this.attesaCalcio = true;
      this.grazia = 1.5;
    } else {
      this.palla.owner = this.loro[4];
      this.palla.x = 10; this.palla.y = 20;
      this.attesaCalcio = false;
    }
    this.scena = { tipo: 'calcio_inizio', t: 0, dur: prima ? 1.8 : chi === 'avv' ? 1.1 : 0.6 };
    this.fase = 'scena';
    if (prima) this.say(cronaca.inizio, 'normale');
    if (!muto) this.say(fill(chi === 'cus' ? cronaca.calcioInizioCus : cronaca.calcioInizioAvv, this.nomi()));
    this.emit({ tipo: 'suono', id: 'fischio' });
  }

  private daiPalla(o: Omino) {
    this.palla.owner = o;
    this.palla.x = o.x;
    this.palla.y = o.y - 0.5;
    this.palla.z = 0;
    if (o.g) this.stat.perGiocatore[o.g.id].tocchi++;
  }

  // ---------- input ----------
  /** tocco su un punto del campo (coordinate in metri) */
  tocco(x: number, y: number): boolean {
    if (this.fase !== 'gioco' || !this.palla.owner || this.palla.volo) return false;
    const from = this.palla.owner;
    let best: Omino | null = null;
    let bd = 4.5;
    for (const o of this.noi) {
      if (o === from || o.fuori > 0) continue;
      const d = Math.hypot(o.x - x, o.y - y);
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
    if (!best) return false;
    this.attesaCalcio = false;
    this.passa(from, best);
    return true;
  }

  /** trascinamento (dx, dy in metri, già scalato). Tira verso la porta. */
  swipe(dx: number, dy: number): boolean {
    if (this.fase !== 'gioco' || !this.palla.owner || this.palla.volo) return false;
    const len = Math.hypot(dx, dy);
    if (len < 0.8) return false;
    const tir = this.palla.owner;
    if (dy > -0.25 * Math.abs(dx)) {
      this.say(fill(cronaca.tiroIndietro, this.nomi(tir)));
      return false;
    }
    this.attesaCalcio = false;
    this.tira(tir, dx / len, dy / len, len);
    return true;
  }

  // ---------- azioni ----------
  private passa(from: Omino, to: Omino) {
    this.ultimoPassatore = from;
    this.stat.passaggiTentati++;
    const sx = this.palla.x, sy = this.palla.y;
    // passaggio verso dove sarà il compagno (circa)
    const ex = to.x, ey = to.y - 0.4;
    const dist = Math.hypot(ex - sx, ey - sy);
    const vel = VEL_PASSAGGIO * (this.pallaSgonfia > 0 ? 0.5 : 1);
    const dur = Math.max(0.18, dist / vel);
    if (this.pallaSgonfia > 0) this.pallaSgonfia--;
    // intercetto: deciso solo dalla posizione degli avversari, la stessa che si vede in campo
    // (cerchio verde = linea libera, rosso = coperta)
    const linea = this.intercettore(sx, sy, ex, ey);
    let intercetto = linea?.o ?? null;
    let cane = false;
    let bestS = linea?.s ?? 2;
    if (this.cane && !intercetto) {
      const { s, d } = segDist(sx, sy, ex, ey, this.cane.x, this.cane.y);
      if (d < 1.3 && s > 0.1 && s < 0.95) {
        cane = true;
        bestS = s;
      }
    }
    let fx = ex, fy = ey, fdur = dur;
    if (intercetto || cane) {
      fx = sx + (ex - sx) * bestS;
      fy = sy + (ey - sy) * bestS;
      fdur = dur * bestS;
    }
    this.palla.owner = null;
    this.palla.volo = { tipo: 'passaggio', sx, sy, ex: fx, ey: fy, t: 0, dur: fdur, target: to, intercetto, cane };
    to.attende = dur + 0.1; // il compagno aspetta il pallone dove l'hai visto
    from.dir = ex > sx ? 1 : -1;
    this.emit({ tipo: 'suono', id: 'calcio' });
    if (to.g?.tic.id === 'dammela' && this.rng.chance(0.5)) this.fumetto(to, to.g.tic.fumetto);
  }

  /** l'avversario che taglia la linea di passaggio (il primo lungo la linea), se c'è */
  private intercettore(sx: number, sy: number, ex: number, ey: number): { o: Omino; s: number } | null {
    if (this.avversariFermi > 0) return null;
    const dist = Math.hypot(ex - sx, ey - sy);
    const raggio = 0.7 + 0.06 * this.livello + (this.pallaSgonfia > 0 ? 0.4 : 0);
    let best: { o: Omino; s: number } | null = null;
    for (const o of this.attivi('avv')) {
      const { s, d } = segDist(sx, sy, ex, ey, o.x, o.y);
      if (s * dist < 1.6 || s > 0.95) continue; // chi è attaccato al portatore non intercetta
      if (d < raggio && (!best || s < best.s)) best = { o, s };
    }
    return best;
  }

  /** per il disegno: la linea di passaggio dal portatore a questo compagno è coperta? */
  lineaCoperta(to: Omino): boolean {
    const p = this.palla.owner;
    if (!p || p.team !== 'cus') return false;
    return this.intercettore(this.palla.x, this.palla.y, to.x, to.y - 0.4) !== null;
  }

  /** per il disegno: quanto manca al pallone rubato (0..1) */
  get pressioneFrazione() {
    return clamp(this.pressione / this.sogliaPressione, 0, 1);
  }

  private tira(o: Omino, nx: number, ny: number, len: number) {
    this.stat.tiri++;
    if (o.g) this.stat.perGiocatore[o.g.id].tiri++;
    this.ultimoTiratore = o;
    const sx = this.palla.x, sy = this.palla.y;
    // aiutino di mira: se punti più o meno alla porta, ci si avvicina
    const gx = this.porta.s.x, gy = 0;
    const ax = gx - sx, ay = gy - sy;
    const al = Math.hypot(ax, ay);
    const ang = Math.acos(clamp((nx * ax + ny * ay) / al, -1, 1));
    if (ang < 0.3) {
      const k = 0.65;
      const jitter = this.rng.range(-0.9, 0.9);
      const tx = gx + jitter;
      const bx = tx - sx, by = gy - sy, bl = Math.hypot(bx, by);
      nx = nx * (1 - k) + (bx / bl) * k;
      ny = ny * (1 - k) + (by / bl) * k;
      const nl = Math.hypot(nx, ny);
      nx /= nl; ny /= nl;
    }
    const vel = clamp(13 + len * 1.3, 14, 27);
    // punto in cui attraversa la linea di porta (y = 0) o esce
    const tLinea = ny < 0 ? -sy / (ny * vel) : 99;
    const mira = sx + nx * vel * tLinea;
    const dur = Math.min(tLinea, 1.6);
    this.palla.owner = null;
    this.palla.volo = { tipo: 'tiro', sx, sy, ex: sx + nx * vel * dur, ey: sy + ny * vel * dur, t: 0, dur, target: null, intercetto: null, cane: false, vx: nx * vel, vy: ny * vel };
    this.tiki = this.porta.stordita > 0 ? this.tiki : 0;
    this.emit({ tipo: 'suono', id: 'calcio' });
    this.emit({ tipo: 'fx', id: 'tiro', forte: vel > 21 });
    if (o.g?.tic.id === 'esulta') this.fumetto(o, fumetti.esultaPresto);

    if (this.porta.stordita > 0) {
      this.stat.tiriPortaFerma++;
      this.emit({ tipo: 'achievement', id: 'porta_ferma' });
      return;
    }
    // la porta reagisce: più sei vicino, più è nervosa
    const dist = Math.hypot(ax, ay);
    const nerv = clamp(1 - dist / 22, 0, 1);
    const paralisi = clamp(0.13 - 0.018 * this.livello - nerv * 0.05, 0.03, 0.2);
    const id: SchivataId = this.rng.chance(paralisi) ? 'paralizzata' : this.deckSchivate.draw(this.rng);
    this.porta.schiva(id, mira, dist, this.rng);
    if (!this.stat.schivateViste.includes(id)) this.stat.schivateViste.push(id);
    if (id === 'caffe') this.stat.caffe++;
    this.say(this.rng.pick(testiSchivate[id]), id === 'paralizzata' ? 'gol' : 'normale');
    this.emit({ tipo: 'suono', id: 'boing' });
  }

  private fumetto(o: Omino, testo: string, t = 1.8) {
    o.fumetto = { testo, t };
  }

  // ---------- loop ----------
  update(dt: number) {
    dt = Math.min(dt, 0.05);
    this.tempoTotale += dt;
    for (const o of [...this.noi, ...this.loro]) {
      if (o.fumetto && (o.fumetto.t -= dt) <= 0) o.fumetto = null;
    }
    if (this.misterFumetto && (this.misterFumetto.t -= dt) <= 0) this.misterFumetto = null;
    this.aggiornaCoriandoli(dt);
    if (this.fase === 'finita') return;

    const prevD = Math.hypot((this.palla.owner?.x ?? this.palla.x) - this.porta.s.x, this.palla.owner?.y ?? this.palla.y);
    const eraStordita = this.porta.stordita > 0;
    this.porta.update(dt, prevD, this.palla.x, this.livello);
    if (eraStordita && this.porta.stordita <= 0) this.tiki = 0; // finito lo stordimento, il metro riparte da zero

    if (this.fase === 'scena' && this.scena) {
      this.aggiornaScena(dt);
      return;
    }
    // --- gioco ---
    if (this.attesaCalcio) {
      // palla al centro: fermi tutti, cronometro fermo, finché non si passa
      this.muoviPalla(dt);
      return;
    }
    this.tempo -= dt;
    this.timers(dt);
    this.muoviCus(dt);
    this.muoviAvv(dt);
    this.muoviCane(dt);
    this.muoviPalla(dt);
    this.tic(dt);
    if (this.tempo <= 0 && this.fase === 'gioco') this.fischioFinale();
  }

  private timers(dt: number) {
    this.buio = Math.max(0, this.buio - dt);
    this.avversariFermi = Math.max(0, this.avversariFermi - dt);
    this.grazia = Math.max(0, this.grazia - dt);
    this.cooldownImprevisto = Math.max(0, this.cooldownImprevisto - dt);
    if (this.portaEffetto > 0) {
      this.portaEffetto -= dt;
      if (this.portaEffetto <= 0) this.porta.larghezzaBase = 3;
    }
    for (const o of this.noi) {
      o.attende = Math.max(0, o.attende - dt);
      o.fermo = Math.max(0, o.fermo - dt);
      o.vaga = Math.max(0, o.vaga - dt);
      if (o.cono > 0) {
        o.cono -= dt;
        if (o.cono <= 0) this.say(fill(cronaca.conoEsce, this.nomi(o)), 'imprevisto');
      }
      if (o.fuori > 0) {
        o.fuori -= dt;
        if (o.fuori <= 0) {
          o.x = -0.5; o.y = 20;
          this.say(fill(cronaca.rientro, this.nomi(o)));
        }
      }
    }
  }

  private muoviVerso(o: Omino, tx: number, ty: number, v: number, dt: number) {
    const dx = tx - o.x, dy = ty - o.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.05) return 0;
    const s = Math.min(d, v * dt);
    o.x += (dx / d) * s;
    o.y += (dy / d) * s;
    if (Math.abs(dx) > 0.1) o.dir = dx > 0 ? 1 : -1;
    o.passo += s * 2.2;
    return s;
  }

  private muoviCus(dt: number) {
    const p = this.palla.owner;
    const ref = p ?? { x: this.palla.x, y: this.palla.y };
    for (const o of this.noi) {
      if (o.fuori > 0) {
        this.muoviVerso(o, -1.4, 16 + o.idx * 1.3, 4, dt);
        continue;
      }
      if (o.fermo > 0 || o.cono > 0 || o.attende > 0) continue;
      if (o.vaga > 0) {
        this.muoviVerso(o, o.x < 10 ? 0.3 : 19.7, o.y + 0.5, 2.2, dt);
        continue;
      }
      if (o === p) {
        // il portatore avanza piano verso la porta
        if (!o.portiere) this.muoviVerso(o, o.x + (10 - o.x) * 0.3, Math.max(5.5, o.y - 3), 1.5, dt);
        else this.muoviVerso(o, o.x, Math.max(34, o.y - 1), 0.8, dt);
        continue;
      }
      if (o.portiere) {
        this.muoviVerso(o, clamp(10 + (ref.x - 10) * 0.15, 8.6, 11.4), 38.6, 3, dt);
        continue;
      }
      // smarcamento automatico (male): slot relativo al pallone + rumore + a volte verso un avversario
      o.rumore.t -= dt;
      if (o.rumore.t <= 0) {
        o.rumore.t = this.rng.range(1.6, 3.2);
        if (this.rng.chance(0.12)) {
          const av = this.vicino(this.loro, o.x, o.y);
          o.rumore.x = av ? av.x - o.tx + this.rng.range(-0.6, 0.6) : 0;
          o.rumore.y = av ? av.y - o.ty + this.rng.range(-0.6, 0.6) : 0;
        } else {
          o.rumore.x = this.rng.range(-1.8, 1.8);
          o.rumore.y = this.rng.range(-1.8, 1.8);
        }
      }
      const by = ref.y;
      let sx = 10, sy = by;
      switch (o.slot) {
        case 1: sx = 10 + (ref.x - 10) * 0.3; sy = by + 6; break;
        case 2: sx = 3.5; sy = by - 2.5; break;
        case 3: sx = 16.5; sy = by - 2.5; break;
        case 4: sx = 10 + (ref.x - 10) * -0.4; sy = by - 8; break;
      }
      // si allontana un po' dall'avversario più vicino per offrire una linea libera
      const av = this.vicino(this.loro, o.x, o.y);
      let ax = 0, ay = 0;
      if (av) {
        const dx = o.x - av.x, dy = o.y - av.y, d = Math.hypot(dx, dy) || 1;
        if (d < 2.6) { ax = (dx / d) * (2.6 - d) * 1.2; ay = (dy / d) * (2.6 - d) * 1.2; }
      }
      o.tx = clamp(sx + o.rumore.x + ax, 1.2, 18.8);
      o.ty = clamp(sy + o.rumore.y + ay, 3.5, 37);
      this.muoviVerso(o, o.tx, o.ty, 3.3, dt);
    }
  }

  private muoviAvv(dt: number) {
    const p = this.palla.owner;
    const ref = p ?? { x: this.palla.x, y: this.palla.y };
    const v = this.velAvv;
    // portiere avversario: sulla linea, segue la palla
    const gk = this.loro[0];
    this.muoviVerso(gk, clamp(ref.x, this.porta.s.x - 1.2, this.porta.s.x + 1.2), 0.9, 3.5, dt);
    const outfield = this.loro.slice(1);
    // il più vicino pressa il portatore
    let presser: Omino | null = null;
    let bd = 1e9;
    for (const o of outfield) {
      const d = Math.hypot(o.x - ref.x, o.y - ref.y);
      if (d < bd) { bd = d; presser = o; }
    }
    const compagni = this.attivi('cus').filter((c) => c !== p && !c.portiere);
    const marcati = new Set<Omino>();
    for (const o of outfield) {
      if (o === presser) {
        this.muoviVerso(o, ref.x, ref.y - 0.35, v * 1.05, dt);
        continue;
      }
      // marca la linea di passaggio verso il compagno più vicino non ancora marcato
      let c: Omino | null = null;
      let cd = 1e9;
      for (const k of compagni) {
        if (marcati.has(k)) continue;
        const d = Math.hypot(k.x - o.x, k.y - o.y);
        if (d < cd) { cd = d; c = k; }
      }
      if (c) {
        marcati.add(c);
        // marcatura imperfetta: oscilla attorno alla linea, così le linee si aprono e si chiudono
        const f = 0.5 + 0.15 * Math.sin(this.tempoTotale * 0.9 + o.idx * 2);
        const lat = (2.1 - 0.12 * this.livello) * Math.sin(this.tempoTotale * 1.3 + o.idx * 1.7);
        const lx = c.x - ref.x, ly = c.y - ref.y, ll = Math.hypot(lx, ly) || 1;
        this.muoviVerso(o, ref.x + lx * f + (-ly / ll) * lat, ref.y + ly * f + (lx / ll) * lat, v * 0.65, dt);
      } else {
        this.muoviVerso(o, 10 + (o.idx - 2.5) * 3, Math.min(ref.y - 3, 20), v * 0.6, dt);
      }
    }
    // pressione sul portatore: troppo tempo con la palla = palla persa
    if (p && presser && this.grazia <= 0 && this.avversariFermi <= 0) {
      const d = Math.hypot(presser.x - p.x, presser.y - p.y);
      if (d < 1.1) this.pressione += dt;
      else this.pressione = Math.max(0, this.pressione - dt * 0.5);
      const soglia = (p.portiere ? 2.0 : 1.6) - 0.08 * this.livello + (p.cono > 0 ? -0.3 : 0);
      this.sogliaPressione = soglia;
      if (this.pressione > soglia) {
        this.pressione = 0;
        this.say(fill(this.rng.pick(cronaca.palloneRubato), this.nomi(p)), 'male');
        this.persa(p, presser);
      }
    }
  }

  private muoviCane(dt: number) {
    if (!this.cane) return;
    const c = this.cane;
    c.t -= dt;
    const tx = c.t > 0 ? this.palla.x : 22, ty = c.t > 0 ? this.palla.y : 20;
    const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy) || 1;
    const v = 5.5;
    c.vx += ((dx / d) * v - c.vx) * Math.min(1, dt * 3);
    c.vy += ((dy / d) * v - c.vy) * Math.min(1, dt * 3);
    c.x += c.vx * dt + Math.sin(this.tempoTotale * 9) * 0.02;
    c.y += c.vy * dt;
    if (c.t <= 0 && c.x > 21.5) this.cane = null;
  }

  private muoviPalla(dt: number) {
    const b = this.palla;
    if (b.owner && !b.volo) {
      const o = b.owner;
      b.x += (o.x + o.dir * 0.25 - b.x) * Math.min(1, dt * 14);
      b.y += (o.y - 0.55 - b.y) * Math.min(1, dt * 14);
      return;
    }
    const v = b.volo;
    if (!v) return;
    v.t += dt;
    const k = Math.min(1, v.t / v.dur);
    if (v.tipo === 'tiro') {
      b.x = v.sx + v.vx! * v.t;
      b.y = v.sy + v.vy! * v.t;
      const fuoriCampo = b.x < -0.3 || b.x > 20.3 || b.y > 40.5;
      if (b.y <= 0.05) {
        this.esitoTiro(b.x);
      } else if (fuoriCampo || v.t >= v.dur) {
        this.tiroFallito('fuori');
      }
      return;
    }
    b.x = v.sx + (v.ex - v.sx) * k;
    b.y = v.sy + (v.ey - v.sy) * k;
    b.z = Math.sin(k * Math.PI) * Math.min(0.6, v.dur * 0.6);
    if (k >= 1) {
      b.z = 0;
      b.volo = null;
      if (v.cane) {
        this.say(cronaca.caneIntercetta, 'imprevisto');
        this.emit({ tipo: 'suono', id: 'cane' });
        const t = v.target && v.target.fuori <= 0 ? v.target : this.attivi('cus')[0];
        this.daiPalla(t);
        this.grazia = 0.6;
        return;
      }
      if (v.intercetto) {
        this.say(fill(this.rng.pick(cronaca.passaggioIntercettato), this.nomi(this.ultimoPassatore ?? null)), 'male');
        this.persa(this.ultimoPassatore, v.intercetto);
        return;
      }
      const t = v.target!;
      if (t.fuori > 0) {
        this.say(cronaca.passaggioVuoto, 'male');
        this.persa(null, this.vicino(this.loro, b.x, b.y));
        return;
      }
      this.ricevuto(t);
    }
  }

  private ultimoPassatore: Omino | null = null;

  private ricevuto(t: Omino) {
    const da = this.ultimoPassatore;
    this.daiPalla(t);
    this.grazia = 0.8;
    this.pressione = 0;
    this.stat.passaggiRiusciti++;
    if (da?.g) this.stat.perGiocatore[da.g.id].passaggi++;
    if (t.cono > 0) this.emit({ tipo: 'achievement', id: 'cono' });
    // tiki-taka-metro
    if (this.porta.stordita <= 0) {
      this.tiki = Math.min(5, this.tiki + 1);
      this.stat.maxTiki = Math.max(this.stat.maxTiki, this.tiki);
      this.emit({ tipo: 'suono', id: 'tiki' });
      if (this.tiki >= 5) this.stordisci();
    }
    this.forseImprevisto(t);
  }

  private stordisci() {
    this.porta.stordisci(2);
    this.stat.stordite++;
    this.say(cronaca.stordita, 'gol');
    this.emit({ tipo: 'suono', id: 'stordita' });
    this.emit({ tipo: 'fx', id: 'tiki5' });
    this.emit({ tipo: 'achievement', id: 'tiki_completo' });
    this.tiki = 5;
  }

  private persa(chi: Omino | null, avv: Omino | null) {
    this.stat.palloniPersi++;
    if (chi?.g) this.stat.perGiocatore[chi.g.id].persi++;
    this.tiki = 0;
    this.palla.volo = null;
    const att = avv ?? this.loro[4];
    // metà delle volte ripartono subito in contropiede, metà fanno girare palla e si può provare a rubarla
    if (this.rng.chance(0.5)) {
      this.palla.owner = att;
      this.avviaPossessoAvv(2);
    } else {
      this.palla.owner = null;
      this.avviaContropiede(att, chi, false);
    }
  }

  private esitoTiro(bx: number) {
    const esito = this.porta.esito(bx);
    const tir = this.ultimoTiratore;
    if (esito === 'dentro') {
      const stordita = this.porta.stordita > 0;
      const gk = this.loro[0];
      const vicino = Math.abs(gk.x - bx) < 1.3;
      const v0 = this.palla.volo;
      const distTiro = v0 ? Math.hypot(v0.sx - bx, v0.sy) : 15;
      let pSave = (stordita ? 0.3 : 0.45) + 0.05 * this.livello + clamp((distTiro - 8) * 0.03, 0, 0.5);
      if (!vicino) pSave *= 0.5;
      if (this.rng.chance(pSave)) {
        gk.x = bx;
        this.say(this.rng.pick(cronaca.parataPortiere), 'male');
        this.tiroFallito('parata');
        return;
      }
      this.golCus(tir);
      return;
    }
    // "palo": etichetta solo grafica su un tiro già deciso (respinta o fuori di pochissimo)
    const s = this.porta.s;
    // solo se la porta è in piedi e al suo posto: se è in volo o girata non c'è un palo da prendere
    const inPiedi = s.alpha > 0.5 && s.lift < 0.35 && Math.abs(s.rot) < Math.PI / 2 && Math.abs(s.tilt) < 0.5 && Math.abs(s.y) < 0.6;
    const vicinoPalo = inPiedi && Math.min(Math.abs(bx - (s.x - s.w / 2)), Math.abs(bx - (s.x + s.w / 2))) < 0.9;
    if (esito === 'respinta' || (esito === 'fuori' && vicinoPalo)) this.emit({ tipo: 'fx', id: 'palo' });
    if (esito === 'respinta') this.say(cronaca.respintaPorta, 'male');
    else if (esito === 'nascosta') this.say(cronaca.portaNascosta, 'male');
    else this.say(fill(this.rng.pick(cronaca.tiroFuori), this.nomi(tir)), 'male');
    this.tiroFallito('fuori');
  }

  private tiroFallito(_: 'fuori' | 'parata') {
    const b = this.palla;
    b.volo = null;
    b.owner = null;
    b.x = clamp(b.x, 0.3, 19.7);
    b.y = clamp(b.y, 0.3, 39.7);
    this.tiki = 0;
    const contro = this.rng.chance(0.25 + 0.03 * this.livello);
    this.scena = { tipo: 'palla_ferma', t: 0, dur: 0.7, contropiede: contro };
    this.fase = 'scena';
  }

  private golCus(tir: Omino | null) {
    const g = tir?.g ?? this.noi[1].g!;
    this.punteggio.cus++;
    this.stat.marcatori.push(g.id);
    this.stat.perGiocatore[g.id].gol++;
    this.palla.volo = null;
    this.palla.owner = null;
    this.palla.y = -0.6;
    this.tiki = 0;
    const sbaglia = this.rng.chance(0.5);
    if (sbaglia) this.tabellone.avv++;
    else this.tabellone.cus++;
    this.emit({ tipo: 'tabellone' });
    this.say(fill(this.rng.pick(cronaca.gol), { marcatore: g.completo.toUpperCase() }), 'gol');
    if (sbaglia) this.say(cronaca.tabelloneSbaglia, 'male');
    this.emit({ tipo: 'suono', id: 'gol_noi' });
    this.emit({ tipo: 'fx', id: 'gol_noi' });
    this.emit({ tipo: 'achievement', id: 'primo_sorriso' });
    if (this.noi.some((o) => o.fuori > 0 || o.cono > 0)) this.emit({ tipo: 'achievement', id: 'in_quattro' });
    this.scena = { tipo: 'festa', t: 0, dur: 2.8, marcatore: g, sbaglia, corretto: false };
    this.fase = 'scena';
    this.lanciaCoriandoli();
  }

  private avviaContropiede(att: Omino, colpevole: Omino | null, recupero: boolean) {
    const gag = this.deckGag.draw(this.rng);
    const col = colpevole && !colpevole.portiere ? colpevole : this.rng.pick(this.noi.slice(1));
    const testo = fill(gag.testo, this.nomi(col));
    const miracolo = this.rng.chance(recupero ? 0.2 : 0.12);
    this.scena = { tipo: 'contropiede', t: 0, dur: 2.2, gag, testo, att, miracolo, sx: att.x, sy: att.y, recupero };
    this.fase = 'scena';
    this.palla.owner = att;
    this.palla.volo = null;
    this.say(testo, 'male');
  }

  private aggiornaScena(dt: number) {
    const sc = this.scena!;
    sc.t += dt;
    this.tempo -= dt; // il cronometro non si ferma mai: la partita dura 90 secondi veri
    switch (sc.tipo) {
      case 'calcio_inizio':
        this.tempo += dt; // palla al centro: il cronometro è fermo
        this.muoviPalla(dt);
        if (sc.t >= sc.dur) {
          if (this.palla.owner?.team === 'avv') this.avviaPossessoAvv();
          else this.riprendi();
        }
        break;
      case 'possesso_avv':
        this.animaPossessoAvv(sc, dt);
        break;
      case 'palla_ferma':
        if (sc.t >= sc.dur) {
          if (sc.contropiede) {
            this.avviaContropiede(this.loro[0], null, false);
          } else {
            const r = this.attivi('cus').filter((o) => !o.portiere && o.cono <= 0);
            const t = r.length ? r.reduce((a, b) => (a.y > b.y ? a : b)) : this.noi[0];
            this.daiPalla(t);
            this.grazia = 1;
            this.say(fill(this.rng.pick(cronaca.rimessaNostra), this.nomi(t)));
            this.riprendi();
          }
        }
        break;
      case 'contropiede':
        this.animaContropiede(sc, dt);
        if (sc.t >= sc.dur) this.fineContropiede(sc);
        break;
      case 'festa':
        this.animaFesta(dt);
        if (sc.sbaglia && !sc.corretto && sc.t > 1.4) {
          sc.corretto = true;
          this.tabellone.avv--;
          this.tabellone.cus++;
          this.emit({ tipo: 'tabellone' });
          this.say(cronaca.tabelloneCorregge);
        }
        if (sc.t >= sc.dur) {
          this.invasori = [];
          this.dopoGolCus();
        }
        break;
      case 'timeout':
        if (sc.t >= sc.dur) {
          this.calcioDInizio('cus');
          this.tiki = 2; // il mister regala due passaggi al tiki-taka-metro
        }
        break;
      case 'recupero':
        if (sc.t >= sc.dur) this.avviaContropiede(this.loro[4], null, true);
        break;
    }
  }

  // ---------- calcio d'inizio degli avversari ----------
  private avviaPossessoAvv(max = 3 + (this.livello >= 3 ? 1 : 0)) {
    const da = this.palla.owner?.team === 'avv' ? this.palla.owner : this.loro[4];
    this.palla.owner = da;
    this.scena = { tipo: 'possesso_avv', t: 0, passaggi: 0, max, tentato: false, da, a: null, k: 0, dur: 0, pausa: 0.35 };
    this.fase = 'scena';
  }

  /** in campo per il disegno e il bot: la palla degli avversari si può rubare adesso? */
  get pallaRubabile() {
    const sc = this.scena;
    return sc?.tipo === 'possesso_avv' && !sc.tentato;
  }

  /** tocco durante il possesso avversario: il nostro più vicino prova a rubare palla */
  rubaPalla(x: number, y: number): boolean {
    const sc = this.scena;
    if (this.fase !== 'scena' || sc?.tipo !== 'possesso_avv' || sc.tentato) return false;
    const b = this.palla;
    if (Math.hypot(x - b.x, y - b.y) > 3.2) return false;
    sc.tentato = true;
    const nostri = this.attivi('cus').filter((o) => !o.portiere && o.cono <= 0 && o.fermo <= 0);
    const chi = this.vicino(nostri, b.x, b.y);
    const d = chi ? Math.hypot(chi.x - b.x, chi.y - b.y) : 99;
    // a palla in volo basta arrivarci vicino; sul portatore bisogna essere addosso
    const serve = (sc.a ? 3.6 : 1.8) - 0.15 * this.livello;
    if (!chi || d > serve) {
      this.say(fill(this.rng.pick(cronaca.rubataFallita), this.nomi(chi)), 'male');
      return true;
    }
    this.say(fill(this.rng.pick(cronaca.rubata), this.nomi(chi)), 'gol');
    this.emit({ tipo: 'suono', id: 'tiki' });
    this.emit({ tipo: 'achievement', id: 'rubata' });
    b.z = 0;
    this.daiPalla(chi);
    this.grazia = 1;
    this.pressione = 0;
    this.riprendi();
    return true;
  }

  private animaPossessoAvv(sc: Extract<Scena, { tipo: 'possesso_avv' }>, dt: number) {
    const b = this.palla;
    if (this.tempo <= 0) {
      this.fischioFinale();
      return;
    }
    // loro avanzano verso la nostra porta (y = 40)
    const avanti = Math.min(30, 19 + sc.passaggi * 3.5);
    this.loro.forEach((o, i) => {
      if (o.portiere || o === sc.da || o === sc.a) return;
      const tx = [10, 10, 4.5, 15.5, 10][i];
      this.muoviVerso(o, tx, avanti + (i === 1 ? -4 : i === 4 ? 2 : 0), 3.2, dt);
    });
    this.muoviVerso(this.loro[0], 10, 0.9, 3, dt);
    // i nostri: il più vicino va sulla palla, gli altri sugli avversari
    const nostri = this.attivi('cus').filter((o) => !o.portiere && o.cono <= 0 && o.fermo <= 0);
    const pressa = this.vicino(nostri, b.x, b.y);
    const liberi = this.loro.filter((o) => !o.portiere && o !== sc.da);
    for (const o of nostri) {
      if (o === pressa) {
        this.muoviVerso(o, b.x, b.y + 0.6, 3.8, dt);
        continue;
      }
      const av = this.vicino(liberi, o.x, o.y);
      if (av) this.muoviVerso(o, av.x + (b.x - av.x) * 0.3, av.y + 1.4, 3.4, dt);
    }
    this.muoviVerso(this.noi[0], clamp(10 + (b.x - 10) * 0.15, 8.6, 11.4), 38.6, 3, dt);

    if (!sc.a) {
      // palla ferma tra i piedi di chi l'ha
      sc.pausa -= dt;
      b.x += (sc.da.x - b.x) * Math.min(1, dt * 14);
      b.y += (sc.da.y + 0.55 - b.y) * Math.min(1, dt * 14);
      if (sc.pausa > 0) return;
      if (sc.passaggi >= sc.max) {
        // hanno fatto girare palla abbastanza: attaccano
        this.avviaContropiede(sc.da, null, false);
        return;
      }
      const cand = this.loro.filter((o) => !o.portiere && o !== sc.da);
      sc.a = this.rng.pick(cand);
      sc.k = 0;
      sc.dur = clamp(Math.hypot(sc.a.x - sc.da.x, sc.a.y - sc.da.y) / 13, 0.5, 0.95);
      sc.tentato = false;
      b.owner = null;
      this.emit({ tipo: 'suono', id: 'calcio' });
      return;
    }
    sc.k += dt / sc.dur;
    const k = Math.min(1, sc.k);
    b.x = sc.da.x + (sc.a.x - sc.da.x) * k;
    b.y = sc.da.y + 0.55 + (sc.a.y - sc.da.y) * k;
    b.z = Math.sin(k * Math.PI) * 0.3;
    if (k >= 1) {
      b.z = 0;
      sc.da = sc.a;
      sc.a = null;
      sc.passaggi++;
      sc.pausa = 0.45;
      sc.tentato = false;
      b.owner = sc.da;
    }
  }

  private riprendi() {
    this.scena = null;
    this.fase = 'gioco';
    if (this.tempo <= 0) this.fischioFinale();
  }

  private animaContropiede(sc: Extract<Scena, { tipo: 'contropiede' }>, dt: number) {
    const k = Math.min(1, sc.t / sc.dur);
    const anim: AnimContropiede = sc.gag.anim;
    const att = sc.att;
    const gx = 10 + Math.sin(sc.t * 3) * 0.3, gy = 39.2;
    const b = this.palla;
    // i nostri: rientrano lenti (o restano lì a guardare)
    for (const o of this.noi) {
      if (o.fuori > 0 || o.cono > 0 || o.fermo > 0) continue;
      if (o.portiere) {
        const tx = anim === 'corsa' && sc.gag.testo.includes('uscita') ? 10 + (k > 0.4 ? 4 : 0) : 10;
        this.muoviVerso(o, tx, 38.6, 2.5, dt);
      } else if (anim === 'passeggiata') {
        o.fumetto = o.fumetto ?? (this.rng.chance(0.01) ? { testo: fumetti.guarda, t: 1 } : null);
      } else this.muoviVerso(o, o.x, Math.min(36, o.y + 2), 1.8, dt);
    }
    // gli altri avversari accompagnano
    for (const o of this.loro) {
      if (o === att || o.portiere) continue;
      this.muoviVerso(o, clamp(att.x + (o.idx - 2.5) * 3, 1, 19), Math.min(34, att.y - 2), 4, dt);
    }
    if (anim === 'pallonetto') {
      // palla a campanile verso la nostra porta
      const kk = clamp((k - 0.2) / 0.8, 0, 1);
      b.owner = kk > 0 ? null : att;
      if (kk > 0) {
        b.x = sc.sx + (gx - sc.sx) * kk;
        b.y = sc.sy + (gy - sc.sy) * kk;
        b.z = Math.sin(kk * Math.PI) * 5;
      }
    } else if (anim === 'tiki') {
      // passaggi tra loro, poi in porta
      const ord = [this.loro[4], this.loro[2], this.loro[3], this.loro[1]];
      const seg = Math.min(3, Math.floor(k * 4));
      const kk = k * 4 - seg;
      const a = seg === 0 ? { x: sc.sx, y: sc.sy } : ord[seg - 1];
      const c = seg < 3 ? ord[seg] : { x: gx, y: gy };
      b.owner = null;
      b.x = a.x + (c.x - a.x) * kk;
      b.y = a.y + (c.y - a.y) * kk;
      b.z = 0;
      for (let i = 0; i < 4; i++) this.muoviVerso(ord[i], 6 + (i % 2) * 8, 22 + i * 4, 5, dt);
    } else {
      const v = anim === 'passeggiata' ? 7.5 : 15;
      const ty = Math.min(gy - 1.5, sc.sy + v * sc.t);
      this.muoviVerso(att, gx + (anim === 'tunnel' ? Math.sin(sc.t * 10) * 2 : 0), ty, anim === 'passeggiata' ? 7 : 14, dt);
      if (k < 0.8) b.owner = att;
      else {
        b.owner = null;
        b.x += (gx - b.x) * Math.min(1, dt * 12);
        b.y += (gy + 0.3 - b.y) * Math.min(1, dt * 12);
      }
    }
    if (b.owner) {
      b.x = b.owner.x;
      b.y = b.owner.y + 0.55;
      b.z = 0;
    }
  }

  private fineContropiede(sc: Extract<Scena, { tipo: 'contropiede' }>) {
    if (sc.miracolo) {
      this.say(fill(this.rng.pick(parateMiracolo), this.nomi()), 'gol');
      this.emit({ tipo: 'suono', id: 'pubblico' });
      this.subitiConsecutivi = 0;
      this.palla.z = 0;
      if (this.tempo <= 0) {
        this.fischioFinale();
        return;
      }
      // para il nostro portiere: si riparte da lui, senza calcio d'inizio
      this.daiPalla(this.noi[0]);
      this.grazia = 1.2;
      this.riprendi();
      return;
    } else {
      this.punteggio.avv++;
      this.tabellone.avv++;
      this.stat.subiti++;
      this.subitiConsecutivi++;
      this.emit({ tipo: 'tabellone' });
      this.emit({ tipo: 'suono', id: 'gol_loro' });
      this.emit({ tipo: 'fx', id: 'gol_loro' });
    }
    this.palla.z = 0;
    if (this.tempo <= 0) {
      this.fischioFinale();
      return;
    }
    // time-out del mister: una volta a partita, dopo il terzo gol subito
    if (!this.timeoutFatto && this.stat.subiti >= 3) {
      this.timeoutFatto = true;
      const testo = fill(this.rng.pick(cronaca.timeout), this.nomi());
      this.misterFumetto = { testo: testo.replace(/^Time-out [^:]+: /, ''), t: 2.6 };
      this.say(testo, 'mister');
      this.scena = { tipo: 'timeout', t: 0, dur: 2.4, testo };
      this.fase = 'scena';
      this.emit({ tipo: 'suono', id: 'fischio' });
      return;
    }
    this.calcioDInizio('cus'); // gol subito: riparte il CUS
  }

  private dopoGolCus() {
    this.subitiConsecutivi = 0;
    if (this.punteggio.cus === this.punteggio.avv && !this.recuperoFatto) {
      // sul pareggio: recupero agli altri
      this.recuperoFatto = true;
      this.stat.pareggio = true;
      this.emit({ tipo: 'achievement', id: 'pareggio' });
      this.say(cronaca.recupero, 'mister');
      this.emit({ tipo: 'suono', id: 'fischio' });
      this.scena = { tipo: 'recupero', t: 0, dur: 2 };
      this.fase = 'scena';
      this.calcioDInizioPosizioni();
      return;
    }
    if (this.tempo <= 0) {
      this.fischioFinale();
      return;
    }
    this.calcioDInizio('avv'); // gol del CUS: riparte l'avversaria
  }

  private calcioDInizioPosizioni() {
    const s = this.scena;
    this.calcioDInizio('avv', false, true);
    this.scena = s;
    this.fase = 'scena';
  }

  private fischioFinale() {
    if (this.fase === 'finita') return;
    this.fase = 'finita';
    this.scena = null;
    this.tempo = 0;
    this.say(this.rng.pick(cronaca.fine));
    this.emit({ tipo: 'suono', id: 'fischio_lungo' });
    this.emit({ tipo: 'fine' });
  }

  // ---------- imprevisti ----------
  private forseImprevisto(ricevente: Omino) {
    if (this.cooldownImprevisto > 0) return;
    const p = Math.min(0.34, 0.035 + 0.011 * this.stat.passaggiRiusciti);
    if (!this.rng.chance(p)) return;
    this.cooldownImprevisto = 4.5;
    let imp = this.deckImprevisti.draw(this.rng);
    // porta grande e autogol sono rari: metà delle volte si pesca un altro imprevisto
    if ((imp.effetto === 'porta_grande' || imp.effetto === 'autogol') && !this.rng.chance(0.5)) imp = this.deckImprevisti.draw(this.rng);
    this.applicaImprevisto(imp, ricevente);
  }

  /** pubblico per i test */
  applicaImprevisto(imp: Imprevisto, ricevente: Omino) {
    const movimento = this.attivi('cus').filter((o) => !o.portiere && o.cono <= 0);
    const altri = movimento.filter((o) => o !== ricevente);
    let chi: Omino = ricevente;
    const giaFuori = this.noi.some((o) => o.fuori > 0 || o.cono > 0);
    if ((imp.effetto === 'esce' || imp.effetto === 'cono') && (giaFuori || altri.length === 0)) {
      imp = { effetto: 'fermo', testo: imprevisti.find((i) => i.effetto === 'fermo')!.testo };
    }
    if (['esce', 'cono', 'vaga', 'scambio'].includes(imp.effetto) || (imp.effetto === 'fermo' && this.rng.chance(0.5))) {
      chi = altri.length ? this.rng.pick(altri) : ricevente;
    }
    if (chi.portiere && imp.effetto !== 'al_portiere' && imp.effetto !== 'palla_persa') chi = altri[0] ?? chi;
    this.stat.imprevisti++;
    if (chi.g) this.stat.perGiocatore[chi.g.id].imprevisti++;
    this.say(fill(imp.testo, this.nomi(chi)), 'imprevisto');
    this.emit({ tipo: 'suono', id: 'imprevisto' });
    this.emit({ tipo: 'imprevisto', giocatore: this.nomi(chi).giocatore });
    switch (imp.effetto) {
      case 'esce':
        chi.fuori = 15;
        this.fumetto(chi, fumetti.esce);
        break;
      case 'fermo':
        chi.fermo = 3.5;
        this.fumetto(chi, chi.g?.tic.fumetto ?? fumetti.guarda, 3);
        break;
      case 'vaga':
        chi.vaga = 5;
        this.fumetto(chi, fumetti.vaga, 3);
        break;
      case 'palla_persa':
        this.persa(ricevente, this.vicino(this.loro, ricevente.x, ricevente.y));
        break;
      case 'palla_sgonfia':
        this.pallaSgonfia = 4;
        break;
      case 'cono':
        chi.cono = 14;
        break;
      case 'cane':
        this.cane = { x: 21.5, y: this.rng.range(8, 30), t: 9, vx: 0, vy: 0 };
        this.emit({ tipo: 'achievement', id: 'cane' });
        this.emit({ tipo: 'suono', id: 'cane' });
        break;
      case 'porta_piccola':
        this.porta.larghezzaBase = 1.7;
        this.portaEffetto = 9;
        break;
      case 'porta_grande':
        this.porta.larghezzaBase = 4.8;
        this.portaEffetto = 7;
        break;
      case 'metro_zero':
        this.tiki = 0;
        break;
      case 'metro_bonus':
        if (this.porta.stordita <= 0) {
          this.tiki = Math.min(5, this.tiki + 2);
          if (this.tiki >= 5) this.stordisci();
        }
        break;
      case 'buio':
        this.buio = 1.6;
        break;
      case 'cronometro':
        this.tempo = Math.max(1, this.tempo - 5);
        break;
      case 'avversari_fermi':
        this.avversariFermi = 2.5;
        break;
      case 'al_portiere':
        if (this.palla.owner && this.palla.owner !== this.noi[0]) this.passaSicuro(this.palla.owner, this.noi[0]);
        break;
      case 'scambio': {
        const altro = this.rng.pick(movimento.filter((o) => o !== chi)) ?? chi;
        [chi.x, altro.x] = [altro.x, chi.x];
        [chi.y, altro.y] = [altro.y, chi.y];
        break;
      }
      case 'autogol':
        // gol per loro, poi si riparte da centrocampo
        this.punteggio.avv++;
        this.tabellone.avv++;
        this.stat.subiti++;
        this.subitiConsecutivi++;
        this.emit({ tipo: 'tabellone' });
        this.emit({ tipo: 'suono', id: 'gol_loro' });
        this.emit({ tipo: 'fx', id: 'gol_loro' });
        this.fumetto(chi, fumetti.autogol, 2.5);
        if (this.tempo > 0) this.calcioDInizio('cus');
        else this.fischioFinale();
        break;
    }
  }

  private passaSicuro(from: Omino, to: Omino) {
    const sx = this.palla.x, sy = this.palla.y;
    const dur = Math.max(0.3, Math.hypot(to.x - sx, to.y - sy) / VEL_PASSAGGIO);
    this.ultimoPassatore = from;
    this.palla.owner = null;
    this.palla.volo = { tipo: 'passaggio', sx, sy, ex: to.x, ey: to.y - 0.4, t: 0, dur, target: to, intercetto: null, cane: false };
  }

  private tic(dt: number) {
    this.prossimoTic -= dt;
    if (this.prossimoTic > 0) return;
    this.prossimoTic = this.rng.range(3.5, 7);
    const c = this.attivi('cus').filter((o) => o !== this.palla.owner && o.cono <= 0 && !o.fumetto);
    if (!c.length) return;
    const o = this.rng.pick(c);
    if (!o.g) return;
    this.fumetto(o, o.g.tic.fumetto, 2);
    if (this.rng.chance(0.3)) this.say(fill(o.g.tic.cronaca, this.nomi(o)));
  }

  // ---------- festa ----------
  private lanciaCoriandoli() {
    const cols = ['#b91c1c', '#ffffff', '#ef4444', '#e7bd45', '#09090b'];
    for (let i = 0; i < 160; i++) {
      this.coriandoli.push({
        x: this.rng.range(0, 20), y: this.rng.range(-6, 0), vx: this.rng.range(-1.5, 1.5), vy: this.rng.range(3, 9),
        c: this.rng.pick(cols), r: this.rng.range(0, 6.28),
      });
    }
    this.invasori = [];
    for (let i = 0; i < 9; i++) {
      const left = i % 2 === 0;
      this.invasori.push({ x: left ? -1.5 : 21.5, y: this.rng.range(6, 34), vx: left ? this.rng.range(3, 6) : -this.rng.range(3, 6), vy: this.rng.range(-1, 1), c: this.rng.pick(['#334155', '#78350f', '#1e3a8a', '#b91c1c', '#4b5563']) });
    }
  }

  private aggiornaCoriandoli(dt: number) {
    for (const c of this.coriandoli) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.r += dt * 6;
    }
    this.coriandoli = this.coriandoli.filter((c) => c.y < 42);
  }

  private animaFesta(dt: number) {
    for (const p of this.invasori) {
      p.x += p.vx * dt;
      p.y += p.vy * dt + Math.sin(this.tempoTotale * 12 + p.x) * 0.03;
      if (p.x > 8 && p.x < 12) p.vx *= 0.97;
    }
    // i nostri corrono a festeggiare
    const m = this.noi.find((o) => o.g?.id === this.stat.marcatori[this.stat.marcatori.length - 1]);
    for (const o of this.noi) {
      if (o.fuori > 0) continue;
      const tx = m ? m.x + (o.idx - 2) * 0.7 : 10;
      const ty = m ? m.y + 0.6 : 10;
      if (o === m) this.muoviVerso(o, clamp(o.x + Math.sin(this.tempoTotale * 4) * 2, 2, 18), Math.max(3, o.y - 1), 4, dt);
      else this.muoviVerso(o, tx, ty, 6, dt);
    }
  }

  private vicino(arr: Omino[], x: number, y: number): Omino | null {
    let best: Omino | null = null;
    let bd = 1e9;
    for (const o of arr) {
      const d = Math.hypot(o.x - x, o.y - y);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
}

function segDist(ax: number, ay: number, bx: number, by: number, px: number, py: number) {
  const vx = bx - ax, vy = by - ay;
  const l2 = vx * vx + vy * vy || 1;
  const s = clamp(((px - ax) * vx + (py - ay) * vy) / l2, 0, 1);
  return { s, d: Math.hypot(ax + vx * s - px, ay + vy * s - py) };
}
