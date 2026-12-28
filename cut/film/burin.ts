// The burin: how the film turns cloth into an engraving. There is no tone in the picture, only thread or dark.
//
// 0. The cloth comes in as a small table and is laid out in full on the graphics card.
// 1. The light looks at the cloth and keeps how far it sees (a depth map).
// 2. The light is worked out on the cloth itself, one value to each of its nodes: how much reaches it from the one
//    lamp, softened by the lamp's size; how open it lies to the room; the sheen toward the eye. Because it lies on the
//    cloth and not on the screen, a line swells and thins along its thread and never crawls.
// 3. The cloth is drawn. Its weft is the first family of lines and its warp the second, each as wide as the light
//    asks. The dark is never grey: every other line runs out to a point, then every other of the rest, and those that
//    are left hold the form. In full light the gaps shut the same way, all but every fourth. The warp comes in only
//    where the light is strong and there is room to see it.
//
// Colour is mixed in linear light and the edges are taken four times over, so a line one pixel wide keeps its weight
// as it moves.

import type { Packed } from "./reel.ts";
import { FAR, type Camera, type M4, type V3, rays, unit, view } from "./space.ts";

/** What the burin draws as cloth. It comes in as little as will do, and is laid out in full on the graphics card. */
export type Sheet =
  /** As it is. */
  | { kind: "plain"; cols: number; rows: number; at: Float32Array }
  /** Packed; and if it is the sky, set out by distance. */
  | { kind: "packed"; net: Packed; sky?: boolean }
  /** The veil at rest; how far it stands from there, on a wider net; how the drones tremble in it; how far she has
      breathed in, at the lips and at the throat; and how deep she has gone down, when the floor goes. */
  | { kind: "veil"; rest: Packed; moved?: Packed; tremble?: { apart: number; turns: number }; breath?: [number, number]; sunk?: number }
  /** Threads near enough to have a body: `cols` points to each of `rows`, x y z and half its thickness; rolled into
      yarn and twisted, so many turns from end to end. */
  | { kind: "yarn"; cols: number; rows: number; path: Float32Array; twist: number };

/** How many rows of nodes go round a yarn, and how many more overlap where it closes. */
const ROUND = 14;
const LAP = 2;
const PER = ROUND + 2 * LAP + 1;
/** The count of lines that sets `n` fibres round a yarn; a multiple of 8, so they meet where it closes. */
export const fibres = (n: number) => (n * (PER - 1)) / ROUND;
/** A packed cloth is laid out on a net twice as fine as it is kept on, so that its light and shade have room. */
const FINER = 2;
/** The nodes a sheet has once it is laid out, and how many rows of them make one form. */
const nodes = (s: Sheet): [number, number, number] =>
  s.kind === "yarn" ? [s.cols, s.rows * PER, PER] : s.kind === "plain" ? [s.cols, s.rows, s.rows] : s.kind === "packed" ? [s.net.cols * FINER - 1, s.net.rows * FINER - 1, s.net.rows * FINER - 1] : [s.rest.cols, s.rest.rows, s.rest.rows];

/** Free threads, each one line whatever its distance: `cols` points to each of `rows` threads, x y z and how wide it is
    drawn there, in thousandths of the picture's height. `dark` ones are what sets another off. */
export type Hairs = { cols: number; rows: number; at: Float32Array; red?: boolean; dark?: boolean };

export type Light = {
  /** Where it comes from. */
  from: V3;
  /** Its strength, and how far it reaches round a form's shoulder. */
  key: number;
  wrap: number;
  /** How broad the lamp is: the softness of a shadow's edge, as a share of the distance it is thrown. */
  size: number;
  /** What the dark gives back. */
  fill: number;
  /** The thread's own sheen, and how tight it is. */
  sheen: number;
  gloss: number;
  /** What comes through the cloth when the lamp is behind it. */
  through: number;
  /** The ball of space it takes in, for its shadows. */
  about: V3;
  radius: number;
  /** It falls in a pool: full inside the first distance from `pool`, spent at the second. */
  pool: V3;
  reach: [number, number];
  /** The room's openness to the dark, bent: higher holds more in the hollows black. */
  depth: number;
};

export type Weave = {
  /** Threads across the whole cloth: weft lines, then warp lines. */
  weft: number;
  warp: number;
  /** The thinnest whole line, and the narrowest whole gap, as shares of the spacing. */
  fine: number;
  gap: number;
  /** How plainly one thread passes over the next, 0 to 1. */
  over: number;
  /** The light at which the warp begins, and how strong it gets. */
  cross: number;
  second: number;
  /** The closest the lines may stand on the plate, in thousandths of the picture's height. */
  finest: number;
  /** The one red thread: a weft line, counted from the first, or none; and how wide it lies, in spacings. */
  red?: number;
  redWide?: number;
  /** It is drawn whole even where a fold stands before it. */
  redOver?: boolean;
  /** All of it is the red thread. */
  whole?: boolean;
  /** The bend from light to line: above 1 opens the darks out. */
  bend: number;
  /** What has been drawn out of it: every weft line before this one is gone, and those next to go are on their way,
      toward the place across the cloth where they leave it, 0 to 1. */
  gone?: [number, number];
};

export type Shot = { cloths: { sheet: Sheet; weave: Weave }[]; hairs?: Hairs[]; camera: Camera; light: Light; clay?: boolean };

export const DARK: V3 = [0.0021, 0.0021, 0.0024];
export const BONE: V3 = [0.86, 0.825, 0.76];
export const RED: V3 = [0.7, 0.045, 0.022];

const SHADOW = 2048;

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
`;

// The cloth read as a smooth surface between its nodes: a cubic B-spline, which also takes the grid's own grain off.
const CLOTH = `
uniform sampler2D uCloth; uniform int uPer;                                            // the rows that make one form
vec3 node(ivec2 q, int one) { ivec2 low = ivec2(0, one * uPer); return texelFetch(uCloth, clamp(q + low, low, low + ivec2(textureSize(uCloth, 0).x, uPer) - 1), 0).xyz; }
vec4 cubic(float t) { float s = 1. - t; return vec4(s * s * s, 3. * t * t * t - 6. * t * t + 4., 3. * s * s * s - 6. * s * s + 4., t * t * t) / 6.; }
vec3 cloth(vec2 uv, int one) {
  vec2 g = uv * vec2(textureSize(uCloth, 0).x - 1, uPer - 1); ivec2 i = ivec2(floor(g)); vec2 f = g - vec2(i);
  vec4 a = cubic(f.x), b = cubic(f.y); vec3 s = vec3(0);
  for (int y = 0; y < 4; y++) { vec3 r = vec3(0); for (int x = 0; x < 4; x++) r += a[x] * node(i + ivec2(x - 1, y - 1), one); s += b[y] * r; }
  return s;
}`;
const CUT = `
uniform ivec2 uFine;                                                                  // how finely the surface is cut into triangles
int form() { return gl_InstanceID / uFine.y; }
vec2 corner() { return vec2(float(gl_VertexID >> 1), float(gl_InstanceID % uFine.y + (gl_VertexID & 1))) / vec2(uFine); }
`;

const SHADE_VERTEX = `${HEAD}${CLOTH}${CUT}
uniform mat4 uRays;
void main() { gl_Position = uRays * vec4(cloth(corner(), form()), 1.); }`;

const NOTHING = `${HEAD}void main() {}`;

const WHOLE = `${HEAD}
out vec2 vUv;
void main() { vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(vUv * 2. - 1., 0., 1.); }`;

// Every kind of sheet, laid out as nodes.
const LAY_FRAGMENT = `${HEAD}precision highp isampler2D;
uniform sampler2D uPlain; uniform isampler2D uNet, uMoved; uniform int uKind; uniform float uTwist; uniform vec2 uGrain, uTremble, uBreath; uniform float uSunk; uniform vec4 uFar;
out vec4 laid;
vec4 cubic(float t) { float s = 1. - t; return vec4(s * s * s, 3. * t * t * t - 6. * t * t + 4., 3. * s * s * s - 6. * s * s + 4., t * t * t) / 6.; }
vec3 spline(isampler2D net, vec2 uv) {
  ivec2 most = textureSize(net, 0) - 1; vec2 g = uv * vec2(most); ivec2 i = ivec2(floor(g)); vec2 f = g - vec2(i); vec4 a = cubic(f.x), b = cubic(f.y); vec3 s = vec3(0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) s += a[x] * b[y] * vec3(texelFetch(net, clamp(i + ivec2(x - 1, y - 1), ivec2(0), most), 0).xyz);
  return s;
}
float near(vec2 p, vec2 at, vec2 r) { vec2 d = (p - at) / r; return exp(-dot(d, d)); }
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy); laid = vec4(0, 0, 0, 1);
  if (uKind == 0) { laid.xyz = texelFetch(uPlain, q, 0).xyz; return; }
  if (uKind == 3) {                                                                     // a yarn: round its own middle, and turning as it goes
    int k = q.y / ${PER}, n = textureSize(uPlain, 0).x - 1;
    vec4 p = texelFetch(uPlain, ivec2(q.x, k), 0); vec3 way = normalize(texelFetch(uPlain, ivec2(min(q.x + 1, n), k), 0).xyz - texelFetch(uPlain, ivec2(max(q.x - 1, 0), k), 0).xyz);
    vec3 b = normalize(cross(way, vec3(0, 0, 1))), side = cross(b, way);
    float turn = (float(q.y - k * ${PER} - ${LAP}) / ${ROUND}. + uTwist * float(q.x) / float(n) + fract(float(k) * .381966)) * 6.283185;
    laid.xyz = p.xyz + p.w * (cos(turn) * b + sin(turn) * side); return;
  }
  vec3 p;
  if (uKind == 2) {
    p = vec3(texelFetch(uNet, q, 0).xyz) * uGrain.x;
    vec3 rest = p; vec2 uv = vec2(q) / vec2(textureSize(uNet, 0) - 1);
    if (uGrain.y > 0.) p += spline(uMoved, uv) * uGrain.y;
    float off = smoothstep(.95, 1.5, length((rest.xy - vec2(2.6, -.8)) / vec2(7.2, 10.5)));
    p.z += uTremble.x * off * (.34 * sin(uTremble.y + rest.x * .31 - rest.y * .22) + .2 * sin(uTremble.y * 1.37 + rest.x * .17 + rest.y * .43));
    // She draws the cloth in between her lips and under her nose; then her throat and her breast rise.
    float lips = near(rest.xy, vec2(2.95, -6.15), vec2(1.7, .6)) + .5 * near(rest.xy, vec2(3., -4.5), vec2(1.1, .5));
    p += vec3(.295, 0, .955) * (-uBreath.x * lips) + vec3(0, .12, 1) * uBreath.y * smoothstep(-9.5, -17., rest.y) * near(rest.xy, vec2(1., -20.), vec2(15., 12.));
    // She goes down whole, and the cloth after her from farther and farther round.
    vec2 hole = (rest.xy - vec2(2.3, -1.2)) / (vec2(9., 11.5) * (1. + uSunk * .008)); float in_ = exp(-pow(dot(hole, hole), 1.25));
    p.z -= uSunk * in_; p.xy = mix(p.xy, vec2(2.3, -1.2), .2 * in_ * smoothstep(0., 60., uSunk));
  } else p = spline(uNet, vec2(q) / vec2(2 * textureSize(uNet, 0) - 2)) * uGrain.x;
  if (uFar.x > 0.) {                                                             // overhead as it is; farther off broader, but no higher
    float s = (p.y - uFar.y) * uFar.z, grown = cosh(s) * uFar.x * uFar.z;
    p = vec3(p.x * grown, uFar.x * sinh(s), p.z * pow(grown, uFar.w));
  }
  laid.xyz = p;
}`;

const LIGHT_FRAGMENT = `${HEAD}${CLOTH}
in vec2 vUv;
uniform sampler2D uDepth; uniform sampler2DShadow uLit; uniform mat4 uRays; uniform vec3 uFrom, uEye, uPool; uniform vec2 uReach;
uniform float uRadius, uSize, uKey, uWrap, uFill, uSheen, uGloss, uThrough, uOpen; uniform int uLooks;
out vec4 tone;
vec2 spread(int i, int n) { float r = sqrt((float(i) + .5) / float(n)), a = float(i) * 2.39996; return r * vec2(cos(a), sin(a)); }
float seen(vec3 p, vec3 n) {
  vec3 q = (uRays * vec4(p + n * uRadius * .006, 1.)).xyz * .5 + .5;
  if (any(greaterThan(abs(q - .5), vec3(.48)))) return 1.;                              // past what the lamp's map takes in, nothing is known to stand in its way
  float hidden = 0., deep = 0., wide = clamp(uSize * .25, .004, .05);
  for (int i = 0; i < uLooks; i++) { float d = texture(uDepth, q.xy + spread(i, uLooks) * wide).r; if (d < q.z - .0012) { hidden += 1.; deep += d; } }
  if (hidden < .5) return 1.;
  float thrown = (q.z - deep / hidden) * 2., r = clamp(thrown * uSize * .5, .0012, wide), s = 0.;
  int all = uLooks * 3 / 2; for (int i = 0; i < all; i++) s += texture(uLit, vec3(q.xy + spread(i, all) * r, q.z - .0008 - r * .06));
  return s / float(all);
}
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy); int one = q.y / uPer; q.y -= one * uPer;
  vec2 most = vec2(textureSize(uCloth, 0).x - 1, uPer - 1), uv = vec2(q) / most, e = 1. / most;
  vec3 p = cloth(uv, one), dx = cloth(uv + vec2(e.x, 0), one) - cloth(uv - vec2(e.x, 0), one), dy = cloth(uv + vec2(0, e.y), one) - cloth(uv - vec2(0, e.y), one);
  vec3 v = normalize(uEye - p), n = normalize(cross(dx, dy)); if (dot(n, v) < 0.) n = -n;
  float shut = 0., step_ = length(dx) * .5;                                            // how much of the room its own folds hide from it
  for (int k = 0; k < 12; k++) {
    float a = float(k) * .5236 + .2; vec2 way = vec2(cos(a), sin(a)); float high = 0.;
    for (int j = 1; j <= 8; j++) { float r = pow(1.55, float(j)); vec3 to = node(q + ivec2(round(way * r)), one) - p; float l = length(to);
      high = max(high, dot(to / max(l, 1e-5), n) * (1. - float(j) * .07) * smoothstep(.0, 2., l / step_)); }
    shut += high;
  }
  float open = pow(clamp(1. - shut / 12. * 1.35, 0., 1.), uOpen);
  float face = dot(n, uFrom), lit = pow(clamp((face + uWrap) / (1. + uWrap), 0., 1.), 1.2), vis = seen(p, face > 0. ? n : -n);
  float pool = 1. - smoothstep(uReach.x, uReach.y, length(p - uPool));
  vec3 h = normalize(uFrom + v);
  float shine = pow(max(dot(n, h), 0.), uGloss) * uSheen * smoothstep(-.1, .25, face);
  float t = uKey * lit * mix(.12, 1., vis) * mix(open, 1., .55) + shine * vis;
  t += uThrough * max(-face, 0.) * vis + uFill * open * (.6 + .4 * n.z);
  tone = vec4(t * pool, open, vis, 1.);
}`;

const LINE_VERTEX = `${HEAD}${CLOTH}${CUT}
uniform mat4 uView;
out vec2 vUv; flat out int vOne;
void main() { vUv = corner(); vOne = form(); gl_Position = uView * vec4(cloth(vUv, vOne), 1.); }`;

const LINE_FRAGMENT = `${HEAD}
in vec2 vUv; flat in int vOne;
uniform sampler2D uTone; uniform int uPer; uniform vec2 uCount, uThin; uniform vec3 uDark, uBone, uRed; uniform vec4 uCross;      // over, cross, second, bend
uniform float uMark, uClay, uFinest, uWhole, uOnly, uTruth; uniform vec2 uRedWide, uGone;
out vec4 colour;
const float LEAVING = 70.;                                                            // how many lines are on their way out at once
float rnd(float n, float k) { return fract(sin(n * 12.9898 + k * 78.233) * 43758.5453); }
float tone(vec2 uv) {                                                                 // read smoothly between the nodes
  vec2 most = vec2(textureSize(uTone, 0)), g = uv * vec2(most.x - 1., uPer - 1) + vec2(0, vOne * uPer), i = floor(g), f = g - i, s = 1. - f;
  vec2 a = (s * s * s + 3. * f * f * f - 6. * f * f + 4.) / 6., b = 1. - a;
  vec2 u = (i - 1. + (3. * f * f * f - 6. * f * f + 4.) / 6. / a) + .5, w = (i + 1. + f * f * f / 6. / b) + .5;
  return mix(mix(texture(uTone, w / most).r, texture(uTone, vec2(u.x, w.y) / most).r, a.x),
             mix(texture(uTone, vec2(w.x, u.y) / most).r, texture(uTone, u / most).r, a.x), a.y);
}
// How soon a line gives up as the light goes: every other one first, then every other of those that are left.
float rank(float k) { return mod(k, 2.) > .5 ? .8 : mod(k, 4.) > 1.5 ? .46 : mod(k, 8.) > 3.5 ? .24 : .11; }
// In the highest light every fourth gap stays open, as fine as it can be cut, so that no place burns to bare paper.
float kept(float k) { return mod(k, 4.) < .5 ? .75 : 0.; }
// The width of line k for a tone. No line is ever thinner than the graver can cut, nor any gap: past that, lines die
// or gaps close, each at its own place, each to a point.
float width(float k, float next, float c) {
  float r = mix(rank(k), rank(floor(k * .5 + .25)), next) * (.72 + .56 * rnd(k, 1.));
  float thin = uThin.x * smoothstep(r * .5, r * 1.15, c / uThin.x);
  float shut = uThin.y * max(smoothstep(r * .5, r * 1.15, (1. - c) / uThin.y), mix(kept(k), kept(floor(k * .5 + .25)), next));
  c = mix(thin, c, smoothstep(.9, 1.5, c / uThin.x));
  return 1. - mix(shut, 1. - c, smoothstep(.9, 1.5, (1. - c) / uThin.y));
}
// How much of this pixel a line covers: d from its middle and w wide, in spacings of px pixels.
float ink(float d, float w, float px) { float h = .5 * w * px, m = d * px; return clamp(min(h, m + .5) - max(-h, m - .5), 0., 1.); }

// How much of a weft line is still in the cloth, here: it leaves from both ends toward the place where it is pulled.
float still(float k, float u) {
  float left = (k - uGone.x) / LEAVING + .5 * (rnd(k, 3.) - .5);
  return left > 1. ? 1. : left < 0. ? 0. : smoothstep(0., .02, left * .75 - abs(u - uGone.y));
}

// One family of lines. Where the cloth turns away and they would crowd, every other one is let go and the rest take
// up its light, so the lines never close into grey. Gives the ink, and in at_ the line, its width and how far off it is.
float family(float x, float px, bool across, float second, out vec3 at_) {
  float level = max(0., log2(uFinest / px)), i = floor(level), f = smoothstep(.15, .85, level - i), S = exp2(i), q = x / S;
  float near = floor(q + .5), other = near + (q > near ? 1. : -1.), sum = 0.;
  float count = across ? uCount.y : uCount.x;
  for (int n = 0; n < 2; n++) {
    float k = n == 0 ? near : other, c = pow(clamp(tone(across ? vec2(k * S / count, vUv.y) : vec2(vUv.x, k * S / count)), 0., 1.), uCross.w);
    float b = second * smoothstep(uCross.y, 1., c);
    c = across ? b : 1. - (1. - c) / max(1. - b, .05);
    float w = across && b < .002 ? 0. : width(k, f, clamp(c, 0., 1.));
    w *= mod(k, 2.) > .5 ? 1. - f : 1. + f;
    if (uGone.x > 0.) w *= still(across ? vUv.y * uCount.x : k * S, vUv.x);
    float d = abs(q - k), a = ink(d, w, px * S);
    if (n == 0) at_ = vec3(k * S, w * S, d * S);
    sum += a;
  }
  return min(sum, 1.);
}
void main() {
  if (uGone.x > 0. && vUv.y * uCount.x < uGone.x - LEAVING * .3) discard;
  if (uClay > .5) { colour = vec4(vec3(clamp(tone(vUv), 0., 1.)), 1.); return; }
  vec2 at = vUv * uCount.yx, dx = dFdx(at), dy = dFdy(at), px = 1. / max(vec2(length(vec2(dx.x, dy.x)), length(vec2(dx.y, dy.y))), 1e-5);
  float light = tone(vec2(vUv.x, uMark / uCount.x)), wide = max(uRedWide.y, uFinest * .62 / px.y) * mix(.55, 1., smoothstep(0., .5, light)), r = abs(at.y - uMark);
  if (uOnly > .5) { colour = vec4(uRed, ink(r, wide, px.y)); return; }
  vec3 a, b;
  // The warp shows only where there is room to see it between the weft; smaller, it would be grit.
  float second = uCross.z * smoothstep(3.6, 5.6, px.y / uTruth);
  float A = family(at.y, px.y, false, second, a), B = family(at.x, px.x, true, second, b);
  // One passes over the other, turn about, and the one beneath is cut a little short of it; where they are wide enough.
  float near = smoothstep(6., 9., min(px.x, px.y) / uTruth) * uCross.x, gap = .22;
  if (b.y > 0. && near > 0.) {
    if (mod(a.x + b.x, 2.) > .5) B *= 1. - near * ink(a.z, min(1., a.y + gap), px.y);
    else A *= 1. - near * ink(b.z, min(1., b.y + gap * smoothstep(0., .2, b.y)), px.x);
  }
  vec3 c = mix(uDark, uWhole > .5 ? uRed : uBone, 1. - (1. - A) * (1. - B));
  // The red thread: never thinner than can be seen, set off by a little dark, and narrower where the light leaves it.
  if (uMark >= 0.) {
    c = mix(c, uDark, ink(r, wide + uFinest * .7 / px.y, px.y)); c = mix(c, uRed, ink(r, wide, px.y));
  }
  colour = vec4(c, 1.);
}`;

// A free thread: a ribbon that faces us, as many pixels wide as it is asked to be, with its edges worked out and not guessed.
const HAIR_VERTEX = `${HEAD}
uniform sampler2D uHairs; uniform mat4 uView; uniform vec2 uPlateSize;
out float vSide; flat out float vRow; out float vWide;
vec4 point(int i) { return texelFetch(uHairs, ivec2(clamp(i, 0, textureSize(uHairs, 0).x - 1), gl_InstanceID), 0); }
void main() {
  int i = gl_VertexID >> 1; vec4 p = point(i);
  vec4 a = uView * vec4(point(i - 1).xyz, 1.), b = uView * vec4(p.xyz, 1.), c = uView * vec4(point(i + 1).xyz, 1.);
  vec2 along = (c.xy / c.w - a.xy / a.w) * uPlateSize; along /= max(length(along), 1e-4);
  vWide = p.w * uPlateSize.y / 1000.; float reach = vWide * .5 + 1.; vSide = (gl_VertexID & 1) == 0 ? -reach : reach; vRow = float(gl_InstanceID);
  gl_Position = b + vec4(vec2(-along.y, along.x) * vSide * 2. / uPlateSize * b.w, -.0004 * b.w, 0.);
}`;
const HAIR_FRAGMENT = `${HEAD}
in float vSide; flat in float vRow; in float vWide; uniform vec3 uInk; out vec4 colour;
void main() { float h = vWide * .5, m = abs(vSide); colour = vec4(uInk, clamp(min(h, m + .5) - max(-h, m - .5), 0., 1.)); }`;

const SHOW_FRAGMENT = `${HEAD}
in vec2 vUv; uniform sampler2D uPlate; out vec4 colour;
void main() { vec3 c = texture(uPlate, vUv).rgb; colour = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.); }`;

type Program = { use: () => void; at: (name: string) => WebGLUniformLocation | null };

export class Burin {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  /** How finely the forms are cut into triangles, for a slower machine: 1 is full, 0.5 half as fine each way. */
  detail = 1;
  /** For checks: the same lines drawn this many times larger, to be averaged down and compared. */
  truth = 1;
  #lays: Program;
  #shade: Program;
  #light: Program;
  #line: Program;
  #show: Program;
  #hair: Program;
  #depth: WebGLTexture;
  #depthTo: WebGLFramebuffer;
  #compare: WebGLSampler;
  /** Each cloth of the picture: where its nodes are, and the light on them. */
  #laid: { cloth: WebGLTexture; clothTo: WebGLFramebuffer; tone: WebGLTexture; to: WebGLFramebuffer; cols: number; rows: number }[] = [];
  /** What the sheets come in as, and which table each now holds. */
  #plain: WebGLTexture;
  #net: WebGLTexture;
  #moved: WebGLTexture;
  #held = new Map<WebGLTexture, Int16Array>();
  #hairs: WebGLTexture;
  #plate: WebGLTexture;
  #plateTo: WebGLFramebuffer;
  #edges: WebGLFramebuffer;
  #stores: WebGLRenderbuffer[] = [];
  #size = [0, 0];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" });
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("this browser cannot draw the film");
    this.gl = gl;
    gl.getExtension("OES_texture_float_linear");
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
    this.#lays = this.#program(WHOLE, LAY_FRAGMENT);
    this.#shade = this.#program(SHADE_VERTEX, NOTHING);
    this.#light = this.#program(WHOLE, LIGHT_FRAGMENT);
    this.#line = this.#program(LINE_VERTEX, LINE_FRAGMENT);
    this.#show = this.#program(WHOLE, SHOW_FRAGMENT);
    this.#hair = this.#program(HAIR_VERTEX, HAIR_FRAGMENT);
    this.#hairs = this.#texture(gl.NEAREST);
    this.#plain = this.#texture(gl.NEAREST);
    this.#net = this.#texture(gl.NEAREST);
    this.#moved = this.#texture(gl.NEAREST);
    this.#depth = this.#texture(gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
    this.#depthTo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#depthTo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.#depth, 0);
    this.#compare = gl.createSampler()!;
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.samplerParameteri(this.#compare, k, v);
    this.#plate = this.#texture(gl.NEAREST);
    this.#plateTo = gl.createFramebuffer()!;
    this.#edges = gl.createFramebuffer()!;
    gl.bindVertexArray(gl.createVertexArray());
  }

  #program(vertex: string, fragment: string): Program {
    const { gl } = this;
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error([gl.getProgramInfoLog(program), ...gl.getAttachedShaders(program)!.map((s) => gl.getShaderInfoLog(s))].filter(Boolean).join("\n"));
    const places = new Map<string, WebGLUniformLocation | null>();
    return {
      use: () => gl.useProgram(program),
      at: (name) => {
        if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
        return places.get(name)!;
      },
    };
  }

  #texture(filter: number): WebGLTexture {
    const { gl } = this;
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  #hold(unit: number, texture: WebGLTexture, { cols, rows, at }: Packed): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (this.#held.get(texture) === at) return;
    this.#held.set(texture, at);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB16I, cols, rows, 0, gl.RGB_INTEGER, gl.SHORT, at);
  }

  #lay(k: number, sheet: Sheet): void {
    const { gl } = this;
    const [cols, rows] = nodes(sheet);
    gl.activeTexture(gl.TEXTURE0);
    this.#laid[k] ??= { cloth: this.#texture(gl.NEAREST), clothTo: gl.createFramebuffer()!, tone: this.#texture(gl.LINEAR), to: gl.createFramebuffer()!, cols: 0, rows: 0 };
    const laid = this.#laid[k];
    if (laid.cols !== cols || laid.rows !== rows) {
      Object.assign(laid, { cols, rows });
      for (const [texture, to, inner, type] of [[laid.cloth, laid.clothTo, gl.RGBA32F, gl.FLOAT], [laid.tone, laid.to, gl.RGBA16F, gl.HALF_FLOAT]] as const) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, inner, cols, rows, 0, gl.RGBA, type, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, to);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      }
    }
    const p = this.#lays;
    p.use();
    gl.uniform1i(p.at("uPlain"), 3);
    gl.uniform1i(p.at("uNet"), 4);
    gl.uniform1i(p.at("uMoved"), 5);
    gl.uniform1i(p.at("uKind"), { plain: 0, packed: 1, veil: 2, yarn: 3 }[sheet.kind]);
    gl.uniform4f(p.at("uFar"), 0, 0, 0, 0);
    if (sheet.kind === "plain" || sheet.kind === "yarn") {
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, this.#plain);
      if (sheet.kind === "plain") gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB32F, cols, rows, 0, gl.RGB, gl.FLOAT, sheet.at);
      else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, sheet.cols, sheet.rows, 0, gl.RGBA, gl.FLOAT, sheet.path);
        gl.uniform1f(p.at("uTwist"), sheet.twist);
      }
    } else if (sheet.kind === "packed") {
      this.#hold(4, this.#net, sheet.net);
      gl.uniform2f(p.at("uGrain"), sheet.net.grain, 0);
      if (sheet.sky) gl.uniform4f(p.at("uFar"), FAR.near, FAR.from, FAR.rate, FAR.flat);
    } else {
      const { rest, moved, tremble, breath = [0, 0], sunk = 0 } = sheet;
      gl.uniform1f(p.at("uSunk"), sunk);
      this.#hold(4, this.#net, rest);
      if (moved) this.#hold(5, this.#moved, moved);
      gl.uniform2f(p.at("uGrain"), rest.grain, moved?.grain ?? 0);
      gl.uniform2f(p.at("uTremble"), tremble?.apart ?? 0, (tremble?.turns ?? 0) * 2 * Math.PI);
      gl.uniform2f(p.at("uBreath"), breath[0], breath[1]);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, laid.clothTo);
    gl.viewport(0, 0, cols, rows);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  #fit(): void {
    const { gl, canvas } = this;
    if (this.#size[0] !== canvas.width || this.#size[1] !== canvas.height) {
      this.#size = [canvas.width, canvas.height];
      for (const store of this.#stores.splice(0)) gl.deleteRenderbuffer(store);
      gl.bindTexture(gl.TEXTURE_2D, this.#plate);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.#plateTo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.#plate, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.#edges);
      for (const [format, place] of [[gl.SRGB8_ALPHA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]] as const) {
        const store = gl.createRenderbuffer()!;
        this.#stores.push(store);
        gl.bindRenderbuffer(gl.RENDERBUFFER, store);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, canvas.width, canvas.height);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, place, gl.RENDERBUFFER, store);
      }
    }
  }

  /** Draws a sheet as triangles: each way about as many as the eye can use, whatever its nodes; `coarse`, for the lamp,
      which only casts its shadow, no more than there are nodes. */
  #surface(p: Program, sheet: Sheet, coarse = false): void {
    const { gl } = this;
    const [cols, rows, per] = nodes(sheet);
    const cut = (n: number, want: number) => (n - 1) * (coarse ? 1 : Math.max(1, Math.round((want * this.detail) / n)));
    const spare = !coarse && this.detail > 0.7;
    const fine = sheet.kind === "yarn" ? [(cols - 1) * (spare ? 2 : 1), (per - 1) * (spare ? 1.5 : 1)] : [cut(cols, 1000), cut(per, 850)];
    gl.uniform1i(p.at("uCloth"), 0);
    gl.uniform1i(p.at("uPer"), per);
    gl.uniform2i(p.at("uFine"), fine[0], fine[1]);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (fine[0] + 1) * 2, fine[1] * (rows / per));
  }

  /** Gives everything back to the graphics card. */
  close(): void {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  /** Draws one picture. */
  draw({ cloths, hairs = [], camera, light, clay = false }: Shot): void {
    const { gl, canvas } = this;
    this.#fit();
    gl.activeTexture(gl.TEXTURE0);
    cloths.forEach(({ sheet }, k) => this.#lay(k, sheet));
    const from = unit(light.from);
    const toLight: M4 = rays(from, light.about, light.radius);
    const toView: M4 = view(camera, canvas.width / canvas.height);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#depthTo);
    gl.viewport(0, 0, SHADOW, SHADOW);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    this.#shade.use();
    gl.uniformMatrix4fv(this.#shade.at("uRays"), false, toLight);
    cloths.forEach(({ sheet }, k) => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.#laid[k].cloth);
      this.#surface(this.#shade, sheet, true);
    });
    gl.disable(gl.DEPTH_TEST);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.#depth);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.#depth);
    gl.bindSampler(2, this.#compare);
    const l = this.#light;
    l.use();
    gl.uniform1i(l.at("uCloth"), 0);
    gl.uniform1i(l.at("uDepth"), 1);
    gl.uniform1i(l.at("uLit"), 2);
    gl.uniformMatrix4fv(l.at("uRays"), false, toLight);
    gl.uniform3fv(l.at("uFrom"), from);
    gl.uniform3fv(l.at("uEye"), camera.eye);
    gl.uniform3fv(l.at("uPool"), light.pool);
    gl.uniform2fv(l.at("uReach"), light.reach);
    for (const [name, value] of [["uRadius", light.radius], ["uSize", light.size], ["uKey", light.key], ["uWrap", light.wrap], ["uFill", light.fill],
      ["uSheen", light.sheen], ["uGloss", light.gloss], ["uThrough", light.through], ["uOpen", light.depth]] as const) gl.uniform1f(l.at(name), value);
    cloths.forEach(({ sheet }, k) => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.#laid[k].cloth);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.#laid[k].to);
      const [cols, rows, per] = nodes(sheet);
      gl.viewport(0, 0, cols, rows);
      gl.uniform1i(l.at("uPer"), per);
      // How often the lamp is looked for from each node: a yarn's nodes are many and close, and share the work.
      gl.uniform1i(l.at("uLooks"), sheet.kind === "yarn" ? 12 : this.detail < 0.7 ? 20 : 32);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    gl.bindSampler(2, null);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#edges);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(...DARK, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const d = this.#line;
    d.use();
    gl.uniform1i(d.at("uTone"), 1);
    gl.uniformMatrix4fv(d.at("uView"), false, toView);
    const tall = canvas.height / this.truth;
    gl.uniform3fv(d.at("uDark"), DARK);
    gl.uniform3fv(d.at("uBone"), BONE);
    gl.uniform3fv(d.at("uRed"), RED);
    gl.uniform1f(d.at("uClay"), clay ? 1 : 0);
    cloths.forEach(({ sheet, weave }, k) => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.#laid[k].cloth);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.#laid[k].tone);
      gl.uniform2f(d.at("uCount"), weave.weft, weave.warp);
      gl.uniform2f(d.at("uThin"), weave.fine, weave.gap);
      gl.uniform4f(d.at("uCross"), weave.over, weave.cross, weave.second, weave.bend);
      gl.uniform1f(d.at("uMark"), weave.red ?? -1);
      gl.uniform2f(d.at("uRedWide"), (weave.redWide ?? 0.8) + 0.7, weave.redWide ?? 0.8);
      // However small the picture, the lines are never closer than its pixels can part; and where there are pixels to
      // spare they get more of them, or fine lines beat against the grid and rings show in the greys.
      gl.uniform1f(d.at("uFinest"), Math.max(3.4, Math.min(4.6, tall * 0.005), (weave.finest * tall) / 1000) * this.truth);
      gl.uniform1f(d.at("uTruth"), this.truth);
      gl.uniform1f(d.at("uWhole"), weave.whole ? 1 : 0);
      gl.uniform2f(d.at("uGone"), ...(weave.gone ?? [0, 0]));
      gl.uniform1f(d.at("uOnly"), 0);
      this.#surface(d, sheet);
      if (weave.redOver) {
        gl.uniform1f(d.at("uOnly"), 1);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        this.#surface(d, sheet);
        gl.disable(gl.BLEND);
        gl.enable(gl.DEPTH_TEST);
      }
    });
    if (hairs.length) {
      const h = this.#hair;
      h.use();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.#hairs);
      gl.uniform1i(h.at("uHairs"), 0);
      gl.uniformMatrix4fv(h.at("uView"), false, toView);
      gl.uniform2f(h.at("uPlateSize"), canvas.width, canvas.height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      for (const { cols, rows, at, red, dark } of hairs) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, cols, rows, 0, gl.RGBA, gl.FLOAT, at);
        gl.uniform3fv(h.at("uInk"), dark ? DARK : red ? RED : BONE);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, cols * 2, rows);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.disable(gl.DEPTH_TEST);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.#edges);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.#plateTo);
    gl.blitFramebuffer(0, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.#plate);
    this.#show.use();
    gl.uniform1i(this.#show.at("uPlate"), 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
