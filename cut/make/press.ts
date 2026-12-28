// Somebody behind the cloth. The sheet hangs close against the dark, and an open hand comes up into it from behind:
// the fingertips first and hardest, then the heel, then all that lies between. The cloth has no length to spare, so it
// is drawn in from every side to go round the hand, and that is what the eye believes.

import { Cloth } from "./cloth.ts";
import { open } from "./hand.ts";
import type { Relief } from "./head.ts";
import { BEAT, FPS, bar, kick } from "../film/score.ts";
import { type V3, mix, smooth } from "../film/space.ts";

export type Press = {
  size: [number, number];
  net: [number, number];
  /** The hand: its lean, where on the sheet it lands, and how much nearer its fingertips come than its wrist. */
  lean: number;
  at: [number, number];
  into: number;
  /** How far it comes through, and how far on the first try. */
  far: number;
  first: number;
  /** How hard the air lays the cloth against what is behind it. */
  weight: number;
  grip: number;
  give: number;
  /** The blow that runs behind it: how hard, and how far it goes in a frame. */
  blow: number;
  run: number;
  steps: number;
};
export const PRESS: Press = {
  size: [110, 64], net: [345, 201], lean: -0.2, at: [0, -1], into: 0.15, far: 1.2, first: -0.9, weight: 10000, grip: 0.25, give: 1.5e-5, blow: 5000, run: 9.5, steps: 80,
};

/** How far the hand has come at a frame of the film, from 0, away, to 1. */
export function reaching(frame: number): { first: number; then: number } {
  const [a, b] = [bar(7) + 20, bar(8) + 10];
  return { first: smooth(a - 0.5, a + 3, frame) * (1 - smooth(a + 5, a + 11, frame)), then: smooth(b - 0.5, b + 4.5, frame) };
}

/** The sheet through bars 7 and 8, struck and pressed, a frame at a time. */
export class Pressed {
  readonly cloth: Cloth;
  readonly how: Press;
  #under: Relief;
  /** The frame of the film that `next` will make. */
  frame: number;

  constructor(how: Press = PRESS, frame = bar(7)) {
    this.how = how;
    this.frame = frame;
    this.#under = open(how.lean, how.at, how.into);
    const [w, h] = how.size;
    const [cols, rows] = how.net;
    this.cloth = new Cloth(cols, rows, w / (cols - 1), (u, v) => [(u - 0.5) * w, (v - 0.5) * h, 0.1], { stretch: how.give, shear: how.give * 30, bend: 3e-7, rub: 0.25 });
    // It is stretched on a frame.
    for (let n = 0; n < cols * rows; n++) if (n % cols === 0 || n % cols === cols - 1 || n < cols || n >= cols * (rows - 1)) this.cloth.free[n] = 0;
  }

  next(): void {
    const { cloth, how, frame } = this;
    const dt = 1 / FPS / how.steps;
    // Each blow runs behind the cloth from left to right, past the far edge within its beat, and never quite straight.
    const since = frame % BEAT;
    const loud = kick(frame - since);
    const [bow, turn] = [Math.sin(frame - since), Math.cos((frame - since) * 1.7)];
    for (let k = 0; k < how.steps; k++) {
      const now = frame + k / how.steps;
      const { first, then } = reaching(now);
      const raised = -9 + Math.max((how.first + 9) * first, (how.far + 9) * then + 1.1 * smooth(bar(8) + 14, bar(8) + 30, now));
      // While it is held the air holds the cloth to it, the cloth gives, and the hand goes on pressing.
      const weight = how.weight * mix(0.3, 1, Math.max(then * 1.7, first));
      cloth.make.bend = mix(3e-7, 3e-6, then);
      const crest = -46 + how.run * (since + k / how.steps);
      const push = (p: V3, out: V3) => {
        // Where the hand holds the cloth the blow goes round it.
        const aside = 1 - 0.92 * then * Math.exp(-(((p[0] - how.at[0]) / 13) ** 4) - ((p[1] - how.at[1]) / 15) ** 4);
        const d = (p[0] - crest - 0.012 * bow * (p[1] - 6 * turn) ** 2 + 0.25 * turn * p[1]) / 6;
        out[2] = d * d < 6 ? (how.weight * 0.3 + how.blow) * loud * aside * Math.exp(-d * d) : 0;
      };
      cloth.step(dt, { gravity: [0, -60, -weight], keep: 0.0005, under: this.#under, raised, floor: 0, thick: 0.08, grip: how.grip, push });
    }
    this.frame++;
  }
}
