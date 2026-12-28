// The veil, laid by hand and then left to settle. A sheet simply dropped on a head pulls taut and shows a skull; the
// marbles show wet linen that somebody arranged, with more length in it than it needs. So the cloth starts already on
// the form, short by what is spare, with the spare length thrown into folds that fan from one place; then its weight,
// its stiffness and its grip on the skin decide which of them live, and where each one dies.

import { Cloth } from "./cloth.ts";
import { height, lying, type Relief } from "./head.ts";
import { FPS } from "../film/score.ts";
import { chance, clamp, mix, smooth, type V3 } from "../film/space.ts";

export type Laying = {
  roll: number;
  /** Where the folds fan from, how much length is spare on the face and away from it, how high and how close they stand. */
  fan: [number, number];
  spare: [number, number];
  /** Length spare across the face as well, so the linen can sink into its hollows. */
  ease: number;
  high: number;
  close: number;
  /** How well it holds a fold, and how far wet linen gives as it sinks into a hollow. */
  stiff: number;
  give: number;
  /** How the linen clings, and how much it weighs while it settles. */
  cling: number;
  reach: number;
  weight: number;
  seed: number;
};

export const LAYING: Laying = { roll: 0.3, fan: [-18, 16], spare: [0.11, 0.02], ease: -0.01, high: 1, close: 0.7, stiff: 12, give: 4e-6, cling: 3000, reach: 1.6, weight: 500, seed: 3 };

const BOX: [number, number, number, number] = [-34, -38, 34, 30];

/** The height of a taut cloth over the form: resting on what stands highest and sagging a little between. */
function taut(under: Relief): (x: number, y: number) => number {
  const step = 0.4;
  const n = Math.round((BOX[2] - BOX[0]) / step) + 1;
  const m = Math.round((BOX[3] - BOX[1]) / step) + 1;
  const floor = new Float32Array(n * m);
  const per = Math.round(step / under.step);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      let top = -99;
      for (let b = -2; b <= 2; b++)
        for (let a = -2; a <= 2; a++) top = Math.max(top, under.z[clamp(j * per + b, 0, under.rows - 1) * under.cols + clamp(i * per + a, 0, under.cols - 1)]);
      floor[j * n + i] = top;
    }
  const z = new Float32Array(n * m).fill(13);
  for (let k = 0; k < 4000; k++)
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const q = j * n + i;
        const [l, r, d, u] = [i ? q - 1 : q + 1, i < n - 1 ? q + 1 : q - 1, j ? q - n : q + n, j < m - 1 ? q + n : q - n];
        z[q] = Math.max(floor[q], z[q] + 1.7 * ((z[l] + z[r] + z[d] + z[u]) / 4 - 0.011 - z[q]));
      }
  return (x, y) => {
    const a = clamp((x - BOX[0]) / step, 0, n - 1.001);
    const b = clamp((y - BOX[1]) / step, 0, m - 1.001);
    const [i, j] = [Math.floor(a), Math.floor(b)];
    const q = j * n + i;
    return mix(mix(z[q], z[q + 1], a - i), mix(z[q + n], z[q + n + 1], a - i), b - j);
  };
}

/** Lays the veil and lets it settle; `fine` times the net is made twice as fine. */
export function drape(how: Laying = LAYING, fine = 2): { veil: Cloth; under: Relief } {
  const under = lying(how.roll, 0.08, BOX);
  const over = taut(under);
  const random = chance(how.seed);
  const table = Array.from({ length: 512 }, random);
  const waver = (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    return mix(table[i & 511], table[(i + 1) & 511], f * f * (3 - 2 * f));
  };
  const fold = (x: number) => {
    const a = waver(x);
    return a * a * (3 - 2 * a);
  };
  const cols = 129;
  const gap = 60 / (cols - 1);
  const rows = 137;
  const at = new Float32Array(cols * rows * 3);

  // One step along the cloth is one step along the form, less what is spare.
  const along = (from: number, length: number, slope: (p: number) => number) => {
    let p = from;
    for (let left = Math.abs(length); left > 0; left -= 0.1) p += (Math.sign(length) * Math.min(left, 0.1)) / Math.hypot(1, slope(p));
    return p;
  };
  const facing = (x: number, y: number) => Math.exp(-(((x - 3) / 12) ** 2) - ((y + 0.5) / 11) ** 2);
  const [middle, brow] = [(cols - 1) / 2, Math.round(rows * 0.62)];
  const ys = new Float32Array(rows).fill(2);
  for (const way of [1, -1])
    for (let j = brow + way; j >= 0 && j < rows; j += way) {
      const y = ys[j - way];
      ys[j] = along(y, way * gap * (1 - mix(how.spare[1], how.spare[0], facing(2, y))), (p) => (over(2, p + 0.05) - over(2, p - 0.05)) / 0.1);
    }
  for (let j = 0; j < rows; j++)
    for (const way of [1, -1]) {
      let x = 0;
      for (let i = middle; i >= 0 && i < cols; i += way) {
        const y = ys[j];
        const turn = Math.atan2(y - how.fan[1] + (waver(x * 0.12 + 50) - 0.5) * 2.5, x - how.fan[0]) * 26 * how.close + 200;
        const rise = how.high * (1.7 * fold(turn * 0.62) + 0.8 * fold(turn * 1.7 + 60) * waver(turn * 0.31 + 140) + 0.3 * waver(Math.hypot(x - how.fan[0], y - how.fan[1]) * 0.3 + 90) - 0.7);
        // Over the features themselves the folds are kept low, so it is still she who is seen.
        const low = 1 - 0.75 * Math.exp(-(((x - 2.2) / 4.5) ** 2) - ((y + 2) / 7) ** 2);
        at.set([x, y, over(x, y) + 0.15 + Math.max(0, rise * low)], (j * cols + i) * 3);
        x = along(x, way * gap * (0.985 - how.ease * facing(x, y)), (p) => (over(p + 0.05, y) - over(p - 0.05, y)) / 0.1);
      }
    }

  let veil = new Cloth(cols, rows, gap, (u, v) => {
    const q = (Math.round(v * (rows - 1)) * cols + Math.round(u * (cols - 1))) * 3;
    return [at[q], at[q + 1], at[q + 2]];
  }, { stretch: how.give, shear: how.give * 4, bend: 1e-5 / how.stiff });
  const gravity: V3 = [0, -how.weight * 0.12, -how.weight];
  const settle = (seconds: number, dt: number, keep: number, cling: number) => {
    // The linen is wet only where it lies on her; on the pillow it is dry, and its folds stand.
    const wet = new Float32Array(veil.free.length);
    for (let n = 0; n < wet.length; n++) {
      const [x, y] = [veil.at[n * 3] - 2.6, veil.at[n * 3 + 1] + 0.8];
      wet[n] = 1 - smooth(0.75, 1.25, Math.hypot(x / 7.2, y / 10.5));
    }
    for (let t = 0; t < seconds; t += dt) veil.step(dt, { gravity, keep, under, thick: 0.1, grip: 1.2, cling, reach: how.reach, wet });
  };
  settle(0.12, 1 / 1500, 0.0005, 0);
  settle(0.1, 1 / 1500, 0.001, how.cling);
  for (let k = 0; k < fine; k++) {
    veil = veil.refined();
    veil.make = { ...veil.make, bend: veil.make.bend / 2 };
    settle(k ? 0.2 : 0.15, 1 / (2000 + 500 * k), 0.001, how.cling);
  }
  rub(veil, under, how.roll);
  return { veil, under };
}

/** The last hand on the marble: round the eyes and the mouth, where she is read, what is small is rubbed down. */
function rub(veil: Cloth, under: Relief, roll: number): void {
  const { cols, rows, at } = veil;
  const [c, s] = [Math.cos(roll), Math.sin(roll)];
  const soft = new Float32Array(cols * rows);
  for (let n = 0; n < soft.length; n++) {
    const x = at[n * 3] * c - (at[n * 3 + 2] - 1) * s;
    const y = at[n * 3 + 1];
    const near = (cx: number, cy: number, rx: number, ry: number) => 1 - smooth(0.6, 1.15, Math.hypot((x - cx) / rx, (y - cy) / ry));
    soft[n] = 0.9 * Math.max(near(-3, 0.5, 2.6, 1.8), near(3, 0.5, 2.6, 1.8), near(0, 0.9, 1.6, 1.8), near(0, -6.6, 3.4, 2.4), 0.7 * near(0, 4, 5, 3));
  }
  // Smoothed, then pressed most of the way to the skin, then smoothed once more: the lids and the lips are her own.
  veil.smoothed(24, soft);
  for (let n = 0; n < soft.length; n++) at[n * 3 + 2] = mix(at[n * 3 + 2], height(under, at[n * 3], at[n * 3 + 1]) + 0.1, 0.8 * soft[n]);
  veil.smoothed(5, soft);
  // Off the face the folds are opened out until a line can follow them; most of all over the crown, where the red thread goes.
  const wide = new Float32Array(cols * rows);
  for (let n = 0; n < wide.length; n++) {
    const [x, y] = [at[n * 3], at[n * 3 + 1]];
    const crown = (1 - smooth(1.5, 5, Math.abs(x - 2.4))) * smooth(5.5, 8.5, y);
    wide[n] = Math.max(0.85 * smooth(1.0, 1.35, Math.hypot((x - 2.6) / 7.2, (y + 0.8) / 10.5)), 0.95 * crown);
  }
  veil.smoothed(70, wide);
}

export type Fall = {
  /** The film's frames from the throw to rest. */
  frames: number;
  /** How the air takes it: up, faster at the edges; outward, so that it is spread; and in slow turns. */
  lift: number;
  spread: number;
  curl: number;
  /** How long the wet cloth holds to her face, in seconds. */
  held: number;
  seed: number;
};
export const FALL: Fall = { frames: 28, lift: 84, spread: 9, curl: 90, held: 0.52, seed: 5 };

/** The veil coming down on her, worked out backwards: from the veil as it lies, the air takes it up, its edges first.
    Read from the last frame to the first, it falls, and it lands as it was laid. Each frame is how far every other
    node stands from its place at rest, in the order of the film. */
export function fallen(veil: Cloth, under: Relief, how: Fall = FALL): { cols: number; rows: number; frames: Float32Array[] } {
  const [cols, rows] = [(veil.cols + 1) / 2, (veil.rows + 1) / 2];
  const cloth = new Cloth(cols, rows, veil.gap * 2, () => [0, 0, 0], { stretch: 2e-6, shear: 3e-5, bend: 1.5e-7, rub: 0.15 });
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) for (let a = 0; a < 3; a++) cloth.at[(j * cols + i) * 3 + a] = veil.at[(j * 2 * veil.cols + i * 2) * 3 + a];
  const rest = cloth.at.slice();
  const random = chance(how.seed);
  const waves = Array.from({ length: 6 }, (_, k) => ({ x: (random() - 0.5) * 0.16 * (1 + k * 0.4), y: (random() - 0.5) * 0.16 * (1 + k * 0.4), phase: random() * 6.28, rate: 2 + 5 * random(), size: 1 / (1 + k * 0.6) }));
  const frames: Float32Array[] = [];
  const steps = 50;
  const wet = new Float32Array(cols * rows);
  for (let n = 0; n < wet.length; n++) wet[n] = 1 - smooth(0.7, 1.3, Math.hypot((rest[n * 3] - 2.6) / 7.2, (rest[n * 3 + 1] + 0.8) / 10.5));
  for (let f = 0; f < how.frames; f++) {
    for (let k = 0; k < steps; k++) {
      const t = (f + k / steps) / FPS;
      const up = smooth(0, 0.35, t);
      const push = (p: V3, out: V3) => {
        const [x, y] = [p[0] - 2, p[1] + 1];
        const edge = Math.min(1.5, (x * x) / 500 + (y * y) / 650);
        const free = smooth(how.held - 0.15, how.held + 0.25, t);
        let turn = 0;
        for (const w of waves) turn += w.size * Math.sin(w.x * x + w.y * y + w.phase + w.rate * t);
        out[2] = up * (how.lift * mix(edge * 0.8, 1.6, free) + how.curl * turn * Math.min(1, edge + free));
        out[0] = up * how.spread * x;
        out[1] = up * how.spread * y;
      };
      cloth.step(1 / FPS / steps, { gravity: [0, 0, 0], keep: 0.35, under, thick: 0.1, grip: 0, cling: 3000 * (1 - smooth(how.held - 0.1, how.held + 0.1, (f + k / steps) / FPS)), reach: 1.2, wet, push });
    }
    const ease = smooth(0, 8, f + 1);
    frames.push(cloth.at.map((v, n) => (v - rest[n]) * ease));
  }
  return { cols, rows, frames: frames.reverse() };
}
