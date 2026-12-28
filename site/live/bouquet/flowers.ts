// How each kind of flower in the opening is drawn: its parts as surfaces in the flower's own space, seen from where it
// faces, and coloured from the furthest part to the nearest.

import { catmull, type Pt } from "../../../footers/lib/geometry.ts";
import { KIND, TAU, clamp, mix, smooth, xy, type CrayonHand, type RimOptions, type Surface, type Vec3 } from "./crayon.ts";
import type { Ink } from "./palette.ts";

type View = (p: Vec3) => Vec3;

// A flower's face: its own space, z towards the reader, tipped back by `pitch` and turned by `yaw`, at (cx, cy). The
// turn is the shader's too (SOLID_VERTEX), so a flower stands up exactly where it was drawn.
function face(h: CrayonHand, cx: number, cy: number, pitch: number, yaw: number): View {
  h.plant.head = [cx, cy, pitch, yaw];
  const [cp, sp, cw, sw] = [Math.cos(pitch), Math.sin(pitch), Math.cos(yaw), Math.sin(yaw)];
  return ([x, y, z]) => {
    const [y2, z2] = [y * cp - z * sp, y * sp + z * cp];
    const [x3, z3] = [x * cw + z2 * sw, -x * sw + z2 * cw];
    const k = 1 + z3 * 0.0006;
    return [cx + x3 * k, cy + y2 * k, z3];
  };
}

type Bend = {
  // Where it leaves the heart: how far out, how high.
  r0?: number;
  z0?: number;
  // The angles it leaves at and ends at: 0 lies flat, + rises, - falls back.
  a: number;
  b: number;
  // Its half width along its length, and how it is hollowed, waved and notched.
  half: (w: number) => number;
  trough?: number;
  wave?: (u: number, w: number) => number;
  notch?: (u: number) => number;
};

// A petal `long`, growing towards the angle `turn` round the heart, bent evenly along its length.
function bent(turn: number, long: number, { r0 = 0, z0 = 0, a, b, half, trough = 0, wave = () => 0, notch = () => 0 }: Bend): Surface {
  const bend = b - a || 1e-4;
  const [ct, st] = [Math.cos(turn), Math.sin(turn)];
  return (u, w) => {
    const v = w * (1 - notch(u));
    const q = a + bend * v;
    const up = long * (trough * u * u * Math.sin(Math.PI * Math.min(1, v + 0.12)) + wave(u, v));
    const r = r0 + (long * (Math.sin(q) - Math.sin(a))) / bend - Math.sin(q) * up;
    const z = z0 + (long * (Math.cos(a) - Math.cos(q))) / bend + Math.cos(q) * up;
    const s = u * long * half(v);
    return [r * ct - s * st, r * st + s * ct, z];
  };
}

// A lance-shaped outline, widest at `peak`.
const lance = (peak: number, wide: number, tip: number) => (w: number) =>
  wide * Math.sin(Math.PI * clamp(w * 0.985 + 0.012) ** (Math.log(0.5) / Math.log(peak))) ** tip;

const flat3 = (pts: readonly Pt[], z: number) => pts.map(([x, y]): Vec3 => [x, y, z]);

/** A blade of grass from (x, y), `up` high and leaning `bend` at its tip. */
export function grass(h: CrayonHand, x: number, y: number, up: number, bend: number): void {
  const line = catmull([[x, y], [x + bend * 0.15, y - up * 0.55], [x + bend, y - up]], 10);
  h.stroke(line, "olive", { width: 4, n: 4, weight: [1.2, 2.2], alpha: [0.5, 0.85], press: (t) => 1 - t * 0.35 });
  h.tube(flat3(line, -30), (t) => 2.4 * (1 - t * 0.85), { main: "olive", dark: "pine", sides: 5, steps: 24 });
}

export type StemOptions = { hairs?: number; taper?: number; light?: Ink; dark?: Ink };

export function stem(h: CrayonHand, through: readonly Pt[], w: number, { hairs = 0, taper = 0.1, light = "olive", dark = "pine" }: StemOptions = {}): void {
  const line = catmull(through, 10);
  const beside = (k: number) =>
    line.map((p, i): Pt => {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] - ((b[1] - a[1]) / d) * k, p[1] + ((b[0] - a[0]) / d) * k];
    });
  h.tube(flat3(line, -30), (t) => w * (0.56 - taper * t), { main: "green", dark: "pine", under: light, steps: 40 });
  h.stroke(line, "green", { width: w, n: Math.max(3, Math.round(w * 0.6)), weight: [1.3, 2.4], alpha: [0.55, 0.9] });
  h.stroke(beside(-w * 0.3), light, { width: w * 0.3, n: 2, weight: [1, 1.8], alpha: [0.4, 0.7] });
  h.stroke(beside(w * 0.42), dark, { width: w * 0.25, n: 2, weight: [0.9, 1.6], alpha: [0.45, 0.75] });
  for (let k = 0; k < hairs; k++) {
    const i = h.rng.randrange(line.length - 2) + 1;
    const side = h.rng.random() < 0.5 ? -1 : 1;
    const [x, y] = beside(side * w * 0.5)[i];
    const l = h.rng.uniform(5, 9);
    const hair: Pt[] = [[x, y], [x + side * l * 0.8, y - l * 0.3], [x + side * l, y - l * 0.2]];
    h.tube(hair.map(([a, b], j): Vec3 => [a, b, [-30, -26, -24][j]]), 0.35, { main: "sage", sides: 3, steps: 2 });
    h.stroke(hair, "pine", { width: 1, n: 1, weight: [0.7, 1.1], alpha: [0.4, 0.7], step: 4 });
  }
}

export type LeafOptions = { main?: Ink; second?: Ink; light?: Ink; gap?: number };

// A leaf coloured from the rib outward, each half at its own slant, so the halves meet in a herringbone and the rib is
// the paper left between them.
export function leaf(h: CrayonHand, from: Pt, bend: Pt, to: Pt, wide: number, { main = "green", second = "pine", light = "olive", gap = 8 }: LeafOptions = {}): void {
  const spine = (t: number): Pt => {
    const u = 1 - t;
    return [u * u * from[0] + 2 * u * t * bend[0] + t * t * to[0], u * u * from[1] + 2 * u * t * bend[1] + t * t * to[1]];
  };
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  // The half that lies away from the light is seen a little foreshortened.
  const flat: Surface = (u, w) => {
    const [p, a, b] = [spine(w), spine(Math.max(0, w - 0.01)), spine(Math.min(1, w + 0.01))];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const outline = Math.sin(Math.PI * clamp(w * 0.98 + 0.01) ** 0.78) ** 0.9;
    const s = u * wide * outline * (u > 0 ? 0.8 : 1) * (1 + 0.05 * Math.sin(w * 13 + u * 2));
    return [p[0] - ((b[1] - a[1]) / d) * s, p[1] + ((b[0] - a[0]) / d) * s, 0];
  };
  const half = (side: number, colour: Ink, spacing: number, look: { width: number; n: number; weight: [number, number]; alpha: [number, number] }, keep: (w: number) => number = () => 1) => {
    const n = Math.round(long / spacing);
    let run: Pt[] = [];
    const lift = () => {
      if (run.length > 2) h.stroke(run, colour, look);
      run = [];
    };
    for (let k = 0; k < n; k++) {
      const w = 0.03 + (0.9 * k) / n;
      if (h.rng.random() > keep(w)) {
        lift();
        continue;
      }
      const rib = xy(flat(side * 0.07, w));
      const middle = xy(flat(side * 0.5, w + 0.065));
      const edge = xy(flat(side * h.rng.uniform(0.86, 0.98), Math.min(0.99, w + 0.15)));
      run.push(...(k % 2 ? [edge, middle, rib] : [rib, middle, edge]));
      if (run.length >= 18) lift();
    }
    lift();
  };
  h.asOne(0.45 * h.height(to[1]) + 0.05, () => {
    h.clear(flat, 8, 14);
    h.body((u, w) => {
      const [x, y] = flat(u, w);
      return [x, y, -18 + Math.abs(u) * wide * 0.42 + wide * 0.18 * Math.sin(w * 6)];
    }, 12, 28, { main, dark: second, under: light, kind: KIND.leaf });
    half(-1, main, gap, { width: 7, n: 4, weight: [1.6, 3], alpha: [0.6, 0.95] });
    half(1, light, gap, { width: 7, n: 4, weight: [1.6, 3], alpha: [0.5, 0.85] });
    half(1, main, gap * 1.35, { width: 5, n: 3, weight: [1.3, 2.4], alpha: [0.45, 0.75] });
    half(-1, second, gap * 1.5, { width: 5, n: 3, weight: [1.2, 2.2], alpha: [0.45, 0.75] }, (w) => 1.05 - w * 0.7);
    h.rim(flat, second, { width: 2.4, n: 2, weight: [1, 1.7], alpha: [0.5, 0.85], again: 0.3 });
  });
}

type PetalLook = {
  under?: Ink; // a warm layer first
  main: Ink;
  dark: Ink; // where it turns from the light
  deep?: Ink; // a blotch at its root
  edge?: Ink;
  lanes: number;
  width?: number;
  over?: number; // darker, or lighter, than the light alone would have it
  reach?: number; // how far from the root the dark comes
  tips?: number; // how far short of the tip the colour may stop
  rim?: RimOptions;
  bare?: boolean; // its body is made elsewhere
  fine?: boolean; // large enough to need a finer body
};

// A petal: clean paper, a warm underlayer, the colour, the dark where it turns from the light, and its outline.
function petal(h: CrayonHand, view: View, at: Surface, look: PetalLook): void {
  const { under, main, dark, deep, edge = dark, lanes, width = 9, over = 0, reach = 0.5, tips = 0.02, rim, bare, fine } = look;
  const { rng } = h;
  const root = 0.05;
  const flat: Surface = (u, w) => view(at(u, w));
  const shade = h.shade(flat);
  const tone = (u: number, w: number) => clamp(shade(u, w) + over);
  h.clear(flat);
  if (!bare) h.body(at, fine ? 56 : 26, fine ? 34 : 18, { main, dark, deep, under: under ?? main, head: !!h.plant.head });
  if (under) h.along(flat, under, Math.round(lanes * 0.7), () => [root + rng.uniform(0.05, 0.2), 0.97 - rng.uniform(0, 0.1)], { width: width * 1.2, n: 4, weight: [1.8, 3.2], alpha: [0.3, 0.55] });
  // Where the light falls full, some lanes stop short and let the paper through.
  h.along(flat, main, lanes, (u, i) => (tone(u, 0.72) < 0.2 && rng.random() < 0.55 ? [root, rng.uniform(0.4, 0.66)] : [root + (i % 2) * 0.07, 0.985 - rng.uniform(0, tips + 0.03)]), { width, n: 5, weight: [1.5, 2.9], alpha: [0.52, 0.9] });
  h.along(flat, dark, Math.round(lanes * 0.9), (u) => {
    let w = 0.1;
    while (w < 0.95 && tone(u, w) + (reach - w) * 0.9 > 0.5) w += 0.05;
    return [root, w + rng.uniform(-0.09, 0.06)];
  }, { width: width * 0.7, n: 4, weight: [1.3, 2.6], alpha: [0.46, 0.82], lanes: 4 });
  for (let k = 0; k < 3; k++) {
    const [u, w] = [rng.uniform(-0.8, 0.8), rng.uniform(0.45, 0.7)];
    if (tone(u, w + 0.1) > 0.42) h.stroke([0, 0.5, 1].map((t) => flat(clamp(u + t * 0.05, -1, 1), Math.min(0.97, w + t * 0.25))), dark, { width: 3, n: 2, weight: [1, 1.8], alpha: [0.35, 0.6] });
  }
  if (deep) h.along(flat, deep, Math.round(lanes * 0.7), () => [root, rng.uniform(0.22, 0.36)], { width: width * 0.7, n: 4, weight: [1.3, 2.4], alpha: [0.55, 0.85], lanes: 3 });
  h.rim(flat, edge, rim, tone);
}

type Part = { at: Surface; look: PetalLook; lift?: number; signal?: boolean };

// The parts of a flower from the furthest to the nearest, `lift` bringing one forward of where it lies.
const heap = (view: View, parts: Part[]) =>
  parts.map((p) => ({ ...p, z: view(p.at(0, 0.75))[2] + (p.lift ?? 0) })).sort((a, b) => a.z - b.z);

export type Pose = { pitch: number; yaw: number };

// The poppy, opened wide and turned a little up. Silk creases run into the heart; the heart is where the work goes.
export function poppy(h: CrayonHand, x: number, y: number, R: number, { pitch, yaw, turn, n = 5, fine = 1 }: Pose & { turn: number; n?: number; fine?: number }): void {
  const view = face(h, x, y, pitch, yaw);
  const { rng } = h;
  const large = R > 100;
  const [dark, deep] = ["maroon", "graphite"] as const;
  const parts: Part[] = [];
  for (let k = 0; k < n; k++) {
    const inner = k % 2 === 1;
    const at = turn + (k / n) * TAU + rng.uniform(-0.1, 0.1);
    const [p1, p2] = [rng.uniform(0, 6), rng.uniform(0, 6)];
    const long = R * (inner ? 0.98 : 1.1) * rng.uniform(0.96, 1.05);
    parts.push({
      at: bent(at, long, {
        r0: R * 0.05, z0: inner ? R * 0.07 : 0, a: inner ? 0.52 : 0.34, b: inner ? 0.1 : -0.34, trough: 0.14,
        half: (w) => 0.12 + 0.6 * Math.sin(Math.PI * Math.min(1, 0.07 + w * 0.74)) ** 0.85,
        notch: (u) => 0.1 * u * u + 0.03 * Math.sin(u * 6 + p1) + 0.016 * Math.sin(u * 15 + p2),
        wave: (u, w) => w * w * (0.05 * Math.sin(u * 7 + p1) + 0.022 * Math.sin(u * 17 + p2)),
      }),
      lift: inner ? R * 0.22 : 0,
      look: { under: "glow", main: "red", dark, deep, lanes: Math.round((R / 7.6) * fine), width: large ? 10 : 7, over: inner ? -0.04 : 0.08, fine: large },
    });
  }
  for (const p of heap(view, parts)) petal(h, view, p.at, p.look);

  // The heart: a green pod under its dark rays, in two rings of stamens.
  const own = (a: number, q: number, z: number): Vec3 => [Math.cos(a) * R * q, Math.sin(a) * R * q, R * z];
  const seen = (a: number, q: number, z: number) => view(own(a, q, z));
  const rings = large ? [[46, 0.24, 0.37, 0.13], [34, 0.17, 0.28, 0.2]] : [[20, 0.18, 0.34, 0.14]];
  for (const [count, from, to, z] of rings) {
    for (let k = 0; k < count; k++) {
      const a = (k / count) * TAU + rng.uniform(-0.06, 0.06);
      const q = rng.uniform(to * 0.86, to * 1.12);
      const sway = a + rng.uniform(-0.05, 0.05);
      const rise = z + rng.uniform(-0.02, 0.04);
      const [foot, tip] = [seen(a, from * 0.6, 0.08), seen(sway, q, rise)];
      const other = k % 4 === 0;
      h.tube([own(a, 0.07, 0.05), own(a, q * 0.6, rise * 1.02), own(sway, q, rise)], R * 0.0042, { main: deep, dark, sides: 4, steps: 4, head: true });
      h.ball(own(sway, q, rise), R * 0.017, { main: other ? "violet" : deep, dark: deep, head: true });
      h.stroke([foot, [(foot[0] + tip[0]) / 2, (foot[1] + tip[1]) / 2 - 2], tip], "anther", { width: 1, n: 1, weight: [0.8, 1.4], alpha: [0.55, 0.85], step: 5 });
      h.stroke([[tip[0] - 1.6, tip[1] - 0.8], [tip[0] + 1.8, tip[1] + 0.9]], other ? "violet" : "anther", { width: large ? 2.4 : 1.4, n: 2, weight: large ? [2, 3.2] : [1.4, 2.2], alpha: [0.75, 1], step: 2 });
    }
  }
  h.clear((u, w) => seen(u * Math.PI, 0.125 * w, 0.24 + 0.05 * (1 - w * w)), 20, 3);
  h.body((u, w) => {
    const q = w < 0.5 ? 0.15 * (1 - 0.25 * (1 - w * 2)) : 0.15 * (1 - (w - 0.5) * 2);
    const z = w < 0.5 ? 0.04 + w * 0.42 : 0.25 + 0.04 * Math.sin((w - 0.5) * Math.PI);
    return own(u * Math.PI, q, z);
  }, 26, 16, { main: "sage", dark: "pine", kind: KIND.part, head: true });
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU;
    h.tube([own(a, 0.012, 0.298), own(a, 0.08, 0.288), own(a, 0.148, 0.256)], R * 0.009, { main: deep, dark: "violet", sides: 5, steps: 5, head: true });
  }
  h.stroke(Array.from({ length: 90 }, (_, k) => seen((k / 90) * TAU * 4, 0.115 * (1 - k / 100), 0.27)), "sage", { width: 4, n: 4, weight: [1.6, 2.8], alpha: [0.6, 0.95], step: 4 });
  h.stroke(Array.from({ length: 30 }, (_, k) => seen((k / 29) * TAU * 1.06, 0.125, 0.24)), "pine", { width: 2, n: 2, weight: [1.2, 2], alpha: [0.7, 0.95], step: 4 });
  for (let k = 0; k < 9; k++) h.stroke([seen((k / 9) * TAU, 0.012, 0.29), seen((k / 9) * TAU, 0.108, 0.26)], "graphite", { width: large ? 1.8 : 1, n: large ? 2 : 1, weight: [1, 1.8], alpha: [0.7, 0.95], step: 3 });
}

const onPage: View = (p) => p;

// A poppy's bud hung from the crook of its stem, split to show the red.
export function bud(h: CrayonHand, x: number, y: number, R: number, angle: number): void {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const round = (w: number) => R * 0.6 * Math.sin(Math.PI * (0.06 + 0.88 * w)) ** 0.75;
  const at = (grown: number): Surface => (u, w) => {
    const [l, q] = [(w - 0.5) * R * 2.1 * grown, u * round(w) * grown];
    return [x + c * l - s * q, y + s * l + c * q, Math.cos(u * 1.3) * R * 0.5];
  };
  h.body((u, w) => {
    const [a, q, l] = [u * Math.PI, round(w), (w - 0.5) * R * 2.1];
    return [x + c * l - s * Math.sin(a) * q, y + s * l + c * Math.sin(a) * q, Math.cos(a) * q];
  }, 24, 18, { main: "green", dark: "pine", under: "olive", kind: KIND.stem });
  petal(h, onPage, at(1), { bare: true, under: "olive", main: "green", dark: "pine", lanes: 7, width: 5 });
  const slit: Surface = (u, w) => at(1)(0.1 + u * 0.16 * Math.sin(Math.PI * w), 0.16 + w * 0.76);
  h.clear(slit, 4, 8);
  h.along(slit, "red", 3, () => [0.04, 0.96], { width: 3.4, n: 4, weight: [1.3, 2.4], alpha: [0.7, 1] });
  for (let k = 0; k < 26; k++) {
    const [u, w] = [h.rng.uniform(-1, 1), h.rng.uniform(0.08, 0.92)];
    const [p, q] = [at(1)(u, w), at(1.24)(u, w)];
    h.stroke([p, [q[0], q[1] + 1]], "pine", { width: 1, n: 1, weight: [0.7, 1.1], alpha: [0.4, 0.7], step: 4 });
  }
}

// The king protea, small here and pale, its bracts closing about a dome of silk.
export function protea(h: CrayonHand, x: number, y: number, R: number, { pitch, yaw }: Pose): void {
  const view = face(h, x, y, pitch, yaw);
  const { rng } = h;
  const parts: Part[] = [];
  const rank = (n: number, long: number, a: number, b: number, wide: number, turn: number, lift: number, over: number) => {
    for (let k = 0; k < n; k++) {
      const at = turn + (k / n) * TAU + rng.uniform(-0.06, 0.06);
      const j = rng.uniform(-0.07, 0.07);
      parts.push({
        at: bent(at, long * R * rng.uniform(0.94, 1.06), { r0: R * 0.2, a: a + j, b: b + j, half: lance(0.44, wide, 0.8), trough: 0.18 }),
        lift: lift * R,
        look: { under: "veil", main: "pink", dark: "red", edge: "maroon", lanes: 5, width: 6, reach: 0.3, tips: 0.1, over, rim: { width: 2.2, n: 2, weight: [0.9, 1.6], again: 0.2 } },
      });
    }
  };
  rank(11, 0.9, 0.02, 0.34, 0.185, 0, -0.2, 0.1);
  rank(11, 0.78, 0.46, 0.82, 0.185, 0.28, 0.02, 0.02);
  rank(9, 0.56, 0.84, 1.14, 0.2, 0.1, 0.14, -0.05);

  const dome = (r: number, base: number): Surface => (u, w) => [Math.cos(u * Math.PI) * R * r * w, Math.sin(u * Math.PI) * R * r * w, R * (base + 0.46 * Math.sqrt(Math.max(0, 1 - w * w)))];
  const seen: Surface = (u, w) => view(dome(0.33, 0.12)(u, w));
  const silk = () => {
    h.clear(seen, 24, 6);
    h.body(dome(0.32, 0.1), 28, 14, { main: "wheat", dark: "pink", kind: KIND.part, head: true });
    // Hairs laid in a sunflower's spiral, so they cover the dome evenly.
    for (let k = 0; k < 420; k++) {
      const q = Math.sqrt((k + 0.5) / 420);
      const a = k * 2.39996;
      const on = (r: number, out: number): Vec3 => [Math.cos(a) * R * 0.325 * r * out, Math.sin(a) * R * 0.325 * r * out, R * (0.12 + 0.46 * Math.sqrt(Math.max(0, 1 - r * r))) * out];
      h.tube([on(q, 1), on(Math.max(0, q - 0.1), 1.06), on(Math.max(0, q - 0.24), 1.08)], R * 0.007, { main: q > 0.7 ? "pink" : "wheat", dark: "pink", sides: 3, steps: 2, head: true });
    }
    for (let k = 0; k < 130; k++) {
      const q = Math.sqrt((k + 0.5) / 130);
      const u = ((k * 2.39996) / Math.PI % 2) - 1;
      const colour = q > 0.72 ? (k % 3 ? "pink" : "maroon") : k % 4 ? "wheat" : "pink";
      h.stroke([seen(u, q), seen(u, Math.max(0, q - 0.3))], colour, { width: 2, n: 2, weight: [1, 1.9], alpha: [0.45, 0.8], step: 5 });
    }
  };
  // The bracts behind the dome, the dome, and the bracts before it.
  const middle = view([0, 0, R * 0.3])[2] + R * 0.03;
  const bracts = heap(view, parts);
  for (const p of bracts) if (p.z <= middle) petal(h, view, p.at, p.look);
  silk();
  for (const p of bracts) if (p.z > middle) petal(h, view, p.at, p.look);
}

// The rabbit-ear iris: three falls with a stroke of ochre, three arms, three small standards.
export function iris(h: CrayonHand, x: number, y: number, R: number, { pitch, yaw }: Pose): void {
  const view = face(h, x, y, pitch, yaw);
  const { rng } = h;
  const blue = { under: "violet", main: "blue", dark: "deep" } as const;
  const parts: Part[] = [];
  for (let k = 0; k < 3; k++) {
    const turn = Math.PI / 2 + (k / 3) * TAU + rng.uniform(-0.05, 0.05);
    const q = rng.uniform(0, 9);
    const fall = bent(turn, R * 1.2, {
      r0: R * 0.06, a: 0.42, b: -1.45, trough: -0.1,
      half: (w) => 0.07 + 0.35 * Math.sin(Math.PI * clamp((w - 0.12) / 0.9) ** 0.92 * 0.985) ** 0.72 * smooth(0.1, 0.4, w),
      notch: (u) => 0.1 * Math.abs(u) ** 3,
      wave: (u, w) => 0.026 * Math.sin(u * 7 + q) * w * w,
    });
    const arm = bent(turn, R * 0.58, { r0: R * 0.03, z0: R * 0.05, a: 0.85, b: -0.15, trough: 0.2, half: (w) => 0.16 * Math.sin(Math.PI * (0.22 + 0.62 * w)) ** 0.6, notch: (u) => 0.16 * Math.abs(u) });
    const standard = bent(turn + Math.PI / 3, R * 0.78, { r0: R * 0.05, z0: R * 0.06, a: 1.12, b: 1.34, half: lance(0.62, 0.15, 0.8), trough: 0.3 });
    parts.push(
      { at: fall, signal: true, look: { ...blue, lanes: 15, width: 8, reach: 0.34 } },
      { at: arm, lift: R * 0.5, look: { under: "lilac", main: "violet", dark: "deep", lanes: 5, width: 6, reach: 0.2 } },
      { at: standard, lift: R * 0.16, look: { ...blue, lanes: 6, width: 7, reach: 0.3 } },
    );
  }
  for (const p of heap(view, parts)) {
    petal(h, view, p.at, p.look);
    if (!p.signal) continue;
    const signal: Surface = (u, w) => p.at(u * 0.1 * (1 - w * 0.6), 0.1 + w * 0.52);
    const flat: Surface = (u, w) => view(signal(u, w));
    h.clear(flat, 4, 8, 0.9);
    h.body((u, w) => {
      const [a, b, c] = signal(u, w);
      return [a, b, c + R * 0.012];
    }, 6, 12, { main: "ochre", dark: "wheat", kind: KIND.part, head: true });
    h.along(flat, "ochre", 3, () => [0, 0.92], { width: 3.6, n: 4, weight: [1.3, 2.4], alpha: [0.7, 1] });
  }
}

// The foxglove: a spire of bells from `top` to `low`, oldest at the foot, all on the near side of the stem.
export function foxglove(h: CrayonHand, x: number, top: number, low: number, size: number, lean: number): void {
  const count = 23;
  const bells = Array.from({ length: count }, (_, k) => {
    const t = k / (count - 1);
    const s = size * mix(0.18, 1, smooth(0, 0.6, t));
    const side = [-1, 1, 0][k % 3];
    return {
      t, s, side,
      x: x + lean * (1 - t) ** 1.6 + side * s * 0.05,
      y: mix(top, low, t ** 0.84) + (side ? 0 : s * 0.12),
      out: side * h.rng.uniform(0.62, 0.95) + h.rng.uniform(-0.12, 0.12),
    };
  });
  // From the top down, and in each whorl the bells at the sides before the one that faces the reader.
  bells.sort((a, b) => Math.round(a.t * 8) - Math.round(b.t * 8) || Math.abs(b.side) - Math.abs(a.side));
  for (const b of bells) {
    const open = smooth(0.22, 0.45, b.t);
    const droop = mix(-0.4, 0.78, smooth(0, 0.5, b.t));
    const [dx, dy] = [Math.sin(b.out) * Math.cos(droop), Math.sin(droop)];
    const m = Math.hypot(dx, dy) || 1;
    const long = b.s * (1.02 - 0.22 * Math.cos(b.out));
    const shut = (w: number, least: number) => (open > 0.1 ? 1 : Math.sqrt(Math.max(least, 1 - Math.max(0, (w - 0.4) / 0.6) ** 2)));
    const swell = (w: number) => Math.sin(Math.PI * 0.5 * Math.min(1, w * 1.1)) ** 0.9;
    // As it is drawn: the bell's near side, flat to the page.
    const near: Surface = (u, w) => {
      const q = b.s * (0.1 + 0.2 * swell(w) + 0.09 * open * smooth(0.8, 1, w)) * shut(w, 0);
      const l = w * long + open * 0.1 * b.s * smooth(0.7, 1, w) * (1 - u * u);
      return [b.x + (dx / m) * l - (dy / m) * u * q, b.y + (dy / m) * l + (dx / m) * u * q, Math.cos(u * 1.4) * q];
    };
    // As it stands: all the way round, its mouth flared and its lower lip longer.
    const reach = Math.hypot(dx, dy, Math.cos(b.out) * 0.8);
    const axis: Vec3 = [dx / reach, dy / reach, (Math.cos(b.out) * 0.8) / reach];
    const across = Math.hypot(axis[2], axis[0]) || 1;
    const p: Vec3 = [axis[2] / across, 0, -axis[0] / across];
    const r: Vec3 = [axis[1] * p[2] - axis[2] * p[1], axis[2] * p[0] - axis[0] * p[2], axis[0] * p[1] - axis[1] * p[0]];
    const bell: Surface = (u, w) => {
      const g = u * Math.PI;
      const q = b.s * (0.09 + 0.19 * swell(w) + open * smooth(0.8, 1, w) * (0.09 + 0.02 * Math.sin(g * 5))) * shut(w, 0.0004);
      const l = b.s * w * (1 + open * 0.12 * Math.max(0, r[1] * Math.sin(g)));
      const on = (k: 0 | 1 | 2) => axis[k] * l + (p[k] * Math.cos(g) + r[k] * Math.sin(g)) * q;
      return [b.x + on(0), b.y + on(1), -8 + on(2)];
    };
    if (b.t < 0.16) {
      h.body(bell, 22, 16, { main: "sage", dark: "green" });
      petal(h, onPage, near, { bare: true, main: "sage", dark: "green", lanes: 3, width: 4, edge: "pine", rim: { width: 1.4, n: 1, again: 0 } });
      continue;
    }
    h.body(bell, 22, 16, { main: "violet", dark: "deep", under: "pink" });
    petal(h, onPage, near, { bare: true, under: "pink", main: "violet", dark: "deep", lanes: Math.max(4, Math.round(b.s / 7)), width: 6, reach: 0.3, tips: 0.12, rim: { width: 2, n: 2, weight: [0.9, 1.6], again: 0.2 } });
    if (open > 0.5) {
      const lip: Surface = (u, w) => near(u * 0.86, 0.86 + w * 0.13);
      h.clear(lip, 8, 2, 0.85);
      h.along(lip, "pink", 5, () => [0, 1], { width: 3, n: 3, weight: [1.2, 2.2], alpha: [0.45, 0.8] });
      for (let k = 0; k < 4; k++) {
        const [sx, sy] = near(h.rng.uniform(-0.6, 0.6), h.rng.uniform(0.88, 0.97));
        h.stroke([[sx - 1, sy], [sx + 1.2, sy + 0.5]], "maroon", { width: 1, n: 1, weight: [1.6, 2.4], alpha: [0.8, 1], step: 1 });
      }
    }
    h.stroke([[b.x, b.y], [b.x + (dx / m) * long * 0.22, b.y + (dy / m) * long * 0.22]], "green", { width: b.s * 0.16, n: 4, weight: [1.3, 2.2], alpha: [0.7, 1], step: 4 });
  }
}

// A tulip, side on: six petals in a cup, the outer three laid over the inner.
export function tulip(h: CrayonHand, x: number, y: number, R: number, { pitch, yaw }: Pose): void {
  const view = face(h, x, y, pitch, yaw);
  const parts = Array.from({ length: 6 }, (_, k): Part => {
    const outer = k % 2 === 1;
    return {
      at: bent(0.52 + (k / 6) * TAU, R * (outer ? 1.62 : 1.7), {
        r0: R * 0.05, a: outer ? 0.34 : 0.5, b: outer ? 1.86 : 1.78, trough: 0.16,
        half: (w) => 0.06 + 0.3 * Math.sin(Math.PI * Math.min(1, 0.1 + w * 0.885)) ** 0.8,
        wave: (u, w) => 0.012 * Math.sin(u * 6 + k) * w,
      }),
      lift: outer ? R * 0.3 : 0,
      look: { under: "veil", main: "ochre", dark: "rust", lanes: 9, width: 7, reach: 0.36, tips: 0.04 },
    };
  });
  for (const p of heap(view, parts)) petal(h, view, p.at, p.look);
}

// A cosmos, the lightest thing in the picture: eight pale petals about a gold heart.
export function cosmos(h: CrayonHand, x: number, y: number, R: number, { pitch, yaw }: Pose): void {
  const view = face(h, x, y, pitch, yaw);
  const { rng } = h;
  const parts = Array.from({ length: 8 }, (_, k): Part => {
    const p1 = rng.uniform(0, 6);
    return {
      at: bent(0.2 + (k / 8) * TAU + rng.uniform(-0.05, 0.05), R * rng.uniform(0.95, 1.05), {
        r0: R * 0.1, a: 0.3, b: k % 2 ? -0.12 : 0.04, trough: -0.05,
        half: (w) => 0.06 + 0.3 * Math.sin(Math.PI * Math.min(1, 0.04 + w * 0.72)) ** 0.9,
        notch: (u) => 0.05 * Math.abs(Math.sin(u * 4.4)) + 0.05 * u * u,
        wave: (u, w) => 0.018 * Math.sin(u * 8 + p1) * w,
      }),
      lift: k % 2 ? 0 : R * 0.08,
      look: { under: "veil", main: "pale", dark: "lilac", lanes: 6, width: 6, reach: 0.34, tips: 0.06, rim: { width: 2.2, n: 2, weight: [1, 1.7], alpha: [0.7, 1], again: 0.3 } },
    };
  });
  for (const p of heap(view, parts)) petal(h, view, p.at, p.look);
  for (let k = 0; k < 54; k++) {
    const q = 0.15 * Math.sqrt((k + 0.5) / 54);
    const a = k * 2.39996;
    const at: Vec3 = [Math.cos(a) * R * q, Math.sin(a) * R * q, R * (0.1 + 0.05 * (1 - q * 6))];
    const [sx, sy] = view(at);
    h.ball(at, R * 0.026, { main: k % 5 ? "ochre" : "rust", dark: "rust", head: true });
    h.stroke([[sx - 1, sy - 0.6], [sx + 1, sy + 0.7]], k % 4 ? "ochre" : "rust", { width: 1.6, n: 2, weight: [1.5, 2.5], alpha: [0.8, 1], step: 2 });
  }
}
