// What the hand knows how to paint: a plane, a range of hills, firs, leaves, reeds. Each takes its colours as a function
// of place, so that the world's one light and its air reach every stroke.

import { clamp, fade, lerp, smooth, type RGB, type Tone } from "./colour.ts";
import type { Painter, Pt, Touch } from "./brush.ts";
import { crest, fbm, noise } from "./noise.ts";

const noise1 = (x: number) => noise(x, x * 0.37 + 5.1);

export type Quad = readonly [Pt, Pt, Pt, Pt];

/** A point on a four-cornered plane: u along its top and bottom, v down it. */
export const on = ([a, b, c, d]: Quad, u: number, v: number): Pt => [
  lerp(lerp(a[0], b[0], u), lerp(d[0], c[0], u), v),
  lerp(lerp(a[1], b[1], u), lerp(d[1], c[1], u), v),
];

/** Covers a plane in rows of strokes laid along it, each coloured where it falls. */
export function plane(p: Painter, q: Quad, rows: number, length: number, tone: (u: number, v: number) => Tone, touch: Touch & { over?: number; rough?: number; upright?: boolean } = {}): void {
  const { over = 1.5, rough = 1, upright = false, ...rest } = touch;
  const { rand } = p;
  const at = (u: number, v: number) => (upright ? on(q, v, u) : on(q, u, v));
  const span = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const deep = span(at(0.5, 0), at(0.5, 1)) / rows;
  // The ground of it, so nothing shows between the strokes.
  const ground = Math.max(1, Math.min(rows, 8));
  for (let r = 0; r < ground; r++) {
    const v = (r + 0.5) / ground;
    for (let k = 0; k < 3; k++) {
      const [a, b] = upright ? [v, (k + 0.5) / 3] : [(k + 0.5) / 3, v];
      p.stroke(at(k / 3, v), at((k + 1) / 3, v), ((deep * rows) / ground) * 1.04, tone(a, b), { ...rest, brush: "flat" });
    }
  }
  for (let r = 0; r < rows; r++) {
    const v0 = (r + 0.5) / rows;
    const wide = span(at(0, v0), at(1, v0));
    const step = length / wide;
    for (let u = -rand() * step * 0.6; u < 1; u += step * rand.between(0.55, 0.95)) {
      const v = clamp(v0 + (rand.normal() * 0.18 * rough) / rows, 0.02, 0.98);
      const [u0, u1] = [clamp(u), clamp(u + step * rand.between(0.8, 1.25))];
      if (u1 - u0 < step * 0.15) continue;
      const [a, b] = upright ? [v, clamp((u0 + u1) / 2)] : [clamp((u0 + u1) / 2), v];
      p.stroke(at(u0, v), at(u1, clamp(v + (rand.normal() * 0.1 * rough) / rows)), deep * over, tone(a, b), rest, rand.normal() * 0.012 * rough);
    }
  }
}

export type Air = (x: number, y: number) => Tone;
/** A colour seen through so much air. */
export const through = (air: Tone, c: Tone, clear: number): Tone => [fade(air[0], c[0], clear), fade(air[1], c[1], clear)];
export const mixed = (a: Tone, b: Tone, t: number): Tone => [fade(a[0], b[0], t), fade(a[1], b[1], t)];
export const lit = (a: Tone, k: number, kNight = k): Tone => [[a[0][0] * k, a[0][1] * k, a[0][2] * k], [a[1][0] * kNight, a[1][1] * kNight, a[1][2] * kNight]];
export const plus = (a: Tone, day: RGB, night: RGB): Tone => [
  [a[0][0] + day[0], a[0][1] + day[1], a[0][2] + day[2]],
  [a[1][0] + night[0], a[1][1] + night[1], a[1][2] + night[2]],
];
/** The small differences a hand leaves between one stroke and the next. */
export const hand = (p: Painter, c: Tone, value: number, warmth = value * 0.5): Tone => {
  const [k, w] = [1 + p.rand.normal() * value, p.rand.normal() * warmth];
  const f = (x: RGB): RGB => [x[0] * k * (1 + w), x[1] * k, x[2] * k * (1 - w)];
  return [f(c[0]), f(c[1])];
};

export type Peak = { at: Pt; high: number; steep: number };
export type Massif = {
  from: number;
  to: number;
  /** Where its foot is seen, and the peaks it is built of: each at a place across and back, so high, falling so steeply. */
  foot: number;
  peaks: readonly Peak[];
  /** How rough the rock is, in units. */
  rough: number;
  depth: number;
  size: number;
  /** The colour of a place: how its slope meets the light by day and by night (-1 to 1), how steep it is, how high, and where. */
  tone: (x: number, y: number, day: number, night: number, steep: number, high: number) => Tone;
  day: readonly [number, number, number];
  night: readonly [number, number, number];
  /** The range itself: another number, other mountains. */
  seed: number;
};

/** Mountains, built before they are painted: peaks and the arêtes between them, cut by gullies, seen from the ground,
    lit, and painted with strokes that fall the way a stone would. */
export function massif(p: Painter, { from, to, foot, peaks, rough, depth, size, tone, day, night, seed }: Massif): void {
  const { rand } = p;
  const far = 520;
  const height = (x: number, z: number): number => {
    const wx = x + (fbm(x / 120 + seed, z / 120, 3) - 0.5) * 150;
    const wz = z + (fbm(x / 120 - seed, z / 120 + 9, 3) - 0.5) * 150;
    let h = 0;
    for (const { at: [px, pz], high, steep } of peaks) h = Math.max(h, high - Math.hypot(wx - px, (wz - pz) * 0.8) * steep);
    const k = Math.min(1, h / 90);
    return h + (crest(x / 130 + seed, z / 110, 5) - 0.42) * rough * k + (crest(x / 34, z / 30 + seed, 3) - 0.4) * rough * 0.2 * k;
  };
  const near = (z: number) => 1 / (1 + (z / far) * 0.55);
  const mid = (from + to) / 2;
  // For each column of the picture, what is seen from the foot up.
  const step = 5;
  const columns: { y: number; z: number }[][] = [];
  for (let x = from; x <= to; x += step) {
    const seen: { y: number; z: number }[] = [{ y: foot, z: 0 }];
    for (let z = 0; z <= far; z += 6) {
      const k = near(z);
      const y = foot - height(mid + (x - mid) / k, z) * k - z * 0.02;
      if (y < seen.at(-1)!.y - 0.4) seen.push({ y, z });
    }
    columns.push(seen);
  }
  // The skyline, with the crumbs taken off it: what is left is peaks and the lines between them.
  const line = columns.map((c) => c.at(-1)!.y);
  for (let k = 0; k < 2; k++) line.forEach((y, i) => { if (i && i < line.length - 1 && y < Math.min(line[i - 1], line[i + 1]) - 3.5) line[i] = Math.min(line[i - 1], line[i + 1]) - 3.5; });
  const sky = (x: number): number => {
    const f = clamp((x - from) / step, 0, line.length - 1.001);
    return lerp(line[Math.floor(f)], line[Math.floor(f) + 1], f % 1);
  };
  const at = (x: number, y: number): { z: number; top: number } => {
    const column = columns[clamp(Math.round((x - from) / step), 0, columns.length - 1)];
    let i = 1;
    while (i < column.length - 1 && column[i].y > y) i++;
    const [a, b] = [column[i - 1], column[Math.min(i, column.length - 1)]];
    return { z: b === a ? a.z : lerp(a.z, b.z, clamp((a.y - y) / (a.y - b.y + 1e-6))), top: sky(x) };
  };
  const look = (x: number, y: number) => {
    const { z, top } = at(x, y);
    const k = near(z);
    const X = mid + (x - mid) / k;
    const h = height(X, z);
    const [gx, gz] = [(height(X + 5, z) - height(X - 5, z)) / 10, (height(X, z + 5) - height(X, z - 5)) / 10];
    const l = Math.hypot(gx, 1, gz);
    const n = [-gx / l, 1 / l, -gz / l];
    const dot = (v: readonly number[]) => n[0] * v[0] + n[1] * v[1] + n[2] * v[2];
    return { top, h, steep: Math.hypot(gx, gz), day: dot(day), night: dot(night), fall: Math.atan2((gx * gx + gz * gz) * k + 0.25, -gx * k) };
  };
  const put = (x: number, y: number, w: number, long: number, alpha: number): void => {
    const s = look(x, y);
    const angle = s.fall + rand.normal() * 0.12;
    const [dx, dy] = [(Math.cos(angle) * long) / 2, (Math.sin(angle) * long) / 2];
    // The brush is set down under the skyline and drawn away from it, so that no end of a stroke stands up there.
    const over = Math.max(0, sky(x - dx) + w * 0.62 - (y - dy), sky(x + dx) + w * 0.62 - (y + dy));
    const yy = y + over;
    p.stroke([x - dx, yy - dy], [x + dx, yy + dy], w, hand(p, tone(x, yy, s.day, s.night, s.steep, s.h), 0.03, 0.02), { depth, alpha, from: 0.55, to: 0.2, dry: 0.35, streak: 0.4 }, rand.normal() * 0.05);
  };
  // Its ground: columns of exact cells.
  for (let i = 0; i + 2 < columns.length; i += 2) {
    const x = from + i * step;
    const [ta, tb] = [line[i] + 1.5, line[i + 2] + 1.5];
    const n = Math.max(2, Math.ceil((foot - Math.min(ta, tb)) / 13));
    for (let j = 0; j < n; j++) {
      const f = (t: number, j_: number) => lerp(t, foot + 20, j_ / n);
      const s = look(x + step, lerp((ta + tb) / 2, foot, (j + 0.5) / n));
      p.cell([x, f(ta, j)], [x + step * 2, f(tb, j)], [x + step * 2, f(tb, j + 1)], tone(x + step, lerp((ta + tb) / 2, foot, (j + 0.5) / n), s.day, s.night, s.steep, s.h), depth);
    }
  }
  for (const [w, cover] of [[size, 1.3], [size * 0.55, 1.5], [size * 0.3, 1.1]] as const) {
    const n = ((to - from) * 190 * cover) / (w * w * 3.4);
    for (let i = 0; i < n; i++) {
      const x = rand.between(from, to);
      const { top } = at(x, 0);
      put(x, top + w * 0.4 + (foot - top) * rand() ** 1.25, w * rand.between(0.7, 1.2), w * rand.between(2.4, 4.6), 0.92);
    }
  }
  // The skyline, drawn along in one line, lit where it turns to the light.
  for (let i = 0; i + 1 < line.length; i++) {
    const x = from + (i + 0.5) * step;
    const y = (line[i] + line[i + 1]) / 2;
    const s = look(x, y + 4);
    const slope = (line[i + 1] - line[i]) / step;
    // A slope that climbs to the right faces left, to the light.
    const facing = clamp(0.5 - slope * 0.7);
    p.stroke([from + i * step - 0.4, line[i] + 1.3], [from + (i + 1) * step + 0.4, line[i + 1] + 1.3], 3.4, tone(x, y, Math.max(s.day, facing * 0.9 - 0.2), Math.max(s.night, facing * 1.1 - 0.2), s.steep, s.h), { depth, from: 1, to: 1, dry: 0, streak: 0.1, joined: 3 });
  }
}

export type Forest = {
  from: number;
  to: number;
  /** Where its top is seen, and its foot. */
  ridge: (x: number) => number;
  foot: number;
  depth: number;
  tree: number;
  /** The colour of a tree: `light` on the side it turns to us, `down` how far down the hill it stands. */
  tone: (x: number, y: number, light: number, down: number) => Tone;
};

/** A wooded hill: row before row of small firs, each a touch or two, the near ones over the far. */
export function forest(p: Painter, { from, to, ridge, foot, depth, tree, tone }: Forest): void {
  const { rand } = p;
  const seed = rand() * 50;
  const step = tree * 1.6;
  for (let x = from; x < to; x += step) {
    const [a, b] = [ridge(x), ridge(x + step)];
    const n = Math.max(1, Math.ceil((foot - Math.min(a, b)) / (tree * 1.4)));
    for (let j = 0; j < n; j++) {
      const f = (t: number, k: number) => lerp(t, foot + 14, k / n);
      p.cell([x, f(a, j)], [x + step, f(b, j)], [x + step, f(b, j + 1)], tone(x + step / 2, f((a + b) / 2, j + 0.5), 0.3, (j + 0.5) / n), depth);
    }
  }
  // Folds in the hill, each with a lit shoulder.
  const fold = (x: number, t: number) => fbm(x / (tree * 11) + seed, t * 2.4 + x / (tree * 40), 3);
  const rows = 11;
  for (let r = 0; r < rows * 0.72; r++) {
    for (let x = from + rand() * tree; x < to; x += tree * rand.between(0.34, 0.62)) {
      const top = ridge(x);
      const t = (r + rand.between(-0.3, 0.6)) / rows;
      const y = lerp(top + tree * 0.3, foot, clamp(t));
      const h = tree * rand.between(0.65, 1.35) * lerp(0.85, 1.15, clamp(t));
      const light = clamp(0.5 + (fold(x + tree * 1.6, t) - fold(x - tree * 1.6, t)) * -3.4 + rand.normal() * 0.1);
      const lean = rand.normal() * h * 0.03;
      p.stroke([x + lean, y - h], [x, y + h * 0.12], h * rand.between(0.34, 0.46), hand(p, tone(x, y - h * 0.4, light * 0.7, clamp(t)), 0.05), { depth, from: 0.04, to: 0.85, dry: 0.3, streak: 0.5 });
      if (light > 0.42) p.stroke([x + lean - h * 0.02, y - h * 0.94], [x - h * 0.13, y - h * 0.1], h * 0.17, hand(p, tone(x, y - h * 0.4, light, clamp(t)), 0.05), { depth, from: 0.05, to: 0.6, dry: 0.5 });
    }
  }
}

/** A fir, from its point down: `tone(side, down)` colours a bough by the side it is on (-1 left, 1 right) and its height. */
export function fir(p: Painter, x: number, y: number, high: number, tone: (side: number, down: number) => Tone, touch: Touch = {}, detail = 1): void {
  const { rand } = p;
  const lean = rand.normal() * high * 0.018;
  const top: Pt = [x + lean, y - high];
  const girth = rand.between(0.17, 0.25);
  p.line([[x, y], [x + lean * 0.4, y - high * 0.5], top], (t) => high * lerp(0.032, 0.006, t), tone(0.4, 0.7), { ...touch, brush: "body" });
  // The mass of it first, dark, so that no light shows between the boughs near the trunk.
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const s = high * girth * (0.02 + 0.74 * t);
    const top = y - high * (0.93 - t * 0.86);
    for (const side of [-1, 1]) p.stroke([x + lean * (1 - t), top], [x + side * s, top + high * 0.03 + s * 0.5], high * (0.012 + 0.1 * t), hand(p, tone(side * 0.2 + 0.4, t), 0.05), { brush: "body", from: 0.7, to: 0.3, ...touch });
  }
  const tiers = Math.max(5, Math.round((7 + high * 0.2) * detail));
  for (let i = 0; i < tiers; i++) {
    const t = (i + rand.between(0.1, 0.7)) / tiers;
    const spread = high * girth * (0.10 + 0.95 * t ** 0.85) * rand.between(0.66, 1.12);
    const yy = y - high * (1 - t * 0.93);
    const cx = x + lean * (1 - t);
    const thick = high * lerp(0.03, 0.062, t) * (detail > 1 ? 0.8 : 1);
    for (const side of rand.chance(0.5) ? [1, -1] : [-1, 1]) {
      const s = spread * rand.between(0.8, 1.15);
      const drop = s * rand.between(0.32, 0.62);
      p.curve([cx, yy - thick * 0.4], [cx + side * s * 0.55, yy + drop * 0.25], [cx + side * s, yy + drop], thick, hand(p, tone(side, t), 0.09), { brush: "body", from: 0.9, to: 0.12, dry: 0.45, ...touch });
      if (detail >= 1 && high > 26) {
        for (let k = 0; k < 2 * detail; k++) {
          const q = rand.between(0.3, 1);
          p.dab(cx + side * s * q, yy + drop * q * q + thick * 0.4, thick * 1.5, thick * 0.42, Math.PI / 2 - side * 0.5 + rand.normal() * 0.3, hand(p, tone(side, t + 0.05), 0.14), { ...touch, brush: "body", from: 0.8, to: 0.05 });
        }
      }
    }
  }
}

/** How a leaf is lit: by how much of the light it takes, 0 to 1, where it hangs, and whether the light comes through it. */
export type LeafTone = (light: number, x: number, y: number, through: boolean) => Tone;

/** One maple leaf, from where its stalk joins it: five points, two of them small, turned and foreshortened as it hangs. */
export function maple(p: Painter, x: number, y: number, size: number, angle: number, tone: Tone, touch: Touch = {}, fine = 1): void {
  const { rand } = p;
  const squash = rand.between(0.45, 1);
  const skew = rand.normal() * 0.25;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const q = (u: number, v: number): Pt => {
    const w = v * squash + u * skew * (1 - squash);
    return [x + (u * c - w * s) * size, y + (u * s + w * c) * size];
  };
  const dark = hand(p, lit(tone, 0.72), 0.05);
  p.line([q(-0.62, 0.1), q(-0.3, -0.03), q(0.02, 0)], size * 0.035, lit(tone, 0.55), { ...touch, brush: "line", from: 0.6, to: 1 });
  for (const [turn, long, wide] of [[2.05, 0.5, 0.34], [-2.05, 0.5, 0.34], [1.02, 0.86, 0.46], [-1.02, 0.86, 0.46], [0, 1.04, 0.56]] as const) {
    const [u, v] = [Math.cos(turn) * long, Math.sin(turn) * long];
    const t = hand(p, turn < 0 ? dark : tone, 0.06);
    p.stroke(q(-0.05 * u, -0.05 * v), q(u, v), size * wide * lerp(squash, 1, Math.abs(Math.cos(turn))), t, { ...touch, brush: "leaf", from: 0.44, to: 0.28 });
    if (fine && long > 0.6) {
      // The teeth on each side of a point.
      for (const side of [-1, 1]) {
        const a = turn + side * 0.42;
        p.stroke(q(u * 0.42, v * 0.42), q(u * 0.42 + Math.cos(a) * long * 0.38, v * 0.42 + Math.sin(a) * long * 0.38), size * wide * 0.4, t, { ...touch, brush: "leaf", from: 0.4, to: 0.2 });
      }
      p.stroke(q(0, 0), q(u * 0.86, v * 0.86), size * 0.024, lit(tone, 0.6), { ...touch, brush: "line", from: 1, to: 0.2, alpha: 0.7 });
    }
  }
}

export type Leaves = {
  at: Pt;
  /** Half its width and height. */
  size: Pt;
  count: number;
  leaf: number;
  tone: LeafTone;
  touch?: Touch;
  /** The way the light comes from. */
  from?: Pt;
  /** The way leaves hang. */
  hang?: number;
  clumps?: number;
  /** How many of them are drawn as maple leaves, 0 to 1; and how many the light comes through. */
  maples?: number;
  through?: number;
  /** How solid the mass behind them is, 0 to 1. */
  mass?: number;
};

/** A mass of leaves: first the mass, in a few broad touches, then the leaves that stand out of it, each clump lit on the
    side the light comes from, some with the light coming through them, and a few loose at the edge. */
export function leaves(p: Painter, { at: [cx, cy], size: [rx, ry], count, leaf, tone, touch = {}, from = [-0.7, -0.7], hang = 0.6, clumps = 9, maples = 0, through = 0.16, mass = 1 }: Leaves): void {
  const { rand } = p;
  const balls = Array.from({ length: clumps }, () => {
    const [a, r] = [rand() * 6.283, Math.sqrt(rand()) * 0.8];
    return { x: cx + Math.cos(a) * r * rx, y: cy + Math.sin(a) * r * ry, r: rand.between(0.26, 0.56) };
  }).sort((a, b) => b.y - a.y);
  const each = Math.ceil(count / clumps);
  for (const b of balls) {
    const whole = ((b.x - cx) * from[0]) / rx + ((b.y - cy) * from[1]) / ry;
    for (let i = 0; i < 7; i++) {
      const [a, r] = [rand() * 6.283, Math.sqrt(rand()) * 0.62];
      const [nx, ny] = [Math.cos(a) * r, Math.sin(a) * r];
      const l = clamp(0.24 + (nx * from[0] + ny * from[1]) * 0.4 + whole * 0.18);
      const s = Math.min(b.r * rx, b.r * ry * 1.4) * rand.between(0.55, 1) * (0.5 + 0.5 * mass);
      p.dab(b.x + nx * b.r * rx, b.y + ny * b.r * ry, s * 1.5, s, hang * Math.PI + rand.normal() * 0.6, hand(p, tone(l, b.x, b.y, false), 0.07), { brush: "body", dry: 0.5, from: 0.5, to: 0.3, ...touch, alpha: (touch.alpha ?? 1) * 0.92 }, rand.normal() * 0.2);
    }
    const put: { x: number; y: number; light: number; edge: number }[] = [];
    for (let i = 0; i < each; i++) {
      const [a, r] = [rand() * 6.283, Math.sqrt(rand()) * 1.16];
      const [nx, ny] = [Math.cos(a) * r, Math.sin(a) * r];
      put.push({ x: b.x + nx * b.r * rx, y: b.y + ny * b.r * ry, light: clamp(0.46 + (nx * from[0] + ny * from[1]) * 0.44 + whole * 0.2 + rand.normal() * 0.1), edge: r });
    }
    // The dark lie under the light.
    for (const { x, y, light, edge } of put.sort((a, b) => a.light - b.light)) {
      const s = leaf * rand.between(0.5, 1.35) * (edge > 0.95 ? 0.8 : 1);
      const angle = Math.PI * hang + rand.normal() * 0.8;
      const shone = light > 0.4 && rand.chance(through);
      const c = hand(p, tone(light, x, y, shone), 0.08);
      if (rand.chance(maples)) maple(p, x, y, s * 0.72, angle, c, touch, leaf > 9 ? 1 : 0);
      else p.dab(x, y, s, s * rand.between(0.24, 0.66), angle, c, { ...touch, brush: "leaf" }, rand.normal() * 0.3);
    }
  }
}

/** Branches that part and part again, thinner each time. Returns where they end. */
export function branch(p: Painter, x: number, y: number, angle: number, long: number, thick: number, parts: number, tone: (x: number, y: number, thick: number) => Tone, touch: Touch = {}, droop = 0): Pt[] {
  const { rand } = p;
  const pts: Pt[] = [[x, y]];
  let a = angle;
  const n = 5;
  let [px, py] = [x, y];
  for (let i = 0; i < n; i++) {
    a += rand.normal() * 0.13 + droop * Math.cos(a) * 0.12;
    px += (Math.cos(a) * long) / n;
    py += (Math.sin(a) * long) / n;
    pts.push([px, py]);
  }
  p.line(pts, (t) => thick * lerp(1, 0.55, t), (t) => tone(lerp(x, px, t), lerp(y, py, t), thick), { brush: "body", streak: 0.6, dry: 0, joined: 3, ...touch });
  if (parts <= 0) return [[px, py]];
  const ends: Pt[] = [];
  const forks = rand.chance(0.35) ? 3 : 2;
  for (let i = 0; i < forks; i++) {
    const turn = (i - (forks - 1) / 2) * rand.between(0.55, 0.95) + rand.normal() * 0.15;
    ends.push(...branch(p, px - Math.cos(a) * thick * 0.4, py - Math.sin(a) * thick * 0.4, a + turn, long * rand.between(0.62, 0.84), thick * 0.56, parts - 1, tone, touch, droop));
  }
  if (rand.chance(0.6)) {
    const [mx, my] = pts[3];
    ends.push(...branch(p, mx, my, a + (rand.chance(0.5) ? 1 : -1) * rand.between(0.5, 1), long * 0.5, thick * 0.4, Math.max(0, parts - 2), tone, touch, droop));
  }
  return ends;
}

/** A blade of grass or reed, bent by its own weight. */
export function blade(p: Painter, x: number, y: number, high: number, lean: number, thick: number, tone: Tone | ((t: number) => Tone), touch: Touch = {}, bend = 0.5): Pt {
  const pts: Pt[] = [];
  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    pts.push([x + lean * high * (0.35 * t + bend * t * t * t), y - high * (t - 0.22 * Math.abs(lean) * bend * t * t * t)]);
  }
  p.line(pts, (t) => thick * (t < 0.2 ? lerp(0.7, 1, t / 0.2) : lerp(1, 0.06, ((t - 0.2) / 0.8) ** 1.6)), tone, { brush: "body", dry: 0.05, streak: 0.5, ...touch });
  return pts[5];
}

/** A bank of mist: soft strokes that thin out to nothing. */
export function mist(p: Painter, from: Pt, to: Pt, count: number, size: Pt, tone: (x: number, y: number) => Tone, alpha: number, alphaNight: number, touch: Touch = {}): void {
  const { rand } = p;
  for (let i = 0; i < count; i++) {
    const x = rand.between(from[0], to[0]);
    const y = (from[1] + to[1]) / 2 + rand.normal() * 0.5 * (to[1] - from[1]) * 0.5;
    const long = size[0] * rand.between(0.6, 1.5);
    const k = rand.between(0.5, 1.2);
    p.dab(x, y, long, size[1] * rand.between(0.6, 1.5), rand.normal() * 0.03, tone(x, y), { brush: "air", alpha: alpha * k, alphaNight: alphaNight * k, streak: 0.8, sway: [0.35 * 32 * rand(), 1], ...touch }, rand.normal() * 0.02);
  }
}

export type Cloud = {
  /** The middle of its foot. */
  at: Pt;
  wide: number;
  high: number;
  /** How many billows it is built of, and how large the largest is, against its height. */
  count: number;
  billow?: number;
  /** The way the light comes from. */
  from: Pt;
  tone: (light: number, x: number, y: number) => Tone;
  touch?: Touch;
  /** How soon its foot thins out: 0 for a flat foot that is whole. */
  thin?: number;
};

/** A heaped cloud. It is built first, billow upon billow, each budding smaller ones on its upper side; then painted as a
    form in the light, with strokes that go round its billows. */
export function cumulus(p: Painter, { at: [cx, cy], wide, high, count, billow = 0.3, from, tone, touch = {}, thin = 0.3 }: Cloud): void {
  const { rand } = p;
  const seed = rand() * 90;
  type Ball = { x: number; y: number; z: number; r: number };
  const roof = (x: number) => high * Math.max(0, 1 - Math.abs((x - cx) / wide) ** 2.2) ** 0.8 * (0.35 + 1.15 * noise1(x / (wide * 0.5) + seed));
  const balls: Ball[] = [];
  const bud = (b: Ball, n: number): void => {
    balls.push(b);
    if (n <= 0 || b.r < high * 0.035) return;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + rand.normal() * 1.25;
      const r = b.r * rand.between(0.34, 0.6);
      bud({ x: b.x + Math.cos(a) * b.r * 0.84, y: b.y + Math.sin(a) * b.r * 0.8, z: b.z + b.r * rand.between(0.1, 0.5), r }, n - 1);
    }
  };
  for (let i = 0; i < count; i++) {
    const x = cx + (((i + rand()) / count) * 2 - 1) * wide * 0.92;
    const top = roof(x);
    // From the foot up, so that no billow stands on nothing.
    for (let up = 0; up < top; ) {
      const r = high * billow * rand.between(0.55, 1) * (0.5 + 0.5 * (top / high)) * (1 - 0.35 * (up / high));
      bud({ x: x + rand.normal() * r * 0.5, y: cy - up - r * 0.2, z: rand() * high * 0.2, r }, 2);
      up += r * 0.95;
    }
  }
  // Found by where they are, so that each place asks only the few that reach it.
  const side = high * 0.16;
  const near = new Map<string, Ball[]>();
  for (const b of balls) for (let i = Math.floor((b.x - b.r) / side); i <= Math.floor((b.x + b.r) / side); i++) for (let j = Math.floor((b.y - b.r) / side); j <= Math.floor((b.y + b.r) / side); j++) {
    const k = `${i},${j}`;
    const here = near.get(k);
    if (here) here.push(b);
    else near.set(k, [b]);
  }
  const height = (x: number, y: number): number => {
    let z = -1;
    for (const b of near.get(`${Math.floor(x / side)},${Math.floor(y / side)}`) ?? []) {
      const q = b.r * b.r - (x - b.x) ** 2 - (y - b.y) ** 2;
      if (q > 0) z = Math.max(z, b.z + Math.sqrt(q));
    }
    return z;
  };
  const l = Math.hypot(from[0], from[1], 0.5);
  const [lx, ly, lz] = [from[0] / l, from[1] / l, 0.5 / l];
  const s = high * 0.012;
  const look = (x: number, y: number): { light: number; round: number } => {
    const z = height(x, y);
    const f = (a: number, b: number) => { const h = height(a, b); return h < 0 ? z - s * 2 : h; };
    const [gx, gy] = [(f(x + s, y) - f(x - s, y)) / (2 * s), (f(x, y + s) - f(x, y - s)) / (2 * s)];
    const m = Math.hypot(gx, gy, 1);
    const up = clamp((cy - y) / high);
    const face = (-gx * lx - gy * ly + lz) / m;
    // A crease keeps the light out.
    const w = s * 5;
    const crease = clamp(((f(x + w, y) + f(x - w, y) + f(x, y + w) + f(x, y - w)) / 4 - z) / (w * 1.4));
    // Its foot is flat, and in its own shade.
    return { light: clamp(0.12 + face * 0.54 + 0.25 * smooth(0, 0.55, up) - crease * 0.36), round: Math.atan2(gx, -gy) };
  };
  const [x0, x1, y0, y1] = [cx - wide * 1.15, cx + wide * 1.15, cy - high * 1.5, cy];
  const area = (x1 - x0) * (y1 - y0);
  // Its ground, so that no sky shows between the strokes.
  const g = high * 0.05;
  for (let y = y0; y < y1; y += g) for (let x = x0; x < x1; x += g) {
    const [mx, my] = [x + g / 2, y + g / 2];
    if (height(mx, my) < 0 || height(x, y) < 0 || height(x + g, y) < 0 || height(x, y + g) < 0 || height(x + g, y + g) < 0) continue;
    p.dab(mx, my, g * 1.5, g * 1.5, 0, tone(look(mx, my).light, mx, my), { ...touch, from: 0.9, to: 0.9, dry: 0, alpha: (touch.alpha ?? 1) * (thin ? smooth(0, thin * high, cy - my) : 1) });
  }
  for (const [w, long, cover, strong] of [[0.13, 1.4, 2, 0.8], [0.075, 1.7, 2.6, 0.7], [0.042, 2.1, 2.6, 0.7], [0.022, 2.4, 1.6, 0.75]] as const) {
    const W = high * w;
    const n = Math.min(26000, (area * cover) / (W * W * long));
    for (let i = 0; i < n; i++) {
      const [x, y] = [rand.between(x0, x1), rand.between(y0, y1)];
      if (height(x, y) < 0) continue;
      const { light, round } = look(x, y);
      const [dx, dy] = [(Math.cos(round) * W * long) / 2, (Math.sin(round) * W * long) / 2];
      // Nothing of a stroke may stand outside the cloud, but at the edge itself, where the brush is small.
      const h = W * 0.36;
      if (height(x + dx, y + dy) < 0 || height(x - dx, y - dy) < 0 || height(x - h, y - h) < 0 || height(x + h, y - h) < 0) continue;
      const foot = thin ? smooth(0, thin * high, cy - y + rand.normal() * 0.08 * high) : 1;
      p.stroke([x - dx, y - dy], [x + dx, y + dy], W * rand.between(0.75, 1.2), hand(p, tone(light, x, y), 0.012, 0.01), { from: 0.7, to: 0.55, dry: 0.25, streak: 0.22, ...touch, alpha: (touch.alpha ?? 1) * strong * foot }, 0.1);
    }
  }
}

/** A hill's line: long swells and short ones, about `y`, as high as `high`. */
export const hills = (seed: number, y: number, high: number, wide: number) => (x: number): number =>
  y - high * (fbm(x / wide + seed, seed * 1.7, 3) * 1.5 - 0.25);



/** The fox, who goes ahead. It sits, seen from the side and a little behind, facing left (or right, if `turn` is -1):
    `tone` colours it from shade to light, `pale` its breast and the tip of its tail. `size` is its height. */
export function fox(p: Painter, x: number, y: number, size: number, tone: (light: number) => Tone, pale: (light: number) => Tone, touch: Touch = {}, turn = 1, up = 0): void {
  const s = size / 100;
  const q = (px: number, py: number): Pt => [x + px * s * turn, y + py * s];
  const body = { brush: "body", dry: 0.12, streak: 0.55, ...touch } as const;
  const fur = (n: number, a: Pt, b: Pt, wide: number, long: number, angle: number, c: (l: number) => Tone, l0: number, l1: number): void => {
    for (let i = 0; i < n; i++) {
      const t = p.rand();
      p.dab(lerp(a[0], b[0], t) + p.rand.normal() * wide * s, lerp(a[1], b[1], t) + p.rand.normal() * wide * s * 0.7, long * s * p.rand.between(0.7, 1.3), 2.4 * s, angle + p.rand.normal() * 0.25, hand(p, c(lerp(l0, l1, p.rand())), 0.07), { ...body, from: 0.6, to: 0.04 });
    }
  };
  // The tail, laid round behind, thick, its tip pale.
  p.line([q(30, -8), q(48, -4), q(64, -7), q(76, -17), q(82, -29)], (t) => 19 * s * (0.55 + 0.6 * Math.sin(t * 2.7)), (t) => (t > 0.72 ? pale(0.55) : tone(0.34)), { ...body, from: 0.6, to: 0.1 });
  fur(24, q(36, -10), q(66, -13), 5, 17, turn > 0 ? -0.3 : 0.3, tone, 0.2, 0.8);
  fur(12, q(74, -20), q(82, -30), 4, 13, turn > 0 ? -1 : 1, pale, 0.4, 1);
  // Haunch, back and breast.
  p.line([q(24, -2), q(27, -22), q(16, -44), q(3, -58), q(-3, -66)], (t) => 40 * s * (1 - 0.52 * t), tone(0.42), { ...body, from: 0.8, to: 0.8 });
  p.dab(...q(20, -16), 40 * s, 32 * s, 1.35 * turn, tone(0.36), body);
  p.line([q(-6, -3), q(-9, -20), q(-10, -40), q(-9, -56)], (t) => 13 * s * (0.7 + 0.5 * t), pale(0.5), { ...body, from: 0.7 });
  // Forelegs, dark-stockinged.
  for (const [dx, l] of [[-5, 0.2], [-11, 0.34]] as const) p.line([q(dx, -34), q(dx - 1.6, -16), q(dx - 2, -2), q(dx - 6, 0)], (t) => 7.4 * s * (1 - 0.35 * t), (t) => (t > 0.45 ? tone(0) : tone(l)), { ...body, to: 0.6 });
  fur(30, q(26, -14), q(8, -50), 7, 16, turn > 0 ? 1.95 : 1.2, tone, 0.22, 0.66);
  fur(9, q(30, -26), q(10, -60), 2, 13, turn > 0 ? 1.95 : 1.2, tone, 0.7, 1);
  fur(12, q(-8, -24), q(-8, -52), 3, 12, turn > 0 ? 1.8 : 1.35, pale, 0.4, 1);
  // The head, held up.
  const h = (px: number, py: number): Pt => {
    const [c, n] = [Math.cos(up), Math.sin(up)];
    return q(-8 + px * c + py * n, -70 - px * n + py * c);
  };
  for (const [ex, l] of [[8, 0.16], [-1, 0.5]] as const) {
    p.stroke(h(ex, -6), h(ex + 3, -27), 10 * s, tone(l), { ...body, from: 1, to: 0.08 });
    p.stroke(h(ex + 0.6, -10), h(ex + 2.8, -25), 4 * s, tone(0), { ...body, from: 0.9, to: 0.05 });
  }
  p.dab(...h(1, -3), 25 * s, 20 * s, (0.1 - up) * turn, tone(0.55), body);
  p.line([h(-2, -2), h(-12, 0.6), h(-24, 4.4)], (t) => 14 * s * (1 - 0.74 * t), tone(0.62), { ...body, from: 1, to: 0.6 });
  p.line([h(2, 6), h(-8, 5), h(-20, 6)], (t) => 8 * s * (1 - 0.6 * t), pale(0.62), { ...body, from: 0.8, to: 0.4 });
  p.dab(...h(-24.6, 4), 4 * s, 3.4 * s, 0, tone(-0.3), { ...body, brush: "leaf" });
  p.stroke(h(-7.4, -3.4), h(-3.4, -4.6), 1.9 * s, tone(-0.3), { ...body, brush: "line" });
}

export { clamp, lerp, smooth };
