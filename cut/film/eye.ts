// The eye. A ball with a clear dome set in it, and behind the dome, in water, the iris. Everything one sees of it is worked
// out from what stands in front of it (eye-world.ts): the shine is that world in a round mirror; the light on the iris is
// that world gathered by the dome; the iris is seen through the dome, bent, with its own depth.

import { HEAD, WHOLE, plate, program, table, type Ask, type Scene } from "./stage.ts";
import { PIECES, REACH, WINDOW } from "./mark-shape.ts";
import { type, word } from "./words.ts";
import { iris } from "./eye-iris.ts";
import { BODY, CAST, LIGHT, PALE, lids } from "./eye-lids.ts";
import { NOISE, chance } from "./eye-iris.ts";
import { skin } from "./eye-skin.ts";
import { ROUND, WORLD, outlooks } from "./eye-world.ts";
import { glances, living, type Glance, type Look } from "./eye-gaze.ts";

const BENT = 1 / 1.336, CAUGHT = 256, LAMPS = 10;
/** The half width of the ring that is left when the rest of the eye has gone dark. */
export const RING = 5.62;
/** One of the mark's measures in the eye's millimetres: its bracket is cut out of the iris round its window. */
export const MM = RING / REACH;

const BALL = `${HEAD}${BODY}${CAST}
uniform mat3 uTurn; uniform ivec2 uNet; out vec3 vAt;
void main() { int i = gl_VertexID % 6, cell = gl_VertexID / 6; ivec2 c = ivec2(cell % uNet.x, cell / uNet.x) + ivec2(i == 1 || i == 3 || i == 4 ? 1 : 0, i == 2 || i == 4 || i == 5 ? 1 : 0);
  float a = float(c.x) / float(uNet.x) * 6.28318530718, b = float(c.y) / float(uNet.y) * 1.75; vec3 d = vec3(sin(b) * cos(a), sin(b) * sin(a), cos(b)); vAt = uTurn * d * swell(d.z); gl_Position = shown(vAt); }`;

const SEEN = `${HEAD}${NOISE}${BODY}${LIGHT}${PIECES}
in vec3 vAt; out vec4 c;
uniform mat3 uTurn; uniform vec3 uCam; uniform float uPupil, uTime, uAll, uWell, uDeep, uBroken, uMild, uMirror, uAlone, uGain, uPale, uEven, uSlit, uMost, uPieced, uColor, uKey; uniform vec4 uSaid; uniform vec3 uHalo; uniform float uWide[3], uBreak, uWordEm, uBelow; uniform vec2 uSlide;
uniform sampler2D uRelief, uOwn, uEvery, uCaught, uFrom, uVeins, uOnPale, uMoves, uWhen, uYouDo;
const float DEEP = .50, LEAD = .92, RING = ${RING.toFixed(3)};
/** The pupil's edge is not a circle, and it is never still. */
float hole(vec2 e, float at) { return uPupil * (1. + .014 * sin(at * 3. + 1. + uTime * .9) + .010 * sin(at * 5. - uTime * 1.3) + .006 * sin(at * 11. + 2.) + .004 * sin(at * 23. + uTime)); }
struct Bed { float r, at, hole; vec2 e, st; };
Bed bed(vec2 p) { Bed b; b.r = max(length(p), 1e-4); b.e = p / b.r; b.at = atan(p.y, p.x); b.hole = hole(b.e, b.at); b.st = vec2(b.at / 6.28318530718, (b.r - b.hole) / (ROOT - b.hole)); return b; }
float lie(float r) { return PLANE + .42 * (1. - r / ROOT); }

vec3 iris(vec3 l, vec3 t, vec2 dx, vec2 dy, out float clear) {
  // Down through the water until the ray meets a strand.
  vec3 p; Bed b; vec4 s; float up = 1., was = 1., high = 0., all_ = 1.; vec2 gx, gy; vec3 a = l; float step_ = 1. / 9.;
  { vec3 q = l + t * ((lie(length(l.xy)) - l.z) / t.z); Bed m = bed(q.xy); vec2 n = vec2(-m.e.y, m.e.x); float k = ROOT - m.hole; gx = vec2(dot(dx, n) / m.r / 6.2832, dot(dx, m.e) / k); gy = vec2(dot(dy, n) / m.r / 6.2832, dot(dy, m.e) / k); }
  float r = length((l + t * ((PLANE + .3 - l.z) / t.z)).xy); vec3 before = l;
  for (int i = 0; i < 9; i++) { up = 1. - float(i) * step_; p = l + t * ((lie(r) + DEEP * (up - .5) - l.z) / t.z); b = bed(p.xy); r = b.r; high = textureGrad(uRelief, b.st, gx, gy).z * step(0., b.st.y); if (high >= up) break; was = high; before = p; }
  { float over = high - up, under = up + step_ - was, f = clamp(under / max(over + under, 1e-4), 0., 1.); p = mix(before, p, f); b = bed(p.xy); }
  clear = smoothstep(.012, -.012, b.st.y);
  s = textureGrad(uRelief, b.st, gx, gy); vec3 own = mix(textureGrad(uOwn, b.st, gx, gy).rgb, textureGrad(uEvery, b.st, gx, gy).rgb, uAll);
  vec2 n2 = vec2(-b.e.y, b.e.x); vec2 rise = n2 * s.x * 25. / (6.2832 * b.r) + b.e * (s.y * 3.9 / (ROOT - b.hole) - .16); vec3 n = normalize(vec3(-rise * 1.25, 1.));
  vec2 at = p.xy / 13.2 + .5; vec3 e = texture(uCaught, at).rgb + seen(vec3(0, 0, 1), 8.) * uGives * .55, d = texture(uFrom, at).rgb; float all = dot(e, vec3(.3, .55, .15)) + 1e-4, one = clamp(length(d) / all, 0., 1.); vec3 to = normalize(d + vec3(0, 0, 1e-4));
  // What stands higher toward the light keeps it off.
  float shade = 1.; vec2 go = to.xy / max(to.z, .25) * DEEP; for (int i = 1; i <= 4; i++) { float f = float(i) * .075; Bed w = bed(p.xy + go * f); float h = textureLod(uRelief, w.st, 1.5).z; shade = min(shade, 1. - smoothstep(.0, .16, h - s.z - f) * .85); }
  float lit = one * 2.4 * pow(max(0., (dot(n, to) + .10) / 1.10), 1.4) * shade + (1. - one) * .45; float gloss = pow(max(dot(n, normalize(to - t)), 0.), 70.) * .55 * shade;
  // Light also goes through the strands, and comes out in their own colour, deeper; and what lies between them is no hole
  // but clear tissue, full of the light that its neighbours let go.
  vec3 haze = mix(textureLod(uOwn, b.st, 4.6).rgb, textureLod(uEvery, b.st, 4.6).rgb, uAll), through = own * own * .45 * (1. - s.z * .5) + haze * .34 * (.5 + .5 * s.w);
  // Until the dome shines its hem is as black as the pupil, and the threads end where they end.
  all_ = .30 + 1.15 * smoothstep(-.9, 1., dot(p.xy, vec2(.42, -.90)) / ROOT);
  float ends = mix(smoothstep(.035, .062, b.st.y + (s.z - .45) * .11), 1., uMirror); return (own * lit * s.w + through + gloss * s.w * (.25 + own)) * e * uGain * ends * mix(all_, 1., smoothstep(0., .6, uAlone)); }

void main() {
  mat3 back = transpose(uTurn); vec3 l = back * vAt, v = normalize(uCam - vAt), lv = back * v; float len = length(l), cs = l.z / len;
  float q = DOME * DOME - SET * SET * (1. - cs * cs), dome = q > 0. ? SET * cs + sqrt(q) : 0., k = clamp(.5 + .5 * (dome - 13.) / .26, 0., 1.);
  vec3 ball = l / len, bulge = normalize(l - vec3(0, 0, SET)), n = normalize(mix(ball, bulge, k)); float rad = length(l.xy);
  float ang = atan(l.y, l.x), wander = .05 * sin(ang * 3. + 2.) + .025 * sin(ang * 7.), edge = rad * (1. + .045 * pow(l.y / max(rad, .1), 2.)) + wander;
  float white = smoothstep(EDGE - .92, EDGE + .02, edge), clear = 0.;
  // Seen down through the dome, for every point, so that the picture knows how fast it changes from one to the next.
  vec3 t = refract(-lv, bulge, ${BENT.toFixed(5)}); vec2 flat_ = (l + t * ((PLANE + .2 - l.z) / t.z)).xy, dx = dFdx(flat_), dy = dFdy(flat_);
  vec3 out_ = vec3(0);
  vec2 lid = rims(vAt.x); float above = lid.x - vAt.y, below = vAt.y - lid.y; float shade = (1. - .94 * exp(-max(above, 0.) / 1.7)) * (1. - .72 * exp(-max(below, 0.) / .8)) * mix(1., .38, smoothstep(5.5, 11.5, abs(vAt.x)));
  // The same lamp as on the skin, high on the left; the lids keep it from what lies close under them.
  float dusk = mix(smoothstep(-.2, 2.6, above) * mix(.35, 1., smoothstep(.0, 1.1, below)), 1., smoothstep(0., .5, uAlone)); vec3 key = normalize(vec3(-.60, .42, .68)); float lamp = pow(max(dot(uTurn * ball, key), 0.), 1.6) * smoothstep(10.5, -8., vAt.x);

  vec3 threads = vec3(0.), inside = vec3(0.);
  if (white < .999) { vec3 i = iris(l, t, dx, dy, clear); threads = i;
    if (clear > .001) {
      // Behind the pupil it is dark, and what goes in is seen once more, small and deep, on its way down.
      Bed b = bed(flat_); vec2 w = flat_ / b.hole; float far = length(w); vec3 dir = normalize(vec3(w * uDeep + t.xy * .6, 1.05)); vec3 fall = mix(seen(dir, 1.2) * .7 + seen(dir, 3.) * .3, seen(dir, .4), uEven); fall = max(mix(vec3(dot(fall, vec3(.3, .55, .15))), fall, 1. + .45 * uEven), 0.);
      inside = fall * uWell * smoothstep(1.02, mix(.60, .96, uEven), far) * .5 + bathed(vec3(0, 0, 1), 6.) * .002;
      // The lens behind it mirrors the world too, faintly.
      inside = (inside + seen(normalize(vec3(-flat_ * .32, 1.)), 2.) * .0035) * uMirror;
      // The words stand still farther down, so they move against the iris when it turns, and its edge can cover them.
      if (uSaid.x > 0.) { vec2 p = (l + t * ((PLANE - uBelow - l.z) / t.z)).xy / uWordEm; float row = clamp(floor(1.5 - p.y / LEAD), 0., 2.), y = p.y - (1. - row) * LEAD + .25, half_ = uWide[int(row)] * .5; vec2 st = vec2(p.x / half_ * .5 + .5, (y + .5) / 1.7), wx = dFdx(p), wy = dFdy(p);
        // In a jump they go farther between two moments than a letter is wide, so each moment is drawn as the way it stands for.
        float d = 0., ink = 0., px = .7 * sqrt(max(dot(wx, wx), dot(wy, wy))), on = row < .5 ? uSaid.x : row < 1.5 ? uSaid.y : p.x < uBreak ? uSaid.z : uSaid.w;
        int many_ = dot(uSlide, uSlide) > px * px * 4. ? 8 : 1; for (int i = 0; i < many_; i++) { vec2 q = st - uSlide * ((float(i) + .5) / float(many_) - .5) / vec2(half_ * 2., 1.7); if (abs(q.x - .5) > .5) continue; d = row < .5 ? textureLod(uMoves, q, 0.).r : row < 1.5 ? textureLod(uWhen, q, 0.).r : textureLod(uYouDo, q, 0.).r; ink += smoothstep(-px, px, d) / float(many_); }
        // What is far brighter than white stays white even when it is smeared; so in a jump they are only as bright as white.
        inside += on * vec3(1., .985, .96) * 3.2 / (1. + 24. * length(uSlide)) * ink; } }
    float rim = smoothstep(EDGE - 1.5, EDGE - .1, edge); i *= mix(1., .55, rim * rim); out_ = mix(i, inside, clear) * mix(1., shade, .72); }
  if (white > .001) {
    vec4 vein = texture(uVeins, l.xy / 26. + .5); float far = smoothstep(EDGE, 12., rad), cloudy = many(l.xy * .55 + 9.);
    vec3 body = mix(vec3(.90, .84, .79), vec3(.86, .66, .57), far * .6 + .30 * (cloudy - .4)); body = mix(vec3(.05, .07, .11), body, smoothstep(EDGE - .75, EDGE + .45, edge) * .88 + .12 * smoothstep(EDGE, EDGE + 2.4, edge));
    body *= exp(-vein.r * vec3(.35, 2.6, 2.4)) * exp(-vein.g * vec3(1.2, 1.5, .9));
    vec3 light = texture(uOnPale, spot(uTurn * ball)).rgb;
    // Nobody's is white. It is a grey with blood under it, and it is a ball: it turns away from the lamp and is gone.
    float wet_ = many(l.xy * vec2(1.3, 1.1) + 40.); vec3 lit = body * mix(.72, 1.12, wet_) * vec3(1.02, 1., .97) * (lamp * uKey * 1.15 + .006) * shade; { vec3 h = normalize(key + v); lit += vec3(.9) * uKey * pow(max(dot(normalize(uTurn * ball + .05 * (vec3(noise(l.xy * 2.3 + 7.), noise(l.xy * 2.3 + 31.), 0.) - .5)), h), 0.), 260.) * shade; } lit += body * uHalo * exp(-max(edge - EDGE, 0.) / .5) * .25 * shade; out_ = mix(out_, lit, white); }

  // The shine: the world itself, in a wet mirror.
  vec3 dn = uTurn * n, bn = uTurn * ball; if (white < .999) out_ += min(seen(from(vAt, reflect(-v, dn)), 3.4 * smoothstep(EDGE - 1.5, EDGE - .5, rad)), uMost) * mirror(max(dot(dn, v), 0.)) * (1. - smoothstep(0., .45, white)) * uMirror;
  // On the dome the world is sharp. On the white it lies on a thicker film, and of the slit there is one soft bent light.
  vec3 near = from(vAt, reflect(-v, bn)); float f = mirror(max(dot(bn, v), 0.)), turn = atan(near.x, near.z) + 1.30, tall = asin(clamp(near.y, -1., 1.)) + .22, slit = exp(-turn * turn * 190.) * smoothstep(.62, .34, abs(tall)) * uSlit;
  out_ += (min(min(seen(near, uBroken), 2.) * f * uMild, vec3(uMild)) * smoothstep(7.4, 6.1, rad) + vec3(1., .97, .92) * slit * .05 * smoothstep(8., 6.4, rad)) * white * uMirror;
  out_ *= dusk; out_ *= mix(vec3(1.02, .90, .58), vec3(1.), max(uColor, white)); { float grey = dot(out_, vec3(.30, .55, .15)); out_ = mix(grey * mix(vec3(.93, .98, 1.08), vec3(1.05, 1., .92), smoothstep(0., .3, grey)), out_, uColor); }
  if (uAlone > 0.) { // The rest of the eye goes into the dark, from the outside in, and its threads stay: a ring as round as a letter's.
    vec2 at = vAt.xy - uTurn[2].xy * SET; float in2 = RING - length(at);
    // And of the ring the mark's bracket stays.
    if (uPieced > 0.) in2 = mix(in2, bracket(at / ${MM.toFixed(6)} + vec2(${WINDOW.map((x) => x.toFixed(4)).join(", ")})) * ${MM.toFixed(6)}, uPieced); float edge2 = smoothstep(-.03, .03, in2); vec3 only = mix(threads * (1. + .55 * uAlone), inside, clear) * edge2; out_ = mix(out_, only, smoothstep(0., 1., clamp(uAlone * 2.4 - 1.4 + 1.2 * smoothstep(RING - 1.2, 11., rad), 0., 1.))); }
  c = vec4(out_, 1.); }`;

// The light that comes through the dome, traced: for each lamp a sheet of rays is sent in, bent, and laid on the iris. Where
// they come together it is bright. That is the crescent of light one sees in an eye across from a window.
const SEND = `${HEAD}${BODY}${ROUND}
uniform sampler2D uWorld; uniform float uGives, uTrue; uniform mat3 uTurn; uniform vec3 uLamps[${LAMPS}]; out vec2 vWas; flat out vec3 vLight; out vec3 vTo; out float vFlux;
void main() { int i = gl_VertexID % 6, cell = gl_VertexID / 6; ivec2 k = ivec2(cell % 48, cell / 48) + ivec2(i == 1 || i == 3 || i == 4 ? 1 : 0, i == 2 || i == 4 || i == 5 ? 1 : 0);
  vec2 s = (vec2(k) / 48. * 2. - 1.) * 6.3; vec3 w = uLamps[gl_InstanceID], d = transpose(uTurn) * w; float z = sqrt(max(DOME * DOME - dot(s, s), 0.)); vec3 n = vec3(s, z) / DOME, p = vec3(s, z + SET), t = refract(-d, n, ${BENT.toFixed(5)});
  vec3 q = p + t * ((PLANE + .2 - p.z) / min(t.z, -.05)); vWas = s; vFlux = max(dot(n, d), 0.) / max(n.z, .2); vTo = -t; vec3 e = textureLod(uWorld, spot(w), 6.8).rgb; vLight = mix(vec3(dot(e, vec3(.3, .55, .15))), e, uTrue) * uGives * (gl_InstanceID == 0 ? 8. : .7); gl_Position = vec4(q.xy / 6.6, 0., 1.); }`;
const LAID = `${HEAD}in vec2 vWas; flat in vec3 vLight; in vec3 vTo; in float vFlux; layout(location = 0) out vec4 light; layout(location = 1) out vec4 way_;
void main() { if (dot(vWas, vWas) > 34.) discard; vec2 a = dFdx(vWas), b = dFdy(vWas); float near = abs(a.x * b.y - a.y * b.x) / ${((13.2 / CAUGHT) ** 2).toExponential(5)}; vec3 e = vLight * min(near, 9.) * vFlux; light = vec4(e, 1.); way_ = vec4(normalize(vTo) * dot(e, vec3(.3, .55, .15)), 1.); }`;

// The slit of light when it has left the eye: a bar along a bend through three places, straight when they are in line.
const BAR = `${HEAD}${PIECES}
in vec2 vUv; uniform float uPieced; uniform vec4 uFrame; uniform vec2 uShift, uAlong[3]; uniform vec3 uBar; out vec4 c;
void main() { vec2 p = (vUv * 2. - 1. + uShift) * uFrame.zw + uFrame.xy, a = uAlong[0], b = uAlong[1], e = uAlong[2]; float u = (b.x - a.x) / (b.y - a.y), v = ((e.x - b.x) / (e.y - b.y) - u) / (e.y - a.y), x = a.x + (p.y - a.y) * (u + v * (p.y - b.y)), lean = u + v * (2. * p.y - a.y - b.y);
  float in_ = min(uBar.x - abs(p.x - x) / sqrt(1. + lean * lean), p.y - a.y); if (uPieced > 0.) in_ = mix(min(in_, e.y - p.y), stem(p / ${MM.toFixed(6)} + vec2(${WINDOW.map((x) => x.toFixed(4)).join(", ")})) * ${MM.toFixed(6)}, uPieced); float px = fwidth(p.y), rises = px + .6 * abs(uBar.z), on = smoothstep(-px, px, in_) * mix(smoothstep(-rises, rises, e.y - p.y), 1., step(1e-4, uPieced)); c = vec4(vec3(1., .975, .94) * uBar.y * on, on); }`;

// Vessels in the white: they come in from the corners, winding, and fork as they go, thinner each time.
const VEIN = `${HEAD}uniform sampler2D uPaths; out float vX; flat out vec2 vKind;
void main() { int seg = gl_InstanceID; vec4 a = texelFetch(uPaths, ivec2(seg % 1024, seg / 1024 * 2), 0), k = texelFetch(uPaths, ivec2(seg % 1024, seg / 1024 * 2 + 1), 0); float e = float(gl_VertexID & 1) * 2. - 1., s = float(gl_VertexID >> 1); vec2 d = normalize(a.zw - a.xy), n = vec2(-d.y, d.x); float w = mix(k.x, k.y, s) * 1.6;
  gl_Position = vec4((mix(a.xy - d * w * .4, a.zw + d * w * .4, s) + n * e * w) / 13., 0., 1.); vX = e * 1.6; vKind = k.zw; }`;
const BLED = `${HEAD}in float vX; flat in vec2 vKind; out vec4 c; void main() { float b = exp(-vX * vX * 2.2) * vKind.x; c = vec4(b * (1. - vKind.y), b * vKind.y, 0., 1.); }`;

function vessels(): number[][] {
  const roll = chance(41), ends: number[][] = [], kinds: number[][] = [];
  const run = (x: number, y: number, way: number, wide: number, steps: number, deep: number, depth: number) => {
    let bend = 0;
    for (let k = 0; k < steps; k++) {
      const inward = Math.atan2(-y, -x), r = Math.hypot(x, y);
      if (r < 6.15 || r > 13) return;
      bend = bend * 0.55 + (roll() - 0.5) * 0.62;
      // They make for the iris and, near it, turn to run along its edge.
      const pull = Math.sin(inward + (r < 7.4 ? (depth % 2 ? 1.2 : -1.2) : 0) - way);
      way += bend * 0.5 + pull * 0.16;
      const long = 0.11 + 0.1 * roll(), nx = x + Math.cos(way) * long, ny = y + Math.sin(way) * long, thin = wide * (1 - (0.55 * k) / steps);
      ends.push([x, y, nx, ny]); kinds.push([thin, thin * 0.985, (deep ? 0.5 : 0.95) * Math.min(1, wide / 0.03 + 0.25) * (1 - (0.8 * k) / steps), deep]);
      x = nx; y = ny;
      if (depth < 4 && roll() < 0.075) run(x, y, way + (roll() < 0.5 ? -1 : 1) * (0.35 + 0.6 * roll()), thin * 0.66, Math.round(steps * 0.7), deep, depth + 1);
    }
  };
  for (let k = 0; k < 26; k++) {
    const side = k % 2 ? 0 : Math.PI, a = side + (roll() - 0.5) * 1.5, r = 12.7;
    run(r * Math.cos(a), r * Math.sin(a), a + Math.PI + (roll() - 0.5) * 0.6, k % 5 ? 0.009 + 0.018 * roll() ** 2 : 0.05 + 0.04 * roll(), 46, k % 5 ? 0 : 1, 0);
  }
  while (ends.length % 1024) (ends.push([99, 99, 99.1, 99]), kinds.push([0, 0, 0, 0]));
  const rows: number[][] = [];
  for (let k = 0; k < ends.length; k += 1024) rows.push(ends.slice(k, k + 1024).flat(), kinds.slice(k, k + 1024).flat());
  return rows;
}

/** What the eye is doing, and how it is seen. */
export type State = Look & {
  /** Height of what the camera sees, in millimetres (the iris is 12 across); where its middle is. */ tall: number; aside?: [number, number]; /** How high the upper lid is lifted. */ wide?: number;
  /** What stands before the eye, and how bright. */ before: "flood" | "sky"; light: number; /** How far the windows of the flood shine all alike. */ even?: number;
  /** How bright the lamp is that lights the face, and how much colour is left in the picture: 0 is silver. */ key?: number; color?: number;
  /** 0 its own colours, 1 every colour. */ all: number;
  /** How much one sees going down in the pupil, and how far round it one sees. */ well?: number; deep?: number;
  /** The slit of light beside it. It is seventy times what the sky gives the iris, so while there is none the iris takes that much more from the sky. */ slit?: number;
  /** How bright the iris is, and how much the wet surface mirrors, beside what is right for them. */ bright?: number; mirror?: number;
  /** How far all of it but the iris has gone into the dark; and then the light beside it, which no longer lies on the
      eye: three places along its middle, from below, half its width, and how bright. */ alone?: number; line?: { along: [number, number][]; half: number; light: number; /** How far its top goes until the next moment. */ goes: number };
  /** How far the ring and the light have become the two pieces of the mark. */ pieced?: number;
  /** How far each of the four words is lit. */ said?: [number, number, number, number];
};
const LINES = ["moves", "when", "you do."], [EM, ROOM, TRACKING] = [170, 0.25, -0.01];

export type Eye = { draw(ask: Ask, state: State): void };
/** Two scenes use it; it is grown once. */
const grown = new WeakMap<WebGL2RenderingContext, Promise<Eye>>();
export const eye = (gl: WebGL2RenderingContext): Promise<Eye> => grown.get(gl) ?? (grown.set(gl, grow(gl)), grown.get(gl)!);

async function grow(gl: WebGL2RenderingContext): Promise<Eye> {
  await type();
  const parts = iris(gl), around = lids(gl), hide = skin(gl), outlook = await outlooks(gl);
  const seen = program(gl, BALL, SEEN), send = program(gl, SEND, LAID), vein = program(gl, VEIN, BLED), bar = program(gl, WHOLE, BAR), soft = program(gl, WHOLE, PALE);
  const said = LINES.map((line) => word(gl, line, { weight: 500, em: EM, room: ROOM, tracking: TRACKING }));
  const pen = document.createElement("canvas").getContext("2d")!;
  pen.font = `500 ${EM}px "General Sans"`; pen.letterSpacing = `${TRACKING * EM}px`;
  // Where the last line falls in two, from its middle.
  const parted = pen.measureText("you ").width / EM + ROOM - 0.06 - (said[2].aspect * said[2].ems) / 2;

  const picture = (size: number, format: number) => {
    const t = gl.createTexture()!, to = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(size) + 1, format, size, size);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { texture: t, to };
  };
  const world = picture(WORLD, gl.RGBA16F), veins = picture(2048, gl.RGBA8);
  {
    const rows = vessels(), paths = table(gl, rows);
    gl.viewport(0, 0, 2048, 2048);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.disable(gl.DEPTH_TEST);
    vein.use(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, paths); gl.uniform1i(vein.at("uPaths"), 0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rows.length * 512);
    gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.deleteTexture(paths);
    gl.bindTexture(gl.TEXTURE_2D, veins.texture); gl.generateMipmap(gl.TEXTURE_2D);
  }
  const caught = plate(gl, [CAUGHT, CAUGHT]), way = plate(gl, [CAUGHT, CAUGHT]), pale = plate(gl, [128, 128]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, caught.to);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, way.texture, 0);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  // One lamp ahead, and nine spread round it out to the side.
  const lamps = new Float32Array(Array.from({ length: LAMPS }, (_, k) => { const a = 0.3 + 1.1 * Math.sqrt(k / (LAMPS - 1)), b = k * 2.39996 + 0.6; return [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)]; }).flat());
  const bind = (at: number, texture: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + at); gl.bindTexture(gl.TEXTURE_2D, texture); };
  let last = -1, was: [number, number] = [0, 0];

  return {
    draw(ask, s) {
      const { t, size: [w, h], shift } = ask, target = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer;
      const [a, b] = [(s.x * Math.PI) / 180, (s.y * Math.PI) / 180], [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
      const turn = [ca, 0, -sa, -sa * sb, cb, -ca * sb, sa * cb, sb, ca * cb], [ax, ay] = s.aside ?? [0, 0];
      const lens = 1 / 0.11, away = 11 + (s.tall / 2) * lens;
      const set = (inward: boolean) => (p: ReturnType<typeof program>) => {
        gl.uniform3f(p.at("uGaze"), sa * cb, sb, ca * cb);
        // The upper lid goes with the eye more than half the way; the lower one gives a little.
        gl.uniform2f(p.at("uLid"), (s.wide ?? 0) + 6 * (s.alone ?? 0) + 13 * sb * (sb > 0 ? 0.42 : 0.55), -5 * (s.alone ?? 0) + 13 * sb * 0.2 - 0.3 * (s.wide ?? 0));
        gl.uniform3f(p.at("uCam"), ax, ay, away); gl.uniform2f(p.at("uLens"), (lens * h) / w, lens); gl.uniform2f(p.at("uShift"), (2 * shift[0]) / w, (2 * shift[1]) / h);
        gl.uniform1i(p.at("uInward"), inward ? 1 : 0); gl.uniform1i(p.at("uWorld"), 0); gl.uniform1f(p.at("uAmbient"), s.light); gl.uniform1f(p.at("uTall"), WORLD / 2); gl.uniform1f(p.at("uGives"), s.before === "flood" ? 0.095 : 0.055);
        gl.uniformMatrix3fv(p.at("uTurn"), false, turn);
      };
      // What is before the eye changes little while the shutter is open, and what moves in it is drawn as it moves: once.
      if (t <= last || Math.floor(t) !== Math.floor(last)) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, world.to); gl.viewport(0, 0, WORLD, WORLD); gl.disable(gl.CULL_FACE);
        if (s.before === "flood") outlook.flood(Math.floor(t), { light: s.light, even: s.even ?? 0 }); else outlook.sky(t, { light: s.light, slit: s.slit ?? 1 });
        around.draw(gl, set(true));
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        around.lashes(gl, set(true));
        bind(0, world.texture); gl.generateMipmap(gl.TEXTURE_2D);
        gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, pale.to); gl.viewport(0, 0, ...pale.size);
        soft.use(); set(false)(soft); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, caught.to); gl.viewport(0, 0, CAUGHT, CAUGHT);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE);
        send.use(); set(false)(send); lamps.set(s.before === "flood" ? [-0.66, 0.55, 0.51] : [-0.88, 0.1, 0.46]); gl.uniform3fv(send.at("uLamps"), lamps);
        // So many colours pass that their light is nearly white; it must not flicker.
        gl.uniform1f(send.at("uTrue"), s.before === "flood" ? 0.35 : 1);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 48 * 48 * 6, LAMPS);
        gl.disable(gl.BLEND);
      }
      // How far the words have gone since the moment before, in ems.
      const slide: [number, number] = t > last && t - last < 0.3 ? [((s.x - was[0]) * Math.PI) / 180 * 11 / 0.74, ((s.y - was[1]) * Math.PI) / 180 * 11 / 0.74] : [0, 0];
      was = [s.x, s.y]; last = t;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, w, h);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
      bind(0, world.texture);
      seen.use(); set(false)(seen);
      [parts.relief, parts.own, parts.all, caught.texture, way.texture, veins.texture, pale.texture, ...said.map((x) => x.texture)].forEach((x, k) => bind(k + 1, x));
      ["uRelief", "uOwn", "uEvery", "uCaught", "uFrom", "uVeins", "uOnPale", "uMoves", "uWhen", "uYouDo"].forEach((n, k) => gl.uniform1i(seen.at(n), k + 1));
      gl.uniform2i(seen.at("uNet"), 120, 72);
      gl.uniform1f(seen.at("uPupil"), s.pupil); gl.uniform1f(seen.at("uTime"), t / 24); gl.uniform1f(seen.at("uAll"), s.all); gl.uniform1f(seen.at("uWell"), s.well ?? 0); gl.uniform1f(seen.at("uDeep"), s.deep ?? 1); gl.uniform1f(seen.at("uBroken"), s.before === "flood" ? 4.6 : 4.2); gl.uniform1f(seen.at("uMild"), s.before === "flood" ? 0.25 : 0.20); gl.uniform1f(seen.at("uEven"), s.even ?? 0); gl.uniform1f(seen.at("uPale"), s.before === "flood" ? 4.5 : 5.2); gl.uniform1f(seen.at("uSlit"), s.before === "flood" ? 0 : (s.slit ?? 1)); gl.uniform1f(seen.at("uAlone"), s.alone ?? 0); gl.uniform1f(seen.at("uColor"), s.color ?? 1); gl.uniform1f(seen.at("uKey"), s.key ?? 0.3); gl.uniform3fv(seen.at("uHalo"), s.before === "flood" ? [0.05, 0.15, 0.17] : [0.11, 0.12, 0.36]); gl.uniform1f(seen.at("uPieced"), s.pieced ?? 0); gl.uniform1f(seen.at("uMost"), s.line ? 5 : 1e4); gl.uniform1f(seen.at("uMirror"), s.mirror ?? 1); gl.uniform1f(seen.at("uGain"), (s.before === "flood" ? 0.21 : 0.16 * (s.bright ?? 1) * 71 / (1 + 70 * (s.slit ?? 1))) / (1 + 0.03 * Math.abs(s.x)));
      gl.uniform4f(seen.at("uSaid"), ...(s.said ?? [0, 0, 0, 0])); gl.uniform1fv(seen.at("uWide"), said.map((x) => x.aspect * x.ems)); gl.uniform1f(seen.at("uBreak"), parted); gl.uniform1f(seen.at("uWordEm"), 0.74); gl.uniform1f(seen.at("uBelow"), 2.2); gl.uniform2f(seen.at("uSlide"), ...slide);
      gl.drawArrays(gl.TRIANGLES, 0, 120 * 72 * 6);
      gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
      { const there = Math.max(0, 1 - (s.alone ?? 0) * 1.7) ** 2; if (there > 0) hide.draw(set(false), { lit: (s.key ?? 0.3) * 3, there, color: (s.color ?? 1) * 0.3, point: s.tall / h }); }
      if (s.line) {
        const { along, half, light, goes } = s.line;
        gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        bar.use(); gl.uniform4f(bar.at("uFrame"), ax, ay, ((s.tall / 2) * w) / h, s.tall / 2); gl.uniform2f(bar.at("uShift"), (2 * shift[0]) / w, (2 * shift[1]) / h);
        gl.uniform1f(bar.at("uPieced"), s.pieced ?? 0); gl.uniform2fv(bar.at("uAlong"), along.flat()); gl.uniform3f(bar.at("uBar"), half, light, goes);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.depthMask(true); gl.disable(gl.BLEND);
    },
  };
}

const ease = (a: number, b: number, t: number) => { const s = Math.min(1, Math.max(0, (t - a) / (b - a))); return s * s * s * (s * (6 * s - 15) + 10); };
const soft = (a: number, b: number, t: number) => { const s = Math.min(1, Math.max(0, (t - a) / (b - a))); return s * s * (3 - 2 * s); };
/** Fast away and slow to arrive. */
const land = (a: number, b: number, t: number) => 1 - (1 - Math.min(1, Math.max(0, (t - a) / (b - a)))) ** 3.2;
const mix = (a: number, b: number, s: number) => a + (b - a) * s;

// It watches the flood come: small quick movements, and stillness between them.
const WATCHING: Glance[] = [[0, 0.6, 0.4], [184, -1.9, 1.1], [189.5, 1.2, -0.7], [194, -0.5, 1.4], [201, 0.2, 0]];
// It looks for someone, and then there you are. Before that, frame 400 is the last of the sky once more, now as threads
// of an iris: the dark circle in the middle ends at 0.42 of half the height, as there, and it is as bright.
const SEARCHING: Glance[] = [[0, 0, 0], [405, -12, 4.5], [410, 11, 2.5], [415, 4, -5], [420, 0, 0], [431, 0.7, -0.4]];

export function film(t: number): State {
  if (t < 300) {
    const s = ease(182, 210, t);
    return { ...glances(WATCHING, t), pupil: mix(2.3, 1.95, ease(180, 186, t)) + 3.4 * ease(188, 210, t) ** 1.3, aside: [0, mix(-0.9, 0, s)], wide: 2.4 * ease(196, 208, t), key: 0.3, color: mix(0.34, 1, ease(194, 205, t)), even: ease(197, 210, t), tall: mix(19, 7.6, s) - 2.3 * ease(198, 210.5, t), before: "flood", light: mix(1.7, 0.9, s), all: 0, well: mix(0.10, 0.34, ease(180, 204, t)) + 0.75 * ease(200, 210, t), deep: mix(1, 4.2, ease(186, 210, t)) };
  }
  const lit = (at: number) => land(at, at + 3, t);
  return { ...glances(SEARCHING, t), pupil: 0.62 + 1.88 * ease(400, 408, t) + 0.15 * ease(421, 435, t), tall: mix(4.0, 11.0, soft(399.3, 411, t)) - 0.4 * ease(424, 442, Math.min(t, 440)), aside: [0, -0.9 * ease(401, 411, t)], slit: ease(402, 409, t), key: 0.105 * ease(401, 409, t), color: mix(1, 0.62, ease(400, 412, t)), bright: 0.46 + 1.14 * (1 - ease(400, 407, t)), mirror: ease(399, 405, t), before: "sky", light: 3, all: 1, well: 0, said: [lit(406), lit(411), lit(413), lit(416)] };
}

// The frames in which it is on its way from one glance to the next.
const JUMPS = new Set([...WATCHING, ...SEARCHING].flatMap(([at]) => [Math.floor(at), Math.floor(at) + 1, Math.floor(at) + 2]));

export default async (gl: WebGL2RenderingContext): Promise<Scene> => {
  const it = await eye(gl);
  return {
    draw(ask) { const s = film(ask.t); it.draw(ask, ask.t < 300 ? s : { ...s, ...living.look(ask, s) }); },
    moments: (f) => living.quick || JUMPS.has(f) ? 9 : f >= 400 && f < 409 ? 12 : 5,
    taken: () => ({ spill: 0.045, most: 8 }),
  };
};
