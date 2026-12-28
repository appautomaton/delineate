// Things in the round. A room is set out in centimetres, with one light by day and one by night, and painted as it is
// seen from the window: strokes are laid along each surface, the way a hand follows a form, and each takes the light
// that reaches its place, shadows and all. The light is worked out once, when the world is painted.

import { clamp, type RGB, type Tone } from "./colour.ts";
import type { Painter, Pt, Touch } from "./brush.ts";
import type { Rng } from "./noise.ts";

export type V3 = readonly [number, number, number];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const sum = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const between = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Where a room is seen from: x to the right, y up, z away. */
export class Eye {
  readonly at: V3;
  readonly #sin: number;
  readonly #cos: number;
  readonly #long: number;
  readonly #middle: Pt;
  /** The distance depth is counted against. */
  far = 100;

  constructor(at: V3, down: number, long: number, middle: Pt) {
    this.at = at;
    this.#sin = Math.sin(down);
    this.#cos = Math.cos(down);
    this.#long = long;
    this.#middle = middle;
  }

  away([, y, z]: V3): number {
    return (z - this.at[2]) * this.#cos - (y - this.at[1]) * this.#sin;
  }

  see(p: V3): Pt {
    const z = Math.max(1, this.away(p));
    const y = (p[1] - this.at[1]) * this.#cos + (p[2] - this.at[2]) * this.#sin;
    return [this.#middle[0] + (this.#long * (p[0] - this.at[0])) / z, this.#middle[1] - (this.#long * y) / z];
  }

  #whole: number | null = null;
  #keep = 0;

  /** From here on, things are painted as if all their parts lay `keep` as far from their middle as they do: what the
      eye passes close by must hold together. Without a middle, each part lies where it is. */
  hold(middle?: V3, keep = 0): void {
    this.#whole = null;
    this.#keep = keep;
    if (middle) this.#whole = this.depth(middle);
  }

  #level: number | null = null;

  /** From here on, whatever stands upright lies as far off all the way up as it does at this height, so that a wall and
      what hangs on it move as one. Without a height, each place lies where it is. */
  upright(level: number | null = null): void {
    this.#level = level;
  }

  depth(p: V3): number {
    const own = Math.max(0.05, this.away(this.#level === null ? p : [p[0], this.#level, p[2]]) / this.far);
    return this.#whole === null ? own : this.#whole + (own - this.#whole) * this.#keep;
  }

  /** Units of the picture to a centimetre, there. */
  size(p: V3): number {
    return this.#long / Math.max(1, this.away(p));
  }
}

/** Something that stands in the light's way. */
export type Block = (from: V3, way: V3, reach: number) => boolean;

export const ball = (at: V3, r: V3): Block => (from, way, reach) => {
  const [ox, oy, oz] = [(from[0] - at[0]) / r[0], (from[1] - at[1]) / r[1], (from[2] - at[2]) / r[2]];
  const [dx, dy, dz] = [way[0] / r[0], way[1] / r[1], way[2] / r[2]];
  const a = dx * dx + dy * dy + dz * dz;
  const b = ox * dx + oy * dy + oz * dz;
  const c = ox * ox + oy * oy + oz * oz - 1;
  if (c < 0) return false; // on it or in it: its own shade is its normal's affair
  const q = b * b - a * c;
  if (q < 0) return false;
  const t = (-b - Math.sqrt(q)) / a;
  return t > 0.02 && t < reach;
};

/** An upright drum, or a cone cut short: radius `r0` at height `y0`, `r1` at `y1`. */
export const drum = (x: number, z: number, y0: number, y1: number, r0: number, r1 = r0): Block => (from, way, reach) => {
  // Two crossings of the band of heights, then the closest approach within it.
  const t0 = Math.abs(way[1]) < 1e-6 ? 0 : (y0 - from[1]) / way[1];
  const t1 = Math.abs(way[1]) < 1e-6 ? reach : (y1 - from[1]) / way[1];
  const a = Math.max(0.05, Math.min(t0, t1));
  const b = Math.min(reach, Math.max(t0, t1));
  if (b <= a) return false;
  const [px, pz] = [from[0] - x, from[2] - z];
  const l = way[0] * way[0] + way[2] * way[2];
  const t = l < 1e-9 ? a : clamp(-(px * way[0] + pz * way[2]) / l, a, b);
  const y = from[1] + way[1] * t;
  const r = r0 + (r1 - r0) * clamp((y - y0) / (y1 - y0));
  const [qx, qz] = [px + way[0] * t, pz + way[2] * t];
  if (px * px + pz * pz < r * r * 1.02 && from[1] > y0 && from[1] < y1) return false;
  return qx * qx + qz * qz < r * r;
};

export const box = (lo: V3, hi: V3): Block => (from, way, reach) => {
  let a = 0.05;
  let b = reach;
  for (let i = 0; i < 3; i++) {
    const w = Math.abs(way[i]) < 1e-9 ? 1e-9 : way[i];
    const t0 = (lo[i] - from[i]) / w;
    const t1 = (hi[i] - from[i]) / w;
    a = Math.max(a, Math.min(t0, t1));
    b = Math.min(b, Math.max(t0, t1));
  }
  return b > a;
};

export type Lamp = {
  colour: RGB;
  /** A point it shines from, with a size, or a way it comes from, far off, with a spread. */
  at?: V3;
  from?: V3;
  size: number;
  /** How much of it gets through, towards a place, along a way: a window's panes, say. */
  through?: (p: V3, way: V3) => number;
  /** How many looks are taken at it: more where its shadows are to be seen. */
  looks?: number;
  /** How far light wraps round a soft thing. */
  wrap?: number;
};
export type Fill = { above: RGB; below: RGB; front: RGB };
export type Lighting = { lamps: readonly Lamp[]; fill: Fill };

export type Skin = {
  colour: RGB;
  gloss?: number;
  tight?: number;
  /** Light let through from behind, as by cloth, a leaf or thin porcelain. */
  thin?: number;
  /** How open the place is, 0 to 1. */
  open?: number;
};

const STEPS = [0.8191725134, 0.6710436067, 0.5497004779] as const;

/** The light that leaves a place towards the eye. */
export function light(p: V3, n: V3, skin: Skin, { lamps, fill }: Lighting, blocks: readonly Block[], eye: V3, rand: Rng): RGB {
  const { colour, gloss = 0, tight = 30, thin = 0, open = 1 } = skin;
  const up = n[1] * 0.5 + 0.5;
  const front = Math.max(0, -n[2]);
  const out: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 3; i++) out[i] = colour[i] * open * (fill.below[i] + (fill.above[i] - fill.below[i]) * up + fill.front[i] * front);
  const off = sum(p, n, 0.12);
  const view = unit(sub(eye, p));
  for (const lamp of lamps) {
    const looks = lamp.looks ?? 6;
    let seen = 0;
    let shine = 0;
    let behind = 0;
    // Looks are spread evenly over the lamp, so that a soft edge comes out smooth.
    const turn = [rand(), rand(), rand()];
    for (let k = 0; k < looks; k++) {
      const spread = (i: 0 | 1 | 2) => (((turn[i] + k * STEPS[i]) % 1) - 0.5) * 2 * lamp.size;
      const jitter: V3 = [spread(0), spread(1), spread(2)];
      const to = lamp.at ? sub(sum(lamp.at, jitter), off) : sum(lamp.from!, jitter);
      const far = Math.hypot(to[0], to[1], to[2]);
      const way: V3 = [to[0] / far, to[1] / far, to[2] / far];
      const wrap = lamp.wrap ?? 0.12;
      const facing = (dot(n, way) + wrap) / (1 + wrap);
      if (facing <= 0 && !thin) continue;
      const reach = lamp.at ? far - 0.5 : 900;
      const got = lamp.through ? lamp.through(off, way) : 1;
      if (got <= 0) continue;
      let hidden = false;
      for (const b of blocks) {
        if (b(off, way, reach)) {
          hidden = true;
          break;
        }
      }
      if (hidden) continue;
      const near = lamp.at ? 10000 / (far * far + 60) : 1;
      if (facing > 0) seen += facing * near * got;
      else behind += -facing * near * got;
      if (gloss && facing > 0) shine += Math.max(0, dot(n, unit(sum(way, view)))) ** tight * near * got;
    }
    for (let i = 0; i < 3; i++) out[i] += (lamp.colour[i] * (colour[i] * (seen + behind * thin) + gloss * shine)) / looks;
  }
  return out;
}

export type Surface = (u: number, v: number) => V3;

export function facing(at: Surface, u: number, v: number, h = 0.004): V3 {
  const [a, b] = [at(Math.min(1, u + h), v), at(Math.max(0, u - h), v)];
  const [c, d] = [at(u, Math.min(1, v + h)), at(u, Math.max(0, v - h))];
  return unit(cross(sub(a, b), sub(c, d)));
}

export type Coat = {
  /** Across and along, in units of the picture. */
  wide: number;
  long: number;
  /** How many times over the surface is covered. */
  cover: number;
  /** Follow v rather than u. */
  down?: boolean;
  touch?: Touch;
  /** Paint only where this says so, 0 to 1. */
  where?: (u: number, v: number, p: V3) => number;
  /** Turned from the way of the surface, in turns of u and v. */
  slant?: number;
  /** Split a stroke whose ends differ by more than this, down to a quarter of its length. */
  split?: number;
  /** Where the edge of a shadow runs, near a place, as a way in u and v: strokes there lie along it. */
  along?: (p: V3, reach: number) => readonly [number, number] | null;
};

export type Shade = (p: V3, n: V3, u: number, v: number) => Tone;

/** Lays coats of strokes on a surface, on the side the eye sees. `inward` turns its face the other way. */
export function wrap(p: Painter, eye: Eye, at: Surface, shade: Shade, coats: readonly Coat[], { inward = false, both = false, ground = 1, outline = 1.8 } = {}): void {
  const { rand } = p;
  const G = 14;
  // How much of the picture each part of the surface takes up.
  const cells: { i: number; j: number; area: number }[] = [];
  let total = 0;
  for (let i = 0; i < G; i++) {
    for (let j = 0; j < G; j++) {
      const [a, b, c, d] = [at(i / G, j / G), at((i + 1) / G, j / G), at((i + 1) / G, (j + 1) / G), at(i / G, (j + 1) / G)].map((q) => eye.see(q));
      const area = Math.abs((c[0] - a[0]) * (d[1] - b[1]) - (d[0] - b[0]) * (c[1] - a[1])) / 2;
      cells.push({ i, j, area });
      total += area;
    }
  }
  // A ground first, cell by cell, so that the form is whole before the brush breaks it; then its outline, drawn where
  // it turns from the eye.
  const seen = (u: number, v: number, q = at(u, v)): number => dot(facing(at, u, v), unit(sub(eye.at, q))) * (inward ? -1 : 1);
  if (ground) {
    const [gu, gv] = [Math.round(30 * ground), Math.round(20 * ground)];
    const tone = (u: number, v: number, q: V3): Tone => {
      let face = facing(at, u, v);
      if (dot(face, sub(eye.at, q)) < 0) face = [-face[0], -face[1], -face[2]];
      return shade(q, face, u, v);
    };
    for (let j = 0; j < gv; j++) {
      for (let i = 0; i < gu; i++) {
        const [u, v] = [(i + 0.5) / gu, (j + 0.5) / gv];
        const q = at(u, v);
        const s = seen(u, v, q);
        if (!both && s < -0.02) continue;
        p.cell(eye.see(at(i / gu, j / gv)), eye.see(at((i + 1) / gu, j / gv)), eye.see(at((i + 1) / gu, (j + 1) / gv)), tone(u, v, q), eye.depth(at(u, j / gv)), eye.depth(at(u, (j + 1) / gv)));
      }
    }
    if (!both) {
      const lines: V3[][] = [];
      const m = 96;
      for (let j = 0; j <= 30; j++) {
        const v = clamp(j / 30, 0.002, 0.998);
        const found: V3[] = [];
        for (let i = 0; i < m; i++) {
          const [s0, s1] = [seen(i / m, v), seen((i + 1) / m, v)];
          if (s0 > 0 !== s1 > 0) found.push([(i + s0 / (s0 - s1)) / m, v, s0 > 0 ? -1 : 1]);
        }
        for (const f of found) {
          const near = lines.find((l) => l.at(-1)![2] === f[2] && Math.abs(l.at(-1)![1] - f[1]) < 0.08 && Math.abs(((l.at(-1)![0] - f[0] + 1.5) % 1) - 0.5) < 0.12);
          if (near) near.push(f);
          else lines.push([f]);
        }
      }
      for (const l of lines) {
        if (l.length < 3) continue;
        const pts = l.map(([u, v]) => eye.see(at(u, v)));
        const k = l[Math.floor(l.length / 2)];
        const tones = smoothed(l.map(([u, v, side]) => tone(clamp(u + side * 0.02), v, at(clamp(u + side * 0.02), v))));
        p.line(pts, outline, (t) => tones[Math.round(t * (tones.length - 1))], { depth: eye.depth(at(k[0], k[1])), dry: 0, streak: 0.2, from: 0.8, to: 0.8 });
      }
    }
  }
  for (const coat of coats) {
    const { wide, long, cover, down = false, touch = {}, where, slant = 0, split, along } = coat;
    for (const { i, j, area } of cells) {
      const want = (area * cover) / (wide * long);
      const n = Math.floor(want) + (rand() < want % 1 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const u = (i + rand()) / G;
        const v = (j + rand()) / G;
        const q = at(u, v);
        if (where && rand() > where(u, v, q)) continue;
        let face = facing(at, u, v);
        const toward = dot(face, sub(eye.at, q));
        if (inward) face = [-face[0], -face[1], -face[2]];
        if (both && toward < 0 !== inward) face = [-face[0], -face[1], -face[2]];
        if (!both && (inward ? -toward : toward) < 0) continue;
        const edge = along?.(q, long / eye.size(q) / 2);
        const [du, dv] = edge ?? (down ? [slant, 1] : [1, slant]);
        const h = 0.004;
        // Where the form turns away it is seen narrow, and so is the stroke.
        const turn = Math.abs(dot(face, unit(sub(eye.at, q))));
        const thin = clamp(turn * 2.1, 0.3, 1);
        const [a, b] = [eye.see(at(clamp(u - du * h), clamp(v - dv * h))), eye.see(at(clamp(u + du * h), clamp(v + dv * h)))];
        const speed = Math.hypot(b[0] - a[0], b[1] - a[1]) / (2 * h) || 1;
        const reach = Math.min(0.3, ((long * rand.between(0.7, 1.3) * (edge ? 0.62 : 1)) / speed) * 0.5);
        let full = 1;
        if (!both) {
          const ends = (k: number) => Math.min(seen(clamp(u - du * reach * k), clamp(v - dv * reach * k)), seen(clamp(u + du * reach * k), clamp(v + dv * reach * k)));
          while (full > 0.1 && ends(full) < 0.03) full *= 0.6;
          if (full <= 0.1) continue;
        }
        const put = (t0: number, t1: number, deep: number): void => {
          const f = (t: number): readonly [number, number] => [clamp(u + du * reach * t), clamp(v + dv * reach * t)];
          const m = (t0 + t1) / 2;
          const [mu, mv] = f(m);
          const mid = at(mu, mv);
          if (split && !edge && deep < 2) {
            const tone = (t: number) => {
              const [x, y] = f(t);
              return shade(at(x, y), face, x, y);
            };
            const [s, e] = [tone(t0), tone(t1)];
            const away = Math.max(contrast(s[0], e[0]), contrast(s[1], e[1]));
            if (away > split) {
              put(t0, m, deep + 1);
              put(m, t1, deep + 1);
              return;
            }
          }
          const [A, M, C] = [eye.see(at(...f(t0))), eye.see(mid), eye.see(at(...f(t1)))];
          const B: Pt = [M[0] * 2 - (A[0] + C[0]) / 2, M[1] * 2 - (A[1] + C[1]) / 2];
          p.curve(A, B, C, wide * thin * rand.between(0.75, 1.3) * (deep ? 0.8 : 1) * (edge ? 0.7 : 1), shade(mid, face, mu, mv), { depth: eye.depth(mid), from: 0.7, to: 0.45, ...touch });
        };
        put(-full, full, 0);
      }
    }
  }
}
/** Tones along a line, each softened by its neighbours: a line has one light, not a flicker of them. */
export function smoothed(tones: readonly Tone[], times = 2): Tone[] {
  let now = [...tones];
  for (let k = 0; k < times; k++) {
    now = now.map((t, i) => {
      const [a, b] = [now[Math.max(0, i - 1)], now[Math.min(now.length - 1, i + 1)]];
      const f = (n: 0 | 1): RGB => [0, 1, 2].map((c) => (a[n][c] + 2 * t[n][c] + b[n][c]) / 4) as unknown as RGB;
      return [f(0), f(1)];
    });
  }
  return now;
}

/** One line of the brush over a surface, through places given in its u and v: only where the surface faces the eye,
    unless it is an open one, seen from either side. */
export function drawn(p: Painter, eye: Eye, at: Surface, places: readonly (readonly [number, number])[], width: number | ((t: number) => number), shade: Shade, touch: Touch = {}, open = false): void {
  const w = typeof width === "number" ? () => width : width;
  const n = places.length - 1;
  const { seed = Math.floor(p.rand() * 256) } = touch;
  const pieces: { i: number; q: V3; face: V3; tone: Tone }[] = [];
  for (let i = 0; i < n; i++) {
    const [um, vm] = [(places[i][0] + places[i + 1][0]) / 2, (places[i][1] + places[i + 1][1]) / 2];
    const q = at(um, vm);
    let face = facing(at, um, vm);
    const toward = dot(face, unit(sub(eye.at, q)));
    if (toward < 0.02 && !open) continue;
    if (toward < 0) face = [-face[0], -face[1], -face[2]];
    pieces.push({ i, q, face, tone: shade(q, face, um, vm) });
  }
  const tones = smoothed(pieces.map((piece) => piece.tone));
  for (const [k, { i, q, face }] of pieces.entries()) {
    const [[u0, v0], [u1, v1]] = [places[i], places[i + 1]];
    const [a0, m, c0] = [eye.see(at(u0, v0)), eye.see(q), eye.see(at(u1, v1))];
    // Each piece laps the next a little, so that a bend leaves no nick.
    const a: Pt = i ? [a0[0] + (a0[0] - m[0]) * 0.16, a0[1] + (a0[1] - m[1]) * 0.16] : a0;
    const c: Pt = i < n - 1 ? [c0[0] + (c0[0] - m[0]) * 0.16, c0[1] + (c0[1] - m[1]) * 0.16] : c0;
    const [w0, w1] = [w(i / n), w((i + 1) / n)];
    const wide = Math.max(w0, w1, 1e-5);
    const turn = clamp(Math.abs(dot(face, unit(sub(eye.at, q)))) * 1.8, 0.35, 1);
    p.curve(a, [m[0] * 2 - (a[0] + c[0]) / 2, m[1] * 2 - (a[1] + c[1]) / 2], c, wide * eye.size(q) * turn, tones[k], { depth: eye.depth(q), dry: 0.05, streak: 0.4, ...touch, seed, from: (w0 / wide) * (i ? 1 : (touch.from ?? 1)), to: (w1 / wide) * (i < n - 1 ? 1 : (touch.to ?? 1)), joined: (i ? 1 : 0) + (i < n - 1 ? 2 : 0) });
  }
}

const contrast = (a: RGB, b: RGB): number => {
  const [x, y] = [a[0] + a[1] + a[2], b[0] + b[1] + b[2]];
  return Math.abs(x - y) / (x + y + 0.02);
};

/** A thing turned on a wheel: its radius and height given down its side. */
export const turned = (x: number, z: number, side: (v: number) => readonly [r: number, y: number], turn = 0): Surface => (u, v) => {
  const [r, y] = side(v);
  const a = (u + turn) * Math.PI * 2;
  return [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
};

/** A smooth run through points, each a list of numbers, from 0 to 1. */
export function through(points: readonly (readonly number[])[]): (t: number) => number[] {
  const n = points.length - 1;
  return (t) => {
    const x = clamp(t) * n;
    const i = Math.min(n - 1, Math.floor(x));
    const f = x - i;
    const g = (k: number) => points[Math.max(0, Math.min(n, k))];
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
  };
}

/** A pipe along points, as thick as `r` says. */
export function pipe(points: readonly V3[], r: (t: number) => number): Surface {
  const along = through(points);
  // Its round is measured from the axis it least runs along, the whole way, so that no bend turns it over.
  const runs = [0, 1, 2].map((k) => points.slice(1).reduce((most, q, i) => Math.max(most, Math.abs(unit(sub(q, points[i]))[k])), 0));
  const least = runs.indexOf(Math.min(...runs));
  const axis: V3 = [least === 0 ? 1 : 0, least === 1 ? 1 : 0, least === 2 ? 1 : 0];
  return (u, v) => {
    const c = along(v) as unknown as V3;
    const t = unit(sub(along(Math.min(1, v + 0.01)) as unknown as V3, along(Math.max(0, v - 0.01)) as unknown as V3));
    const s = unit(cross(t, axis));
    const q = cross(s, t);
    const a = u * Math.PI * 2;
    return sum(sum(c, s, Math.cos(a) * r(v)), q, Math.sin(a) * r(v));
  };
}
