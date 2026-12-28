// The hand behind the cloth: open, its palm to us, the weight of the arm in the fingertips. Bones first: each finger
// three lengths of a tapering round, bent back a little at the middle joint because it is pushing; then the pads,
// the ball of the thumb and the heel, run into one another. Centimetres; x across, y toward the fingertips, z to us.

import { relief, type Relief } from "./head.ts";
import { clamp, mix, type V3 } from "./space.ts";

type Bone = { a: V3; b: V3; from: number; to: number; soft: number };

const join = (a: number, b: number, k: number) => {
  const h = clamp(0.5 + (0.5 * (a - b)) / k);
  return mix(b, a, h) + k * h * (1 - h);
};

// A finger from its knuckle: where that is, how it points, its length, its thickness there and at the tip.
const FINGERS: [V3, number, number, number, number][] = [
  [[-3.35, 0.2, -0.2], -21, 8.0, 1.12, 0.86],
  [[-1.1, 0.8, -0.05], -6, 9.0, 1.14, 0.88],
  [[1.2, 0.4, -0.15], 10, 8.3, 1.08, 0.84],
  [[3.35, -0.9, -0.4], 29, 6.6, 0.98, 0.74],
];

function bones(): Bone[] {
  const out: Bone[] = [];
  for (const [at, lean, long, thick, tip] of FINGERS) {
    const [s, c] = [Math.sin((lean * Math.PI) / 180), Math.cos((lean * Math.PI) / 180)];
    // Pushing, a finger bows: its middle joint goes back and its pad comes forward.
    const depth = [at[2], at[2] - 0.25, at[2] + 0.15, at[2] + 0.85];
    const reach = [0, 0.46, 0.76, 1];
    const points = reach.map((t, k): V3 => [at[0] + s * long * t, at[1] + c * long * t, depth[k]]);
    for (let k = 0; k < 3; k++) out.push({ a: points[k], b: points[k + 1], from: mix(thick, tip, reach[k]), to: mix(thick, tip, reach[k + 1]), soft: 0.5 });
    // The pad, and the soft of the finger between its joints.
    const pad = mix(0.86, 0.95, 0.5);
    out.push({ a: [at[0] + s * long * pad, at[1] + c * long * pad, depth[3] - 0.05], b: [at[0] + s * long * 0.99, at[1] + c * long * 0.99, depth[3] + 0.02], from: tip * 1.08, to: tip, soft: 0.5 });
  }
  const thumb: V3[] = [[-2.3, -7.2, -0.6], [-5.0, -4.3, -0.35], [-7.5, -1.9, -0.55], [-9.2, 0.5, 0.35]];
  const thick = [1.9, 1.45, 1.15, 0.95];
  for (let k = 0; k < 3; k++) out.push({ a: thumb[k], b: thumb[k + 1], from: thick[k], to: thick[k + 1], soft: 0.8 });
  out.push({ a: [-3.1, -5.6, -0.7], b: [-2.0, -7.4, -0.8], from: 2.3, to: 2.0, soft: 1.1 });
  out.push({ a: [2.9, -3.6, -0.9], b: [2.3, -7.6, -0.8], from: 1.8, to: 2.0, soft: 1.1 });
  out.push({ a: [0, -8.2, -1.5], b: [0.4, -19, -3.4], from: 2.7, to: 3.1, soft: 1.8 });
  return out;
}

const BONES = bones();

export function hand(x: number, y: number): number {
  // The palm: broad at the knuckles, narrower at the wrist, a little hollow.
  const u = Math.abs(x / (4.75 + 0.11 * (y + 4))) ** 3.4 + Math.abs((y + 3.9) / 5.4) ** 3.4;
  let z = u < 1 ? -0.95 + 1.25 * Math.sqrt(1 - u) - 0.45 * Math.exp(-((x / 2) ** 2) - ((y + 4) / 2.2) ** 2) : -12;
  for (const { a, b, from, to, soft } of BONES) {
    const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
    const t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy));
    const r = mix(from, to, t);
    const d2 = (x - a[0] - ux * t) ** 2 + (y - a[1] - uy * t) ** 2;
    if (d2 < r * r) z = join(z, mix(a[2], b[2], t) + Math.sqrt(r * r - d2) - r * 0.35, soft);
  }
  return z;
}

/** The hand as a table, turned `lean` in its own plane and set down at `at`, leaning `into` us from the wrist: how much
    nearer each centimetre toward the fingertips is. */
export function open(lean: number, at: [number, number], into: number, step = 0.07): Relief {
  const [c, s] = [Math.cos(lean), Math.sin(lean)];
  return relief(step, [at[0] - 19, at[1] - 19, at[0] + 19, at[1] + 16], (x, y) => {
    const [u, v] = [(x - at[0]) * c + (y - at[1]) * s, (y - at[1]) * c - (x - at[0]) * s];
    return Math.max(-12, hand(u, v) + into * v);
  });
}
