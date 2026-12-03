// Preferenze di movimento ed easing scritti a mano (niente librerie).
// "ridotte" se lo chiede config.animazioni oppure il sistema (prefers-reduced-motion):
// niente shake, flash, ralenti, tendine e coriandoli; animazioni ridotte al minimo.
import { config } from '../data/config';

const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
let forzato: boolean | null = null;

export const motion = {
  get ridotte(): boolean {
    if (forzato !== null) return forzato;
    return config.animazioni === 'ridotte' || !!mq?.matches;
  },
};

function applica() {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('ridotte', motion.ridotte);
}
mq?.addEventListener?.('change', applica);
applica();

/** per i test: forza (true/false) o torna al valore automatico (null) */
export function forzaRidotte(v: boolean | null) {
  forzato = v;
  applica();
}

// ---------- easing (k da 0 a 1) ----------
export const clamp01 = (k: number) => Math.max(0, Math.min(1, k));
export const easeOutCubic = (k: number) => 1 - Math.pow(1 - clamp01(k), 3);
export const easeInOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
/** supera il bersaglio e torna indietro */
export const easeOutBack = (k: number, s = 1.70158) => {
  const x = clamp01(k) - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
};
/** elastico: oscilla e si assesta */
export const easeOutElastic = (k: number) => {
  const x = clamp01(k);
  if (x === 0 || x === 1) return x;
  return Math.pow(2, -10 * x) * Math.sin(((x * 10 - 0.75) * 2 * Math.PI) / 3) + 1;
};
/** molla smorzata: posizione a tempo t (s) per una molla che parte da 0 e va a 1 */
export const spring = (t: number, freq = 2.2, smorzamento = 0.32) => {
  if (t <= 0) return 0;
  const w = 2 * Math.PI * freq;
  return 1 - Math.exp(-smorzamento * w * t) * Math.cos(w * Math.sqrt(1 - smorzamento * smorzamento) * t);
};
/** rimbalzo che decade: 0 a riposo, picchi sempre più bassi */
export const rimbalzo = (t: number, durata = 0.6) => (t <= 0 || t >= durata ? 0 : Math.abs(Math.sin((t / durata) * Math.PI * 3)) * (1 - t / durata));
