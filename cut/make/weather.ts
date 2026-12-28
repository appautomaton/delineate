// The cloth as weather. It hangs overhead between two sides that are out of sight, gathered, so that its folds cross
// the whole of the sky from one to the other; and it is laid out by distance: level above us, and growing from there
// on, so that a strip of cloth a metre and a half wide goes all the way to the horizon and is a sky.

import { Cloth } from "./cloth.ts";
import { BEAT, FPS, bar, kick, touches } from "../film/score.ts";
import { chance, mix, smooth, type V3 } from "../film/space.ts";

export type Sky = {
  /** From side to side, and from behind us to the horizon, in centimetres of cloth. */
  across: number;
  deep: number;
  net: [number, number];
  /** Length to spare across, how much it is gathered at the sides, how high the gathers stand and how far they slant. */
  slack: number;
  gather: number;
  pleat: number;
  slant: number;
  /** How much it weighs. */
  weight: number;
  /** The blow that rolls away from us: how hard, how broad, and how far it goes in a frame. */
  blow: number;
  broad: number;
  run: number;
  touch: number;
  seed: number;
};
export const SKY: Sky = { across: 124, deep: 480, net: [125, 481], slack: 0.02, gather: 0.32, pleat: 7, slant: 44, weight: 420, blow: 4200, broad: 13, run: 12, touch: 160, seed: 12 };

export class Overhead {
  readonly cloth: Cloth;
  readonly how: Sky;
  frame: number;

  constructor(how: Sky = SKY, frame = bar(10)) {
    this.how = how;
    this.frame = frame;
    const random = chance(how.seed);
    const table = Array.from({ length: 256 }, random);
    const waver = (x: number) => {
      const i = Math.floor(x);
      const f = x - i;
      return mix(table[i & 255], table[(i + 1) & 255], f * f * (3 - 2 * f));
    };
    const [cols, rows] = how.net;
    const gap = how.across / (cols - 1);
    const span = how.across * (1 - how.slack);
    const deep = (rows - 1) * gap * (1 - how.gather);
    this.cloth = new Cloth(cols, rows, gap, (u, v) => {
      const y = v * deep + how.slant * (u - 0.5);
      return [(u - 0.5) * span, v * deep, how.pleat * 1.7 * (waver(y / 6.5 + 9 + u * 0.7) + 0.5 * waver(y / 3.4 + 60 - u * 0.9) + 2.4 * waver(y / 26 + 120 + u * 1.1) - 1.9) - 12 * u * (1 - u)];
    }, { stretch: 3e-7, shear: 6e-6, bend: 3e-6 });
    for (let j = 0; j < rows; j++) this.cloth.free[j * cols] = this.cloth.free[j * cols + cols - 1] = 0;
    for (let k = 0; k < 800; k++) this.cloth.step(1 / 900, { gravity: [0, 0, -how.weight], keep: 0.02 });
    this.cloth.make.rub = 0.05;
  }

  /** Moves it through one frame of the film. */
  next(): void {
    const { cloth, how, frame } = this;
    const steps = 40;
    const notes = touches(frame);
    // The last blows are still on their way to the horizon when the next one lands.
    const waves = [0, 1, 2].map((n) => Math.floor(frame / BEAT) * BEAT - n * BEAT).filter((f) => f >= bar(10) && kick(f)).map((f) => ({ since: frame - f, loud: kick(f), bow: Math.sin(f * 1.3) }));
    for (let k = 0; k < steps; k++) {
      const now = k / steps;
      const down = notes.filter(({ when }) => now >= when && now < when + 0.25).map(({ high, loud, step }) => ({ x: (((step * 0.618) % 1) - 0.5) * how.across * 0.8, y: how.deep * (1 - how.gather) * (0.15 + 0.4 * high), v: how.touch * loud * FPS * 4 }));
      const push = (p: V3, out: V3) => {
        out[2] = 0;
        for (const { since, loud, bow } of waves) {
          const crest = 6 + how.run * (since + now);
          const d = (p[1] - crest - 0.12 * bow * p[0] - 5 * Math.sin(p[0] * 0.05 + bow * 5)) / how.broad;
          if (d * d < 6) out[2] += how.blow * loud * Math.exp(-d * d) * Math.exp(-since / 9);
        }
        for (const { x, y, v } of down) {
          const d = ((p[0] - x) / 11) ** 2 + ((p[1] - y) / 8) ** 2;
          if (d < 9) out[2] += v * Math.exp(-d);
        }
      };
      cloth.step(1 / FPS / steps, { gravity: [0, 0, -how.weight], keep: 0.3, push });
    }
    this.frame++;
  }
}
