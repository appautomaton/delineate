// The hand behind the cloth: a left hand, its palm to us, open and a little spread. First the palm, with the ball of the
// thumb, the heel and the hollow between them; then the fingers, each with its own length, lean and bow, and its three
// soft pads parted by the creases. No two are alike and no two gaps are equal: that is what tells a hand from a glove.
// Centimetres; x across, y toward the fingertips from where the fingers part, z to us.

import { relief, type Relief } from "./head.ts";
import { clamp, curve, mix, smooth, type V3 } from "../film/space.ts";

/** The higher of two forms, run together over `k` where they meet. */
const join = (a: number, b: number, k: number) => {
  const h = clamp(0.5 + (0.5 * (a - b)) / k);
  return mix(b, a, h) + k * h * (1 - h);
};
const bell = (x: number, y: number, rx: number, ry: number) => Math.exp(-((x / rx) ** 2) - (y / ry) ** 2);

// How thick a finger is from its root to its tip, as a share of its own: waisted at each crease, full at each pad.
const FULL = curve([[-0.3, 0.98], [-0.05, 1.02], [0.12, 1.06], [0.26, 1.02], [0.4, 0.96], [0.5, 0.97], [0.58, 0.94], [0.67, 0.88], [0.78, 0.9], [0.87, 0.86], [0.94, 0.7], [0.98, 0.43], [1, 0.05]]);
// How far its flesh stands toward us there.
const SOFT = curve([[-0.3, 0], [0.0, 0], [0.14, 0.08], [0.28, 0.06], [0.4, -0.03], [0.53, 0.05], [0.66, -0.03], [0.8, 0.26], [0.9, 0.24], [1, -0.1]]);

type Finger = {
  root: V3;
  /** Its lean in degrees, how far it curves aside by its tip, its length and half its breadth. */
  lean: number;
  aside: number;
  long: number;
  broad: number;
  /** Its bow: how far the middle joint goes back, and how far the tip comes on. */
  back: number;
  on: number;
};
const FINGERS: Finger[] = [
  { root: [-2.95, 0.1, 0], lean: -15, aside: 0.35, long: 7.9, broad: 0.9, back: 0.35, on: 1.15 },
  { root: [-0.95, 0.75, 0.1], lean: -2.5, aside: 0.1, long: 8.9, broad: 0.92, back: 0.2, on: 1.35 },
  { root: [1.05, 0.4, 0], lean: 6, aside: -0.2, long: 8.3, broad: 0.87, back: 0.4, on: 0.95 },
  { root: [2.95, -0.75, -0.25], lean: 25, aside: -0.45, long: 6.6, broad: 0.77, back: 0.15, on: 0.9 },
];
const THUMB: Finger = { root: [-3.1, -5.1, -0.1], lean: -46, aside: 0.8, long: 8, broad: 1.06, back: 0.1, on: 0.75 };

function finger({ root, lean, aside, long, broad, back, on }: Finger, x: number, y: number): number {
  const [s, c] = [Math.sin((lean * Math.PI) / 180), Math.cos((lean * Math.PI) / 180)];
  const [dx, dy] = [x - root[0], y - root[1]];
  const t = (dx * s + dy * c) / long;
  if (t < -0.3 || t > 1) return -99;
  const off = dx * c - dy * s - aside * t * t;
  const w = broad * FULL(t);
  if (Math.abs(off) >= w) return -99;
  const bow = -back * Math.sin(Math.PI * clamp(t * 1.15)) + on * smooth(0.35, 1, t);
  // The pads are flatter than round: flesh, under the weight of the hand.
  // At its root it sinks into the palm.
  return root[2] + bow + SOFT(t) * broad + w * (1 - Math.abs(off / w) ** 2.4) ** 0.5 - 0.35 - 3 * smooth(0.06, -0.3, t);
}

// The palm's edges, from the wrist to the webs between the fingers.
const LEFT = curve([[-12, 2.75], [-9.6, 2.8], [-8.4, 3.35], [-6.5, 4.1], [-4.5, 4.2], [-2, 3.95], [0, 3.9], [1.3, 3.7]]);
const RIGHT = curve([[-12, 2.6], [-9.6, 2.65], [-8.6, 3.3], [-7, 3.95], [-5, 4.15], [-3, 4.1], [-1, 3.85], [1.3, 3.5]]);

export function hand(x: number, y: number): number {
  const edge = x < 0 ? LEFT(y) : RIGHT(y);
  const u = Math.abs(x) / edge;
  let z = -99;
  if (u < 1 && y < 1.5) {
    z = -0.9 + 1.1 * (1 - u ** 3) ** 0.5 - 0.9 * smooth(0.2, 1.5, y) ** 2;
    // The ball of the thumb and the outer edge of the palm, and the hollow they leave; then the pads under the fingers.
    const [bx, by] = [x + 2.05, y + 5.9];
    const [px, py] = [bx * 0.86 + by * 0.5, by * 0.86 - bx * 0.5];
    z += 1.35 * bell(px, py, 1.9, 2.9) + 0.95 * bell(x - 2.55, y + 5.9, 1.35, 2.9) + 0.3 * bell(x + 0.2, y + 8.1, 1.8, 0.9);
    z -= 0.55 * bell(x - 0.55, y + 4.1, 1.15, 2.1);
    for (const { root } of FINGERS) z += 0.38 * bell(x - root[0] * 0.96, y - root[1] + 1.35, 0.85, 0.8);
    // The wrist falls away behind the heel.
    z -= 1.5 * smooth(-8.3, -10.4, y) + 0.12 * Math.max(0, -10 - y);
  } else if (y < -9 && y > -21) {
    const v = Math.abs(x) / (2.7 + 0.03 * (-y - 9));
    if (v < 1) z = -2.4 + 1.1 * (1 - v ** 3) ** 0.5 - 0.12 * Math.max(0, -10 - y);
  }
  for (const f of FINGERS) z = join(z, finger(f, x, y), 0.55);
  return join(z, finger(THUMB, x, y), 0.9);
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
