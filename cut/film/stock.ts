// The cloth that was worked out beforehand, as it comes in. The first four bars need none of it, so the film can begin
// at once and be long under way before the first of it is wanted.

import { type Stock, needs } from "./reel.ts";
import type { Done, Order } from "./unpack.ts";

export const REELS = ["sheet", "hand", "veil", "fall", "sky"] as const satisfies readonly (keyof Stock)[];

export class Store {
  readonly stock: Partial<Stock> = {};
  #worker: Worker | null = null;
  readonly #root: string;
  readonly #more: () => void;

  /** `root` is the folder the reels lie in; `more` is called whenever some have come. */
  constructor(root: string, more: () => void) {
    this.#root = root;
    this.#more = more;
  }

  /** Sends for the reels, those named first before the rest. */
  fetch(first: readonly (keyof Stock)[] = []): void {
    if (this.#worker) return;
    const order: Order = [...new Set([...first, ...REELS])].map((name) => ({ name, url: new URL(`${name}.reel`, this.#root).href }));
    this.#worker = new Worker(new URL("./unpack.js", import.meta.url), { type: "module" });
    this.#worker.onmessage = ({ data }: MessageEvent<Done>) => {
      if ("failed" in data) return;
      const reel = (this.stock[data.name as keyof Stock] ??= { first: data.from, frames: [] });
      data.frames.forEach((f, k) => (reel.frames[data.from - reel.first + k] = f));
      this.#more();
    };
    this.#worker.postMessage(order);
  }

  /** Is there all that this frame needs? */
  has(frame: number): boolean {
    return needs(frame).every((name) => {
      const reel = this.stock[name];
      return reel !== undefined && (name === "veil" || reel.frames[frame - reel.first] !== undefined);
    });
  }

  close(): void {
    this.#worker?.terminate();
    this.#worker = null;
  }
}
