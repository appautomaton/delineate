// The whole film as one scene: who plays when, and getting them ready before the curtain.

import type { Scene } from "./stage.ts";

type Name = "year" | "everyone" | "flood" | "eye" | "noise" | "light" | "mark";
/** From which frame each plays. The eye comes twice. */
export const PARTS: readonly (readonly [from: number, name: Name])[] = [
  [0, "year"], [40, "everyone"], [100, "flood"], [180, "eye"], [210, "noise"], [300, "light"], [400, "eye"], [440, "mark"],
];
export const part = (frame: number): Name => PARTS.filter(([from]) => frame >= from).at(-1)![1];
/** The cuts, where the size of the picture may change unseen. */
export const CUTS = new Set([40, 50, 60, 70, 80, 90, 160, 180, 210, 360]);
/** While the picture is a white page, so what lies on it and round it should be ink and paper too. */
export const paper = (frame: number): boolean => frame < 20 || frame >= 451;
/** While the eye is looking at the viewer. */
export const looks = (frame: number): boolean => frame >= 400 && frame < 440;

// Each scene is a file of its own, so that a still of one frame need not fetch the rest.
const FROM: Record<Name, () => Promise<{ default: (gl: WebGL2RenderingContext) => Promise<Scene> }>> = {
  year: () => import("./year.ts"), everyone: () => import("./everyone.ts"), flood: () => import("./flood.ts"), eye: () => import("./eye.ts"),
  noise: () => import("./noise.ts"), light: () => import("./light.ts"), mark: () => import("./mark.ts"),
};
// A picture from every state each scene goes through: a graphics card makes a thing ready when it is first drawn, and
// that must not happen while the film runs.
const WARM: Record<Name, number[]> = {
  year: [2, 19, 24, 36], everyone: [45, 55, 65, 75, 85, 95], flood: [102, 118, 132, 146, 156, 170], eye: [190, 420],
  noise: [212, 224, 234, 246, 266, 286, 296], light: [302, 310, 326, 336, 350, 358, 360, 372, 392], mark: [441, 452, 470],
};

export class Film implements Scene {
  readonly #gl: WebGL2RenderingContext;
  readonly #scenes = new Map<Name, Scene>();
  readonly #coming = new Map<Name, Promise<void>>();

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
  }

  has(frame: number): boolean {
    return this.#scenes.has(part(frame));
  }
  /** Fetches and makes the scene of this frame. */
  fetch(frame: number): Promise<void> {
    const name = part(frame);
    if (!this.#coming.has(name)) this.#coming.set(name, FROM[name]().then(async (m) => void this.#scenes.set(name, await m.default(this.#gl))));
    return this.#coming.get(name)!;
  }
  /** Makes all of it, one scene after another, and draws each once with `draw`, which shows nothing. Between them the page
      can breathe; `told` hears how far it has come, 0 to 1. */
  async ready(draw: (frame: number) => void, told: (share: number) => void = () => {}): Promise<void> {
    const names = [...new Set(PARTS.map(([, name]) => name))];
    // All the files at once; making them takes turns.
    for (const name of names) FROM[name]().catch(() => {});
    let done = 0;
    const all = names.length + names.reduce((n, name) => n + WARM[name].length, 0);
    for (const name of names) {
      await this.fetch(PARTS.find(([, n]) => n === name)![0]);
      told(++done / all);
      for (const frame of WARM[name]) {
        await new Promise((r) => setTimeout(r));
        draw(frame);
        told(++done / all);
      }
    }
  }

  draw(ask: Parameters<Scene["draw"]>[0]): void {
    this.#scenes.get(part(Math.floor(ask.t)))!.draw(ask);
  }
  moments(frame: number): number {
    return this.#scenes.get(part(frame))!.moments?.(frame) ?? 6;
  }
  taken(frame: number): ReturnType<NonNullable<Scene["taken"]>> {
    return this.#scenes.get(part(frame))!.taken?.(frame) ?? {};
  }
}
