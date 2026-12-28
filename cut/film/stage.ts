// The stage every scene of the film is played on. A scene draws light, in linear values with no upper limit, into the
// frame it is given. The stage takes the picture as a camera does: with the shutter open for half of each frame, so what
// moves is blurred by its own movement and every edge is smooth; and then as film does, letting the brightest places
// spill a little and roll off without losing their colour.

export type Size = [number, number];
export type Pointer = { x: number; y: number; near: number };

/** What a scene is asked for: a moment of the film (in frames, with a fraction), the size, where in the pixel to look
    (-0.5 to 0.5 each way) and where the viewer's pointer is (-1 to 1 each way; `near` is 0 when there is none). */
export type Ask = { t: number; size: Size; shift: [number, number]; pointer: Pointer };

export interface Scene {
  /** Draws the moment into the bound framebuffer (RGBA16F, linear, with a depth buffer, already cleared to black). */
  draw(ask: Ask): void;
  /** How many moments make one picture here: more where things are fast. 4 to 16. */
  moments?(frame: number): number;
  /** How the picture is taken: how bright; how much of the light above white spills (0 to 0.12); and the most light any
      place may give in one moment, where thin lines of very bright light would else come out dotted (6 to 12). */
  taken?(frame: number): { exposure?: number; spill?: number; most?: number };
  close?(): void;
}

export const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
/** One triangle over the whole picture; vUv is 0 to 1. Draw it with drawArrays(TRIANGLES, 0, 3) and no attributes. */
export const WHOLE = `${HEAD}out vec2 vUv;
void main() { vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(vUv * 2. - 1., 0., 1.); }`;

export type Program = { use(): void; at(name: string): WebGLUniformLocation | null };
export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program {
  const p = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error([gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s))].filter(Boolean).join("\n"));
  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    use: () => gl.useProgram(p),
    at: (name) => places.has(name) ? places.get(name)! : (places.set(name, gl.getUniformLocation(p, name)), places.get(name)!),
  };
}

type Plate = { texture: WebGLTexture; to: WebGLFramebuffer; size: Size };
export function plate(gl: WebGL2RenderingContext, [w, h]: Size, format: number = gl.RGBA16F, depth = false): Plate {
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  const to = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, to);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  if (depth) {
    const store = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, store);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, store);
  }
  return { texture, to, size: [w, h] };
}

const ADD = `${HEAD}in vec2 vUv; uniform sampler2D uFrom; uniform float uShare, uMost; out vec4 c;
void main() { vec3 v = max(texture(uFrom, vUv).rgb, 0.); c = vec4(v * min(1., uMost / max(max(v.r, max(v.g, v.b)), 1e-4)) * uShare, uShare); }`;
// Down by halves with a wide, soft foot, and up again: the spill has no edge and does not flicker.
const DOWN = `${HEAD}in vec2 vUv; uniform sampler2D uFrom; uniform vec2 uPx; uniform float uFirst; out vec4 c;
vec3 take(vec2 o) { vec3 v = texture(uFrom, vUv + o * uPx).rgb; if (uFirst > .5) { float m = max(v.r, max(v.g, v.b)); v *= max(m - 1., 0.) / max(m, 1e-4); v /= 1. + max(v.r, max(v.g, v.b)) * .02; } return v; }
void main() { vec3 s = take(vec2(0)) * .125;
  for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; s += take(vec2(cos(a), sin(a)) * 2.) * .0625 + take(vec2(cos(a + .7854), sin(a + .7854)) * 2.828) * .03125 + take(vec2(cos(a + .7854), sin(a + .7854)) * 1.414) * .125; } c = vec4(s, 1.); }`;
const UP = `${HEAD}in vec2 vUv; uniform sampler2D uFrom; uniform vec2 uPx; uniform float uShare; out vec4 c;
void main() { vec3 s = vec3(0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture(uFrom, vUv + vec2(x, y) * uPx).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.; c = vec4(s * uShare, 1.); }`;
const TAKE = `${HEAD}in vec2 vUv; uniform sampler2D uFrom, uSpill; uniform float uExposure, uShare; out vec4 colour;
// Straight up to three quarters of white, so black type is black and paper is paper; above that it bends, and what is
// very bright goes toward white the way a filament does.
vec3 film(vec3 c) { float m = max(c.r, max(c.g, c.b)); if (m <= .75) return c;
  float to = .75 + .25 * (1. - exp(-(m - .75) / .25 * .55)); vec3 hue = c / m; return mix(hue, vec3(1), 1. - exp(-(m - .75) * .035)) * to; }
float rnd(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() { vec3 c = (texture(uFrom, vUv).rgb + texture(uSpill, vUv).rgb * uShare) * uExposure; c = clamp(film(c), 0., 1.);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); colour = vec4(c + (rnd(gl_FragCoord.xy) - .5) / 255., 1.); }`;

/** Points spread evenly over the pixel, however many are taken. */
const spread = (k: number): [number, number] => [((0.5 + (k + 1) * 0.7548776662) % 1) - 0.5, ((0.5 + (k + 1) * 0.569840291) % 1) - 0.5];

export class Stage {
  readonly gl: WebGL2RenderingContext;
  readonly canvas: HTMLCanvasElement;
  #size: Size = [0, 0];
  #moment!: Plate;
  #sum!: Plate;
  #steps: Plate[] = [];
  /** Where a picture goes that nobody is to see. */
  #aside!: Plate;
  #programs: Record<"add" | "down" | "up" | "take", Program>;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" });
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("this browser cannot draw the film");
    gl.getExtension("OES_texture_float_linear");
    gl.getExtension("EXT_float_blend");
    this.gl = gl;
    this.#programs = { add: program(gl, WHOLE, ADD), down: program(gl, WHOLE, DOWN), up: program(gl, WHOLE, UP), take: program(gl, WHOLE, TAKE) };
    gl.bindVertexArray(gl.createVertexArray());
  }

  #fit(): void {
    const { gl, canvas } = this;
    if (canvas.width === this.#size[0] && canvas.height === this.#size[1]) return;
    for (const p of [this.#moment, this.#sum, this.#aside, ...this.#steps]) if (p) (gl.deleteTexture(p.texture), gl.deleteFramebuffer(p.to));
    this.#size = [canvas.width, canvas.height];
    this.#moment = plate(gl, this.#size, gl.RGBA16F, true);
    this.#sum = plate(gl, this.#size);
    this.#aside = plate(gl, this.#size, gl.RGBA8);
    this.#steps = [];
    for (let k = 1, [w, h] = this.#size; k <= 7 && Math.min(w, h) > 8; k++) this.#steps.push(plate(gl, [(w = Math.ceil(w / 2)), (h = Math.ceil(h / 2))], gl.R11F_G11F_B10F));
  }

  #pass(p: Program, from: WebGLTexture, to: Plate | null, more: (p: Program) => void, add = false): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.to ?? null);
    gl.viewport(0, 0, ...(to?.size ?? this.#size));
    p.use();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, from);
    gl.uniform1i(p.at("uFrom"), 0);
    more(p);
    if (add) (gl.enable(gl.BLEND), gl.blendFunc(gl.ONE, gl.ONE));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
  }

  /** Draws one picture of the film. `moments` overrides the scene's own count. An `unseen` one is drawn aside, to get
      ready or to be timed, and left bound to be read. */
  draw(scene: Scene, frame: number, pointer: Pointer = { x: 0, y: 0, near: 0 }, moments = scene.moments?.(frame) ?? 6, unseen = false): void {
    const { gl } = this;
    const { exposure = 1, spill = 0.05, most = 4096 } = scene.taken?.(frame) ?? {};
    this.#fit();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#sum.to);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (let k = 0; k < moments; k++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.#moment.to);
      gl.viewport(0, 0, ...this.#size);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      scene.draw({ t: frame + ((k + 0.5) / moments) * 0.5, size: this.#size, shift: spread(k), pointer });
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      this.#pass(this.#programs.add, this.#moment.texture, this.#sum, (p) => (gl.uniform1f(p.at("uShare"), 1 / moments), gl.uniform1f(p.at("uMost"), most)), true);
    }
    const steps = this.#steps;
    steps.forEach((step, k) => {
      const from = k ? steps[k - 1] : this.#sum;
      this.#pass(this.#programs.down, from.texture, step, (p) => (gl.uniform2f(p.at("uPx"), 1 / from.size[0], 1 / from.size[1]), gl.uniform1f(p.at("uFirst"), k ? 0 : 1)));
    });
    for (let k = steps.length - 1; k > 0; k--)
      this.#pass(this.#programs.up, steps[k].texture, steps[k - 1], (p) => (gl.uniform2f(p.at("uPx"), 1 / steps[k].size[0], 1 / steps[k].size[1]), gl.uniform1f(p.at("uShare"), 0.8)), true);
    this.#pass(this.#programs.take, this.#sum.texture, unseen ? this.#aside : null, (p) => {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, steps[0].texture);
      gl.uniform1i(p.at("uSpill"), 1);
      gl.uniform1f(p.at("uExposure"), exposure);
      gl.uniform1f(p.at("uShare"), spill);
    });
  }
}

/** Numbers as a texture, for a shader to read by place. */
export function table(gl: WebGL2RenderingContext, rows: number[][]): WebGLTexture {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, rows[0].length / 4, rows.length);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, rows[0].length / 4, rows.length, gl.RGBA, gl.FLOAT, new Float32Array(rows.flat()));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  return t;
}
