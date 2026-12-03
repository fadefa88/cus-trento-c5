// Audio sintetizzato con WebAudio: fischio, pallone, pubblico di 3 persone. Nessun file audio.
import { leggi, scrivi } from './storage';

type Suono = 'fischio' | 'fischio_lungo' | 'calcio' | 'gol_noi' | 'gol_loro' | 'tiki' | 'stordita' | 'boing' | 'imprevisto' | 'pubblico' | 'cane' | 'triste' | 'errore' | 'palo' | 'tasto' | 'timbro' | 'whoosh';

class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  muto = leggi().muto;

  private init() {
    if (this.ctx) return this.ctx;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  /** da chiamare su un gesto dell'utente */
  sblocca() {
    const c = this.init();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }

  setMuto(v: boolean) {
    this.muto = v;
    scrivi((s) => (s.muto = v));
  }

  play(s: Suono) {
    if (this.muto) return;
    const c = this.init();
    if (!c || !this.master || c.state !== 'running') return;
    const t = c.currentTime;
    switch (s) {
      case 'fischio': this.fischio(t, 0.35); break;
      case 'fischio_lungo': this.fischio(t, 0.25); this.fischio(t + 0.35, 0.25); this.fischio(t + 0.7, 0.8); break;
      case 'calcio': this.tonfo(t); break;
      case 'tiki': this.tono(t, 880 + Math.random() * 300, 0.06, 'triangle', 0.18); break;
      case 'boing': this.slide(t, 180, 620, 0.25, 'sine', 0.3); break;
      case 'stordita': for (let i = 0; i < 4; i++) this.tono(t + i * 0.08, 1200 + i * 220, 0.1, 'square', 0.08); break;
      case 'imprevisto': this.tono(t, 520, 0.08, 'square', 0.1); this.tono(t + 0.1, 390, 0.12, 'square', 0.1); break;
      case 'gol_noi':
        this.pubblico(t, 1.6, 1);
        [523, 659, 784, 1047].forEach((f, i) => this.tono(t + i * 0.12, f, 0.25, 'sawtooth', 0.12));
        break;
      case 'gol_loro': this.pubblico(t, 0.6, 0.35); this.slide(t + 0.1, 330, 220, 0.5, 'triangle', 0.15); break;
      case 'pubblico': this.pubblico(t, 1, 0.8); break;
      case 'cane': this.slide(t, 700, 500, 0.09, 'square', 0.12); this.slide(t + 0.15, 720, 480, 0.09, 'square', 0.12); break;
      case 'triste': [392, 370, 349, 330].forEach((f, i) => this.slide(t + i * 0.35, f, f - 12, i === 3 ? 0.9 : 0.3, 'sawtooth', 0.12)); break;
      case 'errore': this.tono(t, 160, 0.4, 'square', 0.2); this.tono(t + 0.45, 120, 0.6, 'square', 0.2); break;
      case 'palo': [1320, 1980, 2640].forEach((f) => this.tono(t, f, 0.6, 'sine', 0.09)); this.tonfo(t); break;
      case 'tasto': this.click(t); break;
      case 'timbro': this.tonfo(t); this.slide(t, 90, 45, 0.18, 'sine', 0.35); break;
      case 'whoosh': this.soffio(t, 0.45); break;
    }
  }

  /**
   * Voce dell'Aquila: un verso corto per lettera, con l'altezza che dipende dalla lettera
   * (stile animaletti parlanti). Vocali più lunghe e più "aperte".
   */
  voce(ch: string) {
    if (this.muto) return;
    const c = this.ctx;
    if (!c || !this.master || c.state !== 'running') return;
    const t = c.currentTime;
    const l = ch.toLowerCase();
    const vocale = 'aeiouàèéìòù'.includes(l);
    const scala = [0, 2, 4, 7, 9, 12, 14];
    const passo = scala[(l.charCodeAt(0) * 7) % scala.length];
    const f = 520 * Math.pow(2, passo / 12) * (0.96 + Math.random() * 0.08);
    const dur = vocale ? 0.075 : 0.05;
    const o = c.createOscillator();
    o.type = 'square';
    o.frequency.setValueAtTime(f * 1.12, t);
    o.frequency.exponentialRampToValueAtTime(f, t + dur);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = vocale ? 1100 : 1800;
    bp.Q.value = 2.5;
    o.connect(bp).connect(this.out(0.16, t, dur));
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private click(t: number) {
    const s = this.rumore(0.015);
    const f = this.ctx!.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 2500;
    s.connect(f).connect(this.out(0.12, t, 0.015));
    s.start(t);
  }

  private soffio(t: number, dur: number) {
    const c = this.ctx!;
    const s = this.rumore(dur);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(2400, t + dur);
    s.connect(f).connect(this.out(0.2, t, dur));
    s.start(t);
  }

  private out(gain: number, t: number, dur: number) {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.master!);
    return g;
  }

  private tono(t: number, f: number, dur: number, type: OscillatorType, gain: number) {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.connect(this.out(gain, t, dur));
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private slide(t: number, f0: number, f1: number, dur: number, type: OscillatorType, gain: number) {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(this.out(gain, t, dur));
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** fischio dell'arbitro: sinusoide acuta con vibrato veloce (la pallina nel fischietto) */
  private fischio(t: number, dur: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = 2900;
    const lfo = c.createOscillator();
    lfo.frequency.value = 38;
    const lg = c.createGain();
    lg.gain.value = 140;
    lfo.connect(lg).connect(o.frequency);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
    g.gain.setValueAtTime(0.22, t + dur - 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    lfo.start(t);
    o.stop(t + dur + 0.02);
    lfo.stop(t + dur + 0.02);
  }

  private rumore(dur: number) {
    const c = this.ctx!;
    const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource();
    s.buffer = b;
    return s;
  }

  private tonfo(t: number) {
    const c = this.ctx!;
    const s = this.rumore(0.08);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    s.connect(f).connect(this.out(0.35, t, 0.08));
    s.start(t);
    this.slide(t, 140, 60, 0.08, 'sine', 0.3);
  }

  /** il pubblico: esattamente 3 persone, ognuna con la sua voce ("eeeh!") */
  private pubblico(t: number, dur: number, entusiasmo: number) {
    const c = this.ctx!;
    [220, 290, 175].forEach((base, i) => {
      const t0 = t + i * 0.09 + Math.random() * 0.05;
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(base, t0);
      o.frequency.linearRampToValueAtTime(base * (1 + 0.35 * entusiasmo), t0 + 0.15);
      o.frequency.linearRampToValueAtTime(base * (1 + 0.15 * entusiasmo), t0 + dur);
      // formante "e"
      const f1 = c.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.value = 600;
      f1.Q.value = 4;
      const f2 = c.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.value = 1900;
      f2.Q.value = 6;
      const g = this.out(0.12 * entusiasmo + 0.04, t0, dur);
      o.connect(f1).connect(g);
      o.connect(f2).connect(g);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    });
    // un applauso (sono in tre, si sente)
    for (let k = 0; k < 6 * entusiasmo + 2; k++) {
      const tc = t + Math.random() * dur;
      const s = this.rumore(0.03);
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1500 + Math.random() * 800;
      s.connect(f).connect(this.out(0.25, tc, 0.03));
      s.start(tc);
    }
  }
}

export const audio = new Audio();
