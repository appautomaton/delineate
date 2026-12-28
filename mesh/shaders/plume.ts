// Tile 03: smoke in real air. The air is a small volume, solved; the smoke in it is three thin sheets, like silk.
//
//   the air       a box of cells, each with its velocity (xyz) and how much smoke is about there (w), kept as slices side
//                 by side in one half-float texture. AIR_* are the steps that move it on.
//   the smoke     a net of points let go one row after another at three slits outside the picture. PLUME_CARRY moves each
//                 of them with the air. Nothing is painted into the cells, so they never show, and a fold is as fine as
//                 the screen.
//   the picture   PLUME_SHEET draws the net into a map of how much of each dye lies before each point. Every mesh of the
//                 net keeps the smoke it was let go with: pulled wide it is thin, and seen along its own surface it is
//                 dense, which is what draws the threads at the folds. PLUME_LOOK turns that map into colour.
//
// The numbers are in plume.ts. What drives all this is air.ts.

import { COMMON_GLSL } from "./common.ts";
import { AIR, NET, WAVES } from "../plume.ts";

const HEAD = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;

const { cells: [NX, NY, NZ], across: COLS, cell: CELL, low } = AIR;
const f = (v: number): string => (Number.isInteger(v) ? `${v}.` : `${v}`);

/** The cell being drawn. */
const HERE = /* glsl */ `
ivec3 here() { ivec2 q = ivec2(gl_FragCoord.xy); return ivec3(q % N.xy, q.y / N.y * ${COLS} + q.x / N.x); }
`;

// Where a cell lies in the texture, and how the air is read there.
const BOX = /* glsl */ `
const ivec3 N = ivec3(${NX}, ${NY}, ${NZ});
const float CELL = ${f(CELL)};
const vec3 LOW = vec3(${low.map(f).join(", ")});
ivec2 at(ivec3 c) { return ivec2(c.z % ${COLS} * N.x + c.x, c.z / ${COLS} * N.y + c.y); }
vec3 placeOf(ivec3 c) { return LOW + (vec3(c) + .5) * CELL; }
/** A cell; outside the box, the nearest one in it. */
vec4 cell(sampler2D t, ivec3 c) { return texelFetch(t, at(clamp(c, ivec3(0), N - 1)), 0); }
const vec2 WHOLE = vec2(${NX * COLS}, ${NY * Math.ceil(NZ / COLS)});
vec4 slice(sampler2D t, vec2 g, int z) { z = clamp(z, 0, N.z - 1); return textureLod(t, (vec2(z % ${COLS}, z / ${COLS}) * vec2(N.xy) + clamp(g, vec2(.5), vec2(N.xy) - .5)) / WHOLE, 0.); }
/** The air at a place, measured in cells, straight from one to the next. */
vec4 plain(sampler2D t, vec3 g) { float z = clamp(g.z - .5, 0., float(N.z - 1)), k = floor(z); return mix(slice(t, g.xy, int(k)), slice(t, g.xy, int(k) + 1), z - k); }
/** The same, but smooth in its slope and in how the slope turns, so that no cell shows in what it carries. */
vec4 smoothly(sampler2D t, vec3 g) {
  vec3 q = g - .5, k = floor(q), x = q - k, y = 1. - x;
  vec3 a = y * y * y / 6., b = (4. - 6. * x * x + 3. * x * x * x) / 6., c = (4. - 6. * y * y + 3. * y * y * y) / 6., d = x * x * x / 6.;
  vec2 l = k.xy - .5 + b.xy / (a + b).xy, r = k.xy + 1.5 + d.xy / (c + d).xy, w = (a + b).xy; vec4 s = vec4(0);
  for (int i = 0; i < 4; i++) { int z = int(k.z) - 1 + i; float h = i == 0 ? a.z : i == 1 ? b.z : i == 2 ? c.z : d.z;
    s += h * mix(mix(slice(t, r, z), slice(t, vec2(l.x, r.y), z), w.x), mix(slice(t, vec2(r.x, l.y), z), slice(t, l, z), w.x), w.y); }
  return s;
}
`;

/** Where the air was: each cell takes what the wind brings it. */
export const AIR_BRING = /* glsl */ `${HEAD}${BOX}${HERE}
uniform sampler2D uAir; uniform float uStep; out vec4 o;
void main() { ivec3 c = here(); vec4 v = cell(uAir, c); o = plain(uAir, vec3(c) + .5 - v.xyz * uStep / CELL); }`;

/** How the air turns, about each axis (xyz), and how strongly (w). */
export const AIR_TURN = /* glsl */ `${HEAD}${BOX}${HERE}
uniform sampler2D uAir; out vec4 o;
void main() { ivec3 c = here(); const ivec2 e = ivec2(1, 0);
  vec3 x = (cell(uAir, c + e.xyy) - cell(uAir, c - e.xyy)).xyz, y = (cell(uAir, c + e.yxy) - cell(uAir, c - e.yxy)).xyz, z = (cell(uAir, c + e.yyx) - cell(uAir, c - e.yyx)).xyz;
  vec3 w = vec3(y.z - z.y, z.x - x.z, x.y - y.x) / (2. * CELL); o = vec4(w, length(w)); }`;

// The slits the smoke comes from: closed curves in the plane across the stream, side by side, which never stop changing.
const SLIT = /* glsl */ `
uniform vec4 uSlit[${NET.born}];         // four slow clocks of their own, now and as they stood when each of the last rows was let go
uniform vec4 uMouths[${NET.born * NET.loops}];      // of each slit: its middle, across and in depth, and how wide and how deep it is
uniform float uFrom;                // how far up the stream they lie
/** A place on slit k, u once round, as it stood when row b was let go. */
vec3 slit(int k, float u, int b) { float a = u * ${f(2 * Math.PI)}, h = float(k) * 2.1; vec4 m = uMouths[b * ${NET.loops} + k], c = uSlit[b];
  float n = sin(a) + .30 * sin(3. * a + c.x + h) + .10 * sin(5. * a + c.z - h), z = cos(a) + .42 * sin(2. * a + c.y - h) + .16 * sin(4. * a + c.w + h);
  return vec3(uFrom, m.x + m.z * n, m.y + m.w * z); }
`;

/** The forces: what bringing it blurred is put back, its eddies are kept alive, the slits blow, warm smoke lifts, the air
    farther on is stirred, and the reader's hand is in it. */
export const AIR_PUSH = /* glsl */ `${HEAD}${BOX}${HERE}${SLIT}
uniform sampler2D uAir, uNew, uTurn; uniform float uStep;
uniform vec4 uWind;      // the still wind along the stream; how much faster the slits blow; how fast they turn it; how fast smoke cools
uniform vec4 uKeep;      // how strongly eddies are kept, how fast small ones rub out, how fast all calms, how warm smoke lifts
uniform vec3 uStirs;     // where the waves begin and are full, and how much of them there is before
uniform vec4 uStirAt[${WAVES.length}], uStirBy[${WAVES.length}];  // each wave: the way it runs and its clock; its push, across it, so that it presses nothing together
uniform vec4 uHand;      // where the hand is, how wide, how much it is there
uniform vec2 uHandGoes;
uniform float uGust;     // a breath: how much harder the waves push for a moment
out vec4 o;
void main() {
  ivec3 c = here(); vec3 p = placeOf(c), g = vec3(c) + .5; const ivec2 e = ivec2(1, 0);
  // Bring it back again: what does not come out as it went in is what the bringing lost.
  vec4 was = cell(uAir, c), v = cell(uNew, c), lo = vec4(1e9), hi = -lo; vec3 way = was.xyz * uStep / CELL; ivec3 k = ivec3(floor(g - way - .5));
  for (int i = 0; i < 8; i++) { vec4 s = cell(uAir, k + ivec3(i & 1, (i >> 1) & 1, i >> 2)); lo = min(lo, s); hi = max(hi, s); }
  v = clamp(v + .5 * (was - plain(uNew, g + way)), lo, hi);

  vec3 n = vec3(cell(uTurn, c + e.xyy).w - cell(uTurn, c - e.xyy).w, cell(uTurn, c + e.yxy).w - cell(uTurn, c - e.yxy).w, cell(uTurn, c + e.yyx).w - cell(uTurn, c - e.yyx).w);
  v.xyz += uStep * uKeep.x * CELL * cross(n / (length(n) + 1e-3), cell(uTurn, c).xyz);
  vec3 beside = (cell(uNew, c + e.xyy) + cell(uNew, c - e.xyy) + cell(uNew, c + e.yxy) + cell(uNew, c - e.yxy) + cell(uNew, c + e.yyx) + cell(uNew, c - e.yyx)).xyz / 6.;
  v.xyz += uKeep.y * (beside - v.xyz) + uStep * uKeep.z * (vec3(uWind.x, 0, 0) - v.xyz);
  v.y += uStep * uKeep.w * v.w;
  vec3 stir = vec3(0); for (int i = 0; i < ${WAVES.length}; i++) stir += uStirBy[i].xyz * cos(dot(uStirAt[i].xyz, p) + uStirAt[i].w);
  v.xyz += uStep * stir * mix(uStirs.z, 1. + uGust, smoothstep(uStirs.x, uStirs.y, p.x));

  // Before the picture begins the stream is as the slits give it.
  float jet = 0.; for (int i = 0; i < ${NET.loops}; i++) { vec2 q = (p.yz - uMouths[i].xy) / (uMouths[i].zw * 1.25); jet = max(jet, exp(-pow(dot(q, q), 1.5))); }
  float give = .5 * (1. - smoothstep(uFrom + .02, uFrom + .14, p.x));
  v = mix(v, vec4(uWind.x + uWind.y * jet, uWind.z * jet * vec2(-p.z, p.y - uMouths[1].x), jet), give);

  // The air inside the hand goes where the hand goes. The hand is round in depth too, so what is before and behind it goes by.
  float hand = .7 * smoothstep(uHand.z * 1.2, uHand.z * .7, length(vec3(p.xy - uHand.xy, p.z * .8))) * uHand.w; v.xyz = mix(v.xyz, vec3(uHandGoes, 0), hand);

  // The box is open: near its walls the air calms to the wind.
  vec3 rim = min(p - LOW, LOW + vec3(N) * CELL - p); float wall = smoothstep(0., .16, min(rim.y, rim.z)) * smoothstep(0., .2, rim.x);
  v.xyz = mix(mix(v.xyz, vec3(uWind.x, 0, 0), .08), v.xyz, wall); v.w *= mix(.9, 1., wall) * exp(-uStep * uWind.w);
  o = v;
}`;

/** How much more air leaves a cell than comes in (y), beside the last pressure (x), which is nearly right already. */
export const AIR_SWELL = /* glsl */ `${HEAD}${BOX}${HERE}
uniform sampler2D uAir, uPress; out vec4 o;
void main() { ivec3 c = here(); const ivec2 e = ivec2(1, 0);
  float d = cell(uAir, c + e.xyy).x - cell(uAir, c - e.xyy).x + cell(uAir, c + e.yxy).y - cell(uAir, c - e.yxy).y + cell(uAir, c + e.yyx).z - cell(uAir, c - e.yyx).z;
  o = vec4(cell(uPress, c).x, .5 * d * CELL, 0, 0); }`;

const PRESS = /* glsl */ `
uniform sampler2D uPress;
/** Pressure; outside the box there is none. */
float press(ivec3 c) { return any(lessThan(c, ivec3(0))) || any(greaterThanEqual(c, N)) ? 0. : texelFetch(uPress, at(c), 0).x; }
`;
/** One step towards the pressure that lets as much out of each cell as comes in. */
export const AIR_PRESS = /* glsl */ `${HEAD}${BOX}${HERE}${PRESS}
out vec4 o;
void main() { ivec3 c = here(); const ivec2 e = ivec2(1, 0); vec2 m = texelFetch(uPress, at(c), 0).xy;
  float s = press(c + e.xyy) + press(c - e.xyy) + press(c + e.yxy) + press(c - e.yxy) + press(c + e.yyx) + press(c - e.yyx);
  o = vec4((s - m.y) / 6., m.y, 0, 0); }`;
/** The air, pushed by that pressure. */
export const AIR_EASE = /* glsl */ `${HEAD}${BOX}${HERE}${PRESS}
uniform sampler2D uAir; out vec4 o;
void main() { ivec3 c = here(); const ivec2 e = ivec2(1, 0); vec4 v = texelFetch(uAir, at(c), 0);
  v.xyz -= .5 / CELL * vec3(press(c + e.xyy) - press(c - e.xyy), press(c + e.yxy) - press(c - e.yxy), press(c + e.yyx) - press(c - e.yyx)); o = v; }`;

/** Moves the net on by one picture. Rows lie in a ring: the newest takes the place of the oldest. Beside its place each point
    keeps how whole the sheet still is about it (w): 1 when it is let go, less where the net is pulled apart, and never more
    again. What is torn takes what hangs on it along, so that no rag of smoke is left on its own. */
export const PLUME_CARRY = /* glsl */ `${HEAD}${BOX}${SLIT}
uniform sampler2D uAir, uNet; uniform float uStep;
uniform ivec2 uRows;     // the newest row, and how many are new in this picture
uniform float uSince;    // how long ago the newest was let go
uniform float uSpeed;    // how fast smoke comes out of the slits
uniform vec4 uHand;
out vec4 o;
const int P = ${NET.points}, R = ${NET.rows};
/** The way of a point that was let go so long ago. The youngest glide straight on and are only little by little given to
    the air: rows meet the first pictures at different ages, and any trace of that would grow into teeth along the folds. */
vec3 wind(vec3 p, float age) { return mix(vec3(uSpeed, 0, 0), smoothly(uAir, (p - LOW) / CELL).xyz, smoothstep(.02, .22, age)); }
vec3 on(vec3 p, float age, float dt) { return p + dt * wind(p + .5 * dt * wind(p, age), age + .5 * dt); }
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy); int back = (uRows.x - q.y + R) % R; float age = uSince + float(back) * ${f(NET.every)};
  if (back < uRows.y) { o = vec4(on(slit(q.x / P, float(q.x % P) / float(P), back), 0., age), 1); return; }
  vec4 p = texelFetch(uNet, q, 0); vec3 was = p.xyz; p.xyz = on(was, age - uStep, uStep);
  // No smoke in the hand: it is put out of it by the nearest way.
  vec3 d = vec3(p.xy - uHand.xy, p.z * .8); float l = length(d), r = uHand.z * .95;
  if (l < r) p.xyz += d / max(l, 1e-4) * (r - l) * min(uHand.w * uStep * 14., .3);
  // How far it is to the four points beside it, and how whole the sheet is there.
  int k = q.x / P * P; float du = 0., db = 0., least = 1., near = 0.;
  for (int i = 0; i < 4; i++) {
    int s = (i & 1) * 2 - 1; bool beside = i < 2; if (!beside && (back + s < uRows.y || back + s >= R)) { near += p.w; continue; }
    vec4 n = texelFetch(uNet, beside ? ivec2(k + (q.x - k + s + P) % P, q.y) : ivec2(q.x, (q.y - s + R) % R), 0);
    if (beside) du = max(du, distance(n.xyz, was)); else db = max(db, distance(n.xyz, was)); least = min(least, n.w); near += n.w;
  }
  p.w = min(p.w, 1. - smoothstep(.014, .045, max(du, db)));
  p.w = min(p.w, mix(p.w, min(near * .25, mix(least, 1., .3)), min(uStep * 30., 1.)));
  o = p;
}`;

/** The net as strips between each row and the next, one for each slit. */
export const PLUME_SHEET_VERTEX = /* glsl */ `${HEAD}${BOX}
uniform sampler2D uNet, uAir; uniform int uNewest; uniform float uSince;
uniform vec4 uView;      // the middle of the picture in the stream, and how much of it is seen: half across, half up
uniform vec2 uLean;      // which way the stream runs in the picture
uniform vec4 uRim;       // how far in from the left, right, lower and upper edge of the picture the smoke is whole, half of it being 1
uniform vec3 uLamp;
out vec3 vWay; out vec4 vDye;
const int P = ${NET.points}, R = ${NET.rows};
vec4 spot(int k, int u, int back) { return texelFetch(uNet, ivec2(k * P + (u + P) % P, (uNewest - clamp(back, 0, R - 1) + R) % R), 0); }
void main() {
  int k = gl_InstanceID % ${NET.loops}, u = gl_VertexID >> 1, back = gl_InstanceID / ${NET.loops} + (gl_VertexID & 1);
  vec4 here = spot(k, u, back); vec3 p = here.xyz, l = spot(k, u - 1, back).xyz, r = spot(k, u + 1, back).xyz, n = spot(k, u, back - 1).xyz, f = spot(k, u, back + 1).xyz;
  vec3 a = (r - l) * ${f(NET.points / 2)}, b = (n - f) / ((back == 0 || back == R - 1 ? 1. : 2.) * ${f(NET.every)});
  // Where the net has been pulled so far that it no longer follows the smoke, the longest thread says how thin that is.
  float du = max(distance(r, p), distance(l, p)), db = max(distance(n, p), distance(f, p));
  float pull = max(du * ${f(NET.points)} / max(length(a), 1e-5), 1.) * max(db / ${f(NET.every)} / max(length(b), 1e-5), 1.);
  vec3 w = cross(a, b); float wide = length(w), age = uSince + float(back) * ${f(NET.every)}, life = ${f(NET.rows * NET.every)};
  // As much smoke as it was let go with, on as much sheet as there is now.
  float thin = .105 / max(wide * pull * pull, .08) * (1. - smoothstep(.7 * life, .97 * life, age)) * here.w * here.w;
  vWay = w / max(wide, 1e-6);
  // Each plume is of one dye, and runs on into the next round its edge.
  float about = float(u % P) / float(P) * 6.2831853, t = float(k) + .85 * sin(about + float(k)); vec3 dye = max(1. - abs(vec3(0, 1, 2) - t), 0.) + max(vec3(-t, 0, t - 2.), 0.); dye /= dye.x + dye.y + dye.z;
  // How much smoke lies between here and the lamp.
  float shade = 0.; for (int i = 1; i <= 4; i++) shade += plain(uAir, (p + uLamp * (.05 * float(i)) - LOW) / CELL).w;
  vec2 q = p.xy - uView.xy; q = vec2(q.x * uLean.x - q.y * uLean.y, q.x * uLean.y + q.y * uLean.x) / (uView.zw * (1. - .22 * p.z));
  // The smoke comes out of the bare ground and goes back into it before the edge of the picture, each thread at a place of its own.
  vec4 rim = (vec4(1. + q.x, 1. - q.x, 1. + q.y, 1. - q.y) - vec4(.03, .13, .05, .05)) / uRim - (.5 + .5 * sin(about * vec4(1, 1, 2, 2) + age * vec4(.9, .7, .5, .6) + float(k) * vec4(2.1, 4, 1, 3))) * 1.1;
  rim = smoothstep(0., 1., rim); thin *= rim.x * rim.y * rim.z * rim.w;
  vDye = vec4(dye * thin, exp(-.6 * shade));
  // What no one could see is put far behind the last plane, which cuts it off: such threads are long, and there are many of them.
  gl_Position = vec4(q, thin < 2e-4 ? 1e4 : .999, 1);
}`;
/** How dense the sheet lies there. Seen along its own surface it would be so without end, on a line without breadth. So the
    least angle it is seen at is as wide as that angle changes from one point to the next, or the line would come out as
    beads. */
export const PLUME_SHEET = /* glsl */ `${HEAD}
in vec3 vWay; in vec4 vDye; uniform vec3 uLamp; out vec4 o;
void main() {
  vec3 n = normalize(vWay); float turns = fwidth(n.z), along = 1. / sqrt(n.z * n.z + .02 + .6 * turns * turns), lit = vDye.a * (.25 + .75 * abs(dot(n, uLamp)));
  vec3 d = vDye.rgb * along; o = vec4(d, (d.r + d.g + d.b) * lit); }`;

/** The same map small and tame, for what is soft: the shadow on the paper and the glow in the dark. */
export const PLUME_SOFT = /* glsl */ `${HEAD}
in vec2 vUv; uniform sampler2D uMap; uniform ivec2 uFine; out vec4 o;
void main() { ivec2 q = ivec2(vUv * vec2(textureSize(uMap, 0))) - 2 * uFine; vec4 s = vec4(0);
  for (int i = 0; i < 16; i++) { vec4 m = texelFetch(uMap, clamp(q + ivec2(i & 3, i >> 2) * uFine + (i >> 1 & 1), ivec2(0), textureSize(uMap, 0) - 1), 0); s += m / (1. + .5 * (m.r + m.g + m.b)); } o = s / 16.; }`;

// What the two pictures below have in common: colour, from the smoke before a point.
const LOOK = /* glsl */ `
in vec2 vUv; out vec4 outColor;
uniform vec2 uResCss; uniform float uDpr, uNight, uCornerRadius; uniform vec3 uGround;
uniform vec3 uTake[6], uGive[6];  // the dyes of the palette that is there, and of the one before it
uniform vec3 uTurns;              // how far the new one has come, and which way the stream runs in the picture
${COMMON_GLSL}
int dyes = 0;
vec3 took(vec4 m) { return uTake[dyes] * m.r + uTake[dyes + 1] * m.g + uTake[dyes + 2] * m.b; }
vec3 gave(vec4 m) { return uGive[dyes] * m.r + uGive[dyes + 1] * m.g + uGive[dyes + 2] * m.b; }
/** From how much of each dye lies there (rgb) and how much of that the lamp reaches (a); from the soft map where the shadow
    of the smoke comes from; and from the soft map here, near and wide. */
vec3 dyed(vec4 m, vec4 under, vec4 near, vec4 wide) {
  float all = m.r + m.g + m.b, lit = m.a / max(all, 1e-4); vec3 ground = srgbToLinear(uGround), dye = took(m) / max(all, 1e-4);
  // By day: pigment before white paper. The paper shines through it, with its shadow on it, and the pigment gives back some
  // of the lamp's light in its own colour. Shade is never grey: where the lamp does not reach there is more of the dye.
  vec3 through = ground * exp(-.35 * took(under) - dye * all * mix(1.8, .64, lit)), own = exp(-dye * mix(2.6, .8, smoothstep(.1, .9, lit)));
  vec3 day = mix(through, own, .5 * (1. - exp(-.5 * all)));
  // By night: light in the dark, brightest where the stream breaks. A dim flame is not a grey one: it is deeper in its
  // colour, and a bright one is paler.
  vec2 q = (vUv - vec2(.54, .58)) / vec2(.48, .7); float lamp = .08 + .92 * exp(-dot(q, q));
  float glow = 1. - exp(-2.1 * lamp * all * lit * mix(.5, 1., smoothstep(0., 3., all)));
  vec3 fire = pow(max(gave(m) / max(all, 1e-4), 1e-4), vec3(mix(2., .5, glow * glow * glow))) * pow(max(glow, 1e-5), 1.75);
  vec3 night = ground + fire + (1. - fire) * (.03 * gave(near) + .05 * gave(wide)) * lamp;
  return mix(linearToSrgb(day), linearToSrgb(night), uNight);
}
/** The same, finished. New dyes come down the stream after the old, which are washed out before they come: between two
    palettes there is only bare ground, and never the mud the two would make. */
vec4 look(vec4 m[9], int many, vec4 under, vec4 near, vec4 wide) {
  float along = dot((vUv - .5) * vec2(uResCss.x / uResCss.y, 1), uTurns.yz) / (uResCss.x / uResCss.y * abs(uTurns.y) + abs(uTurns.z)) + .5, fresh = smoothstep(-.16, .16, uTurns.x * 1.32 - .16 - along);
  vec3 col = vec3(0); float is = smoothstep(.45, 1., fresh), was = smoothstep(.55, 0., fresh);
  if (fresh > 0.) for (int i = 0; i < many; i++) col += fresh * dyed(m[i] * is, under * is, near * is, wide * is);
  dyes = 3; if (fresh < 1.) for (int i = 0; i < many; i++) col += (1. - fresh) * dyed(m[i] * was, under * was, near * was, wide * was);
  return vec4(ditherTri(applyCornerMask(col / float(many), uGround, vUv, uResCss, uCornerRadius, uDpr), gl_FragCoord.xy), 1);
}
`;

/** The picture. */
export const PLUME_LOOK = /* glsl */ `${HEAD}${LOOK}
uniform sampler2D uMap, uSoft; uniform ivec2 uFine;
/** The soft map, as wide as lod, smooth. */
vec4 soft(vec2 uv, float lod) { vec2 s = vec2(textureSize(uSoft, int(lod))), q = uv * s - .5, k = floor(q), x = q - k, y = 1. - x;
  vec2 a = y * y * y / 6., b = (4. - 6. * x * x + 3. * x * x * x) / 6., c = (4. - 6. * y * y + 3. * y * y * y) / 6., d = x * x * x / 6., l = (k - .5 + b / (a + b)) / s, r = (k + 1.5 + d / (c + d)) / s, w = a + b;
  return mix(mix(textureLod(uSoft, r, lod), textureLod(uSoft, vec2(l.x, r.y), lod), w.x), mix(textureLod(uSoft, vec2(r.x, l.y), lod), textureLod(uSoft, l, lod), w.x), w.y); }
void main() { ivec2 q = ivec2(vUv * vec2(textureSize(uMap, 0) / uFine)) * uFine; vec4 m[9]; for (int i = 0; i < uFine.x * uFine.y; i++) m[i] = texelFetch(uMap, q + ivec2(i % uFine.x, i / uFine.x), 0);
  outColor = look(m, uFine.x * uFine.y, soft(vUv + vec2(-.028 * uResCss.y / uResCss.x, .05), 3.), soft(vUv, 2.), soft(vUv, 4.)); }`;

/** Where the air cannot be solved, for want of textures that hold fractions: the stream before it breaks. A round sheet seen
    from the side lies thickest at its two edges, so each plume is some pairs of edges that wander, and no more. */
export const PLUME_CALM = /* glsl */ `${HEAD}${LOOK}
uniform float uTime; uniform vec2 uLean;
void main() {
  float wide = uResCss.x / uResCss.y; vec2 p = (vUv - .5) * vec2(wide, 1); p = vec2(p.x * uLean.x + p.y * uLean.y, p.y * uLean.x - p.x * uLean.y);
  float x = p.x + 1., open = .5 + .5 * smoothstep(0., 2., x); vec4 m = vec4(0);
  for (int i = 0; i < 12; i++) {
    float h = float(i), t = .2 * uTime + 1.7 * h;
    float mid = (h / 11. - .5) * -.42 * open + .07 * open * sin(1.7 * x - t + h) + .05 * open * sin(3.1 * x - 1.6 * t + 2.3 * h), r = .05 + .06 * sin(1.3 * x - 1.1 * t + 4.7 * h) * open + .02 * sin(4.1 * x + t);
    float broad = sqrt(r * r + 1.6e-5), s = (p.y - mid) / broad, e = 1. / (broad * uResCss.y * uDpr), thick = smoothstep(1. + e, 1. - e, abs(s)) * .3 / sqrt(max(1. - s * s, 0.) + .03 + e) * .05 / max(broad, .02);
    vec2 rim = smoothstep(0., 1., (.5 - abs(vUv - .5)) / vec2(.2, .16) - (.5 + .5 * sin(2.4 * h + 3. * s + vec2(t, 1))) * .8); thick *= rim.x * rim.y;
    vec3 hue = max(1. - abs(vec3(0, 1, 2) - clamp(h / 5. - .1 + .3 * sin(3.3 * h), 0., 2.)), 0.);
    m += thick * vec4(hue, .55 + .35 * s * r / broad);
  }
  outColor = look(vec4[9](m, m, m, m, m, m, m, m, m), 1, vec4(0), vec4(0), vec4(0));
}`;
