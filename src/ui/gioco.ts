// Schermata di gioco: canvas, input touch/mouse, tabellone, tiki-taka-metro, cronaca.
import { Partita, type Evento, type ConfigPartita } from '../game/match';
import { Renderer, SOGLIA_TIRO_PX, type Trascinamento } from '../game/render';
import { $, asset } from './dom';
import { sovraimpressioni as S } from '../data/testi';
import { aquila } from './aquila';
import { motion } from '../anim/motion';

export interface Hooks {
  onEvento?: (e: Evento, m: Partita) => void;
  onFine: (m: Partita) => void;
}

export class SchermataGioco {
  r: Renderer;
  m: Partita | null = null;
  private raf = 0;
  private last = 0;
  private drag: (Trascinamento & { t0: number; id: number }) | null = null;
  private hooks: Hooks | null = null;
  private wrap = $('#campo-wrap');
  private cronaca = $('#cronaca');
  private hintVisto = false;
  private fineChiamata = false;
  /** durata degli ultimi frame (ms), per misurare gli fps */
  frameMs: number[] = [];

  constructor(logo: HTMLImageElement) {
    const canvas = $('#campo') as HTMLCanvasElement;
    this.r = new Renderer(canvas);
    this.r.logo = logo;
    $('#tb-errore').textContent = S.erroreSistema;
    new ResizeObserver(() => this.resize()).observe(this.wrap);
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', (e) => this.up(e));
    canvas.addEventListener('pointercancel', () => (this.drag = null));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('visibilitychange', () => {
      this.last = performance.now();
    });
  }

  resize() {
    const b = this.wrap.getBoundingClientRect();
    if (b.width > 0 && b.height > 0) this.r.resize(b.width, b.height);
  }

  avvia(cfg: ConfigPartita, hooks: Hooks) {
    this.hooks = hooks;
    this.fineChiamata = false;
    this.m = new Partita(cfg);
    this.cronaca.innerHTML = '';
    $('#avv-nome').textContent = cfg.avversario;
    const dot = $('#avv-dot') as HTMLElement;
    dot.style.background = cfg.logoAvv ? `#fff url("${asset(cfg.logoAvv)}") center / 82% no-repeat` : cfg.coloreAvv;
    dot.style.borderColor = cfg.logoAvv ? cfg.coloreAvv : '#fff';
    dot.classList.toggle('logo', !!cfg.logoAvv);
    $('#hint').classList.toggle('via', this.hintVisto);
    $('#festa').className = 'festa';
    this.overlay = '';
    $('#hint').textContent = S.hint;
    this.ultimoTab = '';
    $('#tabellone').classList.remove('crepa-1', 'crepa-2', 'sfarfalla');
    this.aggiornaTabellone(false);
    aquila.monta($('#slot-gioco'), 'gioco');
    aquila.dopo(350, () => aquila.fischio());
    this.resize();
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  ferma() {
    cancelAnimationFrame(this.raf);
  }

  private loop(t: number) {
    const ms = t - this.last;
    const dt = Math.min(0.05, ms / 1000);
    this.last = t;
    this.frameMs.push(ms);
    if (this.frameMs.length > 600) this.frameMs.shift();
    const m = this.m!;
    // ralenti sui pali: la partita va più piano per mezzo secondo (solo un effetto, le regole non cambiano)
    const dtGioco = dt * this.r.scalaTempo;
    m.update(dtGioco);
    for (const e of m.eventi) this.evento(e);
    m.eventi.length = 0;
    this.hud(m);
    this.r.draw(m, dtGioco, this.drag, dt);
    aquila.guarda((m.palla.x - 2) / 10);
    if (m.fase === 'finita' && !this.fineChiamata) {
      this.fineChiamata = true;
      setTimeout(() => this.hooks?.onFine(m), 1400);
    }
    this.raf = requestAnimationFrame((tt) => this.loop(tt));
  }

  private evento(e: Evento) {
    const m = this.m!;
    if (e.tipo === 'cronaca') this.scrivi(e.testo, e.stile ?? 'normale');
    if (e.tipo === 'tabellone') this.aggiornaTabellone(true);
    this.r.evento(e);
    if (e.tipo === 'fx') {
      if (e.id === 'gol_loro') aquila.golSubito();
      if (e.id === 'gol_noi') aquila.golCus();
      if (e.id === 'tiki5') aquila.tiki();
    }
    if (e.tipo === 'imprevisto') aquila.imprevisto(e.giocatore);
    this.hooks?.onEvento?.(e, m);
  }

  scrivi(testo: string, stile: string) {
    const c = this.cronaca;
    c.querySelectorAll('p').forEach((p) => {
      p.classList.remove('nuova');
      p.classList.add('vecchia');
    });
    const p = document.createElement('p');
    p.className = `nuova ${stile}`;
    p.textContent = testo;
    c.appendChild(p);
    while (c.children.length > 2) c.firstElementChild!.remove();
  }

  private ultimoTab = '';
  aggiornaTabellone(flash: boolean) {
    const m = this.m!;
    const noi = $('#sc-noi'), loro = $('#sc-loro');
    const key = `${m.tabellone.cus}-${m.tabellone.avv}`;
    if (key === this.ultimoTab) return;
    const [pc, pa] = this.ultimoTab ? this.ultimoTab.split('-').map(Number) : [NaN, NaN];
    this.ultimoTab = key;
    // cifre a paletta: la paletta gira e a metà giro cambia il numero
    const gira = (el: HTMLElement, v: number, prima: number) => {
      if (!flash || v === prima || motion.ridotte) {
        el.textContent = String(v);
        return;
      }
      el.classList.remove('flip');
      void el.offsetWidth;
      el.classList.add('flip');
      setTimeout(() => (el.textContent = String(v)), 160);
    };
    gira(noi, m.tabellone.cus, pc);
    gira(loro, m.tabellone.avv, pa);
    const tab = $('#tabellone');
    // quando segna il CUS il tabellone sfarfalla: "errore di sistema?"
    if (flash && m.scena?.tipo === 'festa' && !motion.ridotte) {
      tab.classList.remove('sfarfalla');
      void tab.offsetWidth;
      tab.classList.add('sfarfalla');
    }
    // sul passivo pesante il tabellone si incrina
    const passivo = m.tabellone.avv - m.tabellone.cus;
    tab.classList.toggle('crepa-1', passivo >= 5);
    tab.classList.toggle('crepa-2', passivo >= 8);
  }

  private hud(m: Partita) {
    const t = Math.max(0, Math.ceil(m.tempo));
    const tempo = $('#tempo');
    const rec = m.scena?.tipo === 'recupero' || (m.scena?.tipo === 'contropiede' && m.scena.recupero);
    tempo.textContent = rec ? S.tempoRecupero : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    tempo.classList.toggle('recupero', rec);
    const segs = $('#tiki').querySelectorAll('i');
    segs.forEach((s, i) => s.classList.toggle('on', i < m.tiki));
    $('#tiki').classList.toggle('stordita', m.porta.stordita > 0);
    // scritta a tutto schermo: si ridisegna quando cambia il tipo di scena
    const sc = m.scena;
    const chiave = sc?.tipo === 'festa' ? `festa-${sc.marcatore.id}-${m.punteggio.cus}` : sc?.tipo === 'timeout' || sc?.tipo === 'recupero' ? sc.tipo : '';
    if (chiave !== this.overlay) {
      this.overlay = chiave;
      const festa = $('#festa');
      if (!chiave) festa.className = 'festa';
      else {
        festa.className = sc!.tipo === 'festa' ? 'festa on' : 'festa on mister';
        festa.innerHTML = '<small></small><strong></strong>';
        const [sopra, sotto] =
          sc!.tipo === 'festa' ? [S.gol, sc!.marcatore.completo]
          : sc!.tipo === 'timeout' ? [S.timeout, S.timeoutSotto]
          : [S.recupero, S.recuperoSotto];
        festa.querySelector('small')!.textContent = sopra;
        festa.querySelector('strong')!.textContent = sotto;
      }
    }
  }
  private overlay = '';

  // ---------- input ----------
  private pos(e: PointerEvent) {
    const b = (e.target as HTMLElement).getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  }
  private down(e: PointerEvent) {
    const p = this.pos(e);
    try {
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {
      // puntatore non catturabile: il tocco funziona lo stesso
    }
    this.drag = { sx: p.x, sy: p.y, x: p.x, y: p.y, t0: performance.now(), id: e.pointerId };
  }
  private move(e: PointerEvent) {
    if (!this.drag || e.pointerId !== this.drag.id) return;
    const p = this.pos(e);
    this.drag.x = p.x;
    this.drag.y = p.y;
  }
  private up(e: PointerEvent) {
    const d = this.drag;
    this.drag = null;
    if (!d || !this.m) return;
    const p = this.pos(e);
    const dist = Math.hypot(p.x - d.sx, p.y - d.sy);
    // sotto la soglia è un tocco (anche se lungo): un dito che trema non deve diventare un tiro
    if (dist < SOGLIA_TIRO_PX) {
      const w = this.r.toWorld(d.sx, d.sy);
      if (this.m.fase === 'scena') {
        // calcio d'inizio avversario: tocca la palla per rubarla
        if (this.m.rubaPalla(w.x, w.y + 0.3)) this.nascondiHint();
      } else if (this.m.tocco(w.x, w.y + 0.8)) this.nascondiHint(); // il tocco cade sul corpo, sopra i piedi
    } else {
      const a = this.r.toWorld(d.sx, d.sy), b = this.r.toWorld(p.x, p.y);
      if (this.m.swipe(b.x - a.x, b.y - a.y)) this.nascondiHint();
    }
  }
  private nascondiHint() {
    if (this.hintVisto) return;
    this.hintVisto = true;
    $('#hint').classList.add('via');
  }
}
