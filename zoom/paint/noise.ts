// Chance with a memory: the same seed always paints the same picture.

export type Rng = {
  /** From 0 to 1. */
  (): number;
  between(a: number, b: number): number;
  /** Around 0, mostly within one. */
  normal(): number;
  chance(p: number): boolean;
  pick<T>(from: readonly T[]): T;
};

export function rng(seed: number): Rng {
  let s = (seed * 2654435761) >>> 0 || 1;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Object.assign(next, {
    between: (a: number, b: number) => a + (b - a) * next(),
    normal: () => (next() + next() + next() + next() - 2) * 1.2,
    chance: (p: number) => next() < p,
    pick: <T>(from: readonly T[]) => from[Math.min(from.length - 1, Math.floor(next() * from.length))],
  });
}

function lattice(ix: number, iy: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth noise from 0 to 1. */
export function noise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let fx = x - ix;
  let fy = y - iy;
  fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = lattice(ix, iy);
  const b = lattice(ix + 1, iy);
  const c = lattice(ix, iy + 1);
  const d = lattice(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** Noise over noise, each half the size of the last. From 0 to 1, mostly near the middle. */
export function fbm(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let all = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x, y) * amp;
    all += amp;
    amp *= 0.5;
    const nx = x * 1.62 - y * 1.18 + 17.3;
    y = x * 1.18 + y * 1.62 - 9.7;
    x = nx;
  }
  return sum / all;
}

/** Noise folded into sharp crests, for rock. */
export function crest(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let all = 0;
  let last = 1;
  for (let i = 0; i < octaves; i++) {
    const n = (1 - Math.abs(noise(x, y) * 2 - 1)) ** 2;
    sum += n * amp * last;
    all += amp;
    last = clamp01(n * 1.6);
    amp *= 0.5;
    const nx = x * 1.62 - y * 1.18 + 31.7;
    y = x * 1.18 + y * 1.62 - 4.1;
    x = nx;
  }
  return sum / all;
}
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
