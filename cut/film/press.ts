// Somebody behind the cloth. A sheet hangs upright, held here and there, and an open hand comes against it from
// behind. A taut cloth touches only what stands highest: five fingertips, the ball of the thumb, the heel of the
// palm; and it pulls to each of them from every side. That someone is there, tension tells. Who, only rest will.

import { Cloth } from "./cloth.ts";
import { open } from "./hand.ts";
import { height, type Relief } from "./head.ts";
import { chance, mix, smooth } from "./space.ts";

export type Press = {
  size: [number, number];
  net: [number, number];
  /** The hand: its lean, and where on the sheet it lands. */
  lean: number;
  at: [number, number];
  into: number;
  /** How far it comes through, in centimetres past the cloth, and how much length the cloth has to give it. */
  far: number;
  slack: [number, number];
  seconds: number;
  /** What the sheet is held by: how many points along the top, down each side, and along the foot. */
  held: [number, number, number];
  weight: number;
  cling: number;
  /** How far it sinks between the fingers, in centimetres. */
  sink: number;
  seed: number;
};
export const PRESS: Press = {
  size: [104, 60], net: [417, 241], lean: -0.22, at: [2, -1], into: 0.16, far: 11, slack: [0.045, 0.045], seconds: 0.45, held: [7, 3, 6], weight: 260, cling: 350, sink: 1.7, seed: 9,
};

export function press(how: Press = PRESS): Cloth {
  const under = open(how.lean, how.at, how.into);
  let top = -99;
  for (const z of under.z) top = Math.max(top, z);
  const random = chance(how.seed);
  const [w, h] = how.size;
  const [cols, rows] = how.net;
  const cloth = new Cloth(cols, rows, w / (cols - 1), (u, v) => {
    const sag = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
    return [(u - 0.5) * w * (1 - how.slack[0]), (v - 0.5) * h * (1 - how.slack[1]), sag * 0.8 * (random() - 0.5)];
  }, { stretch: 1e-7, shear: 6e-6, bend: 5e-7 });
  const nail = (i: number, j: number) => {
    for (let b = -2; b <= 2; b++)
      for (let a = -2; a <= 2; a++) if (i + a >= 0 && j + b >= 0 && i + a < cols && j + b < rows) cloth.free[(j + b) * cols + i + a] = 0;
  };
  const along = (n: number, k: number) => Math.min(1, Math.max(0, (k + (k > 0 && k < n - 1 ? (random() - 0.5) * 0.5 : 0)) / (n - 1)));
  const [head, sides, foot] = how.held;
  for (let k = 0; k < head; k++) nail(Math.round(along(head, k) * (cols - 1)), rows - 1);
  for (let k = 0; k < foot; k++) nail(Math.round(along(foot, k) * (cols - 1)), 0);
  for (let k = 0; k < sides; k++) for (const i of [0, cols - 1]) nail(i, Math.round(along(sides, k) * (rows - 1)));
  const dt = 1 / 1800;
  for (let t = 0; t < how.seconds + 0.4; t += dt) {
    const raised = mix(-1, how.far, smooth(0.08, how.seconds, t)) - top;
    cloth.step(dt, { gravity: [0, -how.weight, 0], keep: 0.004, under, raised, thick: 0.08, grip: 0.8, cling: how.cling * smooth(how.seconds, how.seconds + 0.1, t), reach: 0.9 });
  }
  between(cloth, under, how.far - top, how.sink);
  return cloth;
}

/** Between the fingers and over the palm the cloth is let down a little, so that behind five points there is a hand. */
function between(cloth: Cloth, under: Relief, raised: number, sink: number): void {
  // How near each place is to the hand: all of it, and what lies between its fingers, fading out past its edge.
  const near: Relief = { ...under, z: under.z.map((z) => (z > -9 ? 1 : 0)) };
  const r = Math.round(1.1 / under.step);
  for (let k = 0; k < 2; k++)
    for (const [w, h, step, next] of [[near.cols, near.rows, 1, near.cols], [near.rows, near.cols, near.cols, 1]]) {
      const was = near.z.slice();
      for (let j = 0; j < h; j++) {
        let sum = 0;
        const at = (i: number) => was[j * next + Math.min(w - 1, Math.max(0, i)) * step];
        for (let i = -r; i <= r; i++) sum += at(i);
        for (let i = 0; i < w; i++) {
          near.z[j * next + i * step] = sum / (2 * r + 1);
          sum += at(i + r + 1) - at(i - r);
        }
      }
    }
  const { at } = cloth;
  const soft = new Float32Array(at.length / 3);
  for (let n = 0; n < soft.length; n++) {
    const [x, y, z] = [at[n * 3], at[n * 3 + 1], at[n * 3 + 2]];
    const inside = x > near.x0 && y > near.y0 && x < near.x0 + near.cols * near.step && y < near.y0 + near.rows * near.step;
    soft[n] = inside ? smooth(0.42, 0.72, height(near, x, y)) : 0;
    if (soft[n] > 0) at[n * 3 + 2] = mix(z, Math.max(height(under, x, y) + raised + 0.08, z - sink), 0.85 * soft[n]);
  }
  cloth.smoothed(14, soft.map((v) => v * 0.9));
}
