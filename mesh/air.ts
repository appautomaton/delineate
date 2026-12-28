// Moves the air and the smoke of tile 03, and draws them. The numbers are in plume.ts, the programs in shaders/plume.ts.
//
// The state of it lives on the graphics card and is handed from texture to texture: this file only says in what order. A
// picture costs one step of the net and one drawing of it, and on every third or so a step of the air.

import { AIR, BEFORE, BEST, DYES, FROM, HAND, NET, PACE, STEP, WAVES, WIND, roughAt, slitsAt, viewOf } from "./plume.ts";
import { VERTEX_SHADER } from "./shaders/common.ts";
import * as S from "./shaders/plume.ts";
import type { PlateFrame, V2, Viewport } from "./types.ts";

type Program = { program: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Compile = (gl: WebGL2RenderingContext, vert: string, frag: string, uniforms: readonly string[]) => Program;
type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };
/** What the picture is put together in: the map, and the small soft one made from it. */
type Room = { map: Target; soft: Target };

type Live = Record<"bring" | "turn" | "push" | "swell" | "press" | "ease" | "carry" | "sheet" | "soften" | "look", Program>
  & Record<"air" | "brought" | "turned" | "pushed", Target> & Record<"pressure" | "net", [Target, Target]>;

const UNIFORMS = [
  "uAir", "uNew", "uTurn", "uPress", "uNet", "uMap", "uSoft", "uStep", "uWind", "uKeep", "uStirs", "uStirAt", "uStirBy", "uHand", "uHandGoes", "uGust",
  "uSlit", "uMouths", "uFrom", "uRows", "uSince", "uSpeed", "uNewest", "uView", "uLean", "uLamp",
  "uTime", "uResCss", "uDpr", "uNight", "uCornerRadius", "uGround", "uTake", "uGive", "uTurns", "uFine", "uRim",
] as const;

const WIDE = AIR.cells[0] * AIR.across, TALL = AIR.cells[1] * Math.ceil(AIR.cells[2] / AIR.across), ACROSS = NET.points * NET.loops;
/** How many points of the map lie across a point of the picture, and how many up. Colours are made from each and only then
    mixed: a fold is so dense at its edge that an edge mixed before would still be a flight of stairs. Folds run mostly
    along the wide tile, so it is the height that needs more. */
const fineAt = (points: number): V2 => (points < 5e5 ? [3, 3] : [2, 3]);
/** As many steps towards the right pressure: each begins from the last, so a few are enough. */
const PRESSES = 12;

/** Of each wave, its push: across the way it runs, so that it squeezes nothing. */
const PUSHES = WAVES.flatMap(([x, y, z], i) => {
  const flat = Math.hypot(x, y), whole = Math.hypot(x, y, z), c = Math.cos(2.1 * i), s = Math.sin(2.1 * i), size = WIND.stir / (1 + 0.1 * i);
  return [(-y / flat) * c - ((x * z) / (flat * whole)) * s, (x / flat) * c - ((y * z) / (flat * whole)) * s, (flat / whole) * s, 0].map((v) => v * size);
});

/** The steps that bring still air to the moment the plume is first seen at: each lets go two rows,
    evenly, for a row that is not even shows as a grain for as long as it lives. Drift takes so
    many of them in each of its first pictures, while the tile is still fading in. */
const RUN = 2 * NET.every, RUNS = Math.round(BEFORE / RUN), AT_ONCE = 40;

export class Air {
  readonly #gl: WebGL2RenderingContext;
  readonly #compile: Compile;
  readonly #made: Program[] = [];
  /** The programs and textures of the moving air; without them, one calm picture. */
  #live: Live | null = null;
  #calm: Program | null = null;
  #room: Room | null = null;

  /** The clock of the air; how much of its run is before it; when it last moved; how much of a step is owed; the newest row, and how long ago it was let go. */
  #now = BEST - BEFORE;
  #toRun = RUNS;
  #seen = 0;
  #owed = 0;
  #newest = 0;
  #since = 0;
  /** The hand in the stream: where, how wide, how much of it is there; and how fast it goes. */
  readonly #hand = new Float32Array([0, 0, HAND, 0]);
  #goes: V2 = [0, 0];
  #gust = 0;
  #breath = 1;

  constructor(gl: WebGL2RenderingContext, compile: Compile) {
    this.#gl = gl;
    this.#compile = compile;
    try {
      this.#live = gl.getExtension("EXT_color_buffer_float") ? this.#build() : null;
    } catch (e) {
      console.warn("Mesh: the air cannot be solved here.", e);
      this.#live = null;
    }
    if (!this.#live) this.#calm = this.#program(S.PLUME_CALM);
  }

  #program(frag: string, vert = VERTEX_SHADER): Program {
    const p = this.#compile(this.#gl, vert, frag, UNIFORMS);
    this.#made.push(p);
    return p;
  }

  #build(): Live {
    const gl = this.#gl;
    const air = () => this.#target(WIDE, TALL, gl.RGBA16F, gl.LINEAR), net = () => this.#target(ACROSS, NET.rows, gl.RGBA32F, gl.NEAREST);
    return {
      bring: this.#program(S.AIR_BRING), turn: this.#program(S.AIR_TURN), push: this.#program(S.AIR_PUSH), swell: this.#program(S.AIR_SWELL),
      press: this.#program(S.AIR_PRESS), ease: this.#program(S.AIR_EASE), carry: this.#program(S.PLUME_CARRY),
      sheet: this.#program(S.PLUME_SHEET, S.PLUME_SHEET_VERTEX), soften: this.#program(S.PLUME_SOFT), look: this.#program(S.PLUME_LOOK),
      air: air(), brought: air(), turned: air(), pushed: air(), pressure: [air(), air()], net: [net(), net()],
    };
  }

  /** A texture to draw into. */
  #target(w: number, h: number, format: number, filter: number, levels = 1): Target {
    const gl = this.#gl, tex = gl.createTexture(), fbo = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_NEAREST : filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (!tex || !fbo || gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("This texture cannot be drawn into");
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fbo, w, h };
  }

  /** Takes up a program, what it reads, and what it draws into. */
  #use(p: Program, into: Target | WebGLFramebuffer | null, reads: Record<string, Target>): Program["u"] {
    const gl = this.#gl;
    gl.useProgram(p.program);
    if (into && "fbo" in into) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, into.fbo);
      gl.viewport(0, 0, into.w, into.h);
    } else gl.bindFramebuffer(gl.FRAMEBUFFER, into);
    let i = 0;
    for (const name in reads) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, reads[name].tex);
      gl.uniform1i(p.u[name], i++);
    }
    return p.u;
  }

  #fill(): void {
    this.#gl.drawArrays(this.#gl.TRIANGLES, 0, 3);
  }

  /** The slits now, and as they stood when each of the last rows was let go. */
  #slits(u: Program["u"], now: number, since = 0): void {
    const gl = this.#gl, all = Array.from({ length: NET.born }, (_, i) => slitsAt(now - since - i * NET.every));
    gl.uniform1f(u.uFrom, FROM);
    gl.uniform4fv(u.uSlit, all.flatMap((s) => s.clocks));
    gl.uniform4fv(u.uMouths, all.flatMap((s) => s.mouths));
  }

  /** One step of the air. */
  #solve(now: number, step: number): void {
    const gl = this.#gl, v = this.#live!;
    let u = this.#use(v.bring, v.brought, { uAir: v.air });
    gl.uniform1f(u.uStep, step);
    this.#fill();
    this.#use(v.turn, v.turned, { uAir: v.brought });
    this.#fill();
    u = this.#use(v.push, v.pushed, { uAir: v.air, uNew: v.brought, uTurn: v.turned });
    gl.uniform1f(u.uStep, step);
    gl.uniform4f(u.uWind, WIND.along, WIND.jet, WIND.swirl * (0.6 + 0.4 * Math.sin(0.17 * now)), WIND.cool);
    gl.uniform4f(u.uKeep, WIND.curl, WIND.rub, WIND.calm, WIND.lift);
    gl.uniform3f(u.uStirs, WIND.from, WIND.full, WIND.early);
    gl.uniform4fv(u.uStirAt, WAVES.flatMap(([x, y, z, w], i) => [x, y, z, (w * now + i * 1.7) % (2 * Math.PI)]));
    const rough = roughAt(now);
    gl.uniform4fv(u.uStirBy, PUSHES.map((v) => v * rough));
    gl.uniform4fv(u.uHand, this.#hand);
    gl.uniform2f(u.uHandGoes, this.#goes[0], this.#goes[1]);
    gl.uniform1f(u.uGust, this.#gust);
    this.#slits(u, now);
    this.#fill();
    this.#use(v.swell, v.pressure[1], { uAir: v.pushed, uPress: v.pressure[0] });
    this.#fill();
    v.pressure.reverse();
    for (let i = 0; i < PRESSES; i++) {
      this.#use(v.press, v.pressure[1], { uPress: v.pressure[0] });
      this.#fill();
      v.pressure.reverse();
    }
    this.#use(v.ease, v.air, { uAir: v.pushed, uPress: v.pressure[0] });
    this.#fill();
  }

  /** The smoke, carried on by dt. */
  #carry(now: number, dt: number): void {
    const gl = this.#gl, v = this.#live!;
    let born = 0;
    for (this.#since += dt; this.#since >= NET.every; this.#since -= NET.every) born++;
    this.#newest = (this.#newest + born) % NET.rows;
    const u = this.#use(v.carry, v.net[1], { uAir: v.air, uNet: v.net[0] });
    gl.uniform1f(u.uStep, dt);
    gl.uniform2i(u.uRows, this.#newest, born);
    gl.uniform1f(u.uSince, this.#since);
    gl.uniform1f(u.uSpeed, WIND.along + WIND.jet);
    gl.uniform4fv(u.uHand, this.#hand);
    this.#slits(u, now, this.#since);
    this.#fill();
    v.net.reverse();
  }

  /** Moves everything on to the moment of the frame; the first times, towards the moment the plume is first seen at. */
  #move(frame: PlateFrame): void {
    // What has slept does not catch up.
    const dt = Math.min(Math.max(frame.time - this.#seen, 0), 0.1) * PACE;
    this.#seen = frame.time;
    if (this.#toRun > 0) {
      for (let i = frame.still ? this.#toRun : Math.min(this.#toRun, AT_ONCE); i > 0; i--, this.#toRun--) {
        this.#now += RUN;
        this.#solve(this.#now, RUN);
        if (this.#toRun * RUN < NET.rows * NET.every) this.#carry(this.#now, RUN);
      }
      return;
    }
    if (dt <= 0) return;
    this.#now += dt;
    // A breath runs out, so that a long scroll cannot tear the stream to pieces, and comes back in a few seconds.
    this.#gust = Math.min(Math.abs(frame.motion[1]), 0.4) * 13 * this.#breath;
    this.#breath += dt * (0.25 * (1 - this.#breath) - 0.8 * this.#gust);
    for (this.#owed += dt; this.#owed >= STEP; this.#owed -= STEP) this.#solve(this.#now, STEP);
    this.#carry(this.#now, dt);
  }

  /** The reader's hand, from where the pointer is in the picture. */
  #reach(frame: PlateFrame, at: V2, half: V2, lean: number): void {
    const x = (frame.pointer[0] * 2 - 1) * half[0], y = (1 - frame.pointer[1] * 2) * half[1], c = Math.cos(lean), s = Math.sin(lean);
    const to: V2 = [at[0] + x * c + y * s, at[1] - x * s + y * c], hand = this.#hand, dt = (frame.time - this.#seen) * PACE;
    // A hand that has only just come has no way behind it.
    const here = hand[3] > 0.02 && dt > 1e-3;
    for (const k of [0, 1] as const) this.#goes[k] = here ? this.#goes[k] * 0.5 + 0.5 * Math.min(Math.max((to[k] - hand[k]) / dt, -2.4), 2.4) : 0;
    hand.set(to);
    hand[3] = frame.hover;
  }

  #rooms(w: number, h: number, fine: V2): Room {
    const gl = this.#gl;
    if (this.#room?.map.w === fine[0] * w && this.#room.map.h === fine[1] * h) return this.#room;
    this.#leave();
    const map = this.#target(fine[0] * w, fine[1] * h, gl.RGBA16F, gl.NEAREST);
    return (this.#room = { map, soft: this.#target(Math.max(16, Math.ceil(w / 4)), Math.max(16, Math.ceil(h / 4)), gl.RGBA16F, gl.LINEAR, 5) });
  }

  #leave(): void {
    const gl = this.#gl, room = this.#room;
    if (!room) return;
    for (const t of [room.map, room.soft]) this.#drop(t);
    this.#room = null;
  }

  #drop(t: Target): void {
    this.#gl.deleteTexture(t.tex);
    this.#gl.deleteFramebuffer(t.fbo);
  }

  /** Draws the frame into the canvas at [x, y, w, h], in its own points from the lower left. */
  draw(frame: PlateFrame, vp: Viewport, [x, y, w, h]: [number, number, number, number], dpr: number): void {
    const gl = this.#gl, v = this.#live, aspect = vp.w / Math.max(vp.h, 1);
    const { at, high, lean, rim } = viewOf(aspect, frame.compact), half: V2 = [(high / 2) * aspect, high / 2], c = Math.cos(lean), s = Math.sin(lean);
    const fine = fineAt(w * h);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    let p = this.#calm!, reads: Record<string, Target> = {};
    if (v) {
      this.#reach(frame, at, half, lean);
      this.#move(frame);

      const { map, soft } = this.#rooms(w, h, fine);
      const u = this.#use(v.sheet, map, { uNet: v.net[0], uAir: v.air });
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1i(u.uNewest, this.#newest);
      gl.uniform1f(u.uSince, this.#since);
      gl.uniform4f(u.uView, at[0], at[1], half[0], half[1]);
      gl.uniform2f(u.uLean, c, s);
      gl.uniform4f(u.uRim, ...rim);
      // The lamp hangs up on the left of the picture, before it, whichever way the stream runs.
      gl.uniform3f(u.uLamp, -0.5 * c + 0.6 * s, 0.5 * s + 0.6 * c, 0.62);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * NET.points + 2, (NET.rows - 1) * NET.loops);
      gl.disable(gl.BLEND);

      gl.uniform2i(this.#use(v.soften, soft, { uMap: map }).uFine, ...fine);
      this.#fill();
      gl.bindTexture(gl.TEXTURE_2D, soft.tex);
      gl.generateMipmap(gl.TEXTURE_2D);
      p = v.look;
      reads = { uMap: map, uSoft: soft };
    }

    const u = this.#use(p, null, reads);
    gl.viewport(x, y, w, h);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x, y, w, h);
    const is = DYES[frame.toIndex] ?? DYES[0], was = DYES[frame.fromIndex] ?? is;
    gl.uniform3fv(u.uTake, [...is.take, ...was.take].flat());
    gl.uniform3fv(u.uGive, [...is.give, ...was.give].flat());
    gl.uniform2i(u.uFine, ...fine);
    gl.uniform3f(u.uTurns, frame.morph, c, s);
    gl.uniform1f(u.uTime, frame.time);
    gl.uniform2f(u.uLean, c, s);
    gl.uniform2f(u.uResCss, vp.w, vp.h);
    gl.uniform1f(u.uDpr, dpr);
    gl.uniform1f(u.uNight, frame.night);
    gl.uniform1f(u.uCornerRadius, frame.cornerRadius ?? 0);
    gl.uniform3fv(u.uGround, frame.ground);
    this.#fill();
    gl.disable(gl.SCISSOR_TEST);
    for (const i of [2, 1, 0]) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
  }

  destroy(): void {
    this.#leave();
    for (const p of this.#made) this.#gl.deleteProgram(p.program);
    const v = this.#live;
    if (v) for (const t of [v.air, v.brought, v.turned, v.pushed, ...v.pressure, ...v.net]) this.#drop(t);
    this.#live = null;
  }
}
