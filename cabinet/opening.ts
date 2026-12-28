// One opening: a canvas on the page, the room behind it, the thing in the room, and the hand that reaches in.

import { lamp, type Eye, type Room } from "./light.ts";
import type { Kit, Lining, Studio } from "./studio.ts";
import type { Aim, Prints, Spec, Thing } from "./things/thing.ts";
import { texture } from "./gl.ts";

const root = document.documentElement;

export class Opening {
  readonly spec: Spec;
  readonly canvas: HTMLCanvasElement;
  readonly #pen: CanvasRenderingContext2D;
  readonly #studio: Studio;
  readonly #lining: Lining;
  readonly #thing: Thing;
  readonly #calm: boolean;
  #room: Room;
  #unit = 100; // CSS px to a unit
  // Where the reader's eye is, in units from the middle of the sill; and how far it leans toward the pointer.
  #eye: Eye = { x: 0, y: 1.5, far: 11 };
  #toEye = this.#eye;
  #size: [number, number] = [100, 100];
  #pixels: [number, number] = [2, 2];
  #lean = { x: 0, y: 0, toX: 0, toY: 0 };
  #stale = true;
  onscreen = false;

  constructor(studio: Studio, spec: Spec, kits: Kit[], prints: Prints, canvas: HTMLCanvasElement, calm: boolean) {
    this.spec = spec;
    this.canvas = canvas;
    this.#pen = canvas.getContext("2d", { alpha: false })!;
    this.#studio = studio;
    this.#calm = calm;
    const { paper, ink, print, across } = spec.lining;
    this.#lining = { paper, ink, across, print: print ? texture(studio.gl, prints[print]) : null };
    this.#thing = spec.make(studio, kits, prints, calm);
    this.#room = { w: spec.room[0], h: spec.room[1], d: spec.room[2] };
  }

  /** Takes the size the page gives the opening, in CSS px, and how many pixels to give each. */
  fit(width: number, height: number, dpr: number): void {
    const [w, h, d] = this.spec.room;
    const unit = Math.min(width / w, height / h);
    this.#unit = unit;
    this.#room = { w: width / unit, h: height / unit, d };
    this.#size = [width, height];
    this.#pixels = [Math.round(width * dpr), Math.round(height * dpr)];
    this.#thing.fit(this.#room);
    this.#stale = true;
  }

  /** Where the reader stands: the eye, in CSS px from the opening's lower left corner, and how far off. It walks there,
      or is there `now`. */
  stand(eye: Eye, now: boolean): void {
    const [width] = this.#size, u = this.#unit;
    this.#toEye = { x: (eye.x - width / 2) / u, y: eye.y / u, far: eye.far / u };
    if (now) this.#eye = { ...this.#toEye };
    this.#stale = true;
  }

  /** Whether what is on the canvas is out of date. */
  get stale(): boolean {
    return this.#stale;
  }

  /** Whether it was last drawn coarser than it could be. */
  coarse = false;

  spoil(): void {
    this.#stale = true;
  }

  /** Moves everything on by `dt` seconds and says whether any of it moved. */
  step(dt: number): boolean {
    const lean = this.#lean, ease = 1 - Math.exp(-dt * 6);
    let moved = false;
    for (const [at, to] of [["x", "toX"], ["y", "toY"]] as const) {
      const gap = lean[to] - lean[at];
      if (Math.abs(gap) < 0.003) lean[at] = lean[to];
      else {
        lean[at] += gap * ease;
        moved = true;
      }
    }
    for (const at of ["x", "y", "far"] as const) {
      const gap = this.#toEye[at] - this.#eye[at];
      if (Math.abs(gap) < 0.003) this.#eye[at] = this.#toEye[at];
      else {
        this.#eye[at] += gap * (1 - Math.exp(-dt * 5));
        moved = true;
      }
    }
    if (this.#thing.step(dt)) moved = true;
    if (moved) this.#stale = true;
    return moved;
  }

  /** Draws the opening onto its canvas; `fine` below 1 draws it coarser, for less. */
  paint(fine: number): void {
    this.#stale = false;
    this.coarse = fine < 1;
    // A canvas given a new size is wiped, so it is only given one as it is painted.
    const [cw, ch] = this.#pixels;
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    const { x, y, far } = this.#eye;
    this.#studio.paint({
      room: this.#room,
      eye: { x: x + this.#lean.x, y: y + this.#lean.y, far },
      lining: this.#lining,
      night: root.dataset.theme === "night",
      lamp: (this.spec.lamp ?? lamp)(this.#room),
      flame: this.#thing.flame?.() ?? null,
      draw: (pass) => this.#thing.draw(pass),
    }, this.#pen, fine);
  }

  /** The line from the eye through a point of the opening, given in CSS px from its top left corner. */
  aim(px: number, py: number): Aim {
    const { w, h, d } = this.#room, { far } = this.#eye;
    const [ex, ey] = [this.#eye.x + this.#lean.x, this.#eye.y + this.#lean.y];
    const [qx, qy] = [px / this.#unit - w / 2, h - py / this.#unit];
    return { at: (z) => [ex + ((qx - ex) * (far + d - z)) / far, ey + ((qy - ey) * (far + d - z)) / far, z] };
  }

  /** The eye leans a little toward the pointer, which is what shows that the opening is deep. */
  look(px: number, py: number): void {
    if (this.#calm) return;
    const { w, h } = this.#room;
    this.#lean.toX = (px / this.#unit / w - 0.5) * 2.4;
    this.#lean.toY = (0.5 - py / this.#unit / h) * 1.8;
  }

  leave(): void {
    this.#lean.toX = this.#lean.toY = 0;
    this.#thing.pass?.(null);
  }

  get thing(): Thing {
    return this.#thing;
  }
}
