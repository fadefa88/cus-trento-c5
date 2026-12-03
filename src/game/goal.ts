// La porta avversaria ha vita propria.
// Coordinate in metri: la linea di porta avversaria è a y = 0, il campo va da x = 0 a x = 20.

import type { Rng } from './rng';

export type Faccia =
  | 'calma' | 'nervosa' | 'panico' | 'furba' | 'stordita' | 'caffe'
  | 'fiera' | 'sorpresa' | 'beffarda' | 'svenuta' | 'spalle' | 'sollievo';

export type SchivataId =
  | 'lato' | 'salto' | 'piccola' | 'spalle' | 'caffe' | 'indietro'
  | 'sipario' | 'tuffo' | 'teletrasporto' | 'svenuta' | 'nascosta' | 'paralizzata';

/** schivate disponibili per difficoltà (0 = prima partita) */
export const SCHIVATE_PER_LIVELLO: SchivataId[][] = [
  ['lato', 'salto', 'piccola', 'spalle', 'caffe'],
  ['lato', 'salto', 'piccola', 'spalle', 'caffe', 'indietro', 'sipario'],
  ['lato', 'salto', 'piccola', 'spalle', 'caffe', 'indietro', 'sipario', 'tuffo', 'teletrasporto'],
  ['lato', 'salto', 'piccola', 'spalle', 'caffe', 'indietro', 'sipario', 'tuffo', 'teletrasporto', 'svenuta', 'nascosta'],
  ['lato', 'salto', 'piccola', 'spalle', 'caffe', 'indietro', 'sipario', 'tuffo', 'teletrasporto', 'svenuta', 'nascosta'],
];

export const LARGHEZZA_PORTA = 3;
const CENTRO = 10;

export interface StatoPorta {
  x: number; // centro
  y: number; // spostamento oltre la linea (negativo = fuori dal campo)
  w: number; // larghezza
  rot: number; // 0 = di fronte, PI = di spalle
  lift: number; // 0..1 salto
  alpha: number; // visibilità
  gap: number; // apertura a sipario
  tilt: number; // tuffo/svenimento (radianti)
  faccia: Faccia;
  tazzina: boolean;
  stelle: boolean; // stordita
}

export class Porta {
  s: StatoPorta = this.riposo();
  schivata: SchivataId | null = null;
  private t = 0;
  private durata = 0;
  private reazione = 0.2;
  private verso: StatoPorta = this.riposo();
  stordita = 0; // secondi rimanenti
  larghezzaBase = LARGHEZZA_PORTA;
  private nervosismo = 0;
  private wobble = 0;

  riposo(): StatoPorta {
    return { x: CENTRO, y: 0, w: this.larghezzaBase ?? LARGHEZZA_PORTA, rot: 0, lift: 0, alpha: 1, gap: 0, tilt: 0, faccia: 'calma', tazzina: false, stelle: false };
  }

  /** chiamata a ogni frame: d = distanza del portatore di palla dalla porta */
  update(dt: number, distanzaPalla: number, palX: number, livello: number) {
    this.wobble += dt;
    if (this.stordita > 0) {
      this.stordita = Math.max(0, this.stordita - dt);
      this.s.faccia = 'stordita';
      this.s.stelle = true;
      if (this.stordita === 0) this.s.stelle = false;
      return;
    }
    this.s.stelle = false;
    if (this.schivata) {
      this.t += dt;
      const k = this.t < this.reazione ? 0 : Math.min(1, (this.t - this.reazione) / (this.durata * 0.35));
      const back = this.t > this.durata ? Math.min(1, (this.t - this.durata) / 0.6) : 0;
      const e = ease(k) * (1 - ease(back));
      lerpStato(this.s, this.riposoCon(), this.verso, e);
      if (this.schivata === 'teletrasporto') {
        // sparisce e ricompare altrove
        this.s.alpha = Math.abs(1 - 2 * e);
        this.s.x = e < 0.5 ? CENTRO : this.verso.x;
      }
      this.s.tazzina = this.verso.tazzina && e > 0.5;
      this.s.faccia = back > 0.3 ? 'beffarda' : e > 0.2 ? this.verso.faccia : 'sorpresa';
      if (this.t > this.durata + 0.6) {
        this.schivata = null;
        this.s = this.riposoCon();
      }
      return;
    }
    // a riposo: più la palla è vicina, più la porta è nervosa (e dal livello 2 si sposta da sola)
    this.nervosismo = clamp(1 - distanzaPalla / 22, 0, 1);
    const tremito = this.nervosismo > 0.45 ? Math.sin(this.wobble * 38) * 0.06 * this.nervosismo : 0;
    const deriva = livello >= 2 ? clamp((CENTRO - palX) * 0.08 * this.nervosismo, -1.2, 1.2) : 0;
    this.s.x = CENTRO + tremito + deriva;
    this.s.w = this.larghezzaBase;
    this.s.faccia = this.nervosismo > 0.65 ? 'panico' : this.nervosismo > 0.35 ? 'nervosa' : 'calma';
  }

  private riposoCon(): StatoPorta {
    const r = this.riposo();
    r.w = this.larghezzaBase;
    return r;
  }

  stordisci(sec: number) {
    this.stordita = sec;
    this.schivata = null;
    this.s = this.riposoCon();
    this.s.faccia = 'stordita';
    this.s.stelle = true;
  }

  /**
   * Il tiro è partito: la porta decide come scappare.
   * mira = x prevista sulla linea di porta, dist = distanza del tiro.
   */
  schiva(id: SchivataId, mira: number, dist: number, rng: Rng) {
    this.schivata = id;
    this.t = 0;
    const nerv = clamp(1 - dist / 22, 0.1, 1);
    this.reazione = 0.03 + (1 - nerv) * 0.1;
    this.durata = id === 'caffe' ? 3.2 : id === 'indietro' ? 2.2 : 1.5;
    const v = this.riposoCon();
    const lato = mira >= CENTRO ? -1 : 1;
    switch (id) {
      case 'lato':
        v.x = clamp(mira + lato * rng.range(3.6, 5), 2, 18);
        v.faccia = 'furba';
        break;
      case 'salto':
        v.lift = 1;
        v.faccia = 'sorpresa';
        break;
      case 'piccola':
        v.w = 0.55;
        v.x = mira + lato * 1.2;
        v.faccia = 'panico';
        break;
      case 'spalle':
        v.rot = Math.PI;
        v.faccia = 'spalle';
        break;
      case 'caffe':
        v.x = lato < 0 ? -1.6 : 21.6;
        v.y = 3;
        v.tazzina = true;
        v.faccia = 'caffe';
        break;
      case 'indietro':
        v.y = -4.5;
        v.faccia = 'beffarda';
        break;
      case 'sipario':
        v.gap = 2.6;
        v.faccia = 'sorpresa';
        break;
      case 'tuffo':
        v.tilt = lato * 1.2;
        v.x = mira;
        v.faccia = 'fiera';
        break;
      case 'teletrasporto':
        v.x = mira < CENTRO ? rng.range(15, 18) : rng.range(2, 5);
        v.faccia = 'beffarda';
        break;
      case 'svenuta':
        v.tilt = Math.PI / 2;
        v.y = -1.2;
        v.faccia = 'svenuta';
        break;
      case 'nascosta':
        v.w = 1.0;
        v.faccia = 'panico';
        break;
      case 'paralizzata':
        v.faccia = 'panico';
        break;
    }
    this.verso = v;
    if (id === 'teletrasporto') {
      // il teletrasporto è istantaneo, con dissolvenza
      this.reazione = 0.02;
    }
  }

  /**
   * La palla attraversa la linea di porta in x = bx (raggio r).
   * Restituisce 'dentro' | 'fuori' | 'respinta' (la porta para da sola) | 'nascosta' (para il portiere).
   */
  esito(bx: number, r = 0.11): 'dentro' | 'fuori' | 'respinta' | 'nascosta' {
    const s = this.s;
    if (this.schivata === 'tuffo' && s.tilt !== 0) return 'respinta';
    if (this.schivata === 'nascosta') return 'nascosta';
    if (s.alpha < 0.5 || s.lift > 0.35 || Math.abs(s.rot) > Math.PI / 2 || Math.abs(s.y) > 0.6 || Math.abs(s.tilt) > 0.5) return 'fuori';
    if (s.gap > 0.4) {
      const half = s.w / 4;
      const l = s.x - s.gap / 2 - half;
      const rr = s.x + s.gap / 2 + half;
      return Math.abs(bx - l) < half - r || Math.abs(bx - rr) < half - r ? 'dentro' : 'fuori';
    }
    return Math.abs(bx - s.x) < s.w / 2 - r ? 'dentro' : 'fuori';
  }
}

function lerpStato(out: StatoPorta, a: StatoPorta, b: StatoPorta, k: number) {
  out.x = a.x + (b.x - a.x) * k;
  out.y = a.y + (b.y - a.y) * k;
  out.w = a.w + (b.w - a.w) * k;
  out.rot = a.rot + (b.rot - a.rot) * k;
  out.lift = a.lift + (b.lift - a.lift) * k;
  out.gap = a.gap + (b.gap - a.gap) * k;
  out.tilt = a.tilt + (b.tilt - a.tilt) * k;
  out.alpha = 1;
}

const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
