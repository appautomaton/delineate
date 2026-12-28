// The pictures of the film, each a cloth, a camera and the one lamp. The timing sheet is in notes.md.

import type { Light, Sheet, Shot, Weave } from "./burin.ts";
import type { Hang } from "./beat.ts";
import { add, chance, clamp, mix, smooth, unit, type V3 } from "./space.ts";
import { rain } from "./weather.ts";
import { BEAT } from "./score.ts";
import { fibres, yarns, type Path } from "./yarn.ts";

const LAMP: Light = {
  from: [-0.38, 0.47, 0.78], key: 1, wrap: 0.1, size: 0.14, fill: 0.04, sheen: 0.25, gloss: 18, through: 0,
  about: [0, 0, 0], radius: 40, pool: [0, 0, 0], reach: [1e3, 2e3], depth: 1.8,
};
const LINE: Weave = { weft: 600, warp: 640, fine: 0.15, gap: 0.14, over: 0.9, cross: 0.35, second: 0.5, bend: 1.3, finest: 3.4 };

/** Bars 1 and 2. One thread, from under our eye to as far as can be seen. The kick plucks it, and it is drawn at once
    in every place it passes through, as the eye sees a string: closest together where it turns back. */
export function thread(frame: number): Shot {
  const since = frame % BEAT;
  const swing = Math.exp(-since / 7) * 6.4;
  // Where the thread itself is in its swing, of all the places it passes through.
  const now = swing * 0.42 * Math.cos(since * 0.35);
  const [near, far]: [V3, V3] = [[-9.6, 9.5, -4.9], [420, 520, 146]];
  const run = unit(add(far, near, -1));
  const long = Math.hypot(...add(far, near, -1));
  const line = (u: number): V3 => add(near, run, long * u ** 1.9);
  const lift = (u: number) => Math.sin(Math.PI * clamp(u ** 1.35)) ** 1.3;
  const placed = (u: number, by: number): V3 => {
    const p = line(u);
    return [p[0], p[1], p[2] + by * lift(u)];
  };
  // Two plies, laid round each other, each spun the other way.
  const turns = 62;
  const ply = (half: number): Path => ({
    at: (u) => {
      const a = (turns * u ** 1.9 + half) * 2 * Math.PI;
      const c = placed(u, now);
      return [c[0] + 0.22 * Math.cos(a) * run[1], c[1] - 0.22 * Math.cos(a) * run[0], c[2] + 0.22 * Math.sin(a)];
    },
    thick: () => 0.31,
    twist: -40,
  });
  const cols = 1200;
  const echoes = 34;
  const at = new Float32Array(echoes * 240 * 4);
  for (let k = 0; k < echoes; k++) {
    const by = swing * Math.cos((Math.PI * (k + 0.5)) / echoes);
    for (let i = 0; i < 240; i++) at.set([...placed(i / 239, by), 0.75 * smooth(0, 0.35, lift(i / 239)) * mix(1.5, 0.7, Math.sin((Math.PI * (k + 0.5)) / echoes))], (k * 240 + i) * 4);
  }
  // The fibres that never lay down with the rest.
  const random = chance(5);
  const loose = 90;
  const curls = new Float32Array(loose * 32 * 4);
  for (let k = 0; k < loose; k++) {
    const from = 0.6 + 34 * random() ** 1.5;
    const runs = 1.6 + 4.5 * random() ** 2;
    const [a0, turn, reach, wave] = [random() * 2 * Math.PI, (random() - 0.5) * 2.2, 0.2 + 0.9 * random() ** 2, random() * 6];
    for (let i = 0; i < 32; i++) {
      const s = i / 31;
      const base = placed(((from + runs * s) / long) ** (1 / 1.9), now);
      const a = a0 + turn * s;
      const r = 0.45 + reach * s ** 1.6 * (1 + 0.25 * Math.sin(wave + s * 5));
      curls.set([base[0] + r * Math.cos(a) * run[1], base[1] - r * Math.cos(a) * run[0], base[2] + r * Math.sin(a), mix(1, 0.45, s) * (i === 31 ? 0 : 1)], (k * 32 + i) * 4);
    }
  }
  return {
    cloths: [{ sheet: yarns([ply(0), ply(0.5)], cols), weave: { ...LINE, weft: fibres(48), warp: 2000, second: 0, cross: 2, bend: 1.1, finest: 3.2, whole: true } }],
    hairs: [{ cols: 240, rows: echoes, at, red: true }, { cols: 32, rows: loose, at: curls, red: true }],
    camera: { eye: [0, 0, 0], at: [0, 30, 3.2], up: [0, 0, 1], lens: 34 },
    light: { ...LAMP, from: [-0.45, -0.25, 0.85], fill: 0.05, about: [6, 24, 0], radius: 34, size: 0.1 },
  };
}

/** Bars 3 and 4. The loom, seen along its threads. They part at each kick, half up and half down, and through the
    opening goes the red one, the first weft, the thread of the opening shot. */
export function loom(frame: number): Shot {
  const warps = 64;
  const woven = 26;
  const open = 0.5 - 0.5 * Math.cos(Math.PI * clamp((frame % BEAT) / 5));
  const [mouth, long] = [0, 78];
  const r = 0.36;
  const over = (i: number, k: number) => ((i + k) % 2 === 0 ? 1 : -1);
  const warp = (i: number): Path => ({
    at: (u) => {
      const x = mix(-woven, long, u ** 1.35);
      const y = i - (warps - 1) / 2;
      if (x < mouth) return [x, y, r * Math.sin((x + 0.5) * Math.PI) * over(i, 0) * 0.98];
      const rise = (x - mouth) / 40;
      return [x, y, over(i, 1) * mix(0.35, 1, open) * 25 * (rise < 1 ? rise : Math.max(0, 1 - (rise - 1) / 2.2)) * smooth(0, 1.2, x - mouth + 0.4)];
    },
    thick: () => r,
    twist: 16,
  });
  const weft = (k: number): Path => ({
    at: (u) => {
      const y = mix(-warps / 2 - 1, warps / 2 + 1, u);
      const i = y + (warps - 1) / 2;
      return [-k - 1, y, -r * 0.98 * Math.cos(i * Math.PI) * (k % 2 ? 1 : -1)];
    },
    thick: () => r,
    twist: 14,
  });
  const shot: Path = { at: (u) => [mix(5.4, 7.2, u) + 0.5 * Math.sin(u * 5), mix(-warps / 2 - 14, warps / 2 + 14, u), 0.9 + 0.5 * Math.sin(u * 9 + 1)], thick: () => 0.46, twist: 22 };
  const spun: Weave = { ...LINE, weft: fibres(24), warp: 1200, second: 0, cross: 2, bend: 1.15, finest: 3 };
  return {
    cloths: [
      { sheet: yarns(Array.from({ length: warps }, (_, i) => warp(i)), 420), weave: spun },
      { sheet: yarns(Array.from({ length: woven - 1 }, (_, k) => weft(k)), 420), weave: spun },
      { sheet: yarns([shot], 420), weave: { ...spun, bend: 0.5, fine: 0.3, whole: true } },
    ],
    camera: { eye: [-19, -8, 7.2], at: [8, 2.5, 2.4], up: [0, 0, 1], lens: 42 },
    light: { ...LAMP, from: [-0.15, 0.85, 0.5], fill: 0.045, about: [6, 0, 4], radius: 48, pool: [-2, 2, 2], reach: [16, 58], size: 0.06 },
  };
}

/** Bars 5 and 6. The sheet, from down in it. The blow runs from left to right and we stand just past its crest; the
    lamp is low on the far side, so the face of the wave is lit and each fold throws the next into the dark. */
export const WAVE: Partial<Hang> = { slack: 0.03, net: [321, 241], gather: 0.2, blow: { at: 0.2, broad: 11, speed: 1500 }, pleat: 10, seed: 9 };
export function wave(sheet: Sheet): Shot {
  return {
    cloths: [{ sheet, weave: { ...LINE, weft: 520, warp: 760, bend: 1.3, cross: 0.4, red: 176 } }],
    camera: { eye: [60, -150, 30], at: [-13, 20, -23], up: [0, 0, 1], lens: 32 },
    light: { ...LAMP, from: [0.72, 0.52, 0.4], key: 0.98, fill: 0.055, sheen: 0.3, gloss: 16, about: [0, 0, -10], radius: 190, pool: [14, 0, -15], reach: [55, 165] },
  };
}

/** Bars 7 and 8. The hand. It is lit as she will be, alone, from the left and above. */
export function reaching(sheet: Sheet): Shot {
  return {
    cloths: [{ sheet, weave: { ...LINE, weft: 600, warp: 840, bend: 1.8, finest: 3, red: 360 } }],
    camera: { eye: [8, -16, 64], at: [-6, 1.5, 3], up: [0, 1, 0], lens: 28 },
    light: { ...LAMP, from: [-0.72, 0.45, 0.42], key: 1.05, fill: 0.09, size: 0.1, depth: 2.4, radius: 50, pool: [0, 1, 9], reach: [2, 27] },
  };
}

/** Bar 9. She lies with her head a little toward us, crown to the upper right. The lamp is high on her far side, so
    the nearer half of her face is given back to the dark; the red thread happens to lie along her profile, and would
    be enough to know her by. */
export function veiled(sheet: Sheet): Shot {
  return {
    cloths: [{ sheet, weave: { ...LINE, weft: 900, warp: 960, bend: 1.9, finest: 3, red: 500, redWide: 0.7 } }],
    camera: { eye: [30, -26, 52], at: [-0.9, -1.9, 6], up: [-0.6, 0.8, 0.2], lens: 16 },
    light: { ...LAMP, from: [-0.42, 0.4, 0.8], key: 1, fill: 0.12, about: [0, -2, 3], radius: 34, pool: [2.5, -2.6, 9], reach: [2, 17] },
  };
}

/** Bars 10 to 12. There is nobody. The cloth is a cloud base, its loose warp comes down as rain, and the one thread is
    drawn out of it, toward us and past us at the lower left: where the thread of the first bar comes in. */
export const CLOUD: Partial<Hang> = { length: 520, width: 300, slack: 0.03, gather: 0.3, pleat: 20, net: [417, 241], blow: { at: 0.5, broad: 40, speed: 1500 }, seed: 31 };
export function weather(sheet: Sheet): Shot {
  // Overhead it is as it was hung; farther off each step is longer than the last, until it meets the horizon.
  const at = sheet.at.slice();
  for (let i = 0; i < at.length; i += 3) {
    const d = (at[i] + 260) / 520;
    at[i] = -260 + 520 * d * (1.7 + 6.5 * d * d);
  }
  const cloud = { ...sheet, at };
  const eye: V3 = [-215, -20, -120];
  const [from, to]: [V3, V3] = [[560, -132, -62], [-214, 44, -152]];
  const drawn = new Float32Array(240 * 4);
  for (let i = 0; i < 240; i++) {
    const u = i / 239;
    const p: V3 = [mix(from[0], to[0], u), mix(from[1], to[1], u), mix(from[2], to[2], u) - 26 * u * (1 - u)];
    drawn.set([...p, clamp(420 / Math.hypot(...add(p, eye, -1)), 1.5, 9)], i * 4);
  }
  return {
    cloths: [{ sheet: cloud, weave: { ...LINE, weft: 800, warp: 2600, bend: 1.25, finest: 3.2 } }],
    hairs: [rain(cloud, 1500, eye, { lean: [0.3, -0.2, -1], long: 230, near: 105, seed: 5 }), { cols: 240, rows: 1, at: drawn, red: true }],
    camera: { eye, at: [80, -90, -58], up: [0, 0, 1], lens: 56 },
    light: { ...LAMP, from: [-0.3, -0.8, -0.25], wrap: 0.15, fill: 0.05, sheen: 0.3, gloss: 14, size: 0.1, through: 0.3, about: [560, 0, -20], radius: 900, pool: [-60, 0, -30], reach: [100, 4600] },
  };
}
