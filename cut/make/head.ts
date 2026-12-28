// Who lies under the veil. A head cut as a sculptor lays one out: first the mass, from the profile down its middle
// and the outline seen from in front, then the features, each at its measured place. Lengths are in centimetres;
// x runs across the face, y up it from the line of the eyes, z out of it from the line of the ears.
//
// It is a height over (x, y), which is all a cloth laid on it can touch. The left half is not quite the right:
// a face that is perfectly even is a mask.

import { clamp, curve, mix, smooth } from "../film/space.ts";

const bell = (x: number, y: number, rx: number, ry: number) => Math.exp(-((x / rx) ** 2) - (y / ry) ** 2);
/** The higher of two forms, run together over `k` where they meet. */
const join = (a: number, b: number, k: number) => {
  const h = clamp(0.5 + (0.5 * (a - b)) / k);
  return mix(b, a, h) + k * h * (1 - h);
};
/** A dome: full in the middle, meeting its ground without an edge. */
const dome = (r2: number) => (r2 < 1 ? (1 - r2) ** 1.5 : 0);

// The middle of the face from the side, without nose or lips.
const PROFILE = curve([
  [-11.6, 2.2], [-11.0, 4.6], [-10.5, 6.7], [-10.0, 7.6], [-9.3, 8.2], [-8.6, 8.42], [-7.8, 8.5], [-7.0, 8.68], [-6.2, 8.9],
  [-5.2, 9.1], [-4.2, 9.05], [-3.0, 8.85], [-1.6, 8.75], [-0.4, 8.8], [0.5, 9.02], [1.3, 9.36], [2.1, 9.56], [3.2, 9.62], [4.4, 9.5],
  [5.6, 9.08], [6.8, 8.36], [7.9, 7.3], [9.0, 5.7], [9.9, 3.7], [10.5, 1.5], [10.9, -1.5],
]);
// Half the head's width seen from in front: skull, temple, cheekbone, jaw, chin.
const OUTLINE = curve([
  [-11.6, 1.1], [-11.0, 2.3], [-10.4, 3.25], [-9.6, 4.05], [-8.6, 4.75], [-7.4, 5.35], [-6.0, 5.85], [-4.4, 6.35], [-2.6, 6.8], [-0.8, 7.05],
  [1.0, 7.15], [3.0, 7.3], [5.0, 7.22], [6.7, 6.75], [8.1, 5.8], [9.2, 4.6], [10.1, 3.2], [10.7, 1.8], [10.9, 0.8],
]);
// How squarely the face turns from front to side: broad at the brow, round at the mouth.
const TURN = curve([[-11.6, 2.0], [-9, 2.05], [-6, 2.15], [-3, 2.35], [0, 2.6], [3, 2.6], [6, 2.35], [9, 2.1], [11.3, 2]]);

// How far the nose stands from the face, and how wide its back is.
const NOSE = curve([
  [-4.95, 0], [-4.6, 0.08], [-4.3, 0.4], [-4.05, 0.98], [-3.8, 1.52], [-3.5, 1.86], [-3.1, 2.0], [-2.4, 1.86], [-1.6, 1.54], [-0.8, 1.14],
  [0, 0.68], [0.7, 0.34], [1.4, 0.1], [2.1, 0],
]);
const BACK = curve([[-4.6, 0.55], [-3.9, 0.52], [-3.3, 0.42], [-2.4, 0.24], [-1.4, 0.24], [0, 0.2], [1.2, 0.35], [2.1, 0.6]]);
const FOOT = curve([[-4.6, 1.2], [-3.9, 1.5], [-3.3, 1.72], [-2.4, 1.6], [-1.2, 1.42], [0, 1.3], [1.2, 1.5], [2.1, 1.9]]);

/** How high the head stands over (x, y). */
export function head(x: number, y: number): number {
  const side = x < 0 ? -1 : 1;
  const a = Math.abs(x);

  // The mass.
  const w = OUTLINE(y);
  const u = a / w;
  let z = u < 1 && y > -11.6 && y < 10.9 ? PROFILE(y) * Math.sqrt(1 - u ** TURN(y)) : -9;

  // The cheekbone, the hollow under it, the fullness beside the mouth, and the corner of the jaw.
  z += 0.5 * bell(a - 4.0, y + 2.2 - (a - 4.0) * 0.25, 2.0, 1.6);
  z += 0.5 * bell(a - 3.6, y + 4.4, 2.0, 2.2);
  z += 0.4 * bell(x, y + 5.9, 2.6, 1.8);
  // The brow bone, its arch highest over the outer eye; the temple behind it.
  const arch = 1.55 + 0.42 * Math.sin(clamp((a - 0.8) / 5) * Math.PI * 0.72);
  z += 0.24 * Math.exp(-(((y - arch) / 0.75) ** 2)) * smooth(0.3, 2.4, a) * (1 - smooth(3.9, 6, a));
  z -= 0.22 * bell(a - 6.0, y - 3.6, 1.2, 1.9);

  // The sockets, deepest against the nose, and the eye in each: a ball under two lids, closed.
  z -= 0.74 * bell(a - 2.95, y - 0.3, 1.85, 1.2);
  z -= 0.4 * bell(a - 1.75, y - 0.2, 0.85, 1.0);
  const [ex, ey] = [a - 3.12, y + 0.12 + side * 0.03];
  const lid = 0.94 * dome((ex / 1.72) ** 2 + (ey / (ey > 0 ? 1.12 : 1.0)) ** 2);
  // The lids meet low, on a line that hangs; the lashes lie along it, and a crease follows the upper lid.
  const seam = -0.42 - 0.2 * (1 - (ex / 1.5) ** 2) - 0.05 * ex;
  const wide = smooth(1.72, 1.25, Math.abs(ex));
  z += lid;
  z += 0.2 * wide * Math.exp(-(((ey - seam - 0.16) / 0.19) ** 2));
  z -= 0.24 * wide * Math.exp(-(((ey - seam + 0.1) / 0.15) ** 2));
  const fold = 0.62 - 0.26 * (ex / 1.6) ** 2;
  z -= 0.13 * smooth(1.9, 1.2, Math.abs(ex)) * Math.exp(-(((ey - fold) / 0.16) ** 2));

  // The nose: its back, the ball of its tip, and the wings, each run into the next.
  const back = NOSE(y) * (1 - smooth(BACK(y), FOOT(y), a));
  const tip = 2.2 * dome((x / 1.3) ** 2 + ((y + 3.28) / 1.2) ** 2) ** 0.42;
  const wing = 1.12 * dome(((a - 1.08) / 0.84) ** 2 + ((y + 3.62) / 0.8) ** 2) ** 0.5;
  z += join(join(back, tip, 0.4), wing, 0.5) - 0.12 * smooth(2.4, 1.2, a) * smooth(-4.8, -4, y) * smooth(-2.4, -3.2, y);
  z -= 0.12 * bell(a - 1.86, y + 3.5, 0.26, 0.6);

  // The mouth. The upper lip is a bow, the lower one fuller, and the line between them turns up a little at its ends.
  const m = x / 2.42;
  const part = -6.06 - 0.07 * Math.cos(m * Math.PI * 1.5) * (1 - m * m) + 0.03 * m * m;
  const open = Math.max(0, 1 - m * m);
  const up = 0.86 * open ** 0.85 * (1 - 0.12 * Math.exp(-((x / 0.34) ** 2)));
  const low = 1.06 * open ** 0.7;
  const v = y - part;
  if (v > 0 && up > 0.02) z += 0.62 * open ** 0.55 * dome(((v - up * 0.3) / (v > up * 0.3 ? up * 1.1 : up * 0.7)) ** 2);
  if (v <= 0 && low > 0.02) z += 0.72 * open ** 0.55 * dome(((v + low * 0.42) / (low * (v < -low * 0.42 ? 0.95 : 0.68))) ** 2);
  z -= 0.42 * smooth(1.08, 0.8, Math.abs(m)) * Math.exp(-((v / 0.18) ** 2));
  z -= 0.15 * bell(a - 2.5, y - part, 0.4, 0.45);
  // The groove under the nose, the hollow under the lip, and the chin.
  z -= 0.14 * bell(x, y + 4.95, 0.3, 0.62);
  z += 0.06 * bell(a - 0.5, y + 4.95, 0.22, 0.6);
  z -= 0.26 * bell(x, y + 7.75, 1.7, 0.55);
  z += 0.38 * dome((x / 2.3) ** 2 + ((y + 9.05) / 1.7) ** 2);

  // The hair, parted off the middle and drawn back, its locks turning round the temple.
  const line = 6.2 - 0.055 * a * a - 0.0016 * a ** 4 + 0.25 * bell(x - 1.1, 0, 0.5, 1);
  const hair = smooth(-0.5, 1.5, y - line) * smooth(-5.5, -1, y);
  if (hair > 0) {
    const off = Math.abs(x - 1.1);
    // Each lock leaves the parting level, then turns down with the skull.
    const lock = Math.hypot(off * 0.92, y + 4.5) + 0.5 * Math.exp(-off / 1.4);
    z += hair * (0.8 + 0.26 * Math.sin(lock * 3.4 + 0.9 * Math.sin(off * 0.8)) + 0.12 * Math.sin(lock * 7.9 + off));
    z -= 1.15 * hair * Math.exp(-((off / 0.55) ** 2)) - 0.25 * hair * bell(off - 2, 0, 1.4, 1);
  }

  // The neck, the hollow at its root, and the breast.
  const throat = -1.5 + Math.sqrt(Math.max(0, 1 - (x / 5.6) ** 2)) * (4.6 - 0.12 * Math.max(0, -11 - y));
  const trunk = 0.6 + 2.4 * smooth(-15, -27, y) - (x / 13) ** 2 * 3 + 0.5 * Math.exp(-(((y + 17.4 + a * 0.14) / 0.8) ** 2)) * smooth(0.6, 2.4, a);
  if (y < -4) z = join(z, throat - 6 * smooth(-7, -4, y), 0.8);
  if (y < -11) z = join(z, trunk - 9 * smooth(-19, -11.5, y), 3);
  return Math.max(z, -9);
}

/** The head taken down as a table of heights, for the cloth to be laid on. */
export type Relief = { x0: number; y0: number; step: number; cols: number; rows: number; z: Float32Array };
export function relief(step: number, [x0, y0, x1, y1]: [number, number, number, number], of: (x: number, y: number) => number): Relief {
  const cols = Math.round((x1 - x0) / step) + 1;
  const rows = Math.round((y1 - y0) / step) + 1;
  const z = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) z[j * cols + i] = of(x0 + i * step, y0 + j * step);
  return { x0, y0, step, cols, rows, z };
}

/** The height of a table at (x, y), between its places. */
export function height(r: Relief, x: number, y: number): number {
  const fx = clamp((x - r.x0) / r.step, 0, r.cols - 1.001);
  const fy = clamp((y - r.y0) / r.step, 0, r.rows - 1.001);
  const [i, j] = [Math.floor(fx), Math.floor(fy)];
  const q = j * r.cols + i;
  return mix(mix(r.z[q], r.z[q + 1], fx - i), mix(r.z[q + r.cols], r.z[q + r.cols + 1], fx - i), fy - j);
}

/** The head turned `roll` toward one shoulder, on a pillow that rises round it and falls away, as a table of heights. */
export function lying(roll: number, step: number, box: [number, number, number, number]): Relief {
  const out = relief(step, box, () => -99);
  // The head's own surface, turned, and laid down on the table again: of all that stands over a place, the highest.
  const fine = step * 0.5;
  for (let y = box[1]; y <= 14; y += fine) {
    const j = Math.round((y - out.y0) / step);
    if (j < 0 || j >= out.rows) continue;
    // Only the head turns; the neck takes up the turn, and the shoulders lie flat.
    const turn = roll * smooth(-17, -9, y);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const wide = y < -9 ? 26 : 9;
    let was: [number, number] | null = null;
    for (let x = -wide; x <= wide; x += fine) {
      const z = head(x, y);
      const [tx, tz] = [x * c + z * s, z * c - x * s];
      // On a steep side one step across is many down, so the way between is walked too.
      const n = was ? Math.max(1, Math.ceil((2 * Math.abs(tx - was[0])) / step)) : 1;
      for (let k = 1; k <= n; k++) {
        const t = k / n;
        const i = Math.round(((was ? mix(was[0], tx, t) : tx) - out.x0) / step);
        if (i < 0 || i >= out.cols) continue;
        const q = j * out.cols + i;
        out.z[q] = Math.max(out.z[q], was ? mix(was[1], tz, t) : tz);
      }
      was = [tx, tz];
    }
  }
  for (let j = 0; j < out.rows; j++)
    for (let i = 0; i < out.cols; i++) {
      const [x, y] = [out.x0 + i * step, out.y0 + j * step];
      const past = Math.hypot(Math.max(0, Math.abs(x - 1.5) - 7), Math.max(0, y - 9.5));
      const pillow = 2.6 - 3.6 * smooth(-7, -15, y) - 8 * (1 - Math.exp(-((past / 17) ** 2))) + 0.25 * Math.sin(x * 0.21 + y * 0.13);
      const q = j * out.cols + i;
      out.z[q] = out.z[q] < -50 ? pillow : join(out.z[q], pillow, 2.8);
    }
  // Turning leaves a grain of half a step; it is sanded off.
  for (let k = 0; k < 3; k++) {
    const was = out.z.slice();
    for (let j = 1; j < out.rows - 1; j++)
      for (let i = 1; i < out.cols - 1; i++) {
        const q = j * out.cols + i;
        out.z[q] = was[q] * 0.4 + 0.15 * (was[q - 1] + was[q + 1] + was[q - out.cols] + was[q + out.cols]);
      }
  }
  return out;
}
