// The flock of frames 360 to 399. The panes of the flood were a grid of lights, and went out. When the light is let out of
// the glass they come back with it, a pane each, one pure colour each; every pane folds down its middle, the halves are
// wings, and it is free. They fly toward the light, past us and on until they are dust in front of it, turn all together
// on every kick, and at the last wheel round the covered sun and lie down as the threads of an iris.
//
// Nothing is stored and nothing is stepped: where a bird is at an instant is worked out from its number alone. Its
// heading comes from where it was and where it will be, and how it leans from how its way bends, as in real flight.

import { HEAD, program } from "./stage.ts";
import { NOISE } from "./light-room.ts";

/** How many fly, and how many of them, the nearest, are drawn feather by feather. */
const ALL = 48000, NEAR = 2400;
/** Quads along a wing, far and near. */
const PLAIN = 2, FINE = 9;

const WAYS = `uniform float uHole;
const float ALL = ${ALL}.;
/** The stream they make, before each of the kicks: where it goes, as seen from us with the light in the middle, from far off
    (x) by way of (y) to close by (z); and how wide it is, how it lies, and how it is twisted. */
const vec2 FAR[4] = vec2[4](vec2(.08, .05), vec2(-.10, .04), vec2(.05, -.06), vec2(0.)), MID[4] = vec2[4](vec2(.46, .22), vec2(-.36, .12), vec2(.32, -.20), vec2(0.)), BY[4] = vec2[4](vec2(-.30, .42), vec2(.12, -.40), vec2(-.16, .36), vec2(0.));
const vec4 LIES[4] = vec4[4](vec4(.54, 1.9, 1.9, .5), vec4(.56, 1.2, -2.3, 2.1), vec4(.56, 2.6, 2.4, 3.9), vec4(.4, 0., 0., 5.));
float land(float x, float k) { return 1. - pow(1. - clamp(x, 0., 1.), k); }
float heavy(float x) { x = clamp(x, 0., 1.); return x * x * x * (x * (x * 6. - 15.) + 10.); }
struct Bird { float hue, h; vec4 own; vec3 site; };
/** How far along the stream things have moved by now; each kick throws them on. */
float gone(float f) { return f + 9. * (land(f / 9., 3.) + land((f - 10.) / 9., 3.) + land((f - 20.) / 9., 3.) + land((f - 30.) / 9., 3.)); }
vec2 stream(int k, float c, float v, vec4 own, float f) { float u = 1. - c; vec2 a = FAR[k], b = MID[k], e = BY[k], q = a * c * c + b * 2. * c * u + e * u * u, way = 2. * ((b - a) * c + (e - b) * u);
  vec4 l = LIES[k]; float wide = l.x * (.30 + 1.3 * u) , turn = l.y + l.z * u * (1. - .75 * u) + .045 * f; vec2 x = vec2(cos(turn), sin(turn)), y = vec2(-x.y, x.x);
  // It is a sheet, and it folds over itself: where it is seen on edge the birds are many.
  float fold = sin(v * 3.1 + c * 7. + l.w + .10 * f), lump = sin(c * 19. - .16 * f + l.w * 2.) * sin(v * 2.3 + c * 5. + l.w);
  return q + wide * (x * (v + .30 * lump + .22 * sin(c * 11. + l.w)) + y * (.62 * fold + .20 * sin(c * 13. + v * 1.7 + .13 * f) + .16 * (own.x - .5) * (1. + 2.5 * own.y * own.y))); }
/** Where one is, relative to us: x and y as seen (over the distance), z the distance. */
vec3 at(Bird b, float f, float now) { float h = max(b.h + .00030 * (gone(f) - gone(now)), 1e-6), z = 2.2 + 228. * sqrt(h), c = pow(h, .36), v = (b.hue - .5) * 1.9 + (b.own.z - .5) * .55;
  // The turn runs through the flock from the near end to the far one.
  float late = f - 1.3 * c - .7 * b.own.w, slow = 9.5 + 7. * (1. - c) * (1. - c), p = land((late - 10.) / slow, 1.8) + land((late - 20.) / slow, 1.8); int k = int(min(p, 1.)); vec2 s = mix(stream(k, c, v, b.own, f), stream(k + 1, c, v, b.own, f), p - float(k));
  // First they are a grid, thrown out of the light on all sides.
  float free = heavy((f - 2.2 - 2.2 * b.own.x) / 6.); z = mix(b.site.z * (1.35 - .06 * f), z, free); s = mix(b.site.xy / b.site.z * (.02 + .98 * land((f + .2) / 6., 2.)), s, free);
  // At the last they wheel round the dark, each at the height of its colour, and come to rest.
  float r = uHole * .98 + .80 * abs(b.hue + (b.own.y - .5) * .24) * (1. + .014 * (f - 39.)), a = 6.2831853 * fract(b.own.x * 7. + b.own.w) - 2.6 * sqrt(.3 / r) * (1. - land((f - 25.) / 13.5, 2.2)), ring = heavy((f - 25.5 - 2.5 * b.own.w) / 7.5); s = mix(s, r * vec2(cos(a), sin(a)), ring);
  float clear = uHole * (.95 + .8 * b.own.y * b.own.y) * (1. - ring), from = length(s) + .0001; s *= mix(sqrt(from * from + clear * clear) / from, 1., heavy((from - clear) / .3)); s *= max(1., uHole * (1. + .3 * b.own.y * b.own.z) / (length(s) + .0001));
  return vec3(s, mix(z, 26. + 60. * b.own.z, ring * .9)); }
`;

const VERTEX = `${HEAD}${NOISE}${WAYS}
uniform mat3 uLook; uniform vec2 uWide, uPx, uShift; uniform float uF, uStep; uniform int uFirst;
out vec2 vAt, vPlace; flat out vec3 vHue; /** How bright, how much of what is behind it covers, how far it is a wing, and which part. */ flat out vec4 vHow;
/** Pure colours, in the order they have round a veiled sun. */
const vec3 PURE[9] = vec3[9](vec3(1., .46, .02), vec3(1., .15, .01), vec3(1., .012, .02), vec3(.90, .008, .22), vec3(.34, .012, .90), vec3(.03, .06, 1.), vec3(.0, .26, 1.), vec3(.0, .62, .42), vec3(.10, .78, .05));
float lead(float a) { return a < .42 ? mix(.17, .30, smoothstep(0., .42, a)) : .30 - .55 * pow((a - .42) / .58, 1.8); }
float trail(float a) { return mix(-.26, -.13, smoothstep(0., .5, a)) - .18 * pow(max(a - .5, 0.) / .5, 2.); }
void main() { int j = gl_InstanceID + uFirst; float moved = .00030 * gone(uF); 
  // The furthest first, so that each covers those behind it without any sorting.
  int first = int(floor(moved * ALL + .5)), i = (${ALL} - 1 - j - first + 4 * ${ALL}) % ${ALL}; Bird b; b.h = fract((float(i) + .5) / ALL + moved); vec2 r1 = rnd2(ivec2(i & 255, i >> 8)), r2 = rnd2(ivec2((i & 255) + 300, i >> 8)), r3 = rnd2(ivec2((i & 255) + 600, i >> 8)); b.own = vec4(r1, r2); b.hue = r3.x;
  vec2 many = vec2(104., 74.); b.site = vec3((floor(r1 * many) - many * .5 + .5) * vec2(2.5, 1.9) + 2. * rnd2(ivec2(int(b.h * 9.), 77)), 9. + 17. * floor(b.h * 9.)); 
  vec3 q0 = at(b, uF - 1., uF), q = at(b, uF, uF), q1 = at(b, uF + 1., uF), qn = at(b, uF + uStep, uF); vec3 w0 = vec3(q0.xy * q0.z, q0.z), w = vec3(q.xy * q.z, q.z), w1 = vec3(q1.xy * q1.z, q1.z);
  float wing = heavy((uF - 1.6 - 2.4 * r1.y) / 4.5), rest = heavy((uF - 32. - 3. * r2.x) / 6.), close = uFirst > 0 ? smoothstep(34., 14., q.z) * wing * (1. - rest) : 0., size = .34 * (.75 + .55 * r3.y) * mix(1.7, 1. + .3 * close, wing);
  // Few come close: the others grow no larger as they near us, but less.
  if (uFirst > 0 && fract(r3.y * 13.) > .34) size *= mix(1., smoothstep(9., 34., q.z), wing * (1. - rest));
  // Which way it flies, and how it leans into the turn.
  vec3 v = (w1 - w0) * .5, bend = w1 - 2. * w + w0, F = normalize(v * vec3(1., 1., .5) + vec3(0., 0., .5) + .25 * (vec3(r1, r2.x) - .5)), U = normalize(vec3(0., 1., -.25) + 1.3 * bend * vec3(1., 1., .4) / (1. + .012 * q.z) + .5 * (vec3(r2, r1.x) - .5));
  F = normalize(mix(vec3(.12 * (r1.x - .5), 1., 0.), F, wing)); U = normalize(mix(vec3(.5 * (r2.x - .5), .1, -1.), U, wing));
  // The nearest are turned so that we see their wings and not the edges of them: some from above, some from below.
  if (close > 0.) { vec3 see = normalize(w); U = normalize(mix(U, see * (r1.y < .5 ? 1. : -1.) + .75 * U, close)); F = normalize(F - see * dot(F, see) * .8 * close + vec3(.02, .05, 0.)); }
  vec3 R = normalize(cross(F, U)); if (close > 0.) F = normalize(mix(F, cross(U, R), close)); U = cross(R, F);
  float beat = uF * (.62 + .2 * r2.y) + 6.28 * r3.y * 3., up = (.22 + .62 * sin(beat)) * wing, tip = (.10 + .75 * sin(beat - .9)) * wing; up = mix(up, .16 + .34 * sin(beat), close); tip = mix(tip, .02 + .40 * sin(beat - .9), close);
  vec3 p; vec2 on, place = vec2(0.); float part = 0.;
  if (gl_VertexID < 100) { int n = gl_VertexID >> 1; float quads = uFirst > 0 ? ${FINE}. : ${PLAIN}., s = float(n) / quads - 1., a = abs(s), e = float(gl_VertexID & 1), side = sign(s); on = vec2(s, e); if (uFirst == 0) a = a > .9 ? 1. : a > .2 ? .42 : 0.;
    place = uFirst > 0 ? vec2(a * 1.16, mix(.30, -.52, e)) : vec2(a, mix(lead(a), trail(a), e)); float in_ = min(place.x, .42), out_ = max(place.x - .42, 0.); vec2 bent = in_ * vec2(cos(up), sin(up)) + out_ * vec2(cos(tip), sin(tip)); if (uFirst > 0) bent.y += .05 * wing * sin(3.1416 * a) - .10 * wing * place.y * place.y; else bent.y -= .03 * wing * (1. - e);
    p = mix(vec3(side * a * .80, mix(.56, -.56, e), 0.), vec3(side * bent.x, place.y, bent.y), wing); }
  else { part = 1.; on = vec2(gl_VertexID & 1, (gl_VertexID - 100) >> 1); place = vec2(mix(-.36, .36, on.x), mix(.54, -.74, on.y)); p = vec3(place * wing, .02); }
  vec3 bodyAt = (w + size * (R * p.x + F * p.y + U * p.z)) * uLook, c0 = w * uLook; if (bodyAt.z < .35 || c0.z < .35) { gl_Position = vec4(3., 3., 3., 1.); return; }
  vec3 cn = vec3(qn.xy * qn.z, qn.z) * uLook; vec2 mid = c0.xy / c0.z, there = bodyAt.xy / bodyAt.z, off = there - mid;
  // It is drawn as long as it moves from one moment to the next, so a fast one leaves a stroke and not a row of dots.
  vec2 goes = cn.xy / cn.z - mid; float far = length(goes), l = length(off) + 1e-6; vec2 px = 2. * uPx * uWide; float seen_ = 1.; if (uFirst == 0 && far > px.x) { off += goes * .5 * clamp(dot(off, goes) / (l * far) * 3., -1., 1.); seen_ = clamp(mix(1., (size / c0.z * .55 + px.x) / (size / c0.z * .55 + px.x + far), .85), 0., 1.); }
  // Lying down, it is a thread that runs straight out from the middle.
  if (rest > 0.) { vec2 o1 = normalize(mid); float long_ = (.018 + .10 * r3.y * r3.y) * (.3 + 1.6 * length(mid)), thin = (.0006 + .0011 * r2.y) * (.5 + 1.3 * length(mid)); vec2 s = part > .5 ? vec2(0.) : o1 * (on.x * long_) + vec2(-o1.y, o1.x) * (on.y * 2. - 1.) * thin; off = mix(off, s, rest); }
  vec3 N = normalize(cross(R * cos(up) + U * sin(up) * sign(on.x + 1e-4), F)); float from = length(q.xy), through = .20 + .95 * abs(N.z) + .25 * max(N.y, 0.);
  int at = int(b.hue * 8.); vHue = mix(PURE[at], PURE[at + 1], smoothstep(.2, .8, fract(b.hue * 8.))); float turn_ = atan(q.y, q.x), bundle = .5 + .20 * sin(turn_ * 5. + 1.3) + .22 * sin(turn_ * 13. + 4.) + .20 * sin(turn_ * 29. + .6) + .18 * sin(turn_ * 67. + 2.); float light = mix(mix(.6 + .9 * r2.x * r2.x, through * (.45 + 1.2 * exp(-from * 2.)) * (.5 + 1.2 * r1.x * r1.x), wing), (.12 + 1.1 * bundle * bundle) * (.4 + .9 * r2.x) * (1.1 - .55 * from), rest); seen_ *= r3.x * 7. - floor(r3.x * 7.) < .35 ? smoothstep(.65, 1.6, uF + r1.y * .6) : heavy((uF - 3.6 - 2.2 * r1.x) / 4.); light *= mix(1., smoothstep(uHole * .98, uHole * 1.1, from), smoothstep(0., .1, uHole) * rest);
  vHow = vec4(light, seen_, wing * (1. - rest), part + 2. * step(.5, rest)); vAt = on; vPlace = place;
  gl_Position = seen_ < .004 ? vec4(3., 3., 3., 1.) : vec4((mid + off) / uWide + uShift, 0., 1.); }`;

// Near ones are drawn feather by feather, with the light behind them. Where vanes lie over each other the light goes through
// both, so it is enough to add up how much there is in the way, in any order: overlaps come out deep, single vanes bright.
const FRAGMENT = `${HEAD}${NOISE}in vec2 vAt, vPlace; flat in vec3 vHue; flat in vec4 vHow; out vec4 o; uniform int uFirst; float gThick, gOpen, gPx; float sq(float x) { return x * x; }
/** One feather from its root, leaning outward from straight back by an angle: its length, half its width, and how much narrower its end is. */
void feather(vec2 at, vec2 root, float lean, float long_, float half_, float slim) { vec2 way = vec2(sin(lean), -cos(lean)), q = at - root; float s = dot(q, way) / long_, c = q.x * -way.y + q.y * way.x; if (s < 0. || s > 1.) return;
  float w = half_ * (1. - slim * smoothstep(.42, .62, s)) * smoothstep(-.02, .14, s) * sqrt(max(1. - sq(max(s - .84, 0.) / .16), 0.)), in_ = smoothstep(w + gPx, w - gPx, abs(c)); if (in_ <= 0.) return;
  float shaft = smoothstep(.0035 + gPx, .0015, abs(c + w * .18)) * (1. - .7 * s), barbs = .10 * sin((abs(c) * 1.3 + s * long_) * 700.) * clamp(1. - gPx * 260., 0., 1.); gThick += in_ * (.52 + .30 * clamp(c / half_, -1., 1.) + 1.1 * shaft * clamp(1. - gPx * 90., .15, 1.) + barbs); gOpen *= 1. - in_; }
float lead(float x) { return mix(.13, .24, smoothstep(0., .40, x)) - .09 * smoothstep(.40, .66, x); }
void wing_(vec2 at) { float x = at.x, d = lead(x) - at.y;
  if (x > .34) for (int i = 0; i < 10; i++) { float u = float(i) / 9.; feather(at, vec2(mix(.42, .60, u), mix(.15, .145, u)), mix(.36, 1.44, pow(u, .88)), .40 + .12 * sin(3.1416 * (.18 + .62 * u)), mix(.036, .029, u), .42 * smoothstep(.2, .7, u)); }
  float j = floor((x - .20 * max(d - .06, 0.)) / .036); for (float i = max(j - 2., 0.); i <= min(j + 2., 12.); i++) { float u = i / 12., r = .02 + .036 * i; feather(at, vec2(r, lead(r) - .05), mix(-.06, .34, u), mix(.35, .38, u) + .012 * sin(i * 2.4), .030, 0.); }
  j = floor((x - .1 * d) / .033); for (float i = max(j - 1., 0.); i <= min(j + 2., 17.); i++) { float r = .012 + .033 * i, u = i / 17.; feather(at, vec2(r, lead(r) - .035), mix(.0, .75, u * u), .185 - .05 * u, .024, 0.); feather(at, vec2(r + .016, lead(r) - .012), mix(.05, .8, u * u), .105 - .03 * u, .021, 0.); }
  float arm = .052 * (1. - .75 * smoothstep(.36, .66, x)), in_ = smoothstep(-gPx, gPx, d) * smoothstep(arm + .012, arm - .012, d) * smoothstep(.70, .64, x); gThick += in_ * 1.1; gOpen *= 1. - in_; }
float body(vec2 at, out float e) { float y = at.y, w = .105 * sqrt(max(1. - sq((y - .02) / .31), 0.)); w = max(w, .064 * sqrt(max(1. - sq((y - .335) / .075), 0.))); if (y > .05 && y < .36) w = max(w, mix(.098, .054, smoothstep(.05, .30, y))); if (y >= .36) w = max(w, .030 * clamp((.475 - y) / .10, 0., 1.)); e = min(abs(at.x) / max(w, .001), 1.); return smoothstep(w + gPx, w - gPx, abs(at.x)) * step(.004, w); }
void main() { float wing = vHow.z, cover = 1.; vec3 c;
  if (uFirst > 0 && vHow.w < 2.) { gThick = 0.; gOpen = 1.; gPx = max(length(fwidth(vPlace)) * .5, .0008); float rim = 0.; vec2 at = vec2(abs(vPlace.x), vPlace.y);
    if (vHow.w > .5) { for (int i = 0; i < 4; i++) feather(at, vec2(.012 * float(i), -.20), .13 * float(i), .47 - .02 * float(i), .036, 0.); float e, in_ = body(vPlace, e); gThick = mix(gThick, 2.7 - 1.5 * e * e * e, in_); gOpen *= 1. - in_; rim = in_ * pow(e, 8.) * .35; cover = (1. - gOpen) * wing; }
    else { wing_(at); rim = .6 * exp(-sq((lead(at.x) - at.y - .006) / .007)) * smoothstep(.62, .5, at.x) * (1. - gOpen) * wing; cover = mix(1., 1. - gOpen, wing); gThick = mix(1., gThick, wing); }
    if (cover <= .004) discard; c = pow(mix(vHue, vec3(1), .035), vec3(.22 + .70 * gThick)) * exp(-.42 * gThick) * 2.0 * vHow.x + rim * vHow.x * vec3(1., .95, .88); }
  else c = pow(vHue + .004, vec3(.80)) * 1.2 * vHow.x;
  cover *= vHow.y; if (vHow.w >= 2.) cover *= (1. - vAt.x * vAt.x) * min(vHow.x * 1.4, 1.); o = vec4(c * 1.35 * cover, cover * .96); }`;

export type Flock = { look(size: [number, number], shift: [number, number], look: number[], wide: [number, number], f: number, step: number, hole: number): void };
export function flock(gl: WebGL2RenderingContext): Flock {
  const p = program(gl, VERTEX, FRAGMENT);
  const strip = (from: number, quads: number) => Array.from({ length: quads }, (_, n) => [0, 1, 2, 2, 1, 3].map((v) => from + 2 * n + v)).flat();
  const mesh = (corners: number[]) => {
    const own = gl.createVertexArray()!, was = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null;
    gl.bindVertexArray(own);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(corners), gl.STATIC_DRAW);
    gl.bindVertexArray(was);
    return { own, count: corners.length };
  };
  const plain = mesh(strip(0, 2 * PLAIN)), fine = mesh([...strip(0, 2 * FINE), ...strip(100, 1)]);
  return {
    look(size, shift, look, wide, f, step, hole) {
      const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null;
      p.use();
      gl.uniformMatrix3fv(p.at("uLook"), false, look);
      gl.uniform2f(p.at("uWide"), ...wide);
      gl.uniform2f(p.at("uPx"), 1 / size[0], 1 / size[1]);
      gl.uniform2f(p.at("uShift"), (-2 * shift[0]) / size[0], (-2 * shift[1]) / size[1]);
      gl.uniform1f(p.at("uF"), f);
      gl.uniform1f(p.at("uStep"), step);
      gl.uniform1f(p.at("uHole"), hole);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const [m, first, many] of [[plain, 0, ALL - NEAR], [fine, ALL - NEAR, NEAR]] as const) {
        gl.uniform1i(p.at("uFirst"), first);
        gl.bindVertexArray(m.own);
        gl.drawElementsInstanced(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0, many);
      }
      gl.disable(gl.BLEND);
      gl.bindVertexArray(was);
    },
  };
}
