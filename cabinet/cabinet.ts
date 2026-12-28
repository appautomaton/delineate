// Fills openings on a page with things, one after another, without holding the page up: the drawings are made in a
// worker, the materials compile side by side, and each opening is painted in a turn of its own.

import { Keeper } from "./keeper.ts";
import { Opening } from "./opening.ts";
import { Studio } from "./studio.ts";
import type { Prints, Spec } from "./things/thing.ts";
import { notice, reach } from "./hands.ts";

export type Place = { spec: Spec; el: HTMLElement; canvas: HTMLCanvasElement };
/** Where the reader stands before an opening, and before one they have come close to. */
export type Stand = (el: HTMLElement, near: boolean) => { x: number; y: number; far: number };

const root = document.documentElement;
const turn = () => new Promise<void>((done) => ("requestIdleCallback" in globalThis ? requestIdleCallback(() => done(), { timeout: 120 }) : setTimeout(done, 1)));

function prints(names: string[]): Promise<Prints> {
  const worker = new Worker(new URL("./make.js", import.meta.url), { type: "module" }), made: Prints = {};
  return new Promise<Prints>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<{ name: string; image: ImageBitmap }>) => {
      made[data.name] = data.image;
      if (Object.keys(made).length === names.length) resolve(made);
    };
    worker.onerror = (e) => reject(new Error(e.message || "the cabinet's worker did not start"));
    worker.postMessage(names);
  }).finally(() => worker.terminate());
}

export class Cabinet {
  readonly keeper = new Keeper();
  readonly openings = new Map<HTMLElement, Opening>();
  readonly #places: Place[];
  readonly #eye: Stand;
  readonly #hands: boolean;
  readonly #calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  readonly #seen: IntersectionObserver;
  readonly #sizes: ResizeObserver;
  readonly #lights: MutationObserver;
  #let: Array<() => void> = [];
  studio: Studio | null = null;
  // How much larger than its size on the page each opening is being shown.
  readonly #near = new Map<HTMLElement, number>();
  #gone = false;

  /** `hands` lets the reader take hold of things; without it they only answer a pointer passing. */
  constructor(places: Place[], eye: Stand, { hands = true, margin = "0px" } = {}) {
    this.#places = places;
    this.#eye = eye;
    this.#hands = hands;
    this.#seen = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        const o = this.openings.get(target as HTMLElement);
        if (o) this.keeper.seen(o, isIntersecting);
      }
    }, { rootMargin: margin });
    this.#sizes = new ResizeObserver((entries) => {
      for (const { target } of entries) this.fit(target as HTMLElement);
    });
    this.#lights = new MutationObserver(() => this.relight());
    this.#lights.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  }

  /** Makes everything. Rejects where the browser cannot: no WebGL2, or no worker. */
  async open(): Promise<void> {
    const studio = new Studio();
    this.studio = studio;
    studio.canvas.addEventListener("webglcontextlost", (e) => {
      // Every opening keeps the picture it has. When the GPU comes back, so do the things.
      e.preventDefault();
      studio.lost = true;
      for (const o of this.openings.values()) this.keeper.forget(o);
    });
    studio.canvas.addEventListener("webglcontextrestored", () => {
      if (this.#gone) return;
      this.#clear();
      void this.open();
    });
    for (const { el } of this.#places) {
      const { w, h, dpr } = this.#size(el);
      studio.hold(Math.round(w * dpr), Math.round(h * dpr));
    }
    const wanted = new Set(this.#places.flatMap(({ spec }) => [...(spec.lining.print ? [spec.lining.print] : []), ...(spec.needs ?? [])]));
    const drawings = prints([...wanted]);
    drawings.catch(() => {});
    const kits = await studio.kits(this.#places.flatMap(({ spec }) => spec.matters));
    const drawn = await drawings;
    let k = 0;
    for (const { spec, el, canvas } of this.#places) {
      const own = kits.slice(k, (k += spec.matters.length));
      await turn();
      if (this.#gone || studio.lost) return;
      const o = new Opening(studio, spec, own, drawn, canvas, this.#calm);
      this.openings.set(el, o);
      this.fit(el);
      await turn();
      if (this.#gone || studio.lost) return;
      o.paint(1);
      el.classList.add("is-open");
      this.#seen.observe(el);
      this.#sizes.observe(el);
      this.#let.push((this.#hands ? reach : notice)(el, o, this.keeper));
    }
  }

  /** The size the page gives an opening now, with enough pixels to be sharp and never more than a middling GPU can fill
      in a frame. */
  #size(el: HTMLElement): { w: number; h: number; dpr: number; near: number } {
    const [w, h] = [el.offsetWidth, el.offsetHeight], near = this.#near.get(el) ?? 1;
    return { w, h, near, dpr: Math.min(Math.min(2, devicePixelRatio || 1) * near, Math.sqrt(3.2e6 / Math.max(1, w * h))) };
  }

  /** Fits an opening to the size the page gives it now. */
  fit(el: HTMLElement, walk = false): void {
    const o = this.openings.get(el);
    if (!o || !el.offsetWidth) return;
    const { w, h, dpr, near } = this.#size(el);
    o.fit(w, h, dpr);
    o.stand(this.#eye(el, near > 1), !walk || this.#calm);
    if (o.onscreen || near > 1) o.paint(1);
    if (walk) this.keeper.wake(o);
  }

  /** Shows an opening `near` times its size, and gives it the pixels for that. */
  approach(el: HTMLElement, near: number): void {
    if ((this.#near.get(el) ?? 1) === near) return;
    this.#near.set(el, near);
    this.fit(el, true);
  }

  relight(): void {
    for (const o of this.openings.values()) {
      o.spoil();
      if (o.onscreen) o.paint(1);
    }
  }

  #clear(): void {
    for (const let_ of this.#let) let_();
    this.#let = [];
    for (const [el, o] of this.openings) {
      this.keeper.forget(o);
      this.#seen.unobserve(el);
      this.#sizes.unobserve(el);
    }
    this.openings.clear();
  }

  close(): void {
    this.#gone = true;
    this.#clear();
    this.#seen.disconnect();
    this.#sizes.disconnect();
    this.#lights.disconnect();
    this.studio?.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
