// Writes reels, for reel.ts to read: a cloth set on a wider net first, as wide as its folds allow, then packed.

import { AROUND, HEAD, LIFTS, MORE, Odds, around, bands, groups, steps, swings } from "../film/reel.ts";

export type Cloths = { first: number; cols: number; rows: number; frames: Float32Array[] };

const cubic = (t: number) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (3 * (1 - t) ** 3 - 6 * (1 - t) ** 2 + 4) / 6, t ** 3 / 6];

/** One line of n nodes, `per` numbers each `apart`, set on m nodes that the burin will read as the same smooth curve. */
function refit(from: Float32Array, at: number, apart: number, n: number, m: number): Float64Array {
  const out = new Float64Array(m);
  const node = (i: number) => from[at + Math.min(n - 1, Math.max(0, i)) * apart];
  for (let k = 0; k < m; k++) {
    const g = (k / (m - 1)) * (n - 1);
    const i = Math.min(n - 1, Math.floor(g));
    cubic(g - i).forEach((w, a) => (out[k] += w * node(i + a - 1)));
  }
  // The nodes whose curve passes through those places: (1 4 1)/6 undone, the end nodes standing for their neighbours.
  const [c, d] = [new Float64Array(m), new Float64Array(m)];
  for (let k = 0; k < m; k++) {
    const main = k === 0 || k === m - 1 ? 5 : 4;
    const den = main - (k ? c[k - 1] : 0);
    c[k] = 1 / den;
    d[k] = (6 * out[k] - (k ? d[k - 1] : 0)) / den;
  }
  for (let k = m - 1; k >= 0; k--) out[k] = d[k] - (k < m - 1 ? c[k] * out[k + 1] : 0);
  return out;
}

export function wider({ first, cols, rows, frames }: Cloths, c: number, r: number): Cloths {
  if (c === cols && r === rows) return { first, cols, rows, frames };
  return {
    first, cols: c, rows: r,
    frames: frames.map((f) => {
      const half = new Float32Array(c * rows * 3);
      for (let j = 0; j < rows; j++) for (let e = 0; e < 3; e++) refit(f, j * cols * 3 + e, 3, cols, c).forEach((v, i) => (half[(j * c + i) * 3 + e] = v));
      const out = new Float32Array(c * r * 3);
      for (let i = 0; i < c; i++) for (let e = 0; e < 3; e++) refit(half, i * 3 + e, c * 3, rows, r).forEach((v, j) => (out[(j * c + i) * 3 + e] = v));
      return out;
    }),
  };
}

const [A, B, C, D, K] = LIFTS;
function split(line: Float32Array, n: number): void {
  const s = line.slice(0, n);
  const lift = (from: number, by: number) => {
    for (let i = from; i < n; i += 2) s[i] += by * ((i > 0 ? s[i - 1] : s[i + 1]) + (i < n - 1 ? s[i + 1] : s[i - 1]));
  };
  lift(1, A);
  lift(0, B);
  lift(1, C);
  lift(0, D);
  const half = (n + 1) >> 1;
  for (let i = 0; i < half; i++) line[i] = s[2 * i] / K;
  for (let i = 0; i < n >> 1; i++) line[half + i] = s[2 * i + 1] * K;
}
function spread(z: Float32Array, cols: number, rows: number): void {
  const line = new Float32Array(Math.max(cols, rows));
  for (const [w, h] of steps(cols, rows).slice(0, -1)) {
    for (let j = 0; j < h; j++) split(z.subarray(j * cols, j * cols + w), w);
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < h; j++) line[j] = z[j * cols + i];
      split(line, h);
      for (let j = 0; j < h; j++) z[j * cols + i] = line[j];
    }
  }
}

/** Writes bits by their odds. */
class Writer {
  #out: number[] = [];
  #low = 0n;
  #range = 0xffffffff;
  #held = 0;
  #last = 0;
  #shift(): void {
    if (this.#low < 0xff000000n || this.#low > 0xffffffffn) {
      const carry = Number(this.#low >> 32n);
      this.#out.push((this.#last + carry) & 255);
      for (; this.#held; this.#held--) this.#out.push((255 + carry) & 255);
      this.#last = Number((this.#low >> 24n) & 255n);
    } else this.#held++;
    this.#low = (this.#low & 0xffffffn) << 8n;
  }
  #keep(): void {
    if (this.#range < 0x1000000) {
      this.#range = (this.#range << 8) >>> 0;
      this.#shift();
    }
  }
  bit(odds: Uint16Array, k: number, bit: number | boolean): void {
    const p = odds[k];
    const bound = (this.#range >>> 12) * p;
    if (bit) {
      this.#low += BigInt(bound);
      this.#range -= bound;
      odds[k] = p - (p >> 5);
    } else {
      this.#range = bound;
      odds[k] = p + ((4096 - p) >> 5);
    }
    this.#keep();
  }
  even(bit: number | boolean): void {
    this.#range >>>= 1;
    if (bit) this.#low += BigInt(this.#range);
    this.#keep();
  }
  done(): Uint8Array {
    for (let k = 0; k < 5; k++) this.#shift();
    return Uint8Array.from(this.#out);
  }
}

/** Packs cloths so that no place is off by much more than `step`, in centimetres; a group of frames is a beat, and the
    first begins where the film's beat does. */
export function pack({ first, cols, rows, frames }: Cloths, step: number, grain: number, beat = 10): Uint8Array {
  const lead = (beat - (first % beat)) % beat;
  const size = cols * rows;
  const places = bands(cols, rows);
  const parts = groups({ count: frames.length, beat, lead }).map(([from, n]) => {
    const write = new Writer();
    const odds = places.map(() => new Odds());
    const table = swings(n);
    for (let e = 0; e < 3; e++) {
      let before: Int32Array | null = null;
      for (let k = 0; k < n; k++) {
        const z = new Float32Array(size);
        for (let t = 0; t < n; t++) for (let p = 0; p < size; p++) z[p] += table[k][t] * frames[from + t][p * 3 + e];
        spread(z, cols, rows);
        const whole = Int32Array.from(z, (v) => Math.sign(v) * Math.floor(Math.abs(v) / step + 0.4));
        const q = new Int32Array(size);
        places.forEach(([x, y, w, h], b) => {
          if (!w || !h) return;
          const o = odds[b];
          let any = false;
          for (let j = 0; j < h && !any; j++) for (let i = 0; i < w && !any; i++) any = whole[(y + j) * cols + x + i] !== 0;
          write.bit(o.bare, k ? 1 : 0, any);
          if (!any) return;
          for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++) {
              const p = (y + j) * cols + x + i;
              const c = around(q, before, p, cols, i === 0, j === 0, i === w - 1);
              const v = Math.abs(whole[p]);
              write.bit(o.none, c + (k ? AROUND : 0), v > 0);
              if (!v) continue;
              q[p] = whole[p];
              const m = (c < 4 ? 0 : c < 8 ? 1 : 2) * MORE;
              for (let u = 1; u <= MORE && u <= v; u++) write.bit(o.more, m + u - 1, v > u);
              if (v > MORE) {
                const more = v - MORE;
                const bits = Math.floor(Math.log2(more));
                for (let r = 0; r < bits; r++) write.bit(o.tail, Math.min(23, r), true);
                write.bit(o.tail, Math.min(23, bits), false);
                for (let r = bits - 1; r >= 0; r--) write.even((more >> r) & 1);
              }
              write.even(whole[p] < 0);
            }
        });
        before = q;
      }
    }
    return write.done();
  });
  const out = new Uint8Array(HEAD + parts.reduce((n, p) => n + 4 + p.length, 0));
  const v = new DataView(out.buffer);
  [first, frames.length, cols, rows, beat, lead].forEach((n, k) => v.setUint16(k * 2, n, true));
  v.setFloat32(16, step, true);
  v.setFloat32(20, grain, true);
  let at = HEAD;
  for (const p of parts) {
    v.setUint32(at, p.length, true);
    out.set(p, at + 4);
    at += 4 + p.length;
  }
  return out;
}
