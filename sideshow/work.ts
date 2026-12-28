// What a page's drawing is to the stage: a thing that moves by elapsed time and says when it is at rest.

import type { GL } from "./gl.ts";
import type { Jobs } from "./maker.ts";

/** The reader's hand over a page, in the page's units (800 by 1000), or the hand the page moves by itself. */
export type Hand = { on: boolean; down: boolean; x: number; y: number; calm?: boolean }; // calm: the reader asks for less motion

/** What a page is drawn into: its size in device pixels, and how many of them make a unit. */
export type View = { w: number; h: number; unit: number };

export interface Work {
  /** Moves on by `dt` seconds under the hand. True while anything is still moving. */
  step(dt: number, hand: Hand): boolean;
  draw(view: View): void;
}

export type Kit = {
  gl: GL;
  /** Work for the maker's thread. */
  make<K extends keyof Jobs>(job: K, ...args: Parameters<Jobs[K]>): Promise<ReturnType<Jobs[K]>>;
};

/** A page's one movement, played by itself: where the hand is at `t` from 0 to 1. */
export type Act = { seconds: number; hand(t: number): { x: number; y: number; down?: boolean } | null };

export type Making = (kit: Kit) => Promise<Work>;

export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** A value on a spring, stepped exactly, so that it moves alike at any rate. `hz` how quick, `zeta` how damped. */
export class Spring {
  x: number;
  v = 0;
  to: number;
  readonly #w: number;
  readonly #z: number;
  constructor(at: number, hz: number, zeta = 1) {
    this.x = this.to = at;
    this.#w = hz * Math.PI * 2;
    this.#z = Math.min(zeta, 0.9999);
  }
  step(dt: number): void {
    const w = this.#w, z = this.#z, d = w * Math.sqrt(1 - z * z);
    const e = Math.exp(-z * w * dt), c = Math.cos(d * dt), s = Math.sin(d * dt);
    const x = this.x - this.to, b = (this.v + z * w * x) / d;
    this.x = this.to + e * (x * c + b * s);
    this.v = e * (this.v * c - ((this.v * z + w * x) * w * s) / d);
  }
  still(near: number): boolean {
    if (Math.abs(this.x - this.to) > near || Math.abs(this.v) > near * 6) return false;
    this.x = this.to;
    this.v = 0;
    return true;
  }
}
