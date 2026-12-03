// Disegno del campo su Canvas 2D. Legge lo stato della Partita, non lo modifica.
import type { Partita, Omino } from './match';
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

export class Renderer {
  ctx: CanvasRenderingContext2D;
  vista: Vista = { scale: 1, ox: 0, oy: 0, cssW: 0, cssH: 0 };
  logo: HTMLImageElement | null = null;
  private t = 0;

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

  draw(m: Partita, dt: number, drag: Trascinamento | null) {
    this.t += dt;
    const ctx = this.ctx;
    const v = this.vista;
    ctx.save();
    ctx.fillStyle = C.esterno;
    ctx.fillRect(0, 0, v.cssW, v.cssH);
    ctx.translate(v.ox, v.oy);
    ctx.scale(v.scale, v.scale);

    this.campo();
    this.bordoCampo(m);
    this.portaNostra();

    // indicatori di passaggio
    const p = m.palla.owner;
    if (m.fase === 'gioco' && p && p.team === 'cus' && !m.palla.volo) {
      for (const o of m.noi) {
        if (o === p || o.fuori > 0) continue;
        const pulse = 0.55 + 0.15 * Math.sin(this.t * 6 + o.idx);
        ctx.strokeStyle = `rgba(255,255,255,${0.55})`;
        ctx.lineWidth = 0.09;
        ctx.beginPath();
        ctx.ellipse(o.x, o.y + 0.05, pulse + 0.25, (pulse + 0.25) * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const tutti = [...m.noi, ...m.loro].sort((a, b) => a.y - b.y);
    for (const o of tutti) this.omino(m, o);
    this.portaLoro(m); // la porta sopra al portiere: deve vedersi la faccia
    if (m.cane) this.cane(m.cane.x, m.cane.y, m.cane.vx);
    this.palla(m);
    for (const inv of m.invasori) this.tifoso(inv.x, inv.y, inv.c, true);

    // fumetti sopra a tutto
    for (const o of tutti) if (o.fumetto && o.fuori <= 0) this.fumetto(o.x, o.y - 1.9, o.fumetto.testo);

    // freccia di tiro
    if (drag && p) {
      const a = this.toWorld(drag.sx, drag.sy);
      const b = this.toWorld(drag.x, drag.y);
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len > 0.6) {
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

    for (const c of m.coriandoli) {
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
      const w = 4.4, h = (w * this.logo.naturalHeight) / this.logo.naturalWidth;
      ctx.save();
      ctx.globalAlpha = 0.85;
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
    // il pubblico: 3 persone
    const cols = ['#b91c1c', '#e7bd45', '#334155'];
    for (let i = 0; i < 3; i++) {
      const salta = m.scena?.tipo === 'festa' ? Math.abs(Math.sin(this.t * 10 + i)) * 0.5 : 0;
      this.tifoso(21.7, 24 + i * 1.5 - salta, cols[i], false);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '600 0.5px "Barlow Condensed", sans-serif';
    ctx.fillText('PUBBLICO', 21.7, 28.6);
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
    this.faccia(s.faccia, 1.7 * Math.min(1, Math.max(0.5, s.w / 3)), m);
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
      case 'stordita':
        for (const x of [-0.42, 0.42]) {
          ctx.strokeStyle = C.ink; ctx.lineWidth = 0.06; ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.ellipse(x, -0.35, 0.27, 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath();
          for (let a = 0; a < 12; a += 0.3) ctx.lineTo(x + Math.cos(a + this.t * 8) * a * 0.02, -0.35 + Math.sin(a + this.t * 8) * a * 0.02);
          ctx.stroke();
        }
        bocca('onda'); break;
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

  // ---------- omini ----------
  private omino(m: Partita, o: Omino) {
    const ctx = this.ctx;
    const x = o.x, y = o.y;
    if (o.cono > 0) {
      this.cono(x, y);
      return;
    }
    const cus = o.team === 'cus';
    const maglia = cus ? (o.portiere ? C.portiere : C.rosso) : o.portiere ? '#3f3f46' : m.cfg.coloreAvv;
    const pant = cus ? (o.portiere ? C.portiere : C.bianco) : '#27272a';
    const calze = cus ? (o.portiere ? C.portiere : C.rosso) : '#e4e4e7';
    const corre = Math.sin(o.passo * 3);
    const fermi = o.fermo > 0 || (o.team === 'avv' && m.avversariFermi > 0);
    const salta = m.scena?.tipo === 'festa' && cus ? Math.abs(Math.sin(this.t * 9 + o.idx)) * 0.4 : 0;
    const yy = y - salta;
    // ombra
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
    // gambe
    const g = fermi ? 0 : corre * 0.18;
    ctx.fillStyle = calze;
    ctx.fillRect(x - 0.3, yy - 0.45 + g, 0.22, 0.45);
    ctx.fillRect(x + 0.08, yy - 0.45 - g, 0.22, 0.45);
    ctx.fillStyle = '#111';
    ctx.fillRect(x - 0.32, yy - 0.05 + g, 0.26, 0.12);
    ctx.fillRect(x + 0.06, yy - 0.05 - g, 0.26, 0.12);
    // pantaloncini
    ctx.fillStyle = pant;
    roundRect(ctx, x - 0.36, yy - 0.75, 0.72, 0.38, 0.08);
    ctx.fill();
    // maglia
    ctx.fillStyle = maglia;
    roundRect(ctx, x - 0.45, yy - 1.45, 0.9, 0.78, 0.2);
    ctx.fill();
    // braccia
    ctx.strokeStyle = maglia;
    ctx.lineWidth = 0.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const br = fermi ? 0 : corre * 0.2;
    ctx.moveTo(x - 0.42, yy - 1.3);
    ctx.lineTo(x - 0.62, yy - 0.85 - br);
    ctx.moveTo(x + 0.42, yy - 1.3);
    ctx.lineTo(x + 0.62, yy - 0.85 + br);
    ctx.stroke();
    // numero (CUS: visto di spalle, si legge il numero)
    if (cus && o.g) {
      ctx.fillStyle = '#fff';
      ctx.font = '600 0.62px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(o.g.numero), x, yy - 1.04);
    }
    // testa
    ctx.fillStyle = C.pelle;
    ctx.beginPath();
    ctx.arc(x, yy - 1.75, 0.36, 0, Math.PI * 2);
    ctx.fill();
    if (!cus) {
      // avversari ci guardano: due puntini
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.arc(x - 0.12, yy - 1.75, 0.05, 0, Math.PI * 2);
      ctx.arc(x + 0.12, yy - 1.75, 0.05, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // capelli/nuca stilizzati, neutri
      ctx.fillStyle = 'rgba(40,30,20,0.55)';
      ctx.beginPath();
      ctx.arc(x, yy - 1.82, 0.33, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();
    }
    if (o.fermo > 0) {
      // libro o telefono in mano
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + 0.4, yy - 1.2, 0.4, 0.3);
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
    const b = m.palla;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 0.1, 0.26, 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    const r = 0.26 * (1 + b.z * 0.12) * (m.pallaSgonfia > 0 ? 0.8 : 1);
    const yy = b.y - b.z;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    if (m.pallaSgonfia > 0) ctx.ellipse(b.x, yy, r * 1.2, r * 0.75, 0, 0, Math.PI * 2);
    else ctx.arc(b.x, yy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = C.rosso;
    ctx.beginPath();
    ctx.arc(b.x, yy, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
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
