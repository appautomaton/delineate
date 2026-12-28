// What the maker's thread shares: chance that repeats, noise, and how far each point of a sheet is from a letter.

/** Chance that falls the same way every time (mulberry32). */
export function chance(seed: number) {
  let a = seed >>> 0;
  const random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const between = (lo: number, hi: number) => lo + (hi - lo) * random();
  return { random, between, pick: <T>(list: readonly T[]) => list[Math.floor(random() * list.length)] };
}

const grid = new Float32Array(65536);
{
  const { random } = chance(7);
  for (let i = 0; i < grid.length; i++) grid[i] = random();
}
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
/** Smooth noise from 0 to 1, repeating every 256. */
export function noise(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), u = ease(x - xi), v = ease(y - yi);
  const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8;
  const a = grid[y0 | x0], b = grid[y0 | x1], c = grid[y1 | x0], d = grid[y1 | x1];
  return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
}
/** The same with finer and finer noise laid over it, about 0. */
export function fbm(x: number, y: number, octaves = 4): number {
  let s = 0, a = 0.5;
  for (let i = 0; i < octaves; i++) {
    s += a * (noise(x, y) - 0.5);
    [x, y] = [1.6 * x + 1.2 * y + 17.3, -1.2 * x + 1.6 * y + 9.1];
    a *= 0.5;
  }
  return s;
}

const FAR = 1e12;
// The squared distance to the nearest of a row's points, each with its own to start from (Felzenszwalb and Huttenlocher).
function row(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array): void {
  let k = 0;
  v[0] = 0; z[0] = -FAR; z[1] = FAR;
  for (let q = 1; q < n; q++) {
    let s: number;
    do {
      const r = v[k];
      s = (f[q] - f[r] + q * q - r * r) / (2 * (q - r));
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q; z[k] = s; z[k + 1] = FAR;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) ** 2 + f[v[k]];
  }
}
function spread(seed: Float64Array, w: number, h: number): Float64Array {
  const n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = seed[y * w + x];
    row(f, h, d, v, z);
    for (let y = 0; y < h; y++) seed[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = seed[y * w + x];
    row(f, w, d, v, z);
    for (let x = 0; x < w; x++) seed[y * w + x] = d[x];
  }
  return seed;
}
/** How far each point lies from the letters' edge, in units: negative within them. */
export function distance({ w, h, cover }: { w: number; h: number; cover: Uint8Array }): Float32Array {
  const out = new Float64Array(w * h), within = new Float64Array(w * h), unit = 800 / w;
  for (let i = 0; i < cover.length; i++) {
    const a = cover[i] / 255;
    out[i] = a >= 1 ? 0 : a <= 0 ? FAR : Math.max(0, 0.5 - a) ** 2;
    within[i] = a <= 0 ? 0 : a >= 1 ? FAR : Math.max(0, a - 0.5) ** 2;
  }
  spread(out, w, h);
  spread(within, w, h);
  return Float32Array.from(out, (o, i) => (Math.sqrt(o) - Math.sqrt(within[i])) * unit);
}

/** Softens a sheet in place by a box of `r` points, three times over, which is near enough to a Gaussian. */
export function soften(a: Float32Array, w: number, h: number, r: number, times = 3): Float32Array {
  const b = new Float32Array(Math.max(w, h)), n = 2 * r + 1;
  const pass = (start: number, step: number, len: number) => {
    let s = 0;
    const at = (i: number) => a[start + Math.max(0, Math.min(len - 1, i)) * step];
    for (let i = -r; i <= r; i++) s += at(i);
    for (let i = 0; i < len; i++) { b[i] = s / n; s += at(i + r + 1) - at(i - r); }
    for (let i = 0; i < len; i++) a[start + i * step] = b[i];
  };
  for (let t = 0; t < times; t++) {
    for (let y = 0; y < h; y++) pass(y * w, 1, w);
    for (let x = 0; x < w; x++) pass(x, w, h);
  }
  return a;
}

export const hex = (c: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
