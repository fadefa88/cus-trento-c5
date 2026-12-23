// Generatore deterministico per chiave. Ogni estrazione dipende da seed,
// flusso e chiave (es. «partite» + id della gara): una scelta del giocatore
// non sposta mai i risultati delle altre gare, e un refresh non cambia nulla.

export type Stream = 'calendario' | 'partite' | 'eventi';

export function hash32(text: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15; h = Math.imul(h, 2246822507);
  h ^= h >>> 13; h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Sequenza indipendente per (seed, flusso, chiave). */
export function rngFor(seed: string, stream: Stream, key: string): () => number {
  let a = hash32(`${seed}|${stream}|${key}`) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function poisson(next: () => number, lambda: number): number {
  if (lambda <= 0) return 0;
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do { k++; p *= next(); } while (p > limit && k < 40);
  return k - 1;
}

export function pickWeighted(next: () => number, weights: number[]): number {
  const total = weights.reduce((s, w) => s + Math.max(0, w), 0);
  if (total <= 0) return 0;
  let x = next() * total;
  for (let i = 0; i < weights.length; i++) {
    x -= Math.max(0, weights[i]);
    if (x < 0) return i;
  }
  return weights.length - 1;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
