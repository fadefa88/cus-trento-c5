export interface Rng {
  next(): number;
  range(a: number, b: number): number;
  int(a: number, b: number): number;
  chance(p: number): boolean;
  pick<T>(arr: readonly T[]): T;
  shuffle<T>(arr: T[]): T[];
}

/** mulberry32: deterministico, così la simulazione si può testare */
export function makeRng(seed = Date.now() >>> 0): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rng: Rng = {
    next,
    range: (x, y) => x + (y - x) * next(),
    int: (x, y) => Math.floor(x + (y - x + 1) * next()),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle: (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
  };
  return rng;
}

/** sceglie evitando le ultime uscite (per non ripetere le gag) */
export class Deck<T> {
  private recent: number[] = [];
  constructor(private items: readonly T[], private memory = Math.min(6, items.length - 1)) {}
  draw(rng: Rng): T {
    let idx = 0;
    for (let k = 0; k < 20; k++) {
      idx = Math.floor(rng.next() * this.items.length);
      if (!this.recent.includes(idx)) break;
    }
    this.recent.push(idx);
    if (this.recent.length > this.memory) this.recent.shift();
    return this.items[idx];
  }
}
