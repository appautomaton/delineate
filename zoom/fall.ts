// The fall itself: where the eye is, how fast it goes, when a frame is drawn, and which worlds are kept painted.
//
// Nothing is drawn that would look the same as what is there: a paused fall whose pointer has come to rest asks for no
// frame, and neither does one that is off the screen, covered, or in a hidden tab.

import { Camera } from "./camera.ts";
import type { Painting } from "./paint/brush.ts";
import { clamp } from "./paint/colour.ts";
import { Stage } from "./stage.ts";
import type { World } from "./worlds/types.ts";

/** Octaves a second, left to itself. */
export const PACE = 0.2;
const SLACK = 3.5;
// The day turns to night in this many seconds.
const DUSK = 1.6;
const LEAN = 16;

export type Options = {
  canvas: HTMLCanvasElement;
  worlds: readonly World[];
  at?: number;
  night: boolean;
  still?: boolean;
  /** The most pixels it will draw. */
  most?: number;
  pace?: number;
  /** Called whenever the world the eye is in changes. */
  onWorld?: (k: number) => void;
};

export class Fall {
  readonly camera: Camera;
  readonly stage: Stage;
  readonly #o: Options;
  readonly #worker: Worker;
  readonly #asked = new Map<string, (() => void)[]>();
  /** Octaves along the round, counted on for ever. */
  at: number;
  time = 0;
  frames = 0;
  playing: boolean;
  /** Set from outside: whether anyone can see it. */
  #seen = true;
  #night: number;
  #toNight: number;
  #push = 0;
  #held = 0;
  #lean: [number, number] = [0, 0];
  #toLean: [number, number] = [0, 0];
  #frame = 0;
  #then = 0;
  #due = 0;
  #world = -1;
  #stale = true;

  constructor(o: Options) {
    this.#o = o;
    this.camera = new Camera(o.worlds);
    this.stage = new Stage(o.canvas);
    this.at = o.at ?? 0;
    this.playing = !o.still;
    this.#night = this.#toNight = o.night ? 1 : 0;
    this.#worker = new Worker(new URL("./worlds/worker.js", import.meta.url), { type: "module" });
    this.#worker.onmessage = ({ data: { id, painting } }: MessageEvent<{ id: string; painting: Painting }>) => {
      this.stage.lay(id, painting);
      for (const done of this.#asked.get(id) ?? []) done();
      this.#stale = true;
      this.wake();
    };
    this.fit();
    document.addEventListener("visibilitychange", this.#look);
  }

  /** Takes the canvas's size from the page. */
  fit(): void {
    const { clientWidth: w, clientHeight: h } = this.#o.canvas;
    if (!w || !h) return;
    const most = this.#o.most ?? 3_400_000;
    const fine = Math.min(devicePixelRatio, 2, Math.sqrt(most / (w * h)));
    this.stage.size(w * fine, h * fine);
    this.camera.fit(w / h);
    this.#stale = true;
    this.wake();
  }

  /** The worlds in sight from here, the one the eye is in first. */
  #near(): string[] {
    const n = this.camera.worlds.length;
    const root = this.camera.root(this.at, [0, 0]);
    const ids: string[] = [];
    for (let i = 0; i < Math.min(4, n); i++) ids.push(this.camera.world(root + i).id);
    return ids;
  }

  /** Resolves once every world in sight is painted. */
  async ready(): Promise<void> {
    await Promise.all(this.#near().map((id) => this.#paint(id)));
  }

  #paint(id: string): Promise<void> {
    if (this.stage.has(id)) return Promise.resolve();
    return new Promise((done) => {
      const waiting = this.#asked.get(id);
      if (waiting) return void waiting.push(done);
      this.#asked.set(id, [done]);
      this.#worker.postMessage(id);
    });
  }

  #look = (): void => {
    if (document.hidden) this.#rest();
    else this.wake();
  };

  set seen(seen: boolean) {
    this.#seen = seen;
    if (seen) this.wake();
    else this.#rest();
  }

  #rest(): void {
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    this.#then = 0;
  }

  play(on = !this.playing): void {
    this.playing = on;
    this.#push = 0;
    this.wake();
  }

  /** A push forward or back, in octaves a second, that dies away. */
  push(by: number): void {
    this.#push = clamp(this.#push + by, -5, 5);
    this.wake();
  }

  /** Moves with the hand. */
  move(by: number): void {
    this.at += by;
    this.#stale = true;
    this.wake();
  }

  hold(speed: number): void {
    this.#held = speed;
    this.wake();
  }

  lean(x: number, y: number): void {
    this.#toLean = [clamp(x, -1, 1) * LEAN, clamp(y, -1, 1) * LEAN * 0.6];
    this.wake();
  }

  night(on: boolean, now = false): void {
    this.#toNight = on ? 1 : 0;
    if (now) this.#night = this.#toNight;
    this.#stale = true;
    this.wake();
  }

  get moving(): boolean {
    return this.playing || this.#push !== 0 || this.#held !== 0 || this.#night !== this.#toNight || this.#lean[0] !== this.#toLean[0] || this.#lean[1] !== this.#toLean[1];
  }

  wake = (): void => {
    if (this.#frame || !this.#seen || document.hidden || (!this.moving && !this.#stale)) return;
    this.#frame = requestAnimationFrame(this.#tick);
  };

  #tick = (now: number): void => {
    this.#frame = 0;
    const step = document.documentElement.dataset.pace === "full" ? 0 : 1000 / 60;
    if (step && now + SLACK < this.#due) return this.wake();
    this.#due = this.#due > now - step ? this.#due + step : now + step;
    const dt = this.#then ? Math.min(0.05, (now - this.#then) / 1000) : 1 / 60;
    this.#then = now;
    this.#step(dt);
    this.draw();
    if (this.moving) this.wake();
    else this.#then = 0;
  };

  #step(dt: number): void {
    if (this.playing) {
      this.time += dt;
      this.at += (this.#o.pace ?? PACE) * this.#breath() * dt;
    }
    this.at += (this.#push + this.#held) * dt;
    this.#push *= Math.exp(-3.2 * dt);
    if (Math.abs(this.#push) < 0.004) this.#push = 0;
    const toward = 1 - Math.exp(-5 * dt);
    for (const i of [0, 1] as const) {
      this.#lean[i] += (this.#toLean[i] - this.#lean[i]) * toward;
      if (Math.abs(this.#lean[i] - this.#toLean[i]) < 0.02) this.#lean[i] = this.#toLean[i];
    }
    const by = dt / DUSK;
    this.#night = this.#night < this.#toNight ? Math.min(this.#toNight, this.#night + by) : Math.max(this.#toNight, this.#night - by);
  }

  /** Left to itself the fall slows as a world opens round it, and gathers again on the way to the next. */
  #breath(): number {
    const { camera } = this;
    const into = this.at - Math.floor(this.at / camera.round) * camera.round;
    let near = Infinity;
    for (const start of camera.starts) near = Math.min(near, Math.abs(into - start - 0.35));
    return 1.12 - 0.66 * Math.exp(-((near / 0.75) ** 2));
  }

  /** Draws what there is to see now. */
  draw(): void {
    this.#stale = false;
    const n = this.#night;
    this.stage.draw(this.camera, this.at, n * n * (3 - 2 * n), this.time, this.#lean);
    this.frames++;
    for (const id of this.#near()) void this.#paint(id);
    const k = this.camera.root(this.at, this.#lean);
    if (k !== this.#world) {
      this.#world = k;
      this.#o.onWorld?.(k);
    }
  }

  destroy(): void {
    this.#rest();
    this.#worker.terminate();
    document.removeEventListener("visibilitychange", this.#look);
  }
}
