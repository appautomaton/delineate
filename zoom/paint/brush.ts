// The painter's hand. A world is a list of strokes, laid back to front, each a curve through three points with a width,
// a depth, and its colour under both lights. Nothing here touches the page or the GPU: a worker paints a world and
// hands it over whole, and the shader (shaders.ts) turns each stroke into bristles when it is seen.

import type { RGB, Tone } from "./colour.ts";
import { rng, type Rng } from "./noise.ts";

export type Pt = readonly [number, number];

export const BRUSH = {
  // Body colour from a loaded brush: opaque, its edge broken by the bristles.
  body: 0,
  // The same brush nearly dry, dragged so the ground shows between its streaks.
  dry: 1,
  // Thin colour in a lot of water: it pools at its edge and in the grain of the paper.
  wash: 2,
  // Air: mist, smoke, steam, shadow. No edge at all.
  air: 3,
  // Light added to what lies beneath it.
  glow: 4,
  // A pen, or the point of the brush.
  line: 5,
  // One leaf, petal or feather, laid in one touch.
  leaf: 6,
  // Water: it takes its colour from what stands above it.
  water: 7,
  // A ground: covers what it is laid on, edge to edge.
  flat: 8,
  // A round, crisp all about: the moon, a berry, an eye.
  disc: 9,
  // A small four-cornered piece of a form, exact: its ground.
  cell: 10,
  // A fleck of water that shows the sun or the moon, when it lies in their path.
  glint: 11,
  // Something small and round that falls, or drifts: a flake of snow, a spark, a seed. Its wind is how fast it goes.
  flake: 12,
  // Rain: a fine line that falls the way it points.
  rain: 13,
} as const;
// Added to the brush where a stroke runs on into the next, so its end is not rounded off.
export const RUNS_ON = { start: 16, end: 32 } as const;
// And where it is a light on the skin of the opening, which goes as the eye goes in.
export const SKIN = 64;
export type Brush = keyof typeof BRUSH;

export type Touch = {
  brush?: Brush;
  /** How far it lies, against the thing the world is falling towards: 1 beside it, below 1 nearer, above 1 beyond. */
  depth?: number;
  alpha?: number;
  /** Its strength by night, where that differs. */
  alphaNight?: number;
  /** How much of its full width a stroke starts and ends with. For a leaf: where along it it is widest, and how full. */
  from?: number;
  to?: number;
  /** How soon the brush runs dry, 0 to 1. */
  dry?: number;
  /** How far the streaks differ in tone, 0 to 1. */
  streak?: number;
  /** How far the wind moves its start and its end, in units. */
  sway?: readonly [number, number];
  /** Joined to a stroke before it (1), after it (2), or both (3). */
  joined?: number;
  /** A light that lies on the opening itself, as on a drop of water: it fades as the eye goes in. Laid at depth 1. */
  skin?: boolean;
  /** 0 to 255: strokes that share it share their grain and their wind. */
  seed?: number;
};

// Bytes to a stroke: eight floats, eight half floats, eight bytes.
export const STRIDE = 56;

/** A run of strokes, or a place in the painting where something else is laid. */
export type Part = { kind: "strokes"; first: number; count: number } | { kind: "opening" } | { kind: "mirror"; at: number; depth: number };

export type Painting = { data: ArrayBuffer; parts: Part[]; count: number };

const f32 = new Float32Array(1);
const u32 = new Uint32Array(f32.buffer);
function half(x: number): number {
  f32[0] = x;
  const v = u32[0];
  const sign = (v >>> 16) & 0x8000;
  const e = ((v >>> 23) & 255) - 112;
  if (e <= 0) return e < -10 ? sign : sign | (((v & 0x7fffff) | 0x800000) >> (14 - e));
  return e > 30 ? sign | 0x7bff : sign | (e << 10) | ((v >>> 13) & 1023);
}
const byte = (x: number) => (x <= 0 ? 0 : x >= 1 ? 255 : Math.round(x * 255));

// The farthest the wind moves anything.
export const SWAY = 32;

export class Painter {
  readonly rand: Rng;
  #room = 1 << 14;
  #buffer = new ArrayBuffer(this.#room * STRIDE);
  #floats = new Float32Array(this.#buffer);
  #halves = new Uint16Array(this.#buffer);
  #bytes = new Uint8Array(this.#buffer);
  #parts: Part[] = [];
  #first = 0;
  count = 0;
  /** Where the hand is working, for strokes that do not say. */
  depth = 1;

  constructor(seed: number) {
    this.rand = rng(seed);
  }

  #grow(): void {
    this.#room *= 2;
    const next = new ArrayBuffer(this.#room * STRIDE);
    new Uint8Array(next).set(this.#bytes);
    this.#buffer = next;
    this.#floats = new Float32Array(next);
    this.#halves = new Uint16Array(next);
    this.#bytes = new Uint8Array(next);
  }

  /** One stroke through `a` and `c`, drawn towards `b` between them. */
  curve(a: Pt, b: Pt, c: Pt, width: number, [day, night]: Tone, touch: Touch = {}): void {
    if (this.count === this.#room) this.#grow();
    const { brush = "body", depth = this.depth, alpha = 1, alphaNight = alpha } = touch;
    // No two leaves alike.
    const leaf = brush === "leaf";
    const { from = leaf ? this.rand.between(0.26, 0.58) : 0.55, to = leaf ? this.rand.between(0.1, 0.8) : 0.4, dry = 0.35, streak = 0.5, sway, joined = 0, skin = false, seed = Math.floor(this.rand() * 256) } = touch;
    const at = this.count++ * STRIDE;
    const f = at >> 2;
    const F = this.#floats;
    F[f] = a[0];
    F[f + 1] = a[1];
    F[f + 2] = b[0];
    F[f + 3] = b[1];
    F[f + 4] = c[0];
    F[f + 5] = c[1];
    F[f + 6] = width;
    F[f + 7] = depth;
    const h = (at >> 1) + 16;
    const H = this.#halves;
    H[h] = half(day[0]);
    H[h + 1] = half(day[1]);
    H[h + 2] = half(day[2]);
    H[h + 3] = half(alpha);
    H[h + 4] = half(night[0]);
    H[h + 5] = half(night[1]);
    H[h + 6] = half(night[2]);
    H[h + 7] = half(alphaNight);
    const B = this.#bytes;
    B[at + 48] = BRUSH[brush] + joined * RUNS_ON.start + (skin ? SKIN : 0);
    B[at + 49] = seed;
    B[at + 50] = byte(dry);
    B[at + 51] = byte(streak);
    B[at + 52] = sway ? byte(sway[0] / SWAY) : 0;
    B[at + 53] = sway ? byte(sway[1] / SWAY) : 0;
    B[at + 54] = byte(from);
    B[at + 55] = byte(to);
  }

  /** A stroke between two points that bows to one side by `bow` of its length. */
  stroke(a: Pt, c: Pt, width: number, tone: Tone, touch?: Touch, bow = 0): void {
    const b: Pt = [(a[0] + c[0]) / 2 - (c[1] - a[1]) * bow, (a[1] + c[1]) / 2 + (c[0] - a[0]) * bow];
    this.curve(a, b, c, width, tone, touch);
  }

  /** Fills the four-cornered piece whose first three corners are given, in order round it: the first two at one depth,
      the others at a second, so that a floor laid in pieces stays whole as the eye crosses it. */
  cell(a: Pt, b: Pt, c: Pt, tone: Tone, depth = this.depth, depth2 = depth): void {
    this.curve(a, b, c, depth2, tone, { brush: "cell", depth });
  }

  /** A touch of the brush centred on a point, `length` long, at an angle. */
  dab(x: number, y: number, length: number, width: number, angle: number, tone: Tone, touch?: Touch, bow = 0): void {
    const dx = (Math.cos(angle) * length) / 2;
    const dy = (Math.sin(angle) * length) / 2;
    this.stroke([x - dx, y - dy], [x + dx, y + dy], width, tone, touch, bow);
  }

  /** One long stroke through many points, its width given along it from 0 to 1. */
  line(points: readonly Pt[], width: number | ((t: number) => number), tone: Tone | ((t: number) => Tone), touch: Touch = {}): void {
    const n = points.length - 1;
    if (n < 1) return;
    const w = typeof width === "number" ? () => width : width;
    const colour = typeof tone === "function" ? tone : () => tone;
    const mid = (i: number): Pt => [(points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2];
    // One grain, and one wind, the whole way; what stands near moves nearly alike.
    const { seed = Math.floor((points[0][0] * 1.7 + this.rand() * 60) % 256 + 256) % 256 } = touch;
    if (n === 1) return this.stroke(points[0], points[1], w(0.5), colour(0.5), touch);
    for (let i = 1; i < n; i++) {
      const a = i === 1 ? points[0] : mid(i - 1);
      const c = i === n - 1 ? points[n] : mid(i);
      const t = (i - 0.5) / (n - 1);
      const [w0, w1] = [w((i - 1) / (n - 1)), w(i / (n - 1))];
      const wide = Math.max(w0, w1, 1e-6);
      const sway = touch.sway && ([touch.sway[0] + (touch.sway[1] - touch.sway[0]) * ((i - 1) / (n - 1)), touch.sway[0] + (touch.sway[1] - touch.sway[0]) * (i / (n - 1))] as const);
      this.curve(a, points[i], c, wide, colour(t), { ...touch, seed, from: (w0 / wide) * (i === 1 ? (touch.from ?? 1) : 1), to: (w1 / wide) * (i === n - 1 ? (touch.to ?? 1) : 1), sway, joined: (i > 1 ? 1 : (touch.joined ?? 0) & 1) + (i < n - 1 ? 2 : (touch.joined ?? 0) & 2) });
    }
  }

  #close(): void {
    if (this.count > this.#first) this.#parts.push({ kind: "strokes", first: this.#first, count: this.count - this.#first });
    this.#first = this.count;
  }

  /** The next world is seen here, over what has been painted and under what follows. */
  opening(): void {
    this.#close();
    this.#parts.push({ kind: "opening" });
  }

  /** What is painted so far will be seen in the water, whose far edge lies at `at`. */
  mirror(at: number, depth: number): void {
    this.#close();
    this.#parts.push({ kind: "mirror", at, depth });
  }

  done(): Painting {
    this.#close();
    return { data: this.#buffer.slice(0, this.count * STRIDE), parts: this.#parts, count: this.count };
  }
}

/** The same colour under both lights. */
export const both = (c: RGB): Tone => [c, c];
