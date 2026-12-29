// The line on a canvas: a ribbon of triangles in the page's own coordinates, drawn as far as its head has come. The
// canvas lies in the page and scrolls with it, so the line never lags the scroll.

import { link, type Program } from "../gl.ts";
import { HALF, HANDS, LINE_FRAGMENT, LINE_VERTEX, type HandName } from "./hands.ts";
import type { Rib } from "./path.ts";

/** A stretch of the line in one hand, from one arc length to another. */
export type Stretch = {
  hand: HandName;
  from: number;
  to: number;
  // Thread: sewn down in stitches, or lying loose from where it comes up through the cloth.
  stitched?: boolean;
  // Nib: half its width where it is pressed hardest, in px.
  wide?: number;
  // Paper: where it folds and shows its other side.
  folds?: number[];
};

const UNIFORMS = ["uView", "uFrom", "uHead", "uPixel", "uNight", "uInk", "uType", "uCells"] as const;
// x y, direction | side, arc length, within the hand, the hand's length | hand, stitched or how wide, tone, mitre
const FLOATS = 12;
// How far one hand runs on under the next, each fading as the other comes.
const LAP = 26;

// What the lettered stretch is set in: the site's handle, then a few of the font's own leaves.
const NAME = [..."d3lin3at3"];
const LEAVES = ["\u{F0E66}", "\u{F0816}", "\u{F024A}"];

export class Ribbon {
  readonly canvas: HTMLCanvasElement;
  readonly #gl: WebGL2RenderingContext;
  #program!: Program<(typeof UNIFORMS)[number]>;
  #data = new Float32Array();
  #font: string | null = null;
  #runs: { first: number; count: number; high: number; low: number }[] = [];
  #size: [width: number, height: number] = [0, 0];
  #dpr = 1;
  #night = false;
  #top = 0;
  /** Called when the GPU, once lost, is back and everything is laid down again, to be drawn. */
  found: () => void = () => {};

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: false });
    if (!gl) throw new Error("no WebGL2");
    this.canvas = canvas;
    this.#gl = gl;
    this.#ready();
    // The browser may take the GPU away, and give it back.
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => {
      this.#ready();
      if (this.#font) this.letters(this.#font);
      gl.bufferData(gl.ARRAY_BUFFER, this.#data, gl.STATIC_DRAW);
      this.found();
    });
  }

  #ready(): void {
    const gl = this.#gl;
    this.#program = link(gl, LINE_VERTEX, LINE_FRAGMENT, UNIFORMS);
    gl.useProgram(this.#program.program);
    gl.bindVertexArray(gl.createVertexArray());
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (const at of [0, 1, 2]) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, FLOATS * 4, at * 16);
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // no letters until their font is here
    gl.uniform2f(this.#program.at.uCells, NAME.length + LEAVES.length, NAME.length);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** Sets the letters, in a font that has loaded. */
  letters(font: string): void {
    this.#font = font;
    const gl = this.#gl;
    const [w, h] = [58, 105];
    const cells = [...NAME, ...LEAVES];
    const strip = Object.assign(document.createElement("canvas"), { width: w * cells.length, height: h });
    const pen = strip.getContext("2d")!;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    cells.forEach((letter, i) => {
      pen.font = `400 ${i < NAME.length ? 86 : 70}px ${font}`;
      pen.fillText(letter, w * i + w / 2, h / 2 + 4);
    });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, strip);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  resize(width: number, height: number): void {
    this.#dpr = Math.min(2, devicePixelRatio || 1);
    this.#size = [width, height];
    this.canvas.width = Math.round(width * this.#dpr);
    this.canvas.height = Math.round(height * this.#dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
  }

  /** Lays the line down: the ribs of its path, and the stretches it is drawn in. */
  lay(ribs: readonly Rib[], stretches: readonly Stretch[]): void {
    const data: number[] = [];
    this.#runs = stretches.map(({ hand, from, to, stitched, wide, folds }) => {
      const first = data.length / FLOATS;
      const [start, end] = [from - LAP, to + LAP];
      let [high, low] = [Infinity, -Infinity];
      for (const q of ribs) {
        if (q.s < start || q.s > end) continue;
        const tone = folds ? folds.filter((s) => s <= q.s).length % 2 : Math.abs(q.s - from);
        high = Math.min(high, q.y);
        low = Math.max(low, q.y);
        for (const side of [-1, 1]) data.push(q.x, q.y, q.tx, q.ty, side, q.s, q.s - start, end - start, HANDS[hand], wide ?? (stitched ? 1 : 0), tone, q.mitre);
      }
      return { first, count: data.length / FLOATS - first, high: high - HALF * 2, low: low + HALF * 2 };
    });
    this.#data = new Float32Array(data);
    this.#gl.bufferData(this.#gl.ARRAY_BUFFER, this.#data, this.#gl.STATIC_DRAW);
  }

  light(night: boolean): void {
    this.#night = night;
  }

  /** Moves the canvas down the page, to show what lies from `top` on. */
  move(top: number): void {
    this.#top = top;
    this.canvas.style.transform = `translateY(${top}px)`;
  }

  /** Draws the line as far as the arc length `head`. */
  draw(head: number): void {
    const gl = this.#gl;
    const { at } = this.#program;
    const [width, height] = this.#size;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(at.uView, width, height);
    gl.uniform2f(at.uFrom, 0, this.#top);
    gl.uniform1f(at.uHead, head);
    gl.uniform1f(at.uPixel, 1 / this.#dpr);
    gl.uniform1f(at.uNight, this.#night ? 1 : 0);
    if (this.#night) gl.uniform3f(at.uInk, 0.945, 0.929, 0.886);
    else gl.uniform3f(at.uInk, 0.106, 0.106, 0.098);
    for (const { first, count, high, low } of this.#runs) {
      if (low > this.#top && high < this.#top + height) gl.drawArrays(gl.TRIANGLE_STRIP, first, count);
    }
  }
}
