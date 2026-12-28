// Selective-compilation WebGL2 renderer for Mesh Gradient.
// Supports both lightweight per-tile single-plate canvases (`new MeshRenderer(canvas, { plates: ["prism"] })`,
// compiling only that tile's shaders) and single-context
// multi-plate rendering (`new MeshRenderer(canvas)` for the 4-window landing-page card).
// Tiles 01 and 02 are pieces of glass on one studio floor and share how they are drawn (#drawPiece); Lantern's vessels are
// drawn one by one, and through an open shutter while they glide.

import { sceneOf, type Scene } from "./crystal.ts";
import { haloOf, type Halo } from "./halo.ts";
import { lerpOklab, STAGE_TONES } from "./palette.ts";
import { VERTEX_SHADER } from "./shaders/common.ts";
import { LANTERN_GLASS_FRAGMENT, LANTERN_ROOM_FRAGMENT, LANTERN_SHUTTER_FRAGMENT } from "./shaders/lantern.ts";
import { PLUME_FRAGMENT } from "./shaders/plume.ts";
import {
  PRISM_GLASS_FRAGMENT,
  PRISM_LIGHT_VERTEX,
  PRISM_NEAR_FRAGMENT,
} from "./shaders/prism.ts";
import { FLOOR_FRAGMENT, RAYS, SPOT_FRAGMENT } from "./shaders/studio.ts";
import { VEIL_GLASS_FRAGMENT, VEIL_LIGHT_VERTEX, VEIL_NEAR_FRAGMENT } from "./shaders/veil.ts";
import {
  PLATES,
  getPlumeSheetRects,
  type PlateFrame,
  type PlateId,
  type RendererOptions,
  type V3,
  type Viewport,
} from "./types.ts";
import { VESSEL_COUNT, vesselsOf } from "./vessels.ts";

export type { RendererOptions };

const srgbToLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

type ProgramEntry = {
  program: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
};

const COMMON_UNIFORMS = [
  "uResCss",
  "uDpr",
  "uTime",
  "uNight",
  "uColors",
  "uGround",
  "uPointer",
  "uHover",
  "uFrom",
  "uTo",
  "uMorph",
  "uMotion",
  "uCompact",
  "uCornerRadius",
  "uPaletteIndex",
] as const;

const PRISM_UNIFORMS = [
  "uResCss", "uDpr", "uCornerRadius", "uNight", "uGround", "uGroundSrgb",
  "uCuts", "uCutCount", "uBall", "uFlutes", "uFluteR", "uFluteCount",
  "uCoats", "uFluteCoats", "uBallCoat",
  "uFoot", "uHead", "uHigh", "uBody", "uSkin", "uFilm", "uTurn", "uEmber", "uEmberAt", "uGlow",
  "uLamp", "uLampU", "uLampV", "uPatch", "uMap", "uPool", "uDusk", "uRoom", "uMapSize", "uBeam", "uEye", "uView", "uLooks", "uDeep",
] as const;

const VEIL_UNIFORMS = [
  "uResCss", "uDpr", "uCornerRadius", "uNight", "uGround", "uGroundSrgb", "uWave", "uRing", "uStand", "uFoot", "uHead", "uMilk", "uFrost", "uGlow",
  "uLamp", "uLampU", "uLampV", "uPatch", "uMap", "uPool", "uDusk", "uRoom", "uMapSize", "uBeam", "uEye", "uView",
] as const;

const LANTERN_UNIFORMS = [
  "uResCss", "uDpr", "uCornerRadius", "uDay", "uEncode", "uRoom", "uGroundSrgb", "uBoxes", "uGives",
  "uKind", "uBox", "uUnit", "uEye", "uDye", "uLamp", "uDeep", "uAt", "uDepth", "uAbove", "uBelow",
  "uScene", "uWay",
] as const;

/** The side of the light map under a piece of glass, in points. */
const MAP = 192;

/** A piece of glass on the studio floor: tile 01's and tile 02's. */
type PieceEntry = {
  light: ProgramEntry;
  near: ProgramEntry;
  ground: ProgramEntry;
  glass: ProgramEntry;
  map: WebGLTexture | null;
  fbo: WebGLFramebuffer | null;
  /** Whether the map can hold light added to light (half floats); if not, the floor shows only the shade at the foot. */
  adds: boolean;
  /** What the map was last drawn from, and whether that was for the picture before this one. */
  drawn: Float32Array | null;
  fresh: boolean;
};

function compileProgram(
  gl: WebGL2RenderingContext,
  vertSrc: string,
  fragSrc: string,
  uniformNames: readonly string[],
): ProgramEntry {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vs || !fs || !program) throw new Error("Failed to allocate WebGL2 shader resources");

  gl.shaderSource(vs, vertSrc);
  gl.compileShader(vs);
  if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(vs) ?? "vertex shader failed";
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteProgram(program);
    throw new Error(`Mesh vertex shader error: ${log}`);
  }

  gl.shaderSource(fs, fragSrc);
  gl.compileShader(fs);
  if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(fs) ?? "fragment shader failed";
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteProgram(program);
    throw new Error(`Mesh fragment shader error: ${log}`);
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) ?? "program link failed";
    gl.deleteProgram(program);
    throw new Error(`Mesh link error: ${log}`);
  }

  const u: Record<string, WebGLUniformLocation | null> = {};
  for (const name of uniformNames) {
    u[name] = gl.getUniformLocation(program, name);
  }
  return { program, u };
}

export class MeshRenderer {
  readonly #gl: WebGL2RenderingContext;
  readonly #vao: WebGLVertexArrayObject;
  #veil: PieceEntry | null = null;
  #plume: ProgramEntry | null = null;
  #prism: PieceEntry | null = null;
  #lantern: { room: ProgramEntry; glass: ProgramEntry; shutter: ProgramEntry } | null = null;

  #fbo: WebGLFramebuffer | null = null;
  #fboTex: WebGLTexture | null = null;
  #fboW = 0;
  #fboH = 0;

  #w = 1;
  #h = 1;
  #dpr = 1;
  #destroyed = false;

  // Reusable typed arrays for zero-GC uniform uploads inside requestAnimationFrame
  readonly #colorsBuf = new Float32Array(15);
  readonly #sheetsBuf = new Float32Array(12);
  readonly #boxesBuf = new Float32Array(VESSEL_COUNT * 4);
  readonly #givesBuf = new Float32Array(VESSEL_COUNT * 3);

  constructor(canvas: HTMLCanvasElement, options?: RendererOptions) {
    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    });
    if (!gl) throw new Error("WebGL2 is not available");
    this.#gl = gl;

    const vao = gl.createVertexArray();
    if (!vao) throw new Error("Failed to allocate WebGL2 VAO");
    this.#vao = vao;

    const targets = options?.plates && options.plates.length > 0 ? options.plates : PLATES;
    for (const plate of targets) {
      this.#ensureProgram(plate);
    }

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
  }

  /** Resizes the backing WebGL2 drawing buffer to CSS dimensions `w` x `h` at `dpr`. */
  resize(w: number, h: number, dpr: number): void {
    if (this.#destroyed) return;
    const safeW = Math.max(1, w);
    const safeH = Math.max(1, h);
    const safeDpr = Math.max(1, Math.min(dpr, 2));
    const pw = Math.max(1, Math.round(safeW * safeDpr));
    const ph = Math.max(1, Math.round(safeH * safeDpr));

    this.#w = safeW;
    this.#h = safeH;
    this.#dpr = safeDpr;

    const canvas = this.#gl.canvas;
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
  }

  /** Clears the entire canvas to `ground` (sRGB [0..1]). */
  clear(ground: V3): void {
    if (this.#destroyed) return;
    const gl = this.#gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(ground[0], ground[1], ground[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /**
   * Renders one optical plate into `viewport` (CSS px, top-left origin; defaults to full canvas).
   * Internally converts CSS top-left viewport coordinates to WebGL bottom-left device pixels.
   */
  drawPlate(plate: PlateId, frame: PlateFrame, viewport?: Viewport): void {
    if (this.#destroyed) return;
    const gl = this.#gl;
    const dpr = this.#dpr;
    const canvasH = gl.canvas.height;

    const vp: Viewport = viewport ?? { x: 0, y: 0, w: this.#w, h: this.#h };
    const vx0 = Math.round(vp.x * dpr);
    const vx1 = Math.round((vp.x + vp.w) * dpr);
    const vyTop = Math.round(vp.y * dpr);
    const vyBot = Math.round((vp.y + vp.h) * dpr);
    const vw = Math.max(1, vx1 - vx0);
    const vh = Math.max(1, vyBot - vyTop);
    const vy = Math.max(0, canvasH - vyBot);

    const cb = this.#colorsBuf;
    for (let i = 0; i < 5; i++) {
      const c = frame.colors[i];
      cb[i * 3] = c[0];
      cb[i * 3 + 1] = c[1];
      cb[i * 3 + 2] = c[2];
    }

    this.#ensureProgram(plate);
    gl.bindVertexArray(this.#vao);

    if (plate === "lantern") {
      this.#drawLantern(frame, vp, vx0, vy, vw, vh);
      return;
    }
    if (plate === "prism") {
      const scene = sceneOf(frame);
      this.#drawPiece(this.#prism!, scene, scene.body[0] > 0.001 ? 4 : 2, (u) => this.#setPrism(u, frame, scene, vp), vp, vx0, vy, vw, vh);
      return;
    }
    if (plate === "veil") {
      const halo = haloOf(frame);
      this.#drawPiece(this.#veil!, halo, 2, (u) => this.#setVeil(u, frame, halo, vp), vp, vx0, vy, vw, vh);
      return;
    }

    const entry = this.#plume!;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(vx0, vy, vw, vh);
    gl.viewport(vx0, vy, vw, vh);

    gl.useProgram(entry.program);
    this.#uploadCommon(entry.u, frame, vp);

    if (plate === "plume") {
      const matte = lerpOklab(
        STAGE_TONES.day.plumeMatte,
        STAGE_TONES.night.plumeMatte,
        frame.night,
      );
      gl.uniform3f(entry.u.uMatte, matte[0], matte[1], matte[2]);

      const sheets = getPlumeSheetRects(vp.w, vp.h);
      const sb = this.#sheetsBuf;
      const invW = 1 / Math.max(1, vp.w);
      const invH = 1 / Math.max(1, vp.h);
      for (let i = 0; i < 3; i++) {
        const s = sheets[i];
        sb[i * 4] = s.x * invW;
        sb[i * 4 + 1] = s.y * invH;
        sb[i * 4 + 2] = s.w * invW;
        sb[i * 4 + 3] = s.h * invH;
      }
      gl.uniform4fv(entry.u.uSheets, sb);
    }

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  }

  /** Releases all compiled WebGL2 programs, optional Lantern FBO/texture, and VAO. */
  destroy(): void {
    if (this.#destroyed) return;
    this.#destroyed = true;
    const gl = this.#gl;
    if (this.#plume) gl.deleteProgram(this.#plume.program);
    for (const piece of [this.#veil, this.#prism]) {
      if (!piece) continue;
      for (const e of [piece.light, piece.near, piece.ground, piece.glass]) gl.deleteProgram(e.program);
      gl.deleteTexture(piece.map);
      gl.deleteFramebuffer(piece.fbo);
    }
    if (this.#lantern) for (const e of Object.values(this.#lantern)) gl.deleteProgram(e.program);
    if (this.#fbo) gl.deleteFramebuffer(this.#fbo);
    if (this.#fboTex) gl.deleteTexture(this.#fboTex);
    gl.deleteVertexArray(this.#vao);
  }

  #ensureProgram(plate: PlateId): void {
    const gl = this.#gl;
    if (plate === "veil" && !this.#veil) {
      this.#veil = this.#makePiece(VEIL_LIGHT_VERTEX, VEIL_NEAR_FRAGMENT, VEIL_GLASS_FRAGMENT, VEIL_UNIFORMS);
    } else if (plate === "plume" && !this.#plume) {
      this.#plume = compileProgram(gl, VERTEX_SHADER, PLUME_FRAGMENT, [
        ...COMMON_UNIFORMS,
        "uMatte",
        "uSheets",
      ]);
    } else if (plate === "prism" && !this.#prism) {
      this.#prism = this.#makePiece(PRISM_LIGHT_VERTEX, PRISM_NEAR_FRAGMENT, PRISM_GLASS_FRAGMENT, PRISM_UNIFORMS);
    } else if (plate === "lantern" && !this.#lantern) {
      const of = (frag: string) => compileProgram(gl, VERTEX_SHADER, frag, LANTERN_UNIFORMS);
      this.#lantern = { room: of(LANTERN_ROOM_FRAGMENT), glass: of(LANTERN_GLASS_FRAGMENT), shutter: of(LANTERN_SHUTTER_FRAGMENT) };
    }
  }

  #makePiece(light: string, near: string, glass: string, uniforms: readonly string[]): PieceEntry {
    const gl = this.#gl;
    const of = (vert: string, frag: string) => compileProgram(gl, vert, frag, uniforms);
    const adds = Boolean(gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float"));
    const map = gl.createTexture();
    const fbo = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(MAP)) + 1, adds ? gl.RGBA16F : gl.RGBA8, MAP, MAP);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    return {
      light: of(light, SPOT_FRAGMENT),
      near: of(VERTEX_SHADER, near),
      ground: of(VERTEX_SHADER, FLOOR_FRAGMENT),
      glass: of(VERTEX_SHADER, glass),
      map, fbo, adds, drawn: null, fresh: false,
    };
  }

  #initLanternFbo(): void {
    if (this.#fbo) return;
    const gl = this.#gl;
    this.#fbo = gl.createFramebuffer();
    this.#fboTex = gl.createTexture();
    if (this.#fboTex) {
      gl.bindTexture(gl.TEXTURE_2D, this.#fboTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
  }

  #uploadCommon(
    u: Record<string, WebGLUniformLocation | null>,
    frame: PlateFrame,
    vp: Viewport,
  ): void {
    const gl = this.#gl;
    gl.uniform2f(u.uResCss, Math.max(1, vp.w), Math.max(1, vp.h));
    gl.uniform1f(u.uDpr, this.#dpr);
    gl.uniform1f(u.uTime, frame.time);
    gl.uniform1f(u.uNight, frame.night);
    gl.uniform3fv(u.uColors, this.#colorsBuf);
    gl.uniform3f(u.uGround, frame.ground[0], frame.ground[1], frame.ground[2]);
    gl.uniform2f(u.uPointer, frame.pointer[0], frame.pointer[1]);
    gl.uniform1f(u.uHover, frame.hover);
    gl.uniform1i(u.uFrom, frame.fromIndex | 0);
    gl.uniform1i(u.uTo, frame.toIndex | 0);
    gl.uniform1f(u.uMorph, frame.morph);
    gl.uniform2f(u.uMotion, frame.motion[0], frame.motion[1]);
    gl.uniform1f(u.uCompact, frame.compact);
    gl.uniform1f(u.uCornerRadius, frame.cornerRadius ?? 0);
    if (u.uPaletteIndex !== null && u.uPaletteIndex !== undefined) {
      gl.uniform1f(u.uPaletteIndex, frame.paletteIndex ?? 0);
    }
  }

  #ensureFbo(w: number, h: number): boolean {
    this.#initLanternFbo();
    if (!this.#fbo || !this.#fboTex) return false;
    if (this.#fboW === w && this.#fboH === h) return true;

    const gl = this.#gl;
    gl.bindTexture(gl.TEXTURE_2D, this.#fboTex);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#fbo);
    // Written and read as light: the hardware keeps it as sRGB, eight bits to a colour, in between.
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.#fboTex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);

    if (ok) {
      this.#fboW = w;
      this.#fboH = h;
    }
    return ok;
  }

  #setPrism(u: ProgramEntry["u"], frame: PlateFrame, scene: Scene, vp: Viewport): void {
    const gl = this.#gl;
    gl.uniform4fv(u.uCuts, scene.cuts);
    gl.uniform1i(u.uCutCount, scene.cutCount);
    gl.uniform3fv(u.uBall, scene.ball);
    gl.uniform4fv(u.uFlutes, scene.flutes);
    gl.uniform1fv(u.uFluteR, scene.fluteR);
    gl.uniform1i(u.uFluteCount, scene.fluteCount);
    gl.uniform2fv(u.uCoats, scene.coats);
    gl.uniform2fv(u.uFluteCoats, scene.fluteCoats);
    gl.uniform2fv(u.uBallCoat, scene.ballCoat);
    gl.uniform3fv(u.uFoot, scene.foot);
    gl.uniform3fv(u.uHead, scene.head);
    gl.uniform1f(u.uHigh, scene.high);
    gl.uniform4fv(u.uBody, scene.body);
    gl.uniform4fv(u.uSkin, scene.skin);
    gl.uniform3fv(u.uFilm, scene.film);
    gl.uniform2fv(u.uTurn, scene.turned);
    gl.uniform3fv(u.uEmber, scene.ember);
    gl.uniform4fv(u.uEmberAt, scene.emberAt);
    gl.uniform3fv(u.uGlow, scene.glow);
    gl.uniform1i(u.uLooks, scene.looks);
    gl.uniform1i(u.uDeep, scene.deep);
    this.#setStudio(u, frame, scene, vp);
  }

  #setVeil(u: ProgramEntry["u"], frame: PlateFrame, halo: Halo, vp: Viewport): void {
    const gl = this.#gl;
    gl.uniform2fv(u.uWave, halo.wave);
    gl.uniform4fv(u.uRing, halo.ring);
    gl.uniform3fv(u.uStand, halo.stand);
    gl.uniform3fv(u.uFoot, halo.foot);
    gl.uniform3fv(u.uHead, halo.head);
    gl.uniform4fv(u.uMilk, halo.milk);
    gl.uniform1f(u.uFrost, halo.frost);
    gl.uniform3fv(u.uGlow, halo.glow);
    this.#setStudio(u, frame, halo, vp);
  }

  /** What every piece on the studio floor shares: the lamp, the room, the floor, the camera and the tile. */
  #setStudio(u: ProgramEntry["u"], frame: PlateFrame, scene: Scene | Halo, vp: Viewport): void {
    const gl = this.#gl;
    gl.uniform3fv(u.uRoom, scene.room);
    gl.uniform1f(u.uPool, scene.pool);
    gl.uniform1f(u.uDusk, scene.dusk);
    gl.uniform3fv(u.uLamp, scene.lamp);
    gl.uniform3fv(u.uLampU, scene.lampU);
    gl.uniform3fv(u.uLampV, scene.lampV);
    gl.uniform3fv(u.uPatch, scene.patch);
    gl.uniform3fv(u.uBeam, scene.beam);
    gl.uniform1f(u.uMapSize, MAP);
    gl.uniform1i(u.uMap, 0);
    gl.uniform1f(u.uNight, frame.night);
    gl.uniform3fv(u.uGround, scene.ground);
    gl.uniform3fv(u.uGroundSrgb, frame.ground);
    gl.uniform3fv(u.uEye, scene.eye);
    gl.uniform4f(u.uView, scene.rise, scene.focus, scene.shift[0], scene.shift[1]);
    gl.uniform2f(u.uResCss, Math.max(1, vp.w), Math.max(1, vp.h));
    gl.uniform1f(u.uDpr, this.#dpr);
    gl.uniform1f(u.uCornerRadius, frame.cornerRadius ?? 0);
  }

  /** Draws one piece of glass and what it does to the floor. `spots` is how often the lamp's rays are sent: once for the
      shadow, then once for the light or for each colour of it. */
  #drawPiece(
    piece: PieceEntry, scene: Pick<Scene, "cast" | "box">, spots: number, set: (u: ProgramEntry["u"]) => void,
    vp: Viewport, vx0: number, vy: number, vw: number, vh: number,
  ): void {
    const gl = this.#gl;
    const use = (e: ProgramEntry) => {
      gl.useProgram(e.program);
      set(e.u);
    };
    gl.activeTexture(gl.TEXTURE0);

    // The light on the floor, only when the glass, its colour or the lamp has moved since; and while they move so slowly
    // that no one could tell, for every other picture.
    const was = piece.drawn;
    let moved = was ? 0 : 1;
    if (was) for (let i = 0; i < was.length; i++) moved = Math.max(moved, Math.abs(scene.cast[i] - was[i]));
    if (moved > 0.01 || (moved > 0 && !piece.fresh)) {
      piece.fresh = true;
      piece.drawn = scene.cast;
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, piece.fbo);
      gl.viewport(0, 0, MAP, MAP);
      gl.disable(gl.SCISSOR_TEST);
      use(piece.near);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (piece.adds) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        use(piece.light);
        gl.drawArraysInstanced(gl.POINTS, 0, RAYS * RAYS, spots);
        gl.disable(gl.BLEND);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, piece.map);
      gl.generateMipmap(gl.TEXTURE_2D);
    } else {
      piece.fresh = false;
    }

    gl.bindTexture(gl.TEXTURE_2D, piece.map);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(vx0, vy, vw, vh);
    gl.viewport(vx0, vy, vw, vh);
    use(piece.ground);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // The glass, inside the box it fills.
    const [l, b, r, t] = scene.box(vp.w / vp.h);
    const x0 = Math.max(0, Math.floor(l * vw)), y0 = Math.max(0, Math.floor(b * vh));
    const x1 = Math.min(vw, Math.ceil(r * vw)), y1 = Math.min(vh, Math.ceil(t * vh));
    if (x1 > x0 && y1 > y0) {
      gl.scissor(vx0 + x0, vy + y0, x1 - x0, y1 - y0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      use(piece.glass);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  #drawLantern(frame: PlateFrame, vp: Viewport, vx0: number, vy: number, vw: number, vh: number): void {
    const gl = this.#gl;
    const { room, glass, shutter } = this.#lantern!;
    const { all, vertical } = vesselsOf(frame, vp.w, vp.h);
    const bg = lerpOklab(STAGE_TONES.day.lanternBg, STAGE_TONES.night.lanternBg, frame.night).map(srgbToLinear);
    all.forEach((v, i) => {
      this.#boxesBuf.set(v.box, i * 4);
      this.#givesBuf.set(v.gives, i * 3);
    });

    // While they glide the picture is drawn aside first, and then shown as an open shutter would have caught it.
    const way = frame.shutter ?? 0;
    const open = Math.abs(way) * this.#dpr > 1.5 && this.#ensureFbo(vw, vh);
    const x = open ? 0 : vx0, y = open ? 0 : vy;
    gl.bindFramebuffer(gl.FRAMEBUFFER, open ? this.#fbo : null);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x, y, vw, vh);
    gl.viewport(x, y, vw, vh);
    const common = (u: ProgramEntry["u"]) => {
      gl.uniform2f(u.uResCss, Math.max(1, vp.w), Math.max(1, vp.h));
      gl.uniform1f(u.uDpr, this.#dpr);
      gl.uniform1f(u.uCornerRadius, frame.cornerRadius ?? 0);
      gl.uniform3fv(u.uGroundSrgb, frame.ground);
      gl.uniform1f(u.uDay, 1 - frame.night);
      gl.uniform1f(u.uEncode, open ? 0 : 1);
      gl.uniform3fv(u.uRoom, bg);
      gl.uniform4fv(u.uBoxes, this.#boxesBuf);
      gl.uniform3fv(u.uGives, this.#givesBuf);
    };
    gl.useProgram(room.program);
    common(room.u);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(glass.program);
    common(glass.u);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const u = glass.u;
    for (const v of all) {
      // The box it fills, and what is seen of its depth from aside.
      const [cx, cy, hw, hh] = v.box, more = v.unit * 0.16;
      const x0 = Math.max(0, Math.floor((cx - hw - more) * this.#dpr)), x1 = Math.min(vw, Math.ceil((cx + hw + more) * this.#dpr));
      const y0 = Math.max(0, Math.floor((vp.h - cy - hh - more) * this.#dpr)), y1 = Math.min(vh, Math.ceil((vp.h - cy + hh + more) * this.#dpr));
      if (x1 <= x0 || y1 <= y0) continue;
      gl.scissor(x + x0, y + y0, x1 - x0, y1 - y0);
      gl.uniform1i(u.uKind, v.kind);
      gl.uniform4fv(u.uBox, v.box);
      gl.uniform1f(u.uUnit, v.unit);
      gl.uniform3fv(u.uEye, v.eye);
      gl.uniform3fv(u.uDye, v.dye);
      gl.uniform3fv(u.uLamp, v.lamp);
      gl.uniform3fv(u.uDeep, v.deep);
      gl.uniform3fv(u.uAt, v.at);
      gl.uniform2fv(u.uDepth, v.depth);
      gl.uniform3fv(u.uAbove, v.above);
      gl.uniform3fv(u.uBelow, v.below);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);

    if (open) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.scissor(vx0, vy, vw, vh);
      gl.viewport(vx0, vy, vw, vh);
      gl.useProgram(shutter.program);
      common(shutter.u);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.#fboTex);
      gl.uniform1i(shutter.u.uScene, 0);
      gl.uniform2f(shutter.u.uWay, vertical ? 0 : way / vp.w, vertical ? way / vp.h : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
    gl.disable(gl.SCISSOR_TEST);
  }
}

export { MeshRenderer as LumenRenderer };
