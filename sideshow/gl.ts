// The little of WebGL2 the pages share. One context draws them all (stage.ts).

export type GL = WebGL2RenderingContext;
export type Program = { use(): void; at: Record<string, WebGLUniformLocation | null> };

const later = () => new Promise<void>((done) => setTimeout(done, 8));

/** Compiles off the page's thread where the browser can, so that making a page never holds the one being read. */
export async function link(gl: GL, vertex: string, fragment: string): Promise<Program> {
  const aside = gl.getExtension("KHR_parallel_shader_compile");
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  while (aside && !gl.isContextLost() && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) await later();
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    const logs = gl.getAttachedShaders(program)!.map((s) => gl.getShaderInfoLog(s));
    throw new Error([gl.getProgramInfoLog(program), ...logs].filter(Boolean).join("\n"));
  }
  const at: Program["at"] = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) ?? 0;
  for (let k = 0; k < count; k++) {
    const name = gl.getActiveUniform(program, k)!.name.replace("[0]", "");
    at[name] = gl.getUniformLocation(program, name);
  }
  return { use: () => gl.useProgram(program), at };
}

export type Kind = "r8" | "rgba8" | "r16f" | "rg16f" | "r32f";

/** A texture holding `data`. */
export function texture(gl: GL, kind: Kind, w: number, h: number, data: ArrayBufferView | null, { nearest = false, repeat = false, mips = false } = {}): WebGLTexture {
  const [inner, format, type] = {
    r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE],
    rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE],
    r16f: [gl.R16F, gl.RED, gl.FLOAT],
    rg16f: [gl.RG16F, gl.RG, gl.FLOAT],
    r32f: [gl.R32F, gl.RED, gl.FLOAT],
  }[kind];
  const made = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, made);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data);
  if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, nearest ? gl.NEAREST : mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return made;
}

/** A drawing made on a 2D canvas, to be seen at its own size or smaller. */
export function picture(gl: GL, drawn: HTMLCanvasElement): WebGLTexture {
  const made = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, made);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, drawn);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return made;
}

export function bind(gl: GL, unit: number, made: WebGLTexture, at: WebGLUniformLocation | null | undefined): void {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, made);
  gl.uniform1i(at ?? null, unit);
}

/** One triangle over the whole page. `p` is where a pixel lies in the page's own units, 800 by 1000, y down. */
export const PAGE_VERTEX = `#version 300 es
out vec2 p;
void main() {
  vec2 q = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(q * 2. - 1., 0., 1.);
  p = vec2(q.x, 1. - q.y) * vec2(800., 1000.);
}`;
export const page = (gl: GL) => gl.drawArrays(gl.TRIANGLES, 0, 3);

/** For a vertex shader: the page's units to the screen's. */
export const PLACE = `
vec4 place(vec2 p) { return vec4(p.x / 400. - 1., 1. - p.y / 500., 0., 1.); }`;

export const NOISE = `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0., a = .5;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3; a *= .5; }
  return s;
}`;

/** Colours are mixed in light and written for the screen, with a grain finer than a step so that no ramp shows bands. */
export const LIGHT = `
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 gam(vec3 c) { c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 dither(vec3 c, vec2 at) { return c + (fract(52.9829189 * fract(dot(at, vec2(.06711056, .00583715)))) - .5) / 255.; }`;

/** "#rrggbb" as a shader's vec3, in light. */
export function rgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [16, 8, 0].map((s) => ((n >> s) & 255) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return `vec3(${c.map((v) => v.toFixed(5)).join(", ")})`;
}
