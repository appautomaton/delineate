// What holds the eye. The lids and lashes are never drawn on the screen: the eye is seen by one lamp meant for its iris, and
// the lids are the dark where that light ends (`rims`, and `dusk` in eye.ts). A lid drawn as clearly as the iris looks like
// a frame round it. But the eye has them before it, so they are drawn into the world it mirrors (eye-world.ts): they keep
// light from it, and show in its shine. They lie on the ball and go with it.

import { HEAD, program, type Program } from "./stage.ts";
import { chance } from "./eye-iris.ts";
import { ROUND } from "./eye-world.ts";

/** The eye's own measures, in millimetres. The ball is a little larger than life, so that its white goes on to the frame's
    edge as the soft tissue does in a face. */
export const BODY = `
const float BALL = 13., DOME = 7.8, SET = 6.46, EDGE = 5.9, PLANE = 10.75, ROOT = 5.98;
uniform vec3 uGaze; uniform vec2 uLid;
/** From the middle of the eye to its wet surface, along a direction with this cosine to the way it looks. */
float swell(float c) { float q = DOME * DOME - SET * SET * (1. - c * c), dome = q > 0. ? SET * c + sqrt(q) : 0., k = .26, h = max(k - abs(BALL - dome), 0.) / k; return max(BALL, dome) + h * h * k * .25; }
/** Where the rims of the lids stand, above and below, at this x. */
vec2 rims(float x) { float s = clamp(x / 12.82, -1., 1.), b = max(1. - s * s, 0.); return vec2(uLid.x * pow(b, .54) * (1. - .10 * s), -uLid.y * pow(b, .60) * (1. + .07 * s)) + .40 * s; }
`;

const LID = `${BODY}
uniform vec2 uCut[14];
vec3 rim(float u, float up) { float x = 13.05 * sin(u * 1.38); vec2 y = rims(x); float h = up > 0. ? y.x : y.y; return vec3(x, h, sqrt(max(170.3 - x * x - h * h, .01))); }
vec3 lid(float u, vec2 na, float up) { vec3 m = rim(u, up), n = normalize(m), t = normalize(rim(u + .004, up) - rim(u - .004, up)), a = normalize(cross(n, t)) * up;
  float g = na.y / 13.; vec3 d = n * cos(g) + a * sin(g); return d * (13.05 + na.x + max(0., swell(dot(d, uGaze)) - BALL) * .9); }
vec2 cut(float v) { float x = clamp(v, 0., 1.) * 11.; int i = int(min(floor(x), 10.)); float f = x - float(i); vec2 a = uCut[i], b = uCut[i + 1], c = uCut[i + 2], d = uCut[i + 3];
  return .5 * (2. * b + (c - a) * f + (2. * a - 5. * b + 4. * c - d) * f * f + (3. * b - a - 3. * c + d) * f * f * f); }
`;
/** The eye seen by the camera, or, for its own mirror, seen from its middle outward. */
export const CAST = `${ROUND}
uniform vec3 uCam; uniform vec2 uLens, uShift; uniform bool uInward;
vec4 shown(vec3 p) { if (uInward) { vec3 d = p - vec3(0., 0., 11.5); vec2 q = spot(normalize(d)) * 2. - 1.; return vec4(q * min(1., .95 / max(length(q), 1e-4)), 0., 1.); }
  float w = uCam.z - p.z; return vec4((p.xy - uCam.xy) * uLens + uShift * w, w * 1.0408 - 6.1224, w); }
`;
/** The light on a surface: the world mirrored, the world blurred. */
export const LIGHT = `${ROUND}
uniform sampler2D uWorld;
/** How much of the world's light it takes to light a thing: a lamp is far brighter to look at than what it lights. */
uniform float uGives;
vec3 seen(vec3 d, float blur) { return textureLod(uWorld, spot(d), blur).rgb; }
/** Seen from this place on the eye, not from its middle: what is near, the lashes and lids, moves against what is far. */
vec3 from(vec3 p, vec3 d) { vec3 o = p - vec3(0., 0., 11.5); float b = dot(o, d); return normalize(o + d * (sqrt(max(b * b - dot(o, o) + 196., 1.)) - b)); }
vec3 bathed(vec3 n, float blur) { vec3 t = normalize(cross(n, vec3(.31, .9, .2))), b = cross(n, t); return (seen(n, blur) * 1.4 + seen(normalize(n + t), blur) + seen(normalize(n - t), blur) + seen(normalize(n + b), blur) + seen(normalize(n - b), blur)) / 5.4 * uGives; }
float mirror(float c) { return .022 + .978 * pow(clamp(1. - c, 0., 1.), 5.); }
`;

// The world's light on something smooth and pale, the white of the eye, where every kink in it would show: gathered so
// softly that it has none, once for every way the surface can face.
export const PALE = `${HEAD}${LIGHT}
in vec2 vUv; out vec4 c;
vec3 broad(vec3 d) { const float N = 24.; vec2 q = spot(d) * N - .5, i = floor(q), f = q - i, f2 = f * f, f3 = f2 * f; vec2 a = (1. - 3. * f + 3. * f2 - f3) / 6., b = (4. - 6. * f2 + 3. * f3) / 6., e = f3 / 6., c = 1. - a - b - e, u = a + b, v = c + e; vec2 l = (i - .5 + b / u) / N, h = (i + 1.5 + e / v) / N;
  return textureLod(uWorld, l, 6.).rgb * u.x * u.y + textureLod(uWorld, vec2(h.x, l.y), 6.).rgb * v.x * u.y + textureLod(uWorld, vec2(l.x, h.y), 6.).rgb * u.x * v.y + textureLod(uWorld, h, 6.).rgb * v.x * v.y; }
vec3 pale(vec3 n) { vec3 t = normalize(cross(n, vec3(.31, .9, .2))), b = cross(n, t); return (broad(n) * 1.4 + broad(normalize(n + t * .9)) + broad(normalize(n - t * .9)) + broad(normalize(n + b * .9)) + broad(normalize(n - b * .9))) / 5.4 * uGives; }
void main() { c = vec4(pale(way(vUv)), 1.); }`;

const LIDS = `${HEAD}${LID}${CAST}
uniform float uUp; uniform ivec2 uNet;
void main() { int i = gl_VertexID % 6, cell = gl_VertexID / 6; ivec2 c = ivec2(cell % uNet.x, cell / uNet.x) + ivec2(i == 1 || i == 3 || i == 4 ? 1 : 0, i == 2 || i == 4 || i == 5 ? 1 : 0);
  gl_Position = shown(lid(float(c.x) / float(uNet.x) * 2. - 1., cut(float(c.y) / float(uNet.y)), uUp)); }`;
const SKIN = `${HEAD}uniform float uAmbient; out vec4 c; void main() { c = vec4(vec3(.13, .066, .052) * uAmbient, 1.); }`;

const LASHES = `${HEAD}${LID}${CAST}
uniform sampler2D uHairs; uniform int uSteps; uniform float uTall; out float vX; out float vS; out vec2 vWide;
void main() { vec4 a = texelFetch(uHairs, ivec2(gl_InstanceID, 0), 0), b = texelFetch(uHairs, ivec2(gl_InstanceID, 1), 0), k = texelFetch(uHairs, ivec2(gl_InstanceID, 2), 0);
  float up = k.w, s = float(gl_VertexID / 2) / float(uSteps), e = float(gl_VertexID & 1) * 2. - 1.; vec3 m = rim(a.x, up), n = normalize(m), t = normalize(rim(a.x + .004, up) - rim(a.x - .004, up)), away = normalize(cross(n, t)) * up, root = lid(a.x, a.yz, up);
  vec3 go = normalize(n * b.x + away * b.y + t * b.z), p = root + a.w * (go * s + (away * b.w - n * .12) * s * s) + t * k.x * s * s * .9;
  vec3 q = root + a.w * (go * (s + .02) + (away * b.w - n * .12) * (s + .02) * (s + .02)) + t * k.x * (s + .02) * (s + .02) * .9;
  // Thick for most of its length, then quickly to nothing.
  float r = k.z * pow(1. - s, up > 0. ? .62 : .9) * mix(.7, 1., smoothstep(0., .10, s)) + .0015; vec4 P = shown(p), Q = shown(q); vec2 d = normalize(Q.xy - P.xy + 1e-7), side = vec2(-d.y, d.x);
  float scale = 1. / length(p - vec3(0., 0., 11.5)) / WIDE, soft = .02 + 1.1 / uTall / scale, wide = r + soft;
  P.xy += side * e * wide * scale; gl_Position = P; vX = e * wide; vWide = vec2(r, soft); vS = s; }`;
const LASH = `${HEAD}
in float vX; in float vS; in vec2 vWide; out vec4 c;
void main() { float r = vWide.x, w = vWide.y, cover = clamp((r + w - abs(vX)) / (2. * min(r, w) + 1e-5), 0., 1.) * min(1., r / w * 1.15); cover = smoothstep(0., 1., cover) * smoothstep(.0, .14, vS); c = vec4(vec3(.004) * cover, cover); }`;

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

function hairs(): number[][] {
  const roll = chance(5), out: number[][] = [[], [], []], between = (a: number, b: number) => a + (b - a) * roll();
  for (const [up, count, long, thick] of [[-1, 118, 3.1, 0.015], [1, 176, 10.8, 0.029]]) {
    // They stand in small companies. Those of one company bend the same way and meet at the tips.
    const apart = 1.76 / count;
    let u = -0.88, left = 0, middle = 0, side = 0, reach = 1, lift = 0;
    for (let k = 0; k < count; k++) {
      if (left-- <= 0) { left = Math.floor(between(1, 5)); u += apart * between(0.5, 1.5); middle = u + (left * apart * 0.7) / 2; side = between(-0.5, 0.5); reach = between(0.7, 1.08); lift = between(-0.1, 0.12); }
      u += apart * between(0.45, 0.85);
      const s = Math.sin(u * 1.38), edge = 1 - 0.42 * Math.abs(s) ** 3, first = up > 0 ? 1 : 0.8;
      out[0].push(u, 0.62 + 0.18 * roll(), 0.10 + 0.24 * roll(), long * edge * reach * between(0.8, 1.05) * first);
      if (up > 0) out[1].push(0.80, -0.22 + lift + 0.08 * roll(), s * 0.60 + side * 0.34 + between(-0.05, 0.05), 1.0 + lift + 0.12 * roll());
      else out[1].push(0.86, 0.16 + lift + 0.1 * roll(), s * 0.62 + side * 0.3 + between(-0.06, 0.06), 0.56 + 0.2 * roll());
      out[2].push((middle - u) * 18 * (up > 0 ? between(0.75, 1.15) : between(0.3, 0.8)), roll(), thick * between(0.75, 1.2), up);
    }
  }
  return out;
}

export type Lids = { draw(gl: WebGL2RenderingContext, set: (p: Program) => void): void; lashes: Lids["draw"] };
/** The lids, and then the lashes over them, as the eye has them before it. */
export function lids(gl: WebGL2RenderingContext): Lids {
  const skinned = program(gl, LIDS, SKIN), lash = program(gl, LASHES, LASH);
  // The lid cut through, from under its edge: out from the eye, and away from the opening.
  const CUT = [[-0.5, 0.6], [-0.25, 0.30], [0.0, 0.05], [0.20, -0.02], [0.42, 0.01], [0.62, 0.11], [0.76, 0.30], [0.87, 0.62], [1.00, 1.15], [1.25, 2.1], [1.65, 3.7], [2.1, 6.2], [2.7, 9.5], [3.5, 13]].flat();
  const rows = hairs(), hair = table(gl, rows), count = rows[0].length / 4;
  return {
    draw(gl, set) {
      skinned.use(); set(skinned);
      gl.uniform2fv(skinned.at("uCut"), CUT); gl.uniform2i(skinned.at("uNet"), 110, 44);
      for (const up of [1, -1]) (gl.uniform1f(skinned.at("uUp"), up), gl.drawArrays(gl.TRIANGLES, 0, 110 * 44 * 6));
    },
    lashes(gl, set) {
      lash.use(); set(lash); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, hair);
      gl.uniform1i(lash.at("uHairs"), 5); gl.uniform2fv(lash.at("uCut"), CUT); gl.uniform1i(lash.at("uSteps"), 22);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 46, count);
    },
  };
}
