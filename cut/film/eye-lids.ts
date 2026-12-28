// What holds the eye: the two lids with their wet inner rims, the skin with its fine net of lines, the lashes, and the
// line of tears between lid and eye. The lids lie on the ball and go with it: when it looks up they lift, and where the
// cornea passes under them they swell.

import { HEAD, program, type Program } from "./stage.ts";
import { NOISE, chance } from "./eye-iris.ts";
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
uniform float uUp; uniform ivec2 uNet; out vec3 vAt; out vec3 vOut; out vec3 vAlong; out vec4 vSkin;
void main() { int i = gl_VertexID % 6, cell = gl_VertexID / 6; ivec2 c = ivec2(cell % uNet.x, cell / uNet.x) + ivec2(i == 1 || i == 3 || i == 4 ? 1 : 0, i == 2 || i == 4 || i == 5 ? 1 : 0);
  float u = (float(c.x) / float(uNet.x)) * 2. - 1., v = pow(float(c.y) / float(uNet.y), 1.); vec2 k = cut(v); vec3 p = lid(u, k, uUp);
  vec3 du = lid(u + .004, k, uUp) - lid(u - .004, k, uUp), dv = lid(u, cut(v + .006), uUp) - lid(u, cut(v - .006), uUp);
  vAt = p; vOut = normalize(cross(du, dv)) * uUp; vAlong = normalize(du); vSkin = vec4(u * 18., k, v); gl_Position = shown(p); }`;

const SKIN = `${HEAD}${NOISE}${BODY}${LIGHT}
in vec3 vAt; in vec3 vOut; in vec3 vAlong; in vec4 vSkin; uniform vec3 uCam; uniform bool uInward; uniform sampler2D uSkin; uniform float uUp, uAmbient, uOpen; out vec4 c;
void main() { if (uInward) { c = vec4(vec3(.13, .066, .052) * uAmbient, 1.); return; }
  vec3 n = normalize(vOut), t = normalize(vAlong - n * dot(vAlong, n)), b = cross(n, t), v = normalize(uCam - vAt); float a = vSkin.z, out_ = vSkin.y, along = vSkin.x;
  // The rim is wet and rose; past the row of lashes it is skin, nearer than what the lens is set for, and so it is soft.
  float skin = smoothstep(.10, .85, a), wet = 1. - smoothstep(.02, .42, a), soft = max(log2(max(uOpen * (vAt.z - 11.) / uCam.z, .012) * 1024. / 9. * .55), 2.6);
  vec2 q = vec2(along, (a + out_) * uUp + (uUp > 0. ? 0. : 40.)); vec4 net = textureLod(uSkin, q / 9., soft), wide = textureLod(uSkin, q / 23. + .37, soft - .6);
  vec2 slope = (net.xy * .42 + wide.xy * .22) * skin * smoothstep(.45, 1.2, a); vec3 m = normalize(n - t * slope.x - b * uUp * slope.y);
  float tone = many(vec2(along * .32, a * .45 + 20.)), blood = many(vec2(along * .7, out_ * 1.2 + a * 1.4));
  vec3 flesh = mix(vec3(.94, .56, .51), vec3(.86, .43, .41), smoothstep(.3, .75, blood)), hide = mix(vec3(.86, .60, .475), vec3(.78, .49, .385), tone) * mix(.93, 1.03, net.b);
  // Where the lashes stand the skin is a little darker and warmer.
  vec3 body = mix(flesh, hide, skin) * mix(vec3(1), vec3(.70, .50, .46), exp(-pow((a - .40) / .34, 2.)) * .8);
  // Red goes farther under the skin than green and blue, so where the light turns away it stays warm.
  vec3 deep = bathed(normalize(mix(m, n, .75)), 7.2), near = bathed(m, 6.4); vec3 light = vec3(deep.r * .75 + near.r * .25, mix(near.g, deep.g, .35), mix(near.b, deep.b, .22));
  float shut = mix(.52, 1., smoothstep(-.1, .7, out_)) * mix(.80, 1., smoothstep(.1, 1.6, a));
  float f = mirror(dot(m, v)); vec3 r = reflect(-v, m), shine_ = (seen(from(vAt, r), mix(6.8, 5.6, wet)) * f * mix(.9, 3.2, wet) + seen(from(vAt, r), 7.4) * (f + .012) * .8 * skin) * uGives * 2.4;
  float most = max(shine_.r, max(shine_.g, shine_.b)); vec3 shine = shine_ / (1. + most * mix(4.5, .6, wet));
  // Blood lights it from within a little, wherever it is turned away.
  light += vec3(.15, .085, .078) * uAmbient * mix(1., .3, skin);
  // One lamp, and it is meant for the eye: it takes in the wet rim, and a few millimetres on the face is in the dark. Skin
  // that goes dark goes red first.
  float reach = (.05 + .95 * exp(-max(a - .2, 0.) / .95)) * mix(1., .10, smoothstep(3., 9.5, abs(vAt.x))) * smoothstep(12.2, 8.5, abs(vAt.x)); vec3 falls = pow(vec3(reach), vec3(.96, 1.10, 1.14));
  c = vec4((body * light * shut * .13 + shine * mix(shut, 1., .4) * .8) * falls * min(1., 1.6 / uAmbient), 1.); }`;

const TEARS = `${HEAD}${LID}${CAST}
uniform float uUp; uniform ivec2 uNet; out vec3 vAt; out vec3 vOut; out float vS;
void main() { int i = gl_VertexID % 6, cell = gl_VertexID / 6; ivec2 c = ivec2(cell % uNet.x, cell / uNet.x) + ivec2(i == 1 || i == 3 || i == 4 ? 1 : 0, i == 2 || i == 4 || i == 5 ? 1 : 0);
  float u = (float(c.x) / float(uNet.x)) * 2. - 1., s = float(c.y) / float(uNet.y), a = s * 1.5708, w = (uUp > 0. ? .16 : .34) * (.9 + .12 * sin(u * 9.) * sin(u * 17. + 1.)); vec3 m = rim(u, uUp), n = normalize(m), t = normalize(rim(u + .004, uUp) - rim(u - .004, uUp)), up = normalize(cross(n, t)) * uUp;
  // A hollow quarter of a round: at one side it lies on the eye, at the other on the lid.
  vec2 k = vec2(w * (1. - cos(a)) + .015, -w * (1. - sin(a)) + .03); vAt = lid(u, k, uUp); vOut = normalize(n * cos(a) - up * sin(a)); vS = s; gl_Position = shown(vAt); gl_Position.z -= .0006 * gl_Position.w; }`;
const TEAR = `${HEAD}${LIGHT}
in vec3 vAt; in vec3 vOut; in float vS; uniform vec3 uCam; uniform float uLeft; out vec4 c;
void main() { vec3 n = normalize(vOut), v = normalize(uCam - vAt), r = reflect(-v, n); float f = mirror(max(dot(n, v), 0.)); float side = smoothstep(0., .12, vS) * smoothstep(1., .9, vS);
  c = vec4((min(seen(from(vAt, r), 5.2) * (f * 1.6 + .008), vec3(.8)) * side + bathed(n, 6.) * .035 * side) * mix(1., .10, smoothstep(4., 10.5, abs(vAt.x))) * smoothstep(12., 9.5, abs(vAt.x)), .22 * side) * uLeft; }`;

const LASHES = `${HEAD}${LID}${CAST}
uniform sampler2D uHairs; uniform int uSteps; uniform float uTall, uOpen; out float vX; out float vS; out vec3 vAt; out vec3 vSide; flat out float vTone; out vec2 vWide;
void main() { vec4 a = texelFetch(uHairs, ivec2(gl_InstanceID, 0), 0), b = texelFetch(uHairs, ivec2(gl_InstanceID, 1), 0), k = texelFetch(uHairs, ivec2(gl_InstanceID, 2), 0);
  float up = k.w, s = float(gl_VertexID / 2) / float(uSteps), e = float(gl_VertexID & 1) * 2. - 1.; vec3 m = rim(a.x, up), n = normalize(m), t = normalize(rim(a.x + .004, up) - rim(a.x - .004, up)), away = normalize(cross(n, t)) * up, root = lid(a.x, a.yz, up);
  vec3 go = normalize(n * b.x + away * b.y + t * b.z), p = root + a.w * (go * s + (away * b.w - n * .12) * s * s) + t * k.x * s * s * .9;
  vec3 q = root + a.w * (go * (s + .02) + (away * b.w - n * .12) * (s + .02) * (s + .02)) + t * k.x * (s + .02) * (s + .02) * .9;
  // Thick for most of its length, then quickly to nothing.
  float r = k.z * pow(1. - s, up > 0. ? .62 : .9) * mix(.7, 1., smoothstep(0., .10, s)) + .0015; vec4 P = shown(p), Q = shown(q); vec2 d = Q.xy / Q.w - P.xy / P.w; if (!uInward) d.x *= uLens.y / uLens.x; d = normalize(d + 1e-7); vec2 side = vec2(-d.y, d.x);
  // Nearer than what the lens is set for, it is seen wide and thin.
  float to = length(p - vec3(0., 0., 11.5)), scale = uInward ? 1. / to / WIDE : uLens.y / P.w, soft = uInward ? .02 : max(uOpen * abs(p.z - 11.) / uCam.z, up > 0. ? 0. : .034), px = 1.1 / uTall / scale; float wide = r + soft + px;
  if (!uInward && up < 0.) P = vec4(2., 2., 2., 1.);
  P.xy += side * vec2(uInward ? 1. : uLens.x / uLens.y, 1.) * e * wide * scale * P.w; gl_Position = P; vX = e * wide; vWide = vec2(r, soft + px); vS = s; vAt = p; vTone = k.y; vSide = uInward ? vec3(1, 0, 0) : normalize(vec3(side, 0.)); }`;
const LASH = `${HEAD}${LIGHT}
in float vX; in float vS; in vec3 vAt; in vec3 vSide; flat in float vTone; in vec2 vWide; uniform vec3 uCam; uniform bool uInward; out vec4 c;
void main() { float d = abs(vX), r = vWide.x, w = vWide.y, cover = clamp((r + w - d) / (2. * min(r, w) + 1e-5), 0., 1.) * min(1., r / w * 1.15) ; cover = smoothstep(0., 1., cover) * smoothstep(.0, .14, vS);
  if (uInward) { c = vec4(vec3(.004) * cover, cover); return; }
  vec3 v = normalize(uCam - vAt); float x = clamp(vX / max(r, .4 * w), -1., 1.); vec3 n = normalize(vSide * x * .96 + v * sqrt(1. - x * x * .92)); vec3 q = reflect(-v, n);
  vec3 brown = mix(vec3(.022, .010, .006), vec3(.060, .026, .012), vTone); float root = smoothstep(0., .18, vS);
  // Against the dark they are dark; what shows them is the light along one side.
  vec3 light = (brown * bathed(n, 6.) * mix(.25, .8, root) + min(seen(q, 4.6) * uGives * (mirror(dot(n, v)) * 2.2 + .02), vec3(.30)) * mix(.2, 1., root) * r / (r + w)) * mix(1., .25, smoothstep(5., 11., abs(vAt.x))); c = vec4(light * cover, cover); }`;

// A piece of skin nine millimetres wide that repeats: a net of fine furrows in two sizes, pores where they meet.
const HIDE = `${HEAD}${NOISE}
in vec2 vUv; out vec4 c;
vec3 cells(vec2 p, float n, int k) { vec2 i = floor(p), f = p - i; float a = 9., b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); ivec2 w = ivec2(mod(i + g, n)) + k; vec2 o = g + .15 + .7 * vec2(hash(w), hash(w + 57)) - f; float d = dot(o, o); if (d < a) { b = a; a = d; id = hash(w + 131); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b), id); }
float high(vec2 p) { p = fract(p); vec2 w = p + (vec2(noise(p * 12., 12.), noise(p * 12. + 5., 12.)) - .5) * .03;
  vec3 a = cells(w * vec2(27., 38.), 38., 3), b = cells(w * vec2(64., 82.), 82., 400), d = cells(p * 15., 15., 900); float net = smoothstep(-.05, .55, a.y - a.x) * .46 + smoothstep(-.05, .5, b.y - b.x) * .24 + a.z * .06;
  return net - .55 * smoothstep(.13, .02, d.x) * step(.35, d.z) + .10 * noise(p * 120., 120.); }
void main() { float e = 1. / 1024., h = high(vUv); c = vec4((high(vUv + vec2(e, 0)) - high(vUv - vec2(e, 0))) / (2. * e * 9.) * .11, (high(vUv + vec2(0, e)) - high(vUv - vec2(0, e))) / (2. * e * 9.) * .11, clamp(h * 1.2, 0., 1.), 1.); }`;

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

export type Lids = { draw(gl: WebGL2RenderingContext, set: (p: Program) => void): void; tears: Lids["draw"]; lashes: Lids["draw"]; skin: WebGLTexture };
/** The lids, to be drawn with the depth of the eye; the tears and then the lashes after them, over what is there. */
export function lids(gl: WebGL2RenderingContext): Lids {
  const skinned = program(gl, LIDS, SKIN), tear = program(gl, TEARS, TEAR), lash = program(gl, LASHES, LASH), hide = program(gl, `${HEAD}out vec2 vUv; void main() { vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(vUv * 2. - 1., 0., 1.); }`, HIDE);
  const skin = gl.createTexture()!, to = gl.createFramebuffer()!;
  gl.bindTexture(gl.TEXTURE_2D, skin);
  gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA16F, 1024, 1024);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, to);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, skin, 0);
  gl.viewport(0, 0, 1024, 1024);
  hide.use();
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.deleteFramebuffer(to);
  // The lid cut through, from under its edge: out from the eye, and away from the opening.
  const CUT = [[-0.5, 0.6], [-0.25, 0.30], [0.0, 0.05], [0.20, -0.02], [0.42, 0.01], [0.62, 0.11], [0.76, 0.30], [0.87, 0.62], [1.00, 1.15], [1.25, 2.1], [1.65, 3.7], [2.1, 6.2], [2.7, 9.5], [3.5, 13]].flat();
  const rows = hairs(), hair = table(gl, rows), count = rows[0].length / 4;
  const bind = (at: number, texture: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + at); gl.bindTexture(gl.TEXTURE_2D, texture); };
  return {
    skin,
    draw(gl, set) {
      skinned.use(); set(skinned); bind(5, skin);
      gl.uniform1i(skinned.at("uSkin"), 5); gl.uniform2fv(skinned.at("uCut"), CUT); gl.uniform2i(skinned.at("uNet"), 110, 44);
      for (const up of [1, -1]) (gl.uniform1f(skinned.at("uUp"), up), gl.drawArrays(gl.TRIANGLES, 0, 110 * 44 * 6));
    },
    tears(gl, set) {
      tear.use(); set(tear);
      gl.uniform2fv(tear.at("uCut"), CUT); gl.uniform2i(tear.at("uNet"), 140, 8);
      for (const up of [1, -1]) (gl.uniform1f(tear.at("uUp"), up), gl.drawArrays(gl.TRIANGLES, 0, 140 * 8 * 6));
    },
    lashes(gl, set) {
      lash.use(); set(lash); bind(5, hair);
      gl.uniform1i(lash.at("uHairs"), 5); gl.uniform2fv(lash.at("uCut"), CUT); gl.uniform1i(lash.at("uSteps"), 22);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 46, count);
    },
  };
}
