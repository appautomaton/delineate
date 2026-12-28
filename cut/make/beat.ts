// The kick, struck into the cloth. A sheet three metres long hangs slack between two ends where it is gathered, so
// long folds run through it from end to end. A blow from below near one end lifts it, and the blow runs down the
// sheet as a wave. How fast is not chosen but follows from the sag: at a third of a metre it crosses the sheet in
// about ten frames, and ten frames are one beat at 144 to the minute. The cloth is tuned to the music.
//
// Between the blows the figure of eleven touches it lightly, each note at its own place across the sheet, high notes to
// the far side. Eleven against sixteen, so no two bars of cloth are the same.

import { Cloth, type Air } from "./cloth.ts";
import { FPS, kick, touches } from "../film/score.ts";
import { chance, mix, type V3 } from "../film/space.ts";

export type Hang = {
  length: number;
  width: number;
  /** Length spare between the ends, and across the sheet where it is gathered. */
  slack: number;
  gather: number;
  /** How high the gathers stand, and the blow: where it lands, how broad, how fast. */
  pleat: number;
  blow: { at: number; broad: number; speed: number };
  net: [number, number];
  /** How fast a note of the figure moves the cloth it touches. */
  touch: number;
  seed: number;
};

export const HANG: Hang = { length: 300, width: 200, slack: 0.03, gather: 0.2, pleat: 10, blow: { at: 0.2, broad: 11, speed: 1500 }, net: [321, 241], touch: 210, seed: 9 };

export class Struck {
  readonly cloth: Cloth;
  readonly how: Hang;
  #air: Air;
  #ripple: (x: number) => number;
  /** The frame of the film that `next` will make. */
  frame: number;

  constructor(how: Hang = HANG, frame = 0) {
    this.how = how;
    this.frame = frame;
    const random = chance(how.seed);
    const table = Array.from({ length: 256 }, random);
    const waver = (x: number) => {
      const i = Math.floor(x);
      const f = x - i;
      return mix(table[i & 255], table[(i + 1) & 255], f * f * (3 - 2 * f));
    };
    this.#ripple = waver;
    const [cols, rows] = how.net;
    const gap = how.length / (cols - 1);
    const span = how.length * (1 - how.slack);
    const deep = (rows - 1) * gap * (1 - how.gather);
    this.cloth = new Cloth(cols, rows, gap, (u, v) => {
      const pleats = how.pleat * (waver(v * 9 + 3) + 0.5 * waver(v * 21 + 40) - 0.75) * 1.6;
      const lean = 6 * Math.sin(v * 5 + 1) * (u - 0.5);
      return [(u - 0.5) * span, (v - 0.5) * deep + lean * 0.3, pleats * mix(1, 0.75, Math.sin(u * Math.PI)) - 60 * u * (1 - u)];
    }, { stretch: 2e-7, shear: 4e-6, bend: 6e-6 });
    for (let j = 0; j < rows; j++) this.cloth.free[j * cols] = this.cloth.free[j * cols + cols - 1] = 0;
    this.#air = { gravity: [0, 0, -981], keep: 0.02 };
    for (let k = 0; k < 900; k++) this.cloth.step(1 / 900, this.#air);
    this.#air.keep = 0.32;
    // Hung, it has its folds; from here on its threads rub, so that it moves without a tremor.
    this.cloth.make.rub = 0.25;
  }

  /** Moves the cloth through one frame of the film. */
  next(): void {
    const { cloth, how, frame } = this;
    const hit = kick(frame);
    const notes = touches(frame);
    const steps = 40;
    const dt = 1 / FPS / steps;
    const middle = (how.blow.at - 0.5) * how.length;
    for (let k = 0; k < steps; k++) {
      const now = k / steps;
      // A note is a touch of a quarter of a frame; it walks down the sheet as the figure turns.
      const down = notes.filter(({ when }) => now >= when && now < when + 0.25).map(({ high, loud, step }) => ({
        x: (0.3 + 0.55 * ((step * 0.618) % 1) - 0.5) * how.length, y: (high - 0.5) * 0.7 * how.width, v: how.touch * loud * FPS * 4,
      }));
      const push = (p: V3, out: V3) => {
        out[2] = 0;
        if (hit) {
          const d = (p[0] - middle - 14 * (this.#ripple(p[1] * 0.021 + 9) - 0.5) * 2) / how.blow.broad;
          if (d * d < 9) out[2] = how.blow.speed * hit * FPS * Math.exp(-d * d) * (0.7 + 0.6 * this.#ripple(p[1] * 0.016 + frame * 0.37));
        }
        for (const { x, y, v } of down) {
          const d = ((p[0] - x) / 13) ** 2 + ((p[1] - y) / 13) ** 2;
          if (d < 9) out[2] += v * Math.exp(-d);
        }
      };
      // The air is heavier to a cloth that moves fast across it.
      cloth.step(dt, { ...this.#air, push: hit || down.length ? push : undefined });
    }
    this.frame++;
  }
}
