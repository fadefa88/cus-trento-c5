// Disegno del campo su Canvas 2D. Legge lo stato della Partita, non lo modifica.
import type { Partita, Omino, Evento } from './match';
import { motion, easeOutBack, clamp01 } from '../anim/motion';
import type { Faccia } from './goal';
import { divisa, mister } from '../data/roster';

export const VIEW = { x0: -2.8, y0: -3.6, w: 25.6, h: 46.2 };

const C = {
  esterno: '#1c1c1f',
  parquet: '#c98f57',
  parquet2: '#bf8650',
  linee: 'rgba(255,255,255,0.92)',
  area: 'rgba(185,28,28,0.16)',
  rosso: divisa.maglia,
  bianco: divisa.pantaloncini,
  portiere: divisa.portiere.maglia,
  pelle: '#d4a276',
  ink: '#09090b',
  oro: '#e7bd45',
};

export interface Vista {
  scale: number;
  ox: number;
  oy: number;
  cssW: number;
  cssH: number;
}

export interface Trascinamento {
  sx: number; sy: number; x: number; y: number;
}

interface Particella {
  tipo: 'scintilla' | 'sudore' | 'polvere' | 'zeta';
  x: number; y: number; vx: number; vy: number;
  vita: number; max: number; c: string; r: number;
}

type Esultanza = 'salti' | 'aeroplano' | 'giravolta' | 'scivolata' | 'cuore';
const ESULTANZE: Esultanza[] = ['salti', 'aeroplano', 'giravolta', 'scivolata', 'cuore'];

interface Posa {
  braccia: 'corsa' | 'su' | 'ali' | 'testa' | 'cuore';
  rot: number; dy: number; sx: number; sy: number; testaGiu: number;
}

/** hash stabile di una stringa: per scegliere cose "a caso" senza toccare il random della partita */
const hash = (str: string) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
};
const MAX_PARTICELLE = 80;

// la folla che compare solo quando segna il CUS: posizioni fisse a bordo campo
const FOLLA = Array.from({ length: 22 }, (_, i) => {
  const h = hash('folla' + i);
  const lato = i % 3 === 0 ? 'sopra' : 'destra';
  return {
    x: lato === 'destra' ? 21 + (h % 3) * 0.75 : 1 + ((h >> 3) % 18),
    y: lato === 'destra' ? 3 + ((h >> 5) % 33) : -2.2 - ((h >> 9) % 2) * 0.8,
    c: ['#b91c1c', '#e7bd45', '#1e3a8a', '#f6f2ec', '#334155', '#7f1d1d'][h % 6],
    fase: (h % 100) / 16,
    ritardo: ((h >> 11) % 10) / 40,
  };
});

/** oltre questa distanza (px) un trascinamento è un tiro; sotto è un tocco */
export const SOGLIA_TIRO_PX = 30;

export class Renderer {
  ctx: CanvasRenderingContext2D;
  vista: Vista = { scale: 1, ox: 0, oy: 0, cssW: 0, cssH: 0 };
  logo: HTMLImageElement | null = null;
  private t = 0;
  // effetti solo grafici (non toccano la partita)
  private fx = { shake: 0, shakeAmp: 0, flash: 0, ralenti: 0, delusione: 0, folla: 0, sfotto: 0, tiroForte: false, palo: 0 };
  private particelle: Particella[] = [];
  private scia: { x: number; y: number }[] = [];
  private passi = new WeakMap<Omino, number>();
  private festaT = 0;
  private scintillePalo = false;

  /** reazioni grafiche agli eventi della partita */
  evento(e: Evento) {
    const rid = motion.ridotte;
    if (e.tipo !== 'fx') return;
    switch (e.id) {
      case 'tiro':
        this.fx.tiroForte = e.forte;
        if (!rid) this.fx.flash = 0.16;
        break;
      case 'palo':
        this.fx.palo = 1.1;
        this.scintillePalo = true;
        if (!rid) {
          this.fx.ralenti = 0.5;
          this.scuoti(0.18);
        }
        break;
      case 'gol_noi':
        this.fx.folla = 2.8;
        this.festaT = 0;
        if (!rid) this.scuoti(0.4);
        break;
      case 'gol_loro':
        this.fx.delusione = 2.6;
        this.fx.sfotto = 2.4;
        if (!rid) this.scuoti(0.22);
        break;
      case 'tiki5':
        break;
    }
  }

  /** fattore di velocità per la partita: < 1 durante il ralenti sui pali */
  get scalaTempo() {
    return this.fx.ralenti > 0 ? 0.3 : 1;
  }

  private scuoti(amp: number) {
    this.fx.shake = 0.45;
    this.fx.shakeAmp = amp;
  }

  private emetti(tipo: Particella['tipo'], x: number, y: number, n: number, c = '#fff') {
    const cap = motion.ridotte ? 12 : MAX_PARTICELLE;
    for (let i = 0; i < n && this.particelle.length < cap; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = tipo === 'scintilla' ? 3 + Math.random() * 4 : tipo === 'polvere' ? 0.6 + Math.random() * 0.8 : 0.4;
      const max = tipo === 'zeta' ? 1.6 : tipo === 'sudore' ? 0.7 : 0.45;
      this.particelle.push({
        tipo, x, y, c, max, vita: max,
        vx: tipo === 'sudore' ? (Math.random() - 0.5) * 1.2 : tipo === 'zeta' ? 0.35 : Math.cos(a) * v,
        vy: tipo === 'sudore' ? -1.5 : tipo === 'zeta' ? -0.9 : Math.sin(a) * v,
        r: tipo === 'scintilla' ? 0.12 : tipo === 'polvere' ? 0.14 : 0.09,
      });
    }
  }

  private aggiornaFx(dt: number) {
    const f = this.fx;
    for (const k of ['shake', 'flash', 'ralenti', 'delusione', 'folla', 'sfotto', 'palo'] as const) f[k] = Math.max(0, f[k] - dt);
    for (let i = this.particelle.length - 1; i >= 0; i--) {
      const p = this.particelle[i];
      p.vita -= dt;
      if (p.vita <= 0) {
        this.particelle.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.tipo === 'sudore') p.vy += 6 * dt;
      if (p.tipo === 'scintilla' || p.tipo === 'polvere') {
        p.vx *= 1 - 4 * dt;
        p.vy *= 1 - 4 * dt;
      }
    }
  }

  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  resize(cssW: number, cssH: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.canvas.style.width = cssW + 'px';
    this.canvas.style.height = cssH + 'px';
    const scale = Math.min(cssW / VIEW.w, cssH / VIEW.h);
    this.vista = {
      scale,
      ox: (cssW - VIEW.w * scale) / 2 - VIEW.x0 * scale,
      oy: (cssH - VIEW.h * scale) / 2 - VIEW.y0 * scale,
      cssW, cssH,
    };
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** da pixel CSS (relativi al canvas) a metri */
  toWorld(px: number, py: number) {
    const v = this.vista;
    return { x: (px - v.ox) / v.scale, y: (py - v.oy) / v.scale };
  }

  /** dt: tempo di gioco (rallentato nel ralenti); dtReale: tempo vero, per far finire gli effetti */
  draw(m: Partita, dt: number, drag: Trascinamento | null, dtReale = dt) {
    this.t += dt;
    this.aggiornaFx(dtReale);
    if (m.scena?.tipo === 'festa') this.festaT += dt;
    const ctx = this.ctx;
    const v = this.vista;
    ctx.save();
    ctx.fillStyle = C.esterno;
    ctx.fillRect(0, 0, v.cssW, v.cssH);
    // screen shake leggero, dentro il canvas (l'input usa le coordinate del canvas, che non si muove)
    if (this.fx.shake > 0 && !motion.ridotte) {
      const k = this.fx.shake / 0.45;
      const a = this.fx.shakeAmp * k * v.scale;
      ctx.translate(Math.sin(this.t * 71) * a, Math.cos(this.t * 57) * a);
    }
    ctx.translate(v.ox, v.oy);
    ctx.scale(v.scale, v.scale);

    this.campo();
    this.bordoCampo(m);
    this.portaNostra();

    // indicatori di passaggio: verde = linea libera (il passaggio arriva), rosso = coperta (lo intercettano)
    const p = m.palla.owner;
    if (m.fase === 'gioco' && p && p.team === 'cus' && !m.palla.volo) {
      for (const o of m.noi) {
        if (o === p || o.fuori > 0) continue;
        const coperta = m.lineaCoperta(o);
        const pulse = coperta ? 0.95 : 1.0 + 0.12 * Math.sin(this.t * 6 + o.idx);
        ctx.fillStyle = coperta ? 'rgba(220,38,38,0.22)' : 'rgba(74,222,128,0.25)';
        ctx.strokeStyle = coperta ? 'rgba(220,38,38,0.95)' : 'rgba(134,239,172,0.95)';
        ctx.lineWidth = coperta ? 0.12 : 0.14;
        if (coperta) ctx.setLineDash([0.3, 0.22]);
        ctx.beginPath();
        ctx.ellipse(o.x, o.y + 0.05, pulse, pulse * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // chi ha la palla: anello giallo, e l'arco del pressing che si riempie
      ctx.fillStyle = 'rgba(250,204,21,0.28)';
      ctx.strokeStyle = 'rgba(250,204,21,0.95)';
      ctx.lineWidth = 0.15;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 0.1, 1.1, 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const fr = m.pressioneFrazione;
      if (fr > 0.02) {
        ctx.strokeStyle = fr > 0.7 ? '#ef4444' : '#fb923c';
        ctx.lineWidth = 0.22;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 0.1, 1.4, 0.8, 0, -Math.PI / 2, -Math.PI / 2 + fr * Math.PI * 2);
        ctx.stroke();
      }
    }

    const tutti = [...m.noi, ...m.loro].sort((a, b) => a.y - b.y);
    for (const o of tutti) this.omino(m, o);
    this.portaLoro(m); // la porta sopra al portiere: deve vedersi la faccia
    if (m.cane) this.cane(m.cane.x, m.cane.y, m.cane.vx);
    this.palla(m);
    // calcio d'inizio avversario: la palla si può rubare, cerchio tratteggiato attorno
    if (m.pallaRubabile) {
      const r = 1.25 + 0.15 * Math.sin(this.t * 8);
      ctx.strokeStyle = 'rgba(250,204,21,0.9)';
      ctx.lineWidth = 0.12;
      ctx.setLineDash([0.35, 0.25]);
      ctx.beginPath();
      ctx.arc(m.palla.x, m.palla.y - m.palla.z, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const inv of m.invasori) this.tifoso(inv.x, inv.y, inv.c, true);

    // fumetti sopra a tutto
    for (const o of tutti) if (o.fumetto && o.fuori <= 0) this.fumetto(o.x, o.y - 1.9, o.fumetto.testo);

    // freccia di tiro
    if (drag && p) {
      const a = this.toWorld(drag.sx, drag.sy);
      const b = this.toWorld(drag.x, drag.y);
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len > 0.6 && Math.hypot(drag.x - drag.sx, drag.y - drag.sy) >= SOGLIA_TIRO_PX) {
        const ok = dy < -0.25 * Math.abs(dx);
        const L = Math.min(9, len * 1.4);
        const ex = p.x + (dx / len) * L, ey = p.y + (dy / len) * L;
        ctx.strokeStyle = ok ? 'rgba(231,189,69,0.95)' : 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 0.22;
        ctx.setLineDash([0.5, 0.35]);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 0.5);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);
        const ang = Math.atan2(ey - p.y, ex - p.x);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.moveTo(ex + Math.cos(ang) * 0.6, ey + Math.sin(ang) * 0.6);
        ctx.lineTo(ex + Math.cos(ang + 2.5) * 0.6, ey + Math.sin(ang + 2.5) * 0.6);
        ctx.lineTo(ex + Math.cos(ang - 2.5) * 0.6, ey + Math.sin(ang - 2.5) * 0.6);
        ctx.fill();
      }
    }

    this.disegnaParticelle();
    if (!motion.ridotte) for (const c of m.coriandoli) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.r);
      ctx.fillStyle = c.c;
      ctx.fillRect(-0.12, -0.06, 0.24, 0.12);
      ctx.restore();
    }
    ctx.restore();

    if (m.buio > 0) {
      ctx.fillStyle = `rgba(0,0,0,${Math.min(0.94, m.buio * 1.4)})`;
      ctx.fillRect(0, 0, v.cssW, v.cssH);
    }
    // flash bianco sul tiro
    if (this.fx.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${(this.fx.flash / 0.16) * 0.35})`;
      ctx.fillRect(0, 0, v.cssW, v.cssH);
    }
    // ralenti e scritta PALO!
    if (this.fx.ralenti > 0) {
      const g = ctx.createRadialGradient(v.cssW / 2, v.cssH / 2, v.cssW * 0.3, v.cssW / 2, v.cssH / 2, v.cssW * 0.9);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, v.cssW, v.cssH);
    }
    if (this.fx.palo > 0) {
      const k = 1 - this.fx.palo / 1.1;
      const sc = motion.ridotte ? 1 : easeOutBack(Math.min(1, k * 4));
      ctx.save();
      ctx.translate(v.cssW / 2, v.oy + 6 * v.scale);
      ctx.scale(sc, sc);
      ctx.rotate(-0.08);
      ctx.globalAlpha = Math.min(1, this.fx.palo * 3);
      ctx.font = `600 ${Math.round(v.cssW * 0.14)}px "Barlow Condensed", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = C.ink;
      ctx.strokeText('PALO!', 0, 0);
      ctx.fillStyle = C.oro;
      ctx.fillText('PALO!', 0, 0);
      ctx.restore();
    }
  }

  private disegnaParticelle() {
    const ctx = this.ctx;
    for (const p of this.particelle) {
      const a = p.vita / p.max;
      ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.fillStyle = p.c;
      ctx.strokeStyle = p.c;
      if (p.tipo === 'scintilla') {
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06);
        ctx.stroke();
      } else if (p.tipo === 'sudore') {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.r * 1.8);
        ctx.quadraticCurveTo(p.x + p.r * 1.3, p.y, p.x, p.y + p.r);
        ctx.quadraticCurveTo(p.x - p.r * 1.3, p.y, p.x, p.y - p.r * 1.8);
        ctx.fill();
      } else if (p.tipo === 'zeta') {
        ctx.font = '600 0.6px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('z', p.x, p.y);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1.6 - a * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- campo ----------
  private campo() {
    const ctx = this.ctx;
    // parquet a doghe
    ctx.fillStyle = C.parquet;
    ctx.fillRect(-1, -1, 22, 42);
    ctx.fillStyle = C.parquet2;
    for (let x = -1; x < 21; x += 0.8) if (Math.round(x / 0.8) % 2) ctx.fillRect(x, -1, 0.4, 42);
    // aree di rigore: quarti di cerchio da 6 m dai pali uniti da un segmento
    const area = (gy: number, top: boolean) => {
      ctx.beginPath();
      if (top) {
        ctx.moveTo(2.5, gy);
        ctx.arc(8.5, gy, 6, Math.PI, Math.PI / 2, true);
        ctx.lineTo(11.5, gy + 6);
        ctx.arc(11.5, gy, 6, Math.PI / 2, 0, true);
      } else {
        ctx.moveTo(2.5, gy);
        ctx.arc(8.5, gy, 6, Math.PI, Math.PI * 1.5, false);
        ctx.lineTo(11.5, gy - 6);
        ctx.arc(11.5, gy, 6, Math.PI * 1.5, Math.PI * 2, false);
      }
    };
    ctx.fillStyle = C.area;
    area(0, true);
    ctx.fill();
    area(40, false);
    ctx.fill();
    ctx.strokeStyle = C.linee;
    ctx.lineWidth = 0.1;
    area(0, true);
    ctx.stroke();
    area(40, false);
    ctx.stroke();
    ctx.strokeRect(0, 0, 20, 40);
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(20, 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(10, 20, 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = C.linee;
    for (const [gy, dir] of [[0, 1], [40, -1]] as const) {
      ctx.beginPath();
      ctx.arc(10, gy + dir * 6, 0.12, 0, Math.PI * 2);
      ctx.arc(10, gy + dir * 10, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    // logo al centro del campo
    if (this.logo?.complete && this.logo.naturalWidth) {
      // tenue: al centro c'è la palla del calcio d'inizio e deve vedersi lei
      const w = 3.6, h = (w * this.logo.naturalHeight) / this.logo.naturalWidth;
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.drawImage(this.logo, 10 - w / 2, 20 - h / 2, w, h);
      ctx.restore();
    }
  }

  private bordoCampo(m: Partita) {
    const ctx = this.ctx;
    // panchina e mister a sinistra
    ctx.fillStyle = '#3f3f46';
    roundRect(ctx, -2.5, 15.5, 1.1, 9, 0.3);
    ctx.fill();
    const mx = -1.95, my = 21.5 + Math.sin(this.t * 0.8) * 0.8;
    this.persona(mx, my, '#13234a', '#13234a', true);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '600 0.62px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(-1.95, 18.6);
    ctx.fillText(`Mr. ${mister.cognome}`, 0, 0);
    ctx.restore();
    if (m.misterFumetto) this.fumetto(mx + 3.2, my - 2, m.misterFumetto.testo, 9);
    // giocatori a lezione: in panchina
    // fotografo in alto a destra
    this.persona(21.6, 5.5, '#52525b', '#27272a', false);
    ctx.fillStyle = '#111';
    ctx.fillRect(21.1, 5.0, 0.6, 0.4);
    if (Math.sin(this.t * 1.7) > 0.97) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(21.1, 5.2, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    this.pubblico(m);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '600 0.5px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PUBBLICO', 21.7, 28.6);
    if (this.fx.folla > 0) this.folla();
  }

  /** i 3 spettatori: uno sventola la bandiera, uno mangia, uno dorme (e si sveglia solo sui gol del CUS) */
  private pubblico(m: Partita) {
    const ctx = this.ctx;
    const festa = m.scena?.tipo === 'festa';
    const rid = motion.ridotte;
    // 1. bandiera del CUS
    const s1 = festa && !rid ? Math.abs(Math.sin(this.t * 10)) * 0.5 : 0;
    const x1 = 21.7, y1 = 24 - s1;
    this.persona(x1, y1, '#b91c1c', '#27272a', false);
    const sv = Math.sin(this.t * (festa ? 9 : 3.5));
    ctx.strokeStyle = '#d4d4d8';
    ctx.lineWidth = 0.08;
    ctx.beginPath();
    ctx.moveTo(x1 + 0.4, y1 - 1.1);
    ctx.lineTo(x1 + 0.4 + sv * 0.25, y1 - 2.9);
    ctx.stroke();
    const px = x1 + 0.4 + sv * 0.25, py = y1 - 2.9;
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + 0.7, py - 0.15 + sv * 0.12, px + 1.4, py + sv * 0.1);
    ctx.lineTo(px + 1.4, py + 0.8 + sv * 0.1);
    ctx.quadraticCurveTo(px + 0.7, py + 0.65 + sv * 0.12, px, py + 0.8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '600 0.42px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CUS', px + 0.7, py + 0.4 + sv * 0.08);
    // 2. mangia i popcorn
    const s2 = festa && !rid ? Math.abs(Math.sin(this.t * 10 + 1)) * 0.5 : 0;
    const x2 = 21.7, y2 = 25.5 - s2;
    this.persona(x2, y2, '#e7bd45', '#27272a', false);
    const morso = (Math.sin(this.t * 2.2) + 1) / 2;
    ctx.fillStyle = '#fff';
    ctx.fillRect(x2 + 0.35, y2 - 1.05, 0.4, 0.45);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(x2 + 0.43, y2 - 1.05, 0.08, 0.45);
    ctx.fillRect(x2 + 0.59, y2 - 1.05, 0.08, 0.45);
    ctx.strokeStyle = '#e7bd45';
    ctx.lineWidth = 0.18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x2 - 0.38, y2 - 1.15);
    ctx.lineTo(x2 - 0.25 + morso * 0.15, y2 - 1.2 - morso * 0.4);
    ctx.stroke();
    // 3. dorme
    const s3 = festa && !rid ? Math.abs(Math.sin(this.t * 12 + 2)) * 0.6 : 0;
    const x3 = 21.7, y3 = 27 - s3;
    if (festa) this.persona(x3, y3, '#334155', '#27272a', true);
    else {
      ctx.save();
      ctx.translate(x3, y3);
      ctx.rotate(0.18);
      this.persona(0, 0, '#334155', '#27272a', false);
      ctx.restore();
      if (!rid && Math.random() < 0.012) this.emetti('zeta', x3 + 0.3, y3 - 2, 1, 'rgba(255,255,255,0.8)');
    }
  }

  /** folla improvvisa al gol del CUS: arriva tutta insieme e sparisce subito dopo */
  private folla() {
    const ctx = this.ctx;
    const t = 2.8 - this.fx.folla;
    for (const f of FOLLA) {
      const k = t - f.ritardo;
      if (k <= 0) continue;
      const entra = motion.ridotte ? 1 : easeOutBack(Math.min(1, k / 0.3));
      const esce = clamp01(this.fx.folla / 0.35);
      const sc = Math.max(0, entra * esce);
      if (sc <= 0.01) continue;
      const salta = motion.ridotte ? 0 : Math.abs(Math.sin(this.t * 11 + f.fase)) * 0.5;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(sc, sc);
      this.persona(0, -salta, f.c, '#27272a', true);
      ctx.restore();
    }
  }

  private persona(x: number, y: number, maglia: string, pant: string, braccia: boolean) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 0.1, 0.45, 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pant;
    ctx.fillRect(x - 0.3, y - 0.5, 0.25, 0.55);
    ctx.fillRect(x + 0.05, y - 0.5, 0.25, 0.55);
    ctx.fillStyle = maglia;
    roundRect(ctx, x - 0.42, y - 1.3, 0.84, 0.85, 0.2);
    ctx.fill();
    if (braccia) {
      const a = Math.sin(this.t * 3) * 0.4;
      ctx.strokeStyle = maglia;
      ctx.lineWidth = 0.2;
      ctx.beginPath();
      ctx.moveTo(x - 0.4, y - 1.15);
      ctx.lineTo(x - 0.75, y - 1.6 - a);
      ctx.moveTo(x + 0.4, y - 1.15);
      ctx.lineTo(x + 0.75, y - 1.6 + a);
      ctx.stroke();
    }
    ctx.fillStyle = C.pelle;
    ctx.beginPath();
    ctx.arc(x, y - 1.6, 0.36, 0, Math.PI * 2);
    ctx.fill();
  }

  private tifoso(x: number, y: number, c: string, corre: boolean) {
    const b = corre ? Math.abs(Math.sin(this.t * 14 + x)) * 0.25 : 0;
    this.persona(x, y - b, c, '#27272a', true);
  }

  private cane(x: number, y: number, vx: number) {
    const ctx = this.ctx;
    const d = vx >= 0 ? 1 : -1;
    const z = Math.abs(Math.sin(this.t * 16)) * 0.15;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 0.15, 0.6, 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';
    roundRect(ctx, x - 0.55, y - 0.55 - z, 1.1, 0.5, 0.22);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + d * 0.62, y - 0.7 - z, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c3a1a';
    ctx.beginPath();
    ctx.ellipse(x + d * 0.5, y - 0.85 - z, 0.1, 0.2, 0.4 * d, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 0.12;
    ctx.beginPath();
    ctx.moveTo(x - d * 0.5, y - 0.45 - z);
    ctx.lineTo(x - d * 0.85, y - 0.8 - z + Math.sin(this.t * 25) * 0.15);
    ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(x + d * 0.72, y - 0.75 - z, 0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---------- porte ----------
  private portaNostra() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(8.5, 40, 3, 1.1);
    rete(ctx, 8.5, 40, 3, 1.1);
    ctx.fillStyle = '#fff';
    ctx.fillRect(8.35, 39.9, 0.15, 1.2);
    ctx.fillRect(11.5, 39.9, 0.15, 1.2);
    ctx.fillRect(8.35, 39.88, 3.3, 0.16);
  }

  private portaLoro(m: Partita) {
    const ctx = this.ctx;
    const s = m.porta.s;
    if (this.scintillePalo) {
      this.scintillePalo = false;
      const lato = m.palla.x < s.x ? -1 : 1;
      this.emetti('scintilla', s.x + lato * s.w / 2, s.y - 0.6, motion.ridotte ? 3 : 14, '#e7bd45');
    }
    ctx.save();
    ctx.globalAlpha = s.alpha;
    // ombra (resta a terra quando salta)
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y - 0.4, Math.max(0.4, s.w / 2 + 0.2), 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(s.x, s.y - s.lift * 2.2);
    ctx.rotate(s.tilt);
    const sc = 1 + s.lift * 0.25;
    ctx.scale(sc, sc);
    const halves: [number, number][] = s.gap > 0.05 ? [[-s.gap / 2 - s.w / 2, s.w / 2], [s.gap / 2, s.w / 2]] : [[-s.w / 2, s.w]];
    for (const [x0, w] of halves) {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(x0, -1.2, w, 1.2);
      rete(ctx, x0, -1.2, w, 1.2);
      ctx.fillStyle = '#fff';
      ctx.fillRect(x0 - 0.15, -1.3, 0.15, 1.35);
      ctx.fillRect(x0 + w, -1.3, 0.15, 1.35);
      ctx.fillRect(x0 - 0.15, -0.1, w + 0.3, 0.2);
    }
    if (Math.abs(s.rot) > Math.PI / 2) {
      // di spalle: si vede la rete davanti
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-s.w / 2, -0.15, s.w, 1);
      rete(ctx, -s.w / 2, -0.15, s.w, 1);
    }
    // espressione: ansia se il CUS si avvicina, sfottò dopo un gol subito, sonno quando è stordita
    let faccia = s.faccia;
    const port = m.palla.owner;
    if (m.porta.stordita > 0) faccia = 'stordita';
    else if (faccia === 'calma' && this.fx.sfotto > 0) faccia = 'beffarda';
    else if (faccia === 'calma' && port?.team === 'cus' && port.y < 13) faccia = port.y < 8 ? 'panico' : 'nervosa';
    this.faccia(faccia, 1.7 * Math.min(1, Math.max(0.5, s.w / 3)), m);
    if (m.porta.stordita > 0) {
      this.uccellini();
      // le particelle sono in coordinate del campo, non della porta
      if (!motion.ridotte && Math.random() < 0.05) this.emetti('zeta', s.x + 1.2, s.y - 2.4, 1, '#fff');
    }
    if (s.tazzina) {
      ctx.fillStyle = '#fff';
      roundRect(ctx, s.w / 2 + 0.2, -1.4, 0.55, 0.5, 0.1);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 0.08;
      ctx.beginPath();
      ctx.arc(s.w / 2 + 0.8, -1.15, 0.14, -1.4, 1.4);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(s.w / 2 + 0.35 + i * 0.25, -1.5);
        ctx.quadraticCurveTo(s.w / 2 + 0.5 + i * 0.25, -1.8 - Math.sin(this.t * 4 + i) * 0.1, s.w / 2 + 0.35 + i * 0.25, -2.1);
        ctx.stroke();
      }
    }
    if (s.stelle) {
      for (let i = 0; i < 4; i++) {
        const a = this.t * 4 + (i * Math.PI) / 2;
        stella(ctx, Math.cos(a) * 1.6, -2.1 + Math.sin(a) * 0.35, 0.28, C.oro);
      }
    }
    ctx.restore();
  }

  private faccia(f: Faccia, k: number, m: Partita) {
    if (f === 'spalle') return;
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(0, -0.75);
    ctx.scale(k, k);
    const look = clampN((m.palla.x - m.porta.s.x) * 0.03, -0.1, 0.1);
    const occhio = (x: number, r: number, pupilla: number) => {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      ctx.ellipse(x, -0.35, r, r * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.arc(x + look, -0.3, pupilla, 0, Math.PI * 2);
      ctx.fill();
    };
    const chiuso = (x: number, su: boolean) => {
      // base bianca: sopra la porta lo sfondo è scuro, senza non si vedrebbe
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      ctx.ellipse(x, -0.35, 0.26, 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 0.09;
      ctx.beginPath();
      if (su) ctx.arc(x, -0.25, 0.22, Math.PI * 1.15, Math.PI * 1.85);
      else ctx.arc(x, -0.45, 0.22, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    };
    const bocca = (tipo: 'sorriso' | 'o' | 'onda' | 'ghigno' | 'lingua' | 'piatta') => {
      ctx.strokeStyle = C.ink;
      ctx.fillStyle = C.ink;
      ctx.lineWidth = 0.08;
      ctx.beginPath();
      switch (tipo) {
        case 'sorriso': ctx.arc(0, 0.25, 0.3, 0.2, Math.PI - 0.2); ctx.stroke(); break;
        case 'o': ctx.ellipse(0, 0.42, 0.16, 0.2, 0, 0, Math.PI * 2); ctx.fill(); break;
        case 'onda':
          ctx.moveTo(-0.35, 0.45);
          for (let i = 0; i <= 6; i++) ctx.lineTo(-0.35 + i * 0.117, 0.45 + (i % 2 ? -0.08 : 0.08));
          ctx.stroke();
          break;
        case 'ghigno': ctx.moveTo(-0.3, 0.42); ctx.quadraticCurveTo(0.1, 0.6, 0.38, 0.3); ctx.stroke(); break;
        case 'lingua':
          ctx.arc(0, 0.3, 0.28, 0.2, Math.PI - 0.2); ctx.stroke();
          ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.ellipse(0.08, 0.6, 0.11, 0.14, 0, 0, Math.PI * 2); ctx.fill();
          break;
        case 'piatta': ctx.moveTo(-0.25, 0.45); ctx.lineTo(0.25, 0.45); ctx.stroke(); break;
      }
    };
    const goccia = (x: number) => {
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(x, -0.75);
      ctx.quadraticCurveTo(x + 0.15, -0.5, x, -0.42);
      ctx.quadraticCurveTo(x - 0.15, -0.5, x, -0.75);
      ctx.fill();
    };
    switch (f) {
      case 'calma': occhio(-0.42, 0.26, 0.11); occhio(0.42, 0.26, 0.11); bocca('sorriso'); break;
      case 'nervosa': occhio(-0.42, 0.26, 0.07); occhio(0.42, 0.26, 0.07); bocca('onda'); goccia(0.9 + Math.sin(this.t * 5) * 0.02); break;
      case 'panico': occhio(-0.45, 0.32, 0.05); occhio(0.45, 0.32, 0.05); bocca('o'); goccia(0.95); goccia(-0.95); break;
      case 'furba': occhio(-0.42, 0.24, 0.1); occhio(0.42, 0.24, 0.1);
        // palpebre a mezz'asta
        ctx.fillStyle = '#a1a1aa';
        for (const x of [-0.42, 0.42]) { ctx.beginPath(); ctx.ellipse(x, -0.35, 0.25, 0.29, 0, Math.PI, Math.PI * 2); ctx.fill(); }
        ctx.strokeStyle = C.ink; ctx.lineWidth = 0.07; ctx.beginPath(); ctx.moveTo(-0.7, -0.35); ctx.lineTo(-0.15, -0.35); ctx.moveTo(0.15, -0.35); ctx.lineTo(0.7, -0.35); ctx.stroke();
        bocca('ghigno'); break;
      case 'stordita': {
        // dorme: occhi chiusi, bocca che russa
        chiuso(-0.42, false); chiuso(0.42, false);
        const r = 0.1 + (Math.sin(this.t * 3) + 1) * 0.05;
        ctx.fillStyle = C.ink;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 0.06;
        ctx.beginPath(); ctx.ellipse(0, 0.42, r, r * 1.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }
      case 'caffe': chiuso(-0.42, true); chiuso(0.42, true); bocca('sorriso'); break;
      case 'fiera': occhio(-0.42, 0.24, 0.1); occhio(0.42, 0.24, 0.1);
        ctx.strokeStyle = C.ink; ctx.lineWidth = 0.09; ctx.beginPath(); ctx.moveTo(-0.7, -0.8); ctx.lineTo(-0.2, -0.65); ctx.moveTo(0.7, -0.8); ctx.lineTo(0.2, -0.65); ctx.stroke();
        bocca('sorriso'); break;
      case 'sorpresa': occhio(-0.42, 0.3, 0.12); occhio(0.42, 0.3, 0.12); bocca('o'); break;
      case 'beffarda': chiuso(-0.42, true); occhio(0.42, 0.26, 0.11); bocca('lingua'); break;
      case 'svenuta':
        ctx.strokeStyle = C.ink; ctx.lineWidth = 0.09;
        for (const x of [-0.42, 0.42]) { ctx.beginPath(); ctx.moveTo(x - 0.18, -0.5); ctx.lineTo(x + 0.18, -0.2); ctx.moveTo(x + 0.18, -0.5); ctx.lineTo(x - 0.18, -0.2); ctx.stroke(); }
        bocca('piatta'); break;
      case 'sollievo': chiuso(-0.42, false); chiuso(0.42, false); bocca('sorriso'); break;
    }
    ctx.restore();
  }

  /** uccellini che girano sopra la porta addormentata */
  private uccellini() {
    const ctx = this.ctx;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 0.07;
    for (let i = 0; i < 2; i++) {
      const a = -this.t * 2.6 + i * Math.PI;
      const x = Math.cos(a) * 1.9, y = -2.5 + Math.sin(a) * 0.45;
      const ali = Math.sin(this.t * 18 + i) * 0.16;
      ctx.beginPath();
      ctx.moveTo(x - 0.28, y - ali);
      ctx.quadraticCurveTo(x - 0.12, y - 0.12, x, y);
      ctx.quadraticCurveTo(x + 0.12, y - 0.12, x + 0.28, y - ali);
      ctx.stroke();
    }
  }

  // ---------- omini ----------
  private posa(m: Partita, o: Omino): Posa {
    const p: Posa = { braccia: 'corsa', rot: 0, dy: 0, sx: 1, sy: 1, testaGiu: 0 };
    const rid = motion.ridotte;
    const prima = this.passi.get(o) ?? o.passo;
    const muove = o.passo !== prima;
    this.passi.set(o, o.passo);
    // squash & stretch nella corsa; fiatone (respiro più ampio) verso fine partita
    const fatica = clamp01(1 - m.tempo / m.cfg.durata);
    if (!rid) {
      if (muove) {
        const k = Math.sin(o.passo * 6) * 0.07;
        p.sy = 1 + k;
        p.sx = 1 - k * 0.6;
      } else if (o.team === 'cus') {
        const k = Math.sin(this.t * (3 + fatica * 4) + o.idx) * 0.025 * (0.5 + fatica * 1.5);
        p.sy = 1 + k;
        p.sx = 1 - k * 0.5;
      }
    }
    if (o.team !== 'cus') return p;
    const sc = m.scena;
    if (sc?.tipo === 'festa') {
      // ogni giocatore ha la sua esultanza
      const tipo = ESULTANZE[hash(o.g?.id ?? String(o.idx)) % ESULTANZE.length];
      const t = this.festaT * (sc.marcatore.id === o.g?.id ? 1.25 : 1);
      if (rid) return { ...p, braccia: 'su' };
      switch (tipo) {
        case 'salti': return { ...p, braccia: 'su', dy: Math.abs(Math.sin(t * 9 + o.idx)) * 0.5 };
        case 'aeroplano': return { ...p, braccia: 'ali', rot: Math.sin(t * 4 + o.idx) * 0.35 };
        case 'giravolta': return { ...p, braccia: 'ali', rot: t * 7 };
        case 'scivolata': return { ...p, braccia: 'su', rot: 0.3, sx: 1.12, sy: 0.88 };
        case 'cuore': return { ...p, braccia: 'cuore', dy: Math.abs(Math.sin(t * 5)) * 0.2 };
      }
    }
    if (this.fx.delusione > 0) return { ...p, braccia: 'testa', testaGiu: 0.14 };
    return p;
  }


  private omino(m: Partita, o: Omino) {
    const ctx = this.ctx;
    const x = o.x, y = o.y;
    if (o.cono > 0) {
      this.cono(x, y);
      return;
    }
    const cus = o.team === 'cus';
    const maglia = cus ? (o.portiere ? C.portiere : C.rosso) : o.portiere ? '#3f3f46' : m.cfg.coloreAvv;
    const pant = cus ? (o.portiere ? C.portiere : C.bianco) : o.portiere ? '#27272a' : m.cfg.pantaloncinAvv ?? '#27272a';
    const calze = cus ? (o.portiere ? C.portiere : C.rosso) : '#e4e4e7';
    const corre = Math.sin(o.passo * 3);
    const fermi = o.fermo > 0 || (o.team === 'avv' && m.avversariFermi > 0);
    const P = this.posa(m, o);
    // ombra (resta a terra)
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 0.08, 0.5, 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    if (m.palla.owner === o && m.fase === 'gioco') {
      ctx.strokeStyle = C.oro;
      ctx.lineWidth = 0.12;
      ctx.beginPath();
      ctx.ellipse(x, y + 0.08, 0.75, 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(x, y - P.dy);
    ctx.rotate(P.rot);
    ctx.scale(P.sx, P.sy);
    // da qui coordinate locali: piedi in (0, 0)
    const g = fermi || P.braccia !== 'corsa' ? 0 : corre * 0.18;
    ctx.fillStyle = calze;
    ctx.fillRect(-0.3, -0.45 + g, 0.22, 0.45);
    ctx.fillRect(0.08, -0.45 - g, 0.22, 0.45);
    ctx.fillStyle = '#111';
    ctx.fillRect(-0.32, -0.05 + g, 0.26, 0.12);
    ctx.fillRect(0.06, -0.05 - g, 0.26, 0.12);
    ctx.fillStyle = pant;
    roundRect(ctx, -0.36, -0.75, 0.72, 0.38, 0.08);
    ctx.fill();
    ctx.fillStyle = maglia;
    roundRect(ctx, -0.45, -1.45, 0.9, 0.78, 0.2);
    ctx.fill();
    // braccia
    ctx.strokeStyle = maglia;
    ctx.lineWidth = 0.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const hy = -1.75 + P.testaGiu;
    switch (P.braccia) {
      case 'corsa': {
        const br = fermi ? 0 : corre * 0.2;
        ctx.moveTo(-0.42, -1.3); ctx.lineTo(-0.62, -0.85 - br);
        ctx.moveTo(0.42, -1.3); ctx.lineTo(0.62, -0.85 + br);
        break;
      }
      case 'su': {
        const w = Math.sin(this.t * 14 + o.idx) * 0.12;
        ctx.moveTo(-0.4, -1.3); ctx.lineTo(-0.75 + w, -2.3);
        ctx.moveTo(0.4, -1.3); ctx.lineTo(0.75 - w, -2.3);
        break;
      }
      case 'ali':
        ctx.moveTo(-0.4, -1.25); ctx.lineTo(-1.15, -1.3);
        ctx.moveTo(0.4, -1.25); ctx.lineTo(1.15, -1.3);
        break;
      case 'testa': // mani nei capelli
        ctx.moveTo(-0.4, -1.3); ctx.lineTo(-0.5, hy - 0.1); ctx.lineTo(-0.2, hy - 0.3);
        ctx.moveTo(0.4, -1.3); ctx.lineTo(0.5, hy - 0.1); ctx.lineTo(0.2, hy - 0.3);
        break;
      case 'cuore':
        ctx.moveTo(-0.4, -1.3); ctx.lineTo(-0.55, -2.15); ctx.lineTo(0, -2.35);
        ctx.moveTo(0.4, -1.3); ctx.lineTo(0.55, -2.15); ctx.lineTo(0, -2.35);
        break;
    }
    ctx.stroke();
    if (cus && o.g) {
      ctx.fillStyle = '#fff';
      ctx.font = '600 0.62px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(o.g.numero), 0, -1.04);
    }
    // testa (bassa quando sono delusi)
    ctx.fillStyle = C.pelle;
    ctx.beginPath();
    ctx.arc(0, hy, 0.36, 0, Math.PI * 2);
    ctx.fill();
    if (!cus) {
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.arc(-0.12, hy, 0.05, 0, Math.PI * 2);
      ctx.arc(0.12, hy, 0.05, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(40,30,20,0.55)';
      ctx.beginPath();
      ctx.arc(0, hy - 0.07, 0.33, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();
    }
    if (o.fermo > 0) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0.4, -1.2, 0.4, 0.3);
    }
    ctx.restore();
    // fiatone e sudore: crescono durante la partita
    if (cus && o.fuori <= 0 && !o.portiere) {
      const fatica = clamp01(1 - m.tempo / m.cfg.durata);
      if (fatica > 0.35 && !motion.ridotte) {
        const k = (Math.sin(this.t * (4 + fatica * 4) + o.idx * 1.7) + 1) / 2;
        ctx.fillStyle = `rgba(255,255,255,${0.35 * k * fatica})`;
        ctx.beginPath();
        ctx.arc(x + 0.55, y - 1.85 - P.dy, 0.12 + 0.12 * k, 0, Math.PI * 2);
        ctx.arc(x + 0.8, y - 1.95 - P.dy, 0.08 + 0.08 * k, 0, Math.PI * 2);
        ctx.fill();
      }
      if (Math.random() < fatica * fatica * 0.02) this.emetti('sudore', x + (Math.random() - 0.5) * 0.5, y - 2.1 - P.dy, 1, '#7dd3fc');
    }
    // nome
    if (cus && o.g) {
      const testo = o.g.display.toUpperCase();
      ctx.font = '600 0.6px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const w = ctx.measureText(testo).width + 0.3;
      ctx.fillStyle = 'rgba(9,9,11,0.6)';
      roundRect(ctx, x - w / 2, y + 0.3, w, 0.62, 0.15);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(testo, x, y + 0.34);
    }
  }

  private cono(x: number, y: number) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 0.08, 0.5, 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(x - 0.5, y);
    ctx.lineTo(x + 0.5, y);
    ctx.lineTo(x + 0.1, y - 1.3);
    ctx.lineTo(x - 0.1, y - 1.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 0.3, y - 0.65, 0.6, 0.16);
    ctx.font = '600 0.55px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(9,9,11,0.6)';
    roundRect(ctx, x - 0.75, y + 0.3, 1.5, 0.6, 0.15);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText('CONO', x, y + 0.34);
  }

  private palla(m: Partita) {
    const ctx = this.ctx;
    const v = m.palla.volo;
    // con la palla tra i piedi la si disegna davanti alle scarpe, non sul corpo (solo grafica)
    const own = m.palla.owner;
    const b = own && !v ? { ...m.palla, x: own.x + own.dir * 0.45, y: own.y + 0.3 } : m.palla;
    // rimbalzi: piccoli salti durante i passaggi (solo grafica)
    let h = 0;
    if (v && !motion.ridotte) {
      const k = clamp01(v.t / v.dur);
      h = v.tipo === 'tiro' ? Math.abs(Math.sin(k * Math.PI * 2)) * 0.18 * (1 - k) : Math.abs(Math.sin(k * Math.PI * 2)) * 0.45 * (1 - k * 0.6);
      if (h < 0.02 && Math.random() < 0.3) this.emetti('polvere', b.x, b.y + 0.1, 1, 'rgba(255,255,255,0.5)');
    }
    // scia
    if (v && !motion.ridotte) {
      this.scia.push({ x: b.x, y: b.y - b.z - h });
      if (this.scia.length > 9) this.scia.shift();
    } else this.scia.length = 0;
    const tiro = v?.tipo === 'tiro';
    this.scia.forEach((p, i) => {
      const a = (i + 1) / this.scia.length;
      ctx.fillStyle = tiro ? `rgba(231,189,69,${a * 0.45})` : `rgba(255,255,255,${a * 0.3})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 0.36 * a, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 0.18, 0.55 - h * 0.15, 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    const spaventata = tiro && this.fx.tiroForte && !motion.ridotte;
    const r = 0.55 * (1 + b.z * 0.12) * (m.pallaSgonfia > 0 ? 0.8 : 1) * (spaventata ? 1.35 : 1);
    const yy = b.y - b.z - h;
    // alone chiaro: la palla si stacca dal parquet e dalle maglie
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.beginPath();
    ctx.arc(b.x, yy, r * 1.55, 0, Math.PI * 2);
    ctx.fill();
    const schiaccia = v && h < 0.04 && !motion.ridotte ? 0.82 : 1;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 0.11;
    ctx.beginPath();
    if (m.pallaSgonfia > 0) ctx.ellipse(b.x, yy, r * 1.2, r * 0.75, 0, 0, Math.PI * 2);
    else ctx.ellipse(b.x, yy, r / schiaccia, r * schiaccia, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (spaventata) {
      // faccina spaventata nei tiri forti
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.arc(b.x - r * 0.35, yy - r * 0.2, r * 0.16, 0, Math.PI * 2);
      ctx.arc(b.x + r * 0.35, yy - r * 0.2, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(b.x, yy + r * 0.38, r * 0.17, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = C.rosso;
      ctx.beginPath();
      ctx.arc(b.x, yy, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private fumetto(x: number, y: number, testo: string, maxW = 7) {
    const ctx = this.ctx;
    ctx.font = '600 0.62px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // a capo se troppo lungo
    const parole = testo.split(' ');
    const righe: string[] = [];
    let r = '';
    for (const p of parole) {
      const t = r ? r + ' ' + p : p;
      if (ctx.measureText(t).width > maxW && r) {
        righe.push(r);
        r = p;
      } else r = t;
    }
    righe.push(r);
    const w = Math.max(...righe.map((l) => ctx.measureText(l).width)) + 0.6;
    const h = righe.length * 0.7 + 0.3;
    const bx = clampN(x, VIEW.x0 + w / 2 + 0.1, VIEW.x0 + VIEW.w - w / 2 - 0.1);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 0.05;
    roundRect(ctx, bx - w / 2, y - h, w, h, 0.25);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 0.2, y);
    ctx.lineTo(x, y + 0.35);
    ctx.lineTo(x + 0.2, y);
    ctx.fill();
    ctx.fillStyle = C.ink;
    righe.forEach((l, i) => ctx.fillText(l, bx, y - h + 0.5 + i * 0.7));
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function rete(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 0.03;
  ctx.beginPath();
  for (let i = 0.3; i < w; i += 0.3) {
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i, y + h);
  }
  for (let j = 0.3; j < h; j += 0.3) {
    ctx.moveTo(x, y + j);
    ctx.lineTo(x + w, y + j);
  }
  ctx.stroke();
}

function stella(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) {
  ctx.fillStyle = c;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.fill();
}

const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
