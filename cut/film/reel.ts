// A reel: cloth in motion, kept small. A node of the cloth is always the same bit of cloth, so from frame to frame it
// moves smoothly, except where a kick lands; and it moves much as its neighbours do. So:
//
// 1. The frames are taken a beat at a time, and each node's path through the beat is written as a sum of slow and
//    quicker swings (a cosine transform). Most of the motion is in the first few.
// 2. Each of those is a surface, and is written as itself seen from afar and what is added at each step nearer
//    (wavelets, CDF 9/7). Most of what is added is nothing.
// 3. What is left are small whole numbers, which are coded by how likely each is among its neighbours (an adaptive
//    binary range coder, as in LZMA).
//
// This file reads reels; pack.ts writes them and shares all it can with it.

/** A cloth as it is kept: whole numbers, x y z to a node, each `grain` centimetres. */
export type Packed = { cols: number; rows: number; at: Int16Array; grain: number };
/** The cloth of one part of the film: from which frame on, and each frame of it. */
export type Reel = { first: number; frames: Packed[] };
export type Stock = { sheet: Reel; hand: Reel; veil: Reel; fall: Reel; sky: Reel };

/** The frame at which the veil has come to rest on her. */
export const LANDED = 338;
/** The first frame under the sky. */
export const SKY = 366;
/** From this frame to the end there is only the red thread. */
export const ALONE = 474;
/** Which reels a frame is drawn from; none, where there is only thread. */
export function needs(frame: number): (keyof Stock)[] {
  if (frame < 160 || frame >= ALONE) return [];
  if (frame < 240) return ["sheet"];
  if (frame < 310) return ["hand"];
  if (frame < LANDED) return ["veil", "fall"];
  return frame < SKY ? ["veil"] : ["sky"];
}

export type Head = {
  first: number;
  count: number;
  cols: number;
  rows: number;
  /** Frames in a group; the first group may be shorter, so that the rest begin on the beat. */
  beat: number;
  lead: number;
  /** The size of one whole number, in centimetres: as coded, and as handed on. */
  step: number;
  grain: number;
};
/** In the file: these eight numbers, then each group's length in bytes and its bytes. */
export const HEAD = 32;

export const groups = ({ count, beat, lead }: Pick<Head, "count" | "beat" | "lead">): [number, number][] => {
  const out: [number, number][] = [];
  for (let from = 0, n = lead || beat; from < count; from += n, n = beat) out.push([from, Math.min(n, count - from)]);
  return out;
};

/** Row k of the cosine transform of n frames. */
export function swings(n: number): Float32Array[] {
  return Array.from({ length: n }, (_, k) => Float32Array.from({ length: n }, (_, t) => Math.sqrt((k ? 2 : 1) / n) * Math.cos((Math.PI * (t + 0.5) * k) / n)));
}

/** The sizes of the surface at each step farther off. */
export function steps(cols: number, rows: number): [number, number][] {
  const out: [number, number][] = [[cols, rows]];
  while (Math.min(...out[out.length - 1]) > 8 && out.length < 7) out.push(out[out.length - 1].map((v) => (v + 1) >> 1) as [number, number]);
  return out;
}

const [A, B, C, D, K] = [-1.586134342, -0.05298011854, 0.8829110762, 0.4435068522, 1.149604398];
/** One line's inverse wavelet: the first half as seen from afar, then what is added. */
function join(line: Float32Array, n: number, spare: Float32Array): void {
  const half = (n + 1) >> 1;
  for (let i = 0; i < half; i++) spare[2 * i] = line[i] * K;
  for (let i = 0; i < n >> 1; i++) spare[2 * i + 1] = line[half + i] / K;
  const lift = (from: number, by: number) => {
    for (let i = from; i < n; i += 2) spare[i] += by * ((i > 0 ? spare[i - 1] : spare[i + 1]) + (i < n - 1 ? spare[i + 1] : spare[i - 1]));
  };
  lift(0, -D);
  lift(1, -C);
  lift(0, -B);
  lift(1, -A);
  for (let i = 0; i < n; i++) line[i] = spare[i];
}
export const LIFTS = [A, B, C, D, K] as const;

/** A surface from its wavelets, in place. */
export function gather(z: Float32Array, cols: number, rows: number): void {
  const sizes = steps(cols, rows);
  const line = new Float32Array(Math.max(cols, rows));
  const spare = new Float32Array(line.length + 1);
  for (let l = sizes.length - 2; l >= 0; l--) {
    const [w, h] = sizes[l];
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < h; j++) line[j] = z[j * cols + i];
      join(line, h, spare);
      for (let j = 0; j < h; j++) z[j * cols + i] = line[j];
    }
    for (let j = 0; j < h; j++) {
      const row = z.subarray(j * cols, j * cols + w);
      join(row, w, spare);
    }
  }
}

/** The bands of a surface's wavelets, farthest first: left, top, width, height. */
export function bands(cols: number, rows: number): [number, number, number, number][] {
  const sizes = steps(cols, rows);
  const [w, h] = sizes[sizes.length - 1];
  const out: [number, number, number, number][] = [[0, 0, w, h]];
  for (let l = sizes.length - 2; l >= 0; l--) {
    const [[W, H], [a, b]] = [sizes[l], sizes[l + 1]];
    out.push([a, 0, W - a, b], [0, b, a, H - b], [a, b, W - a, H - b]);
  }
  return out;
}

// How likely each thing is: is it nothing, given what stands round it; and if not, is it more than 1, than 2, and so on.
export const AROUND = 12;
export const MORE = 15;
export class Odds {
  readonly none = new Uint16Array(2 * AROUND).fill(2048);
  readonly more = new Uint16Array(3 * MORE).fill(2048);
  readonly tail = new Uint16Array(24).fill(2048);
  readonly bare = new Uint16Array(8).fill(2048);
}
/** What stands round a place, in one number: its neighbours already read, and the same place in the swing before. */
export function around(q: Int32Array, before: Int32Array | null, n: number, cols: number, left: boolean, top: boolean, right: boolean): number {
  let s = 0;
  if (!left) s += 2 * Math.abs(q[n - 1]);
  if (!top) {
    s += 2 * Math.abs(q[n - cols]);
    if (!right) s += Math.abs(q[n - cols + 1]);
    if (!left) s += Math.abs(q[n - cols - 1]);
  }
  if (before) s += 2 * Math.abs(before[n]);
  return s < 5 ? s : s < 7 ? 5 : s < 10 ? 6 : s < 15 ? 7 : s < 24 ? 8 : s < 40 ? 9 : s < 80 ? 10 : 11;
}

/** Reads bits by their odds. */
class Reader {
  #bytes: Uint8Array;
  #at = 1;
  #range = 0xffffffff;
  #code = 0;
  constructor(bytes: Uint8Array) {
    this.#bytes = bytes;
    for (let k = 0; k < 4; k++) this.#code = ((this.#code << 8) | bytes[this.#at++]) >>> 0;
  }
  bit(odds: Uint16Array, k: number): number {
    const p = odds[k];
    const bound = (this.#range >>> 12) * p;
    let bit = 0;
    if (this.#code < bound) {
      this.#range = bound;
      odds[k] = p + ((4096 - p) >> 5);
    } else {
      this.#range -= bound;
      this.#code -= bound;
      odds[k] = p - (p >> 5);
      bit = 1;
    }
    if (this.#range < 0x1000000) {
      this.#range = (this.#range << 8) >>> 0;
      this.#code = ((this.#code << 8) | this.#bytes[this.#at++]) >>> 0;
    }
    return bit;
  }
  even(): number {
    this.#range >>>= 1;
    let bit = 0;
    if (this.#code >= this.#range) {
      this.#code -= this.#range;
      bit = 1;
    }
    if (this.#range < 0x1000000) {
      this.#range = (this.#range << 8) >>> 0;
      this.#code = ((this.#code << 8) | this.#bytes[this.#at++]) >>> 0;
    }
    return bit;
  }
}

export function head(bytes: Uint8Array): Head {
  const v = new DataView(bytes.buffer, bytes.byteOffset);
  const [first, count, cols, rows, beat, lead] = Array.from({ length: 6 }, (_, k) => v.getUint16(k * 2, true));
  return { first, count, cols, rows, beat, lead, step: v.getFloat32(16, true), grain: v.getFloat32(20, true) };
}

/** Unpacks a reel a beat at a time, in the order of the film. */
export function* unpack(bytes: Uint8Array): Generator<{ from: number; frames: Packed[] }> {
  const { first, count, cols, rows, beat, lead, step, grain } = head(bytes);
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  const size = cols * rows;
  const places = bands(cols, rows);
  let at = HEAD;
  for (const [from, n] of groups({ count, beat, lead })) {
    const long = view.getUint32(at, true);
    const read = new Reader(bytes.subarray(at + 4, at + 4 + long));
    at += 4 + long;
    const odds = places.map(() => new Odds());
    const table = swings(n);
    const frames = Array.from({ length: n }, () => new Float32Array(size * 3));
    for (let e = 0; e < 3; e++) {
      let before: Int32Array | null = null;
      for (let k = 0; k < n; k++) {
        const q = new Int32Array(size);
        const z = new Float32Array(size);
        let any = false;
        places.forEach(([x, y, w, h], b) => {
          const o = odds[b];
          if (!w || !h || !read.bit(o.bare, k ? 1 : 0)) return;
          any = true;
          for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++) {
              const p = (y + j) * cols + x + i;
              const c = around(q, before, p, cols, i === 0, j === 0, i === w - 1);
              if (!read.bit(o.none, c + (k ? AROUND : 0))) continue;
              const m = (c < 4 ? 0 : c < 8 ? 1 : 2) * MORE;
              let v = 1;
              while (v <= MORE && read.bit(o.more, m + v - 1)) v++;
              if (v > MORE) {
                let bits = 0;
                while (read.bit(o.tail, Math.min(23, bits))) bits++;
                let more = 1;
                for (let r = 0; r < bits; r++) more = more * 2 + read.even();
                v += more - 1;
              }
              q[p] = read.even() ? -v : v;
              z[p] = (q[p] > 0 ? v - 0.06 : 0.06 - v) * step;
            }
        });
        before = q;
        if (!any) continue;
        gather(z, cols, rows);
        const wave = table[k];
        for (let t = 0; t < n; t++) {
          const f = wave[t];
          const out = frames[t];
          for (let p = 0, a = e; p < size; p++, a += 3) out[a] += f * z[p];
        }
      }
    }
    yield { from: first + from, frames: frames.map((f) => ({ cols, rows, grain, at: Int16Array.from(f, (v) => Math.round(v / grain)) })) };
  }
}
