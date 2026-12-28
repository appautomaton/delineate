// The site's crayon (footers/crayon), laid down as triangles for the GPU to keep. The hand is the same one: the same
// sheaf of strands, the same colour names, the same tooth. What is new is where its strokes go. A petal or a leaf is
// a surface, at(u, w): u runs across it from -1 to 1, w along it from 0 at the root to 1 at the tip. The strokes
// follow the surface the way it grows, and the surface itself is kept beside them, so the thing that was drawn can
// also stand up from the paper as a solid (plane.ts draws both).
//
// Nothing here touches the page: the drawing is worked out in a worker (grow.ts) and handed over whole.

import { Hand, type Range, type StrokeOptions } from "../../../footers/crayon/hand.ts";
import { catmull, type Pt } from "../../../footers/lib/geometry.ts";
import { INKS, type Ink } from "./palette.ts";

export type Vec3 = [number, number, number];
export type Surface = (u: number, w: number) => Vec3;

export const TAU = Math.PI * 2;
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const xy = (p: readonly number[]): Pt => [p[0], p[1]];

const each = (f: (axis: 0 | 1 | 2) => number): Vec3 => [f(0), f(1), f(2)];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v: Vec3): Vec3 => {
  const l = Math.hypot(...v) || 1;
  return each((k) => v[k] / l);
};
export { cross };

/** Where the light comes from, for the drawn shading and the solid alike. */
export const LIGHT: Vec3 = [-0.5, -0.62, 0.6];
// How fast the hand moves, in drawing units a second.
const SPEED = 5200;

// How a surface is made when it stands in the round (see SOLID_FRAGMENT): what it is, for its texture and its light.
export const KIND = { petal: 0, leaf: 1, stem: 2, part: 3 } as const;

export type Zone = { round: [x: number, y: number, r: number] } | { box: [x0: number, y0: number, x1: number, y1: number] };

/** One plant: where it stands, its share of the plane's triangles, and how it moves. */
export type Plant = {
  index: number;
  x: number;
  y: number;
  high: number;
  // A flower's face, which can turn: its centre, pitch and yaw.
  head?: [x: number, y: number, pitch: number, yaw: number];
  // Where it answers the pointer.
  zone?: Zone;
  // It is drawn by its own clock, which has reached `t` of `lasts`, `pace` times as fast as the page's.
  t: number;
  lasts: number;
  pace: number;
  // It leans on a spring.
  lean: number;
  speed: number;
  stiff: number;
  // How far it stands off the paper, whether it is asked to, and where the change spreads from.
  real: number;
  want: boolean;
  wipe: Pt;
  // Which way its face is turned, and is asked to turn: yaw, pitch.
  look: [number, number];
  aim: [number, number];
  // Its ranges in the two index buffers, strokes and solids.
  strokes: [number, number];
  solids: [number, number];
};

export type PlantOptions = { takes?: number; zone?: Zone };

/** What one plane of the drawing holds: two meshes and the plants they belong to. */
export type Drawing = { plants: Plant[]; strokes: Mesh; solids: Mesh };
export type Mesh = { vertices: Float32Array; indices: Uint32Array };

// Vertices of a stroke: x y, across, half width | along, alpha, born, takes | ink, height, plant, clearing.
export const STROKE_FLOATS = 12;
// Vertices of a solid: x y z | normal | u w | four inks | kind, on the head, height, unused.
export const SOLID_FLOATS = 16;

export class Sheet {
  readonly plants: Plant[] = [];
  readonly vertices: number[] = [];
  readonly indices: number[] = [];
  readonly solidVertices: number[] = [];
  readonly solidIndices: number[] = [];

  /** Draws one plant at (x, y), `high` tall, with a hand of its own. */
  plant(x: number, y: number, high: number, seed: number, draw: (h: CrayonHand) => void, { takes = 3, zone }: PlantOptions = {}): void {
    const plant: Plant = {
      index: this.plants.length, x, y, high, zone, t: -1, lasts: 0, pace: 1, lean: 0, speed: 0, stiff: 34 + (seed % 7) * 4,
      real: 0, want: false, wipe: [x, y], look: [0, 0], aim: [0, 0], strokes: [this.indices.length, 0], solids: [this.solidIndices.length, 0],
    };
    this.plants.push(plant);
    const hand = new CrayonHand(this, plant, seed);
    draw(hand);
    plant.strokes[1] = this.indices.length;
    plant.solids[1] = this.solidIndices.length;
    plant.lasts = hand.clock;
    plant.pace = plant.lasts / takes;
  }

  drawing(): Drawing {
    return {
      plants: this.plants,
      strokes: { vertices: new Float32Array(this.vertices), indices: new Uint32Array(this.indices) },
      solids: { vertices: new Float32Array(this.solidVertices), indices: new Uint32Array(this.solidIndices) },
    };
  }
}

export type CrayonOptions = StrokeOptions & {
  // How hard the hand presses, along the stroke from 0 to 1.
  press?: (t: number) => number;
};
export type LaneOptions = CrayonOptions & {
  // How many lanes the hand colours before it lifts.
  lanes?: number;
};
export type RimOptions = { width?: number; n?: number; weight?: Range; alpha?: Range; again?: number };
export type BodyOptions = {
  main: Ink;
  dark?: Ink;
  deep?: Ink;
  under?: Ink;
  kind?: number;
  // Given in the flower's own space, to turn with its face; otherwise in the page's.
  head?: boolean;
};

// Resamples a path to even steps, keeping its end.
function even(pts: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [pts[0]];
  let carry = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[a, b], [c, d]] = [pts[i], pts[i + 1]];
    const s = Math.hypot(c - a, d - b);
    if (!s) continue;
    let t = step - carry;
    for (; t <= s; t += step) out.push([a + ((c - a) * t) / s, b + ((d - b) * t) / s]);
    carry = s - (t - step);
  }
  const [end, last] = [pts.at(-1)!, out.at(-1)!];
  if (last[0] !== end[0] || last[1] !== end[1]) out.push(end);
  return out;
}

export class CrayonHand extends Hand {
  readonly plant: Plant;
  readonly #sheet: Sheet;
  // How high up its plant a stroke counts as being, for the sway, where that is not simply how high it lies: a leaf
  // moves as one with the stem it grows from.
  #high: number | null = null;

  constructor(sheet: Sheet, plant: Plant, seed: number) {
    super(seed, 0);
    this.#sheet = sheet;
    this.plant = plant;
  }

  height(y: number): number {
    return this.#high ?? clamp((this.plant.y - y) / this.plant.high, 0, 1.2);
  }

  /** Everything drawn by `draw` sways as one, as if it all lay at height `high`. */
  asOne(high: number, draw: () => void): void {
    this.#high = high;
    draw();
    this.#high = null;
  }

  #vertex(...floats: number[]): number {
    const { vertices } = this.#sheet;
    vertices.push(...floats);
    return vertices.length / STROKE_FLOATS - 1;
  }

  // The kit's stroke, each strand a ribbon of triangles that knows when the hand reached it.
  override stroke(points: readonly (Pt | Vec3)[], colour: string, opts: CrayonOptions = {}): void {
    const { width = 10, n = 5, weight = [1.3, 2.6], alpha = [0.5, 0.9], wander = 0.8, step = 7, press } = opts;
    if (points.length < 2) return;
    const pts = even(points.map(xy), step);
    const count = pts.length;
    if (count < 2) return;
    const ink = INKS.indexOf(colour as Ink);
    if (ink < 0) throw new Error(`no crayon called ${colour}`);
    const { rng } = this;
    const { indices } = this.#sheet;
    let length = 0;
    for (let i = 1; i < count; i++) length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const [born, takes] = [this.clock, length / SPEED + 0.012];
    this.clock = born + takes;
    const normals = pts.map((_, i): Pt => {
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(count - 1, i + 1)]];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    });
    for (let k = 0; k < n; k++) {
      const off = (n > 1 ? k / (n - 1) - 0.5 : 0) * width * rng.uniform(0.7, 1);
      const [phase, rate] = [rng.uniform(0, 6.3), (rng.uniform(0.04, 0.1) * step) / 5];
      const edge = Math.abs(off) / (width / 2 + 1e-6);
      const lo = Math.trunc(count * rng.uniform(0, 0.12) * edge);
      const hi = Math.max(lo + 2, count - Math.trunc(count * rng.uniform(0, 0.12) * edge));
      const half = rng.uniform(...weight) / 2;
      const base = rng.uniform(...alpha) * (1 - 0.35 * edge);
      const [phase2, rate2] = [rng.uniform(0, 6.3), (rng.uniform(0.1, 0.24) * step) / 5];
      const line: { x: number; y: number; along: number; alpha: number }[] = [];
      for (let i = lo; i < Math.min(count, hi); i++) {
        const w = off + wander * width * 0.14 * Math.sin(i * rate + phase);
        const along = i / (count - 1);
        line.push({
          x: pts[i][0] + normals[i][0] * w + rng.uniform(-0.3, 0.3),
          y: pts[i][1] + normals[i][1] * w + rng.uniform(-0.3, 0.3),
          along,
          alpha: base * (0.86 + 0.22 * Math.sin(i * rate2 + phase2)) * (press ? press(along) : 1),
        });
      }
      let last = -1;
      for (let i = 0; i < line.length; i++) {
        const [p, q, at] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)], line[i]];
        const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        const reach = half + 0.55; // room for a soft edge
        const [ex, ey] = [(-(q.y - p.y) / d) * reach, ((q.x - p.x) / d) * reach];
        const rest = [half, at.along, at.alpha, born, takes, ink, this.height(at.y), this.plant.index, 0];
        const v = this.#vertex(at.x + ex, at.y + ey, 1, ...rest);
        this.#vertex(at.x - ex, at.y - ey, -1, ...rest);
        if (last >= 0) indices.push(last, last + 1, v, last + 1, v + 1, v);
        last = v;
      }
    }
  }

  /** Clean paper under a shape, so what lies nearer hides what lies behind it. */
  clear(flat: Surface, across = 14, along = 10, alpha = 0.96): void {
    const { indices } = this.#sheet;
    let first = -1;
    for (let j = 0; j <= along; j++) {
      for (let i = 0; i <= across; i++) {
        const [x, y] = flat((i / across) * 2 - 1, j / along);
        const v = this.#vertex(x, y, 0, 0, 0, alpha, this.clock, 0.1, 0, this.height(y), this.plant.index, 1);
        if (first < 0) first = v;
      }
    }
    grid(indices, first, across, along);
  }

  /** Colours a surface along the way it grows, up one lane and down the next. `span` says from where to where each
      lane runs, or nothing, to leave the paper bare. */
  along(flat: Surface, colour: Ink, lanes: number, span: (u: number, lane: number) => [number, number] | null, opts: LaneOptions = {}): void {
    let run: Pt[] = [];
    let count = 0;
    let up = true;
    const lift = () => {
      if (run.length > 2) this.stroke(catmull(run, 2), colour, opts);
      run = [];
      count = 0;
    };
    for (let i = 0; i < lanes; i++) {
      const u = -0.965 + (1.93 * (i + 0.5)) / lanes + this.rng.uniform(-0.3, 0.3) / lanes;
      const s = span(u, i);
      if (!s || s[1] - s[0] < 0.05) {
        lift();
        continue;
      }
      const pts: Pt[] = [];
      for (let k = 0; k <= 6; k++) {
        const w = mix(s[0], s[1], k / 6);
        pts.push(xy(flat(clamp(u + ((k / 6 - 0.5) * 0.7) / lanes, -0.97, 0.97), clamp(w, 0, 0.985))));
      }
      run.push(...(up ? pts : pts.reverse()));
      up = !up;
      if (++count >= (opts.lanes ?? 5)) lift();
    }
    lift();
  }

  /** The outline: broken where the light falls, pressed where `tone` says the surface turns from it, and gone over
      once more in part. */
  rim(flat: Surface, colour: Ink, { width = 3, n = 3, weight = [1, 1.9], alpha = [0.55, 0.9], again = 0.5 }: RimOptions = {}, tone?: (u: number, w: number) => number): void {
    const pts: Pt[] = [];
    const dark: number[] = [];
    const add = (u: number, w: number) => {
      pts.push(xy(flat(u, w)));
      dark.push(tone ? tone(u * 0.92, w * 0.95) : 0.6);
    };
    for (let k = 0; k <= 16; k++) add(-1, k / 16);
    for (let k = 1; k <= 36; k++) add(-1 + k / 18, 1);
    for (let k = 15; k >= 0; k--) add(1, k / 16);
    const cut = this.rng.randrange(8) + 14;
    const end = pts.length - 1;
    for (const [a, b] of [[0, cut + 3], [cut, cut + 24], [cut + 21, end]]) {
      const stop = Math.min(end, b);
      if (b - a > 1) this.stroke(pts.slice(a, stop + 1), colour, { width, n, weight, alpha, step: 6, press: (t) => 0.55 + 0.6 * dark[Math.min(end, a + Math.round(t * (stop - a)))] });
    }
    if (this.rng.random() < again) {
      const a = this.rng.randrange(20) + 4;
      const off = this.rng.uniform(0.8, 2);
      this.stroke(pts.slice(a, a + 26).map(([x, y]): Pt => [x + off, y - off * 0.6]), colour, { width: 1.4, n: 1, weight: [0.8, 1.3], alpha: [0.4, 0.65], step: 6 });
    }
  }

  /** How dark a surface is, 0 to 1, by how far it turns from the light. */
  shade(flat: Surface): (u: number, w: number) => number {
    return (u, w) => {
      let n = normalAt(flat, u, w, 0.015);
      if (n[2] < 0) n = each((k) => -n[k]);
      return clamp(1.02 - 1.15 * (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]));
    };
  }

  /** The surface itself, kept for when the plant stands up. */
  body(at: Surface, across: number, along: number, { main, dark = main, deep = "paper", under = main, kind = KIND.petal, head = false }: BodyOptions): void {
    const { solidVertices, solidIndices } = this.#sheet;
    const first = solidVertices.length / SOLID_FLOATS;
    const inks = [main, dark, deep, under].map((c) => INKS.indexOf(c));
    for (let j = 0; j <= along; j++) {
      for (let i = 0; i <= across; i++) {
        const [u, w] = [(i / across) * 2 - 1, j / along];
        const p = at(u, w);
        solidVertices.push(...p, ...normalAt(at, u, w, 0.012), u, w, ...inks, kind, head ? 1 : 0, this.height(head ? this.plant.head![1] : p[1]), 0);
      }
    }
    grid(solidIndices, first, across, along);
  }

  /** A round stem along `pts`, `r` thick, or as thick as r(w) says. */
  tube(pts: readonly Vec3[], r: number | ((w: number) => number), { sides = 8, steps = pts.length - 1, ...look }: BodyOptions & { sides?: number; steps?: number }): void {
    const last = pts.length - 1;
    const on = (w: number): Vec3 => {
      const x = clamp(w) * last;
      const i = Math.min(last - 1, Math.trunc(x));
      return each((k) => mix(pts[i][k], pts[i + 1][k], x - i));
    };
    const at: Surface = (u, w) => {
      const p = on(w);
      const [a, b] = [on(w - 0.5 / last), on(w + 0.5 / last)];
      const t = unit(each((k) => b[k] - a[k]));
      const s = unit(Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [-t[1], t[0], 0]);
      const c = cross(t, s);
      const [q, thick] = [u * Math.PI, typeof r === "number" ? r : r(w)];
      return each((k) => p[k] + (s[k] * Math.cos(q) + c[k] * Math.sin(q)) * thick);
    };
    this.body(at, sides, steps, { kind: KIND.stem, ...look });
  }

  ball([x, y, z]: Vec3, r: number, look: BodyOptions): void {
    const at: Surface = (u, w) => {
      const [a, q] = [u * Math.PI, w * Math.PI];
      return [x + r * Math.sin(q) * Math.cos(a), y + r * Math.sin(q) * Math.sin(a), z + r * Math.cos(q) * 0.8];
    };
    this.body(at, 6, 4, { kind: KIND.part, ...look });
  }
}

function normalAt(at: Surface, u: number, w: number, h: number): Vec3 {
  const [a, b, c, d] = [at(Math.min(1, u + h), w), at(Math.max(-1, u - h), w), at(u, Math.min(1, w + h)), at(u, Math.max(0, w - h))];
  return unit(cross(each((k) => a[k] - b[k]), each((k) => c[k] - d[k])));
}

// Two triangles to each cell of a grid of vertices laid row by row from `first`.
function grid(indices: number[], first: number, across: number, along: number): void {
  for (let j = 0; j < along; j++) {
    for (let i = 0; i < across; i++) {
      const a = first + j * (across + 1) + i;
      const b = a + across + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
}
