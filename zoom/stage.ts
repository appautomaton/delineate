// Draws the fall. The worlds in sight are drawn from the farthest in to the one the eye is in, each to a target of its
// own that the next lays in its opening; then the light blooms and the whole is brought to paper. All of it is linear
// light in half floats until that last pass.

import { type Camera, type Shot } from "./camera.ts";
import { BRUSH, STRIDE, SWAY, type Painting, type Part } from "./paint/brush.ts";
import { lerp, smooth } from "./paint/colour.ts";
import {
  BENDS, FINISH_FRAGMENT, GRAIN_FRAGMENT, OPENING_FRAGMENT, OPENING_VERTEX, SCREEN_VERTEX, SHRINK_FRAGMENT, SPREAD_FRAGMENT,
  STROKE_FRAGMENT, STROKE_VERTEX,
} from "./shaders.ts";

type GL = WebGL2RenderingContext;
type Program = { program: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };
type Target = { texture: WebGLTexture; frame: WebGLFramebuffer; w: number; h: number };
// A part of the screen, in pixels from its top left, drawn to a target at `fine` of its size.
type Region = { x: number; y: number; w: number; h: number; fine: number };
type Laid = { array: WebGLVertexArrayObject; buffer: WebGLBuffer; parts: Part[]; bytes: number; bounds: Float32Array };

// Strokes are looked over in bunches, so that those out of sight, or too small to see, cost nothing.
const BUNCH = 192;
// What is kept of each: its left, top, right and bottom, its nearest and farthest depth, its longest stroke, its widest.
const KEPT = 8;

// Half the width and height of what a target shows, and its middle, in view units.
type Frame = [number, number, number, number];

const GRAIN = 512;
const GLOWS = 6;
// Worlds in sight at once: the one the eye is in, the next, and the one in that, small.
const DEEP = 3;

/** Makes programs, all begun before any is asked after, so that the browser can compile them side by side. */
function link(gl: GL, sources: readonly (readonly [vertex: string, fragment: string])[]): Program[] {
  const begun = sources.map((source) => {
    const program = gl.createProgram();
    for (const [i, type] of [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].entries()) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source[i]);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
  });
  return begun.map((program) => {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const logs = gl.getAttachedShaders(program)!.map((s) => gl.getShaderInfoLog(s));
      throw new Error([gl.getProgramInfoLog(program), ...logs].filter(Boolean).join("\n"));
    }
    const at: Program["at"] = {};
    const n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const { name } = gl.getActiveUniform(program, i)!;
      at[name] = gl.getUniformLocation(program, name);
    }
    return { program, at };
  });
}

function bound(data: ArrayBuffer): Float32Array {
  const F = new Float32Array(data);
  const B = new Uint8Array(data);
  const n = data.byteLength / STRIDE;
  const out = new Float32Array(Math.ceil(n / BUNCH) * KEPT);
  for (let k = 0; k * BUNCH < n; k++) {
    const b = [Infinity, Infinity, -Infinity, -Infinity, Infinity, 0, 0, 0];
    for (let i = k * BUNCH; i < Math.min(n, (k + 1) * BUNCH); i++) {
      const f = (i * STRIDE) / 4;
      const kind = B[i * STRIDE + 48] & 15;
      const cell = kind === BRUSH.cell;
      const [ax, ay, bx, by, cx, cy] = F.subarray(f, f + 6);
      const depths = cell ? [F[f + 7], F[f + 6]] : [F[f + 7]];
      const wide = cell ? 2 : F[f + 6];
      const long = Math.hypot(bx - ax, by - ay) + Math.hypot(cx - bx, cy - by);
      // Room for the width, the wind, and the fourth corner of a cell.
      const room = wide + (B[i * STRIDE + 52] + B[i * STRIDE + 53]) / 255 * SWAY * (kind === BRUSH.air ? 4 : 1) + (cell ? long : 0);
      b[0] = Math.min(b[0], ax - room, bx - room, cx - room);
      b[1] = Math.min(b[1], ay - room, by - room, cy - room);
      b[2] = Math.max(b[2], ax + room, bx + room, cx + room);
      b[3] = Math.max(b[3], ay + room, by + room, cy + room);
      for (const d of depths) {
        b[4] = Math.min(b[4], d);
        b[5] = Math.max(b[5], d);
      }
      b[6] = Math.max(b[6], long);
      b[7] = Math.max(b[7], wide);
    }
    out.set(b, k * KEPT);
  }
  return out;
}

// Everything that is lost with the context, and made again when it comes back.
type Tools = { strokes: Program; opening: Program; shrink: Program; spread: Program; finish: Program; grain: WebGLTexture; empty: WebGLVertexArrayObject; timer: Timer | null };

// How long the GPU was at a frame, where the browser will say.
type Timer = { ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }; waiting: WebGLQuery[]; free: WebGLQuery[] };

export type StageOptions = {
  /** How far in from the picture's edge the brush may stop short, in CSS pixels: 0 for a picture cut square. */
  ragged?: number;
};

export class Stage {
  readonly canvas: HTMLCanvasElement;
  readonly #gl: GL;
  readonly #ragged: number;
  readonly #laid = new Map<string, Laid>();
  #tools: Tools;
  #main: Target | null = null;
  #inner: Target[] = [];
  #mirror: Target | null = null;
  #glow: Target[] = [];
  #width = 0;
  #height = 0;
  drawn = 0;
  /** Strokes sent to the GPU for the last frame. */
  strokes = 0;
  /** The painting alone, to judge it by: no mist, no glow, no bloom, no grain. */
  plain = false;
  /** How finely the painting is drawn, against the canvas, across and down. The paper it is brought to is always whole. */
  fine = 1;
  /** Milliseconds the GPU took over a late frame; null where it cannot be known. */
  cost: number | null = null;

  constructor(canvas: HTMLCanvasElement, { ragged = 0 }: StageOptions = {}) {
    this.canvas = canvas;
    this.#ragged = ragged;
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("no WebGL2 with half-float targets");
    this.#gl = gl;
    this.#tools = this.#make();
  }

  #make(): Tools {
    const gl = this.#gl;
    gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("OES_texture_float_linear");
    gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const empty = gl.createVertexArray();
    const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2") as Timer["ext"] | null;
    const [strokes, opening, shrink, spread, finish, grain] = link(gl, [
      [STROKE_VERTEX, STROKE_FRAGMENT], [OPENING_VERTEX, OPENING_FRAGMENT], [SCREEN_VERTEX, SHRINK_FRAGMENT],
      [SCREEN_VERTEX, SPREAD_FRAGMENT], [SCREEN_VERTEX, FINISH_FRAGMENT], [SCREEN_VERTEX, GRAIN_FRAGMENT],
    ]);
    return { strokes, opening, shrink, spread, finish, grain: this.#makeGrain(grain, empty), empty, timer: ext && { ext, waiting: [], free: [] } };
  }

  /** Makes everything again after the context was lost. What was laid is gone, and must be laid again. */
  remake(): void {
    this.#laid.clear();
    this.#main = this.#mirror = null;
    this.#inner = [];
    this.#glow = [];
    this.#tools = this.#make();
    const [w, h] = [this.#width, this.#height];
    this.#width = this.#height = 0;
    this.size(w, h);
  }

  #makeGrain({ program }: Program, empty: WebGLVertexArrayObject): WebGLTexture {
    const gl = this.#gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA8, GRAIN, GRAIN);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, GRAIN, GRAIN);
    gl.useProgram(program);
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.deleteFramebuffer(frame);
    gl.deleteProgram(program);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return texture;
  }

  #target(w: number, h: number, levels = 1): Target {
    const gl = this.#gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA16F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, frame, w, h };
  }

  /** Sets the size of the drawing, in pixels. */
  size(width: number, height: number): void {
    const [w, h] = [Math.max(2, Math.round(width)), Math.max(2, Math.round(height))];
    if (w === this.#width && h === this.#height) return;
    this.#width = this.canvas.width = w;
    this.#height = this.canvas.height = h;
    const gl = this.#gl;
    for (const t of [this.#main, this.#mirror, ...this.#inner, ...this.#glow]) {
      if (!t) continue;
      gl.deleteTexture(t.texture);
      gl.deleteFramebuffer(t.frame);
    }
    const part = (k: number): [number, number] => [Math.max(2, Math.ceil(w * k)), Math.max(2, Math.ceil(h * k))];
    this.#main = this.#target(w, h);
    // A tall window keeps a world longer, so the one two within has grown larger by the time it is let go.
    this.#inner = [this.#target(w, h), this.#target(...part(h > w ? 0.8 : 0.5))];
    this.#mirror = this.#target(...part(0.25));
    this.#glow = [];
    for (let i = 1; i <= GLOWS && Math.min(w, h) >> i > 3; i++) this.#glow.push(this.#target(...part(0.5 ** i)));
  }

  /** Bytes the GPU holds for this stage. */
  memory(): { targets: number; strokes: number } {
    const area = (t: Target | null) => (t ? t.w * t.h * 8 : 0);
    const targets = [this.#main, this.#mirror, ...this.#inner, ...this.#glow].reduce((sum, t) => sum + area(t), 0) + this.#width * this.#height * 8;
    return { targets, strokes: [...this.#laid.values()].reduce((sum, l) => sum + l.bytes, 0) };
  }

  has = (id: string): boolean => this.#laid.has(id);
  get laid(): string[] {
    return [...this.#laid.keys()];
  }

  /** Hands a painting to the GPU. */
  lay(id: string, { data, parts }: Painting): void {
    if (this.#laid.has(id)) return;
    const gl = this.#gl;
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (let i = 0; i < 6; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    this.#laid.set(id, { array, buffer, parts, bytes: data.byteLength, bounds: bound(data) });
  }

  /** Gives back what a painting took. */
  drop(id: string): void {
    const laid = this.#laid.get(id);
    if (!laid) return;
    this.#gl.deleteBuffer(laid.buffer);
    this.#gl.deleteVertexArray(laid.array);
    this.#laid.delete(id);
  }

  /** Draws a run of strokes, in order, leaving out the bunches that cannot be seen. */
  #strokesFrom({ array, buffer, bounds }: Laid, first: number, count: number, shot: Shot, [hw, hh, mx, my]: Frame, px: number): void {
    const gl = this.#gl;
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const { home, moved, e, open, near } = shot;
    let from = first;
    let bends = 0;
    const flush = (to: number): void => {
      if (bends && to > from) this.#run(from, to - from, bends);
      from = to;
    };
    const last = first + count;
    for (let at = first; at < last; ) {
      const k = Math.floor(at / BUNCH);
      const next = Math.min(last, (k + 1) * BUNCH);
      const b = k * KEPT;
      let [x0, y0, x1, y1, grow] = [Infinity, Infinity, -Infinity, -Infinity, 0];
      let whole = true;
      for (const d of [bounds[b + 4], bounds[b + 5]]) {
        const depth = lerp(1, d, d < 1 ? near : open);
        const left = depth - 1 + e;
        if (left < 0.012) {
          whole = false;
          continue;
        }
        const s = depth / left;
        grow = Math.max(grow, s);
        x0 = Math.min(x0, (bounds[b] - home[0]) * s - moved[0] / left);
        x1 = Math.max(x1, (bounds[b + 2] - home[0]) * s - moved[0] / left);
        y0 = Math.min(y0, (bounds[b + 1] - home[1]) * s - moved[1] / left);
        y1 = Math.max(y1, (bounds[b + 3] - home[1]) * s - moved[1] / left);
      }
      // One that is partly behind the eye may reach anywhere.
      const seen = grow > 0 && (!whole || (x0 < mx + hw && x1 > mx - hw && y0 < my + hh && y1 > my - hh)) && (bounds[b + 6] + bounds[b + 7]) * grow * px > 0.8;
      const long = whole ? bounds[b + 6] * grow * px : 1e4;
      const want = !seen ? 0 : long < 7 ? 1 : long < 44 ? 3 : BENDS;
      if (want !== bends) {
        flush(at);
        bends = want;
      }
      at = next;
    }
    flush(last);
  }

  // WebGL2 has no first instance to draw from, so the attributes are pointed at it instead.
  #run(first: number, count: number, bends: number): void {
    const gl = this.#gl;
    const at = first * STRIDE;
    gl.uniform1f(this.#tools.strokes.at.uBends, bends);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, STRIDE, at);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, STRIDE, at + 16);
    gl.vertexAttribPointer(2, 4, gl.HALF_FLOAT, false, STRIDE, at + 32);
    gl.vertexAttribPointer(3, 4, gl.HALF_FLOAT, false, STRIDE, at + 40);
    gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, STRIDE, at + 48);
    gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, STRIDE, at + 52);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (bends + 1) * 2, count);
    this.strokes += count;
  }

  #texture(unit: number, texture: WebGLTexture, at: WebGLUniformLocation | null): void {
    const gl = this.#gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(at, unit);
  }

  /** Draws the round as seen from `at` octaves along it. */
  draw(camera: Camera, at: number, night: number, time: number, lean: readonly [number, number]): void {
    const gl = this.#gl;
    const main = this.#main;
    if (!main || gl.isContextLost()) return;
    this.drawn++;
    this.strokes = 0;
    const root = camera.root(at, lean);
    const shots: Shot[] = [];
    const px = this.#height / camera.high;
    const regions: Region[] = [{ x: 0, y: 0, w: this.#width, h: this.#height, fine: this.fine }];
    for (let i = 0; i < DEEP; i++) {
      const shot = camera.shot(root + i, at, lean);
      shots.push(shot);
      if (i === DEEP - 1) break;
      // What of the next world can be seen through this opening.
      const [ox, oy, ow, oh] = shot.opening;
      const last = regions[i];
      const x0 = Math.max(last.x, Math.floor((ox - ow) * px + this.#width / 2) - 3);
      const y0 = Math.max(last.y, Math.floor((oy - oh) * px + this.#height / 2) - 3);
      const x1 = Math.min(last.x + last.w, Math.ceil((ox + ow) * px + this.#width / 2) + 3);
      const y1 = Math.min(last.y + last.h, Math.ceil((oy + oh) * px + this.#height / 2) + 3);
      const [w, h] = [x1 - x0, y1 - y0];
      if (w < 3 || h < 3 || ow * px < 1.5) break;
      const into = this.#inner[i];
      regions.push({ x: x0, y: y0, w, h, fine: Math.min(this.fine, into.w / w, into.h / h) });
    }
    this.#time(true);
    gl.enable(gl.BLEND);
    for (let i = regions.length - 1; i >= 0; i--) this.#world(camera, shots[i], i === 0 ? main : this.#inner[i - 1], regions[i], regions[i + 1], this.#inner[i], px, night, time);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.#tools.empty);
    // The part of the target that was drawn.
    const [kx, ky] = [Math.round(this.#width * this.fine) / main.w, Math.round(this.#height * this.fine) / main.h];
    this.#bloom(main, kx, ky);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.#width, this.#height);
    const { program, at: u } = this.#tools.finish;
    gl.useProgram(program);
    this.#texture(0, main.texture, u.uFrom);
    this.#texture(1, this.#glow[0].texture, u.uGlow);
    this.#texture(2, this.#tools.grain, u.uGrain);
    gl.uniform4f(u.uTooth, at - Math.floor(at), 0, 0, 0);
    gl.uniform2f(u.uPixels, this.#width, this.#height);
    gl.uniform1f(u.uNight, night);
    gl.uniform1f(u.uPlain, this.plain ? 1 : 0);
    gl.uniform2f(u.uPart, kx, ky);
    gl.uniform1f(u.uRagged, (this.#ragged * this.#height) / Math.max(1, this.canvas.clientHeight || this.#height));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.#time(false);
  }

  #time(begin: boolean): void {
    const { timer } = this.#tools;
    if (!timer) return;
    const gl = this.#gl;
    const { ext, waiting, free } = timer;
    if (!begin) return gl.endQuery(ext.TIME_ELAPSED_EXT);
    while (waiting.length && gl.getQueryParameter(waiting[0], gl.QUERY_RESULT_AVAILABLE)) {
      const query = waiting.shift()!;
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) this.cost = (gl.getQueryParameter(query, gl.QUERY_RESULT) as number) / 1e6;
      free.push(query);
    }
    const query = free.pop() ?? gl.createQuery();
    waiting.push(query);
    gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
  }

  #world(camera: Camera, shot: Shot, into: Target, region: Region, inside: Region | undefined, inner: Target, px: number, night: number, time: number): void {
    const gl = this.#gl;
    const world = camera.world(shot.world);
    const laid = this.#laid.get(world.id);
    const [w, h] = [Math.max(1, Math.round(region.w * region.fine)), Math.max(1, Math.round(region.h * region.fine))];
    const bind = (): void => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, into.frame);
      gl.viewport(0, 0, w, h);
      gl.scissor(0, 0, w, h);
      gl.enable(gl.SCISSOR_TEST);
    };
    bind();
    const [day, dark] = world.ground;
    gl.clearColor(lerp(day[0], dark[0], night), lerp(day[1], dark[1], night), lerp(day[2], dark[2], night), 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!laid) return gl.disable(gl.SCISSOR_TEST);

    // The region's own middle and half size, in view units.
    const frame = (r: Region): Frame => [r.w / 2 / px, r.h / 2 / px, (r.x + r.w / 2 - this.#width / 2) / px, (r.y + r.h / 2 - this.#height / 2) / px];
    const { program, at: u } = this.#tools.strokes;
    let water = 0;
    const strokes = (): void => {
      gl.useProgram(program);
      gl.uniform4f(u.uView, shot.e, shot.open, night, time);
      gl.uniform4f(u.uEye, shot.home[0], shot.home[1], shot.moved[0], shot.moved[1]);
      gl.uniform4f(u.uFrame, ...frame(region));
      gl.uniform4f(u.uMirrorFrame, ...frame(region));
      const [sun, moon] = world.lights ?? [[0, 0], [0, 0]];
      gl.uniform4f(u.uLights, sun[0] - shot.home[0], sun[1] - shot.home[1], moon[0] - shot.home[0], moon[1] - shot.home[1]);
      gl.uniform1f(u.uPlain, this.plain ? 1 : 0);
      gl.uniform4f(u.uWater, water, px * region.fine, shot.near, 1 - smooth(0.5, 0.8, shot.t));
      this.#texture(0, this.#tools.grain, u.uGrain);
      this.#texture(1, this.#mirror!.texture, u.uMirror);
    };
    strokes();
    for (const part of laid.parts) {
      if (part.kind === "strokes") {
        this.#strokesFrom(laid, part.first, part.count, shot, frame(region), px * region.fine);
      } else if (part.kind === "opening") {
        if (inside) this.#lookIn(camera, shot, frame(region), inside, inner, px, night, time);
        strokes();
      } else {
        const depth = lerp(1, part.depth, shot.open);
        water = ((part.at - shot.home[1]) * depth - shot.moved[1]) / (depth - 1 + shot.e);
        gl.disable(gl.BLEND);
        gl.bindVertexArray(this.#tools.empty);
        this.#shrinkTo(into, this.#mirror!, w / into.w, h / into.h, 60);
        gl.enable(gl.BLEND);
        bind();
        strokes();
      }
    }
    gl.disable(gl.SCISSOR_TEST);
  }

  #lookIn(camera: Camera, shot: Shot, frame: Frame, inside: Region, inner: Target, px: number, night: number, time: number): void {
    const gl = this.#gl;
    const { opening } = camera.world(shot.world);
    const { program, at: u } = this.#tools.opening;
    const near = smooth(0.42, 0.98, shot.t);
    const [day, dark] = opening.light;
    const gain = (i: 0 | 1 | 2) => lerp(lerp(day[i], dark[i], night), 1, near);
    const [veil, veilDark] = opening.veil;
    const over = (i: 0 | 1 | 2 | 3) => lerp(veil[i], veilDark[i], night);
    gl.useProgram(program);
    gl.bindVertexArray(this.#tools.empty);
    gl.uniform4f(u.uPlace, ...shot.opening);
    gl.uniform4f(u.uFrame, ...frame);
    // The part of the target that was drawn is the region; the rest is stale.
    const [sx, sy] = [Math.max(1, Math.round(inside.w * inside.fine)) / inner.w, Math.max(1, Math.round(inside.h * inside.fine)) / inner.h];
    const [hw, hh] = [inside.w / 2 / px / sx, inside.h / 2 / px / sy];
    const [left, bottom] = [(inside.x - this.#width / 2) / px, (inside.y + inside.h - this.#height / 2) / px];
    gl.uniform4f(u.uInnerFrame, hw, hh, left + hw, bottom - hh);
    gl.uniform4f(u.uShape, opening.square, opening.liquid * (1 - smooth(0.5, 1, shot.t)), Math.max(1, lerp(...opening.soft, smooth(0.45, 0.95, shot.t)) * shot.opening[2] * px), (opening.bulge ?? 0) * (1 - smooth(0.5, 0.95, shot.t)));
    gl.uniform3f(u.uGain, gain(0), gain(1), gain(2));
    gl.uniform4f(u.uVeil, over(0), over(1), over(2), over(3) * (1 - smooth(0.25, 0.9, shot.t)));
    gl.uniform4f(u.uView, shot.e, shot.open, night, time);
    gl.uniform1f(u.uPx, px);
    this.#texture(0, inner.texture, u.uInner);
    this.#texture(2, this.#tools.grain, u.uGrain);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  #shrinkTo(from: Target, to: Target, x: number, y: number, cap: number): void {
    const gl = this.#gl;
    const { program, at: u } = this.#tools.shrink;
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
    gl.viewport(0, 0, to.w, to.h);
    gl.useProgram(program);
    this.#texture(0, from.texture, u.uFrom);
    gl.uniform4f(u.uCrop, x, y, 0, 0);
    gl.uniform2f(u.uStep, 1 / from.w, 1 / from.h);
    gl.uniform1f(u.uCap, cap);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  #bloom(from: Target, kx: number, ky: number): void {
    const gl = this.#gl;
    const glow = this.#glow;
    glow.forEach((to, i) => this.#shrinkTo(i ? glow[i - 1] : from, to, i ? 1 : kx, i ? 1 : ky, i ? 60 : 9));
    const { program, at: u } = this.#tools.spread;
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    for (let i = glow.length - 1; i > 0; i--) {
      const to = glow[i - 1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
      gl.viewport(0, 0, to.w, to.h);
      this.#texture(0, glow[i].texture, u.uFrom);
      gl.uniform2f(u.uStep, 1 / glow[i].w, 1 / glow[i].h);
      gl.uniform1f(u.uShare, 1);
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      gl.blendColor(0, 0, 0, 0.62);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.BLEND);
  }

  /** Lets the GPU go. */
  destroy(): void {
    this.#gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  lost = (): boolean => this.#gl.isContextLost();

  /** Waits for the GPU, for timing only. */
  finish(): void {
    this.#gl.readPixels(0, 0, 1, 1, this.#gl.RGBA, this.#gl.UNSIGNED_BYTE, new Uint8Array(4));
  }
}

