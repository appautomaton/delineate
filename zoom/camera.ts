// The fall. Every world lies inside an opening in the one before, at its own scale, and the eye falls towards that
// opening at a steady number of octaves a second. Within a world nothing is flat: a stroke at depth 2 lies twice as
// far off as the opening, so it grows more slowly, and one at depth 0.5 is passed halfway there.
//
// What is left of the way to the opening is e: 1 when a world becomes the one you are in, 1/scale when the next does.
// With the eye moved by m from home, a point p at depth d is seen at ((p - home) d - m) / (d - 1 + e).
//
// A world seen through an opening from far away is a picture: its depths open as the eye comes near.

import { smooth } from "./paint/colour.ts";
import { MIDDLE, PICTURE, type World } from "./worlds/types.ts";

type Pt = readonly [number, number];

export type Shot = {
  /** Which world, counted on for ever. */
  world: number;
  /** How far through it, in its own length: below 0 it is still ahead, above 1 its opening is behind the eye. */
  t: number;
  e: number;
  open: number;
  /** The same for what lies nearer than the opening, which waits: from farther back the eye would see past its edge. */
  near: number;
  home: Pt;
  moved: Pt;
  /** Its opening on the screen, in view units: middle and half size. */
  opening: readonly [x: number, y: number, w: number, h: number];
};

export const octaves = (w: World) => Math.log2(w.scale);

export class Camera {
  readonly worlds: readonly World[];
  /** Where each world begins, in octaves; the last entry is the length of the whole round. */
  readonly starts: number[];
  readonly round: number;
  /** Units of the picture seen across and down. */
  wide: number = PICTURE.wide;
  high: number = PICTURE.high;

  constructor(worlds: readonly World[]) {
    this.worlds = worlds;
    this.starts = [0];
    for (const w of worlds) this.starts.push(this.starts.at(-1)! + octaves(w));
    this.round = this.starts.at(-1)!;
  }

  world(k: number): World {
    const n = this.worlds.length;
    return this.worlds[((k % n) + n) % n];
  }

  /** The window's shape. A narrow one sees higher and lower rather than only a strip. */
  fit(aspect: number): void {
    const wider = aspect / (PICTURE.wide / PICTURE.high);
    this.high = PICTURE.high * (wider < 1 ? wider ** -0.42 : wider ** -0.32);
    this.wide = this.high * aspect;
  }

  /** The point each world is first looked at from: its middle, or towards its heart where the window is narrow. */
  home(k: number): Pt {
    const { heart } = this.world(k);
    const narrow = 1 - smooth(0.5, 0.92, this.wide / PICTURE.wide);
    return [MIDDLE[0] + (heart[0] - MIDDLE[0]) * narrow, MIDDLE[1] + (heart[1] - MIDDLE[1]) * narrow * 0.4];
  }

  /** Where the eye is over world k, in that world's units. */
  #over(k: number, t: number): Pt {
    const w = this.world(k);
    const [px, py] = w.opening.at;
    if (t > 1) {
      const next = this.#over(k + 1, ((t - 1) * octaves(w)) / octaves(this.world(k + 1)));
      return [px + (next[0] - MIDDLE[0]) / w.scale, py + (next[1] - MIDDLE[1]) / w.scale];
    }
    if (t < 0) {
      const before = this.world(k - 1);
      const [bx, by] = before.opening.at;
      const from = this.#over(k - 1, 1 + (t * octaves(w)) / octaves(before));
      return [MIDDLE[0] + before.scale * (from[0] - bx), MIDDLE[1] + before.scale * (from[1] - by)];
    }
    const home = this.home(k);
    const next = this.home(k + 1);
    const to: Pt = [px + (next[0] - MIDDLE[0]) / w.scale, py + (next[1] - MIDDLE[1]) / w.scale];
    // The opening first drifts outward with everything else, then is drawn to the middle.
    const turn = 0.13;
    const out = 2 ** (octaves(w) * turn * Math.tanh(t / turn));
    const s = t * t * t * (10 - 15 * t + 6 * t * t);
    const k0 = 1 - (out * (1 - s)) / w.scale ** t;
    return [home[0] + (to[0] - home[0]) * k0, home[1] + (to[1] - home[1]) * k0];
  }

  /** World k as it is seen from `at` octaves along the round; `lean` moves the eye a little, in view units. */
  shot(k: number, at: number, lean: Pt): Shot {
    const n = this.worlds.length;
    const lap = Math.floor(k / n);
    const w = this.world(k);
    const t = (at - lap * this.round - this.starts[k - lap * n]) / octaves(w);
    const e = w.scale ** -t;
    const home = this.home(k);
    const over = this.#over(k, t);
    const moved: Pt = [over[0] - home[0] + lean[0] * e, over[1] - home[1] + lean[1] * e];
    const { at: o, widens = 0 } = w.opening;
    const wide = 1 + widens * smooth(0.45, 0.95, t);
    const half: Pt = [w.opening.half[0] * wide, w.opening.half[1] * wide];
    return { world: k, t, e, open: smooth(-0.55, 0, t), near: smooth(-0.26, 0, t), home, moved, opening: [(o[0] - home[0] - moved[0]) / e, (o[1] - home[1] - moved[1]) / e, half[0] / e, half[1] / e] };
  }

  /** The world the eye is still in: the last one whose opening it has not wholly passed. */
  root(at: number, lean: Pt): number {
    const n = this.worlds.length;
    const lap = Math.floor(at / this.round);
    let k = lap * n;
    const into = at - lap * this.round;
    while (k - lap * n < n - 1 && this.starts[k - lap * n + 1] <= into) k++;
    const last = this.shot(k - 1, at, lean);
    return this.#passed(last) ? k : k - 1;
  }

  #passed({ world, e, opening: [x, y, w, h] }: Shot): boolean {
    const { square: n, clear: [left, top, right, bottom], soft } = this.world(world).opening;
    // The window's own edges, from the opening's middle.
    const [l, r, t, b] = [-this.wide / 2 - x, this.wide / 2 - x, -this.high / 2 - y, this.high / 2 - y];
    if (l < -left / e || r > right / e || t < -top / e || b > bottom / e) return false;
    const corner = ((Math.max(-l, r) / w) ** n + (Math.max(-t, b) / h) ** n) ** (1 / n);
    return corner < 1 - (soft[1] * w) / Math.min(w, h) - 0.02;
  }
}
