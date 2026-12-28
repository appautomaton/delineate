// The plan of the city of windows. There is one plan for all scales, so the camera can go from one window to the whole
// without a cut: walls of windows stand on black water along spirals that open outward from the middle, as the seeds of
// a sunflower do. Near by a spiral is a straight wall; two of them are a street; a hundred streets are a city; and all of
// it, from far enough, is a galaxy: where its two arms run the walls are high, between them they are low, and in the
// middle they climb to a peak.
//
// The origin is the foot of the block the film starts on, the window's side of its wall: x runs along the wall, y is up,
// z comes toward us. The middle of the city is MID, behind that wall and to the left.

import { chance, mix, smooth, type V3 } from "./flood-space.ts";

/** One cell of a wall holds one window, 1.6 by 0.9; larger windows take 2 by 2, 4 by 4 or 8 by 8 cells. */
export const [CELL_X, CELL_Y, GAP, FOOT] = [1.7, 1, 0.1, 0.1];
/** A module of wall is 8 cells long. It is flat, and turns against the next. */
export const LONG = 8 * CELL_X;
/** How thick a wall is, and how far the first block is from the middle. */
export const THICK = 0.9;
export const HUB = 430;
export const RIM = 1010;

/** Bytes a window takes: where its middle is (3 floats), which way it faces (2 int16, cosine and sine of the turn round
    y), and 4 bytes: which product, how many cells wide, when it lights, and a throw of its own. */
export const STRIDE = 20;
export type Module = { x: number; y: number; z: number; round: number; /** Which way it looks. */ cos: number; sin: number; first: number; count: number };
export type Town = {
  panes: ArrayBuffer;
  count: number;
  /** The modules, one face each, in the order of their windows; neighbours follow each other. */
  modules: Module[];
  /** The walls' dark bodies: x, z of the middle, cosine and sine of the turn, height. */
  walls: Float32Array;
};

/** The products by colour, round the wheel: red, orange, yellow, paper, green, mint, aqua, sky, blue, lilac, pink. The dark
    teal has no district of its own, it would be a hole; it turns up everywhere. */
const WHEEL = [7, 0, 5, 3, 10, 8, 6, 11, 4, 9, 2];
/** When a window lights: with the first block's 1, 4, 16 or 64, or with the city. */
export const WITH_CITY = 4;

/** How far a wall leans out from a circle round the middle. */
const LEAN = (15 * Math.PI) / 180;
const SLANT = Math.tan(LEAN);
export const MID: V3 = [-Math.sin(LEAN) * HUB, 0, -Math.cos(LEAN) * HUB];
/** Smooth noise in one dimension, -1 to 1. */
const sway = (x: number, seed: number) => (Math.sin(x + seed) + Math.sin(x * 2.31 + seed * 3.7) * 0.6 + Math.sin(x * 5.17 + seed * 1.9) * 0.35) / 1.95;

/** How far into an arm a place is, 0 to 1, from its distance to the middle and its turn. */
export function arm(r: number, turn: number): number {
  const along = turn - Math.log(r / HUB) / Math.tan((16.5 * Math.PI) / 180) - 0.12;
  return Math.pow(0.5 + 0.5 * Math.cos(2 * along), 1.7);
}
/** How many rows of windows a wall has at this place. */
function rows(r: number, turn: number, wall: number, rnd: () => number): number {
  const a = arm(r, turn), out = smooth(RIM, 560, r);
  const peak = 78 * Math.exp(-((r / 105) ** 2)) + 16 * Math.exp(-((r / 230) ** 2));
  const rough = 1 + 0.38 * sway(turn * 23 + r * 0.013, wall * 7.1) + (rnd() - 0.5) * 0.5;
  const spire = rnd() < 0.035 * a ? 1.9 : 1;
  return (peak + (2.5 + 24 * a * mix(0.75, 1, out)) * rough * spire) * mix(0.6, 1, out);
}
/** The district a place lies in, as a place on the colour wheel, in products: gold in the middle, then rose and violet,
    blue and green outside, and patches of others. Here and there in the
    arms a knot of the opposite colour burns. */
function district(r: number, turn: number): number {
  const along = turn - Math.log(r / HUB) / Math.tan((16.5 * Math.PI) / 180);
  return 23.4 - 1.95 * Math.log(r / 40) + 0.9 * Math.sin(along * 2 + 1) + 1.9 * sway(turn * 2.2, 4) + 1.7 * sway(r * 0.021 + turn * 3, 9);
}

/** Spirals start where there is room for one more between two others, so a street is 20 to 50 wide everywhere. */
function starts(): { turn: number; from: number; home: boolean }[] {
  const out = [];
  for (let k = 0; k < 32; k++) out.push({ turn: (k * Math.PI * 2) / 32, from: k % 2 ? 560 : k % 4 ? 190 : k % 8 ? 74 : 34, home: k === 0 });
  return out;
}

export function town(): Town {
  const rnd = chance(27), most = 900_000, panes = new ArrayBuffer(most * STRIDE), f = new Float32Array(panes), s = new Int16Array(panes), b = new Uint8Array(panes);
  const modules: Module[] = [], walls: number[] = [];
  let n = 0;
  const pane = (x: number, y: number, z: number, cos: number, sin: number, product: number, wide: number, when: number) => {
    const [i, j, k] = [n * 5, n * 10 + 6, n * 20 + 16];
    f[i] = x; f[i + 1] = y; f[i + 2] = z;
    s[j] = Math.round(cos * 32767); s[j + 1] = Math.round(sin * 32767);
    b[k] = product; b[k + 1] = wide; b[k + 2] = when; b[k + 3] = Math.floor(rnd() * 256);
    n++;
  };

  // One module of one wall: its body, or one of its two faces of windows. (cos, sin) is the way the near face looks.
  const module = (side: 1 | -1, x: number, z: number, cos: number, sin: number, high: number, hue: number, mixed: number, home: boolean) => {
    if (side === 1) walls.push(x, z, cos, sin, high * CELL_Y + 2 * FOOT);
    const [c, d] = [cos * side, sin * side], first = n;
    // The face's own x runs to the right of who looks at it; `off` is how far it stands from the wall's middle.
    const put = (col: number, row: number, wide: number, when: number, product: number, off: number) => {
      const u = (col + wide / 2 - 4) * CELL_X;
      pane(x + c * u + d * off, FOOT + (row + wide / 2) * CELL_Y - GAP / 2, z - d * u + c * off, c, d, product, wide, when);
    };
    if (home && side === 1) {
      for (let row = 0; row < high; row++) for (let col = 0; col < 8; col++) {
        const far = Math.max(col < 4 ? 3 - col : col - 4, row), when = row === 0 && col === 3 ? 0 : row > 7 ? WITH_CITY : far < 1 || (row < 2 && col > 2 && col < 5) ? 1 : row < 4 && col > 1 && col < 6 ? 2 : 3;
        put(col, row, 1, when, (row * 5 + col + 9) % 12, THICK / 2);
      }
    } else {
      // Larger windows are cut out of the wall by halves; what is left is single ones, and a few of those are out.
      const cut = (col: number, row: number, wide: number) => {
        if (row >= high) return;
        const whole = row + wide <= high + 0.01, take = wide === 8 ? 0.035 : wide === 4 ? 0.09 : 0.24;
        if (wide > 1 && !(whole && rnd() < take)) {
          const h = wide / 2;
          for (const [i, j] of [[0, 0], [h, 0], [0, h], [h, h]]) cut(col + i, row + j, h);
          return;
        }
        if (wide === 1 && rnd() < 0.045) return;
        const throwing = rnd(), near = throwing < mixed ? rnd() * 11 : hue + (rnd() + rnd() - 1) * 1.7;
        put(col, row, wide, WITH_CITY, rnd() < 0.05 ? 1 : WHEEL[((Math.floor(near) % 11) + 11) % 11], THICK / 2 + rnd() * 0.12 * Math.sqrt(wide));
      };
      for (let row = 0; row < high; row += 8) cut(0, row, 8);
    }
    if (n > first) modules.push({ x, y: (high * CELL_Y) / 2, z, round: Math.hypot(LONG / 2, (high * CELL_Y) / 2), cos: cos * side, sin: sin * side, first, count: n - first });
  };

  starts().forEach(({ turn, from, home }, wall) => {
    // One side of the wall after the other, so that what we see of it is one long piece in the list.
    const pieces: Parameters<typeof module>[] = [];
    // From where it starts outward; the first block's wall goes both ways from the block, so that it stands just so.
    const run = (r: number, at: number, step: 1 | -1) => {
      while (r < RIM && r >= from) {
        // Lanes run across all walls the other way round, wide enough to look through.
        const lane = Math.abs((((at + Math.log(r / HUB) / Math.tan((52 * Math.PI) / 180)) * 14) / (Math.PI * 2) + 700.5) % 1 - 0.5) * ((Math.PI * 2 * r) / 14) * 0.8;
        const x = MID[0] + Math.sin(at + LEAN) * r, z = MID[2] + Math.cos(at + LEAN) * r;
        const block = home && Math.abs(r - HUB) < 1e-6;
        let high = Math.round(rows(r, at, wall, rnd));
        // The street the film goes through is a canyon: both its walls are high.
        const near = Math.hypot(x, z);
        if (near < 260) high = Math.max(high, Math.round(block ? 22 : mix(19, 9, smooth(90, 260, near)) + rnd() * 9));
        if (high >= 2 && (lane > 6 || (home && Math.abs(r - HUB) < 16)))
          pieces.push([1, x, z, Math.cos(at), Math.sin(at), high, district(r, at) + (sway(at * 11, 3) * sway(r * 0.045 + at * 5, 8) > 0.3 ? 5.5 : 0), mix(0.13, 0.42, smooth(200, 40, near)), block]);
        // One module's length along the spiral.
        const on = step * LONG;
        r += on * Math.sin(LEAN);
        at += (on * Math.cos(LEAN)) / r;
      }
    };
    if (home) (run(HUB, 0, 1), run(HUB - LONG * Math.sin(LEAN), -(LONG * Math.cos(LEAN)) / HUB, -1));
    else run(from + (wall % 5) * 2, turn + Math.log(from / HUB) / SLANT, 1);
    for (const side of [1, -1] as const) for (const [, ...rest] of pieces) module(side, ...rest);
  });
  return { panes: panes.slice(0, n * STRIDE), count: n, modules, walls: new Float32Array(walls) };
}
