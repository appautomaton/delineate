// The body of glass of frames 340 to 359: the bud of an iris, three petals wound round each other to a point, cut out of
// one piece and polished. The flower, the rainbow and the ring round a pupil have the one name, and the film goes from
// each to the next.
//
// The surface is worked out, not stored. At any height the cut is three times the same few flats, turned further the
// higher it is, so every edge climbs round the body, and climbs on as it turns. Light is followed through it from the
// eye, a wavelength at a time. What it throws on the wall and the floor is a few long spectra, one from each flat that
// faces the beam: they lie as such a flat would lay them, but which ones, and when, is chosen by hand.

import { HEAD, WHOLE, program } from "./stage.ts";
import { LEAN_A, LEAN_B, OPEN, SPAN, SPECTRUM, inRoom, setRoom, type Eye, type Line, type Sun, type Wall } from "./light-room.ts";

const rad = Math.PI / 180;
/** The sun has come round: it goes in through the slit, through the glass, and toward us. */
export const ROUND: Sun = { way: 21 * rad, fall: 0.42, gap: 0.5, fill: [0.46, 0.27, 0.165], air: 0.0006 };
/** Where the glass stands, in plan, and how high it is. */
export const STANDS = [1.12, 0.61] as const, HIGH = 2.4;

// One petal seen from above, from its lip round to under the next one's: the corners, as angle and distance.
const CORNERS = [[3, 1], [30, 0.975], [66, 0.93], [105, 0.79], [117.5, 0.985], [123, 1]].map(([a, r]) => [a * rad, r]);
/** The flats: where each ends, which way it faces, how far out it lies, and how far to one side its middle is. */
export const FLATS = CORNERS.slice(1).map(([b, s], k) => {
  const [a, r] = CORNERS[k], [x, y] = [s * Math.cos(b) - r * Math.cos(a), s * Math.sin(b) - r * Math.sin(a)], long = Math.hypot(x, y);
  return { to: b, turn: Math.atan2(-x / long, y / long), far: (r * Math.cos(a) * y - r * Math.sin(a) * x) / long, mid: (r * Math.cos(a) * x + r * Math.sin(a) * y) / long + long / 2 };
});

export const BUD = `
const vec2 STANDS = vec2(${STANDS}); const float HIGH = ${HIGH}, THIRD = ${(2 * Math.PI) / 3}, LIP = ${CORNERS[0][0]};
uniform float uTurn; uniform vec2 uLean;
/** How far a place is outside the glass (less than 0 within), and the way out. */
vec4 bud(vec3 p) { float h = clamp(p.y / HIGH, 0., 1.), g = .15 + h * (1.9 - 1.15 * h), R = (1. - h) * g, dR = ((1. - h) * (1.9 - 2.3 * h) - g) / HIGH;
  float wind = uTurn + h * (2.3 + 1.7 * h), dw = (2.3 + 3.4 * h) / HIGH; vec2 v = p.xz - STANDS - uLean * h * h, dl = uLean * 2. * h / HIGH;
  float a = atan(v.y, v.x), f = mod(a - wind - LIP, THIRD) + LIP; vec2 flat_ = ${FLATS.slice(0, -1).map((f) => `f < ${f.to} ? vec2(${f.turn}, ${f.far}) : `).join("")}vec2(${FLATS.at(-1)!.turn}, ${FLATS.at(-1)!.far});
  float to = a - f + flat_.x; vec2 m = vec2(cos(to), sin(to)); vec3 n = vec3(m.x, dw * dot(v, vec2(-m.y, m.x)) - flat_.y * dR - dot(dl, m), m.y);
  float l = 1. / length(n), out_ = (dot(v, m) - flat_.y * R) * l; if (-p.y > out_) return vec4(0., -1., 0., -p.y); return vec4(n * l, max(out_, p.y - HIGH)); }
/** Where a ray comes near the glass at all. */
bool near(vec3 o, vec3 d, out float t, out float end) { vec2 q = o.xz - STANDS; float a = dot(d.xz, d.xz), b = dot(q, d.xz), c = dot(q, q) - .36, k = b * b - a * c; t = 0.; end = 0.; if (k < 0.) return false; k = sqrt(k);
  float y0 = (0. - o.y) / d.y, y1 = (HIGH - o.y) / d.y; t = max(max((-b - k) / a, min(y0, y1)), 0.); end = min((-b + k) / a, max(y0, y1)); return end > t; }
bool strikes(vec3 o, vec3 d, out float t, out vec3 n) { float end; if (!near(o, d, t, end)) return false; 
  for (int i = 0; i < 40; i++) { vec4 b = bud(o + d * t); if (b.w < .0008) { n = b.xyz; return true; } t += max(b.w * .85, .0012); if (t > end) return false; } n = bud(o + d * t).xyz; return true; }
/** From just inside the glass to the far side of it. */
vec3 across(inout vec3 p, vec3 d, out float long_) { vec4 b; long_ = 0.; for (int i = 0; i < 20; i++) { b = bud(p); if (b.w > -.0009 && long_ > .004) break; float s = max(-b.w * .98, .005); p += d * s; long_ += s; } b = bud(p); return b.xyz; }
float bounced(float c, float n) { float g = n * n - 1. + c * c; if (g <= 0.) return 1.; g = sqrt(g); float a = (g - c) / (g + c), b = (c * (g + c) - 1.) / (c * (g - c) + 1.); return .5 * a * a * (1. + b * b); }
`;

const STREAKS = 3;
const LOOK = `${HEAD}ROOM
${SPECTRUM}${BUD}
in vec2 vUv; out vec4 o; uniform vec3 uEye, uFrom, uAcross, uUp; uniform vec2 uPx; uniform float uPhase, uFire; uniform vec4 uStreak[${2 * STREAKS}];
/** Of a wavelength, 0 (red) to 1 (violet): how strongly the glass bends it. */
uniform float uSpread;
float bends(float w) { return 1.60 + uSpread * (bent(w) - .4); }
float shaken() { return fract(fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) + uPhase); }
/** What one flat of the glass throws on a surface: far is how far from the glass, y how far aside. The flat is a strip of some
    width, brighter along its edges and uneven as polish is; each wavelength lays its image of it a little further aside, the more
    so the further off. So near the glass they lie over each other and are nearly white, and further off they part. */
vec3 streak(float far, float y, int n) { vec4 a = uStreak[2 * n], b = uStreak[2 * n + 1]; if (a.w <= 0.) return vec3(0); float bend = b.x / (far + .25), half_ = b.y, step_ = far * a.y / (42. * half_), seed = float(n) * 7.3; y -= bend;
  if (y < far * a.x - half_ * 1.5 - .05 || y > far * (a.x + a.y) + half_ * 1.5 + .05) return vec3(0); vec3 s = vec3(0); float from = shaken();
  for (int i = 0; i < 6; i++) { float w = (float(i) + from) / 6., at = (y - far * (a.x + a.y * bent(w))) / half_, in_ = smoothstep(1.12 + step_ * 2., .9 - step_ * 2., abs(at)); if (in_ <= 0.) continue;
    float wave = puff(vec2(at * 1.7 + seed, far * .9 + seed)), fine = puff(vec2(at * 6. + wave * 1.5 + seed, far * .55)); s += spectrum(w) * (1. - .45 * smoothstep(.65, 1., w)) * in_ * (.25 + .9 * wave * wave + mix(1.5 * smoothstep(.5, .85, fine), .3, min(step_ * 6., 1.)) + .16 / (.10 + step_ * 2.) * exp(-pow((abs(at) - .86) / (.10 + step_ * 2.), 2.))); }
  return s / 6. * a.w * exp(-pow(far / b.z, 3.)) / (.25 + far * (.45 + .12 * far)); }
/** What the glass throws on wall B, and on the floor, from where it stands. */
const vec2 FOOT = vec2(FOOT); const float AWAY = AWAY_;
vec3 onWall(vec2 q) { float x = q.x - FOOT.x; if (x < -.3) return vec3(0); float far = sqrt(x * x + AWAY * AWAY); return (streak(far, q.y - FOOT.y, 0) + streak(far, q.y - FOOT.y, 1)) * smoothstep(-.3, .5, x); }
vec3 onFloor(vec3 h) { vec2 r = h.xz - STANDS; float far = r.x * .62 + r.y * .785; return far < .1 ? vec3(0) : streak(far, -r.x * .785 + r.y * .62, 2) * smoothstep(.1, .5, far); }
vec3 floorLight(vec3 h, float sun) { float haze = 0.; vec3 q = vec3(0., .42 * TALL, 0.) - h; float r2 = dot(q, q) + .4; q /= sqrt(r2); haze = 3. * max(q.y, 0.) * max(-dot(q.xz, NA), 0.) / r2 * outside(-q.xz);
  return vec3(.050, .042, .036) * (GOLD * DAY * FALL / sqrt(1. + FALL * FALL) * beam(h) * sun + WHITE * FILL * SKY * uGives * haze * OPEN * TALL / 3. / PI + given(h, vec3(0, 1, 0))) + .30 * onFloor(h); }
/** The dark behind us, which only the glass sees: tall windows far off. */
vec3 behind(vec3 d, float cone) { float a = atan(d.z, d.x), e = asin(clamp(d.y, -1., 1.)); return (vec3(1., .97, .92) * 26. * under(a - 1.02, .05, .008 + cone) + vec3(.92, .96, 1.) * 14. * under(a - 2.3, .13, .008 + cone)) * smoothstep(-.12, -.06, e) * smoothstep(1., .96, e); }
/** The day through small holes in the roof and the walls, which the glass takes apart: each comes out of one cut in one
    colour, and out of the next in another. While the light is held there are more of them, and larger. */
vec3 fires(vec3 d, float cone) { vec2 g = vec2(atan(d.z, d.x) * 2.7 + d.y, d.y * 3.3), c = floor(g), h = rnd2(ivec2(c)); float n = rnd(ivec2(c) + 31), big = mix(.012, .085, uFire) * (.35 + 1.3 * h.x * h.x), seen_ = sqrt(big * big + cone * cone); if (n > mix(.3, .85, uFire)) return vec3(0); vec2 off = (fract(g) - .5 - (h - .5) * .6) / vec2(2.7, 3.3);
  return vec3(mix(80., 15., uFire) * (.25 + h.y)) * big * big / (seen_ * seen_) * smoothstep(seen_ * 1.1, seen_ * .75 - cone * .4, length(off)); }
/** What a ray sees that has left the glass, or the floor: the room, without the glass. From the glass it sees two more
    openings than we do, one far along each wall, and against them the stone is dark. */
vec3 seen(vec3 p, vec3 d, float rough, bool glass) { float tf = d.y < 0. ? -p.y / d.y : 1e5, tb = meet(p, d, NB, dot(C, NB)), ta = meet(p, d, NA, 0.), t = min(tf, min(ta, tb)); if (t > 60.) return glass ? behind(d, rough) : vec3(0);
  vec3 h = p + d * t, s; vec2 spot = vec2(.006 + rough * t, .008 + rough * t * (1.2 + .55 / max(abs(d.y) + .1, .1)));
  if (t == tf) { s = floorLight(h, 1.) * (glass ? .4 : 1.); vec3 r = vec3(d.x, -d.y, d.z); float f = .045 + .955 * pow(1. - clamp(r.y, 0., 1.), 5.); float k = meet(h, r, NA, 0.); vec3 g = h + r * k; if (k < 60.) s += f * WHITE * SKY * line(vec2(dot(g.xz, A), g.y), vec2(.02 + .01 * k, .05 + .03 * k)); else if (glass) s += f * behind(r, rough); }
  else if (t == tb) { vec2 q = vec2(dot(h.xz - C, B), h.y); vec3 l = textureLod(uWall, q / ${SPAN}, log2(max(spot.y / .0025, 1.))).rgb; s = STONE * l.b * (GOLD * DAY * l.r * beam(h) + (glass ? .25 : 1.) * (WHITE * FILL * SKY * l.g * uGives + vec3(.05, .035, .025) * uGives)) + .8 * onWall(q) * l.r / .24; if (glass) s += vec3(1., .96, .90) * 4.5 * under(q.x - 7.2, .7, .02) * under(q.y - 2., 2.2, .02); }
  else { vec2 q = vec2(dot(h.xz, A), h.y); float tall = under(q.y - .5 * TALL, .5 * TALL, spot.y); s = (glass ? .3 : 1.) * STONE * vec3(.04, .026, .018) * uGives + WHITE * SKY * (glass ? 3. : 1.) * line(q, spot) + STONE * WHITE * mix(vec3(1), FILL, .6) * SKY * uGives * tall * (.12 * under(q.x + .5 * OPEN + .1, .13, spot.x + .06) + .30 * under(q.x - .5 * OPEN - .1, .13, spot.x + .06)); if (glass) s += vec3(.93, .97, 1.) * 4. * under(q.x + 3.6, .75, .02) * under(q.y - 2., 2.2, .02); }
  return s; }

/** All of that together, for a ray that has come to stand for so wide a cone that nothing in it can be told apart. */
vec3 all_() { return vec3(1., .96, .92) * mix(.10, .16, uFire); }
/** Through the glass and out again, by all its ways. A ray stands for the cone of one point of the picture (cone, how wide), and
    every meeting with a wound flat opens that cone. As it opens, what it sees is taken wider and its colours close up; when
    it is too wide to tell anything apart it ends in the mean of all there is. So the glass has no speck finer than a point. */
vec3 through(vec3 p0, vec3 d0, vec3 n0, float cone0) { float f0 = bounced(max(dot(-d0, n0), 0.), 1.60); vec3 s = f0 * seen(p0 + n0 * .004, reflect(d0, n0), cone0, true);
  float shake = fract(shaken() * .125 + uPhase);
  for (int k = 0; k < 2; k++) { float w = (float(k) + shake) / 2., bend = bends(w), left = 1. - f0, cone = cone0; vec3 d = refract(d0, n0, 1. / bend), p = p0 - n0 * .003, own = vec3(0), plain = vec3(0);
    for (int i = 0; i < 6; i++) { float l; vec3 n = across(p, d, l); left *= exp(-l * .012); cone *= 1.3 + 2.2 * l;
      float lost = smoothstep(.12, .5, cone); plain += left * lost * all_(); left *= 1. - lost; if (left < .03) break;
      vec3 e = refract(d, -n, bend); float f = dot(e, e) < .5 ? 1. : bounced(max(dot(-e, -n), 0.), bend); if (f < 1.) { vec3 got = left * (1. - f) * (seen(p + n * .004, e, cone * 1.5, true) + fires(e, cone * 1.5)); float grey = smoothstep(.04, .25, cone); own += got * (1. - grey); plain += got * grey; }
      left *= f; if (left < .03) break; d = reflect(d, n); p -= n * .003; }
    s += (own * spectrum(w) + plain) / 2.; }
  return min(s, vec3(mix(16., .9, smoothstep(.06, .24, cone0)))); }

/** How much of the sun gets past the glass to here; what goes through it falls elsewhere, and is on the map. */
float past(vec3 h) { float lit = 1., u, end; vec3 up = normalize(vec3(-SUNWARD.x, FALL, -SUNWARD.y)); if (!near(h, up, u, end)) return 1.;
  for (int i = 0; i < 24; i++) { float b = bud(h + up * u).w; lit = min(lit, .5 + b / (.012 * u + .003)); if (lit <= 0. || u > end) break; u += max(b * .9, .01); } return clamp(lit, 0., 1.); }
void main() { vec2 c = vUv * 2. - 1.; vec3 way = uFrom + uAcross * c.x + uUp * c.y, d = normalize(way), e = uEye; float len = 1. / length(way);
  float tf = d.y < 0. ? -e.y / d.y : 1e5, ta = meet(e, d, NA, 0.), tb = meet(e, d, NB, dot(C, NB)), t = min(tf, min(ta, tb)); vec3 h, s = vec3(0), n;
  vec3 rx = uAcross * uPx.x * 2. * len, ry = uUp * uPx.y * 2. * len; float px = length(ry) * t, tg, weight = 1.; vec3 o1 = e, d1 = d; n = -d; bool glass = strikes(e, d, tg, n) && tg < t; float cone = clamp(.0025 + .35 * length(fwidth(n)), 0., .25);
  if (glass) t = tg; h = e + d * t;
  if (!glass && t == tf) { float worn; vec3 m = ground(h.xz, px * 3., worn), r = reflect(d, m); r.y = abs(r.y); float f = .045 + .955 * pow(1. - clamp(dot(m, -d), 0., 1.), 5.);
    s = floorLight(h, past(h)) * (.8 + .4 * worn);
    if (strikes(h, r, tg, n)) { glass = true; o1 = h; d1 = r; weight = f; h = h + r * tg; cone = .02; } else s += f * (.78 * seen(h, r, .004 + .008 * worn, false) + .22 * seen(h, r, .04, false)); }
  else if (!glass && t == tb) { vec3 N = vec3(NB.x, 0., NB.y); float dn = dot(d, N); vec3 hx = t * (rx - d * dot(rx, N) / dn), hy = t * (ry - d * dot(ry, N) / dn);
    vec2 q = into(vec2(dot(h.xz - C, B), h.y), d); vec3 tone = textureGrad(uWall, q / ${SPAN}, vec2(dot(hx.xz, B), hx.y) / ${SPAN}, vec2(dot(hy.xz, B), hy.y) / ${SPAN}).rgb; s = wallB(q, h, vec2(dot(hx.xz, B), hx.y), vec2(dot(hy.xz, B), hy.y), past(h)) + mix(vec3(1), STONE, .7) * tone.b * onWall(q) * min(pow(tone.r / .24, 1.25), 3.2); }
  else if (!glass) { s = wallA(vec2(dot(h.xz, A), h.y), h, d, px, vec3(0)); }
  if (glass) s += weight * through(h, d1, n, cone);
  // The air between us and all this: the haze of the slit, and the sheet of sun as far as the glass lets it be seen.
  { float L = dot(d.xz, d.xz), tc = -dot(e.xz, d.xz) / L; vec2 q = e.xz + d.xz * tc; float b = sqrt(dot(q, q) + .05), l = sqrt(L), n0 = dot(q, NA), n1 = dot(d.xz, NA);
    float air = max(n0 / (l * b) * (atan(l * (t - tc) / b) - atan(-l * tc / b)) + n1 / (2. * L) * log((L * (t - tc) * (t - tc) + b * b) / (L * tc * tc + b * b)), 0.);
    vec3 m = e + d * clamp(tc, 0., t); float r = b + .25; s += WHITE * FILL * SKY * uGives * air * (atan((TALL - m.y) / r) + atan(m.y / r)) * OPEN * HAZE;
    float shake = fract(fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) / 8. + uPhase);
    // The beam is a block of light in plan; the ray's way through it, in a few steps.
    float k = dot(SUNWARD, A) / dot(SUNWARD, NA), a0 = dot(e.xz, A) - dot(e.xz, NA) * k, da = dot(d.xz, A) - dot(d.xz, NA) * k, w = .5 * uLine.y + .08, u0 = (-w - a0) / da, u1 = (w - a0) / da; float lo = max(min(u0, u1), 0.), hi = min(max(u0, u1), t);
    if (hi > lo) { float sum = 0.; for (int i = 0; i < 5; i++) { vec3 g = e + d * mix(lo, hi, (float(i) + shake) / 5.); float far = dot(g.xz - STANDS, SUNWARD); sum += beam(g) * (far > 0. && abs(dot(g.xz - STANDS, vec2(-SUNWARD.y, SUNWARD.x))) < .42 && g.y + far * FALL < HIGH ? .15 : 1.); } s += GOLD * DAY * (hi - lo) * sum / 5. * .011; } }
  o = vec4(s, 1.); }`;

/** What one flat of the glass throws: how steeply its red goes aside, how much further its violet, how strong it is; how it bends
    near the glass, how wide the flat is (half, in metres), how far it reaches. */
export type Streak = { way: number; parts: number; strong: number; bend: number; half: number; reach: number };
export type Glass = { /** How far it has turned; how strongly it parts the colours. */ turn: number; spread: number; /** What it throws: twice on the wall, once on the floor. */ throws: Streak[]; /** How much of the fire it holds shows. */ fire: number };
/** It does not stand quite straight; how far its tip is off, in plan. */
export const leans = (turn: number): [number, number] => [Math.cos(turn) * 0.17, Math.sin(turn) * 0.17];
export type Form = { look(ask: { t: number; size: [number, number]; shift: [number, number] }, eye: Eye, line: Line, on: Wall, glass: Glass): void };
export function form(gl: WebGL2RenderingContext, soft: WebGLTexture): Form {
  // Where the glass stands against wall B: along it, and half way up.
  const c = 0.5 * OPEN + ROUND.gap, foot = (STANDS[0] - c * Math.cos(LEAN_A)) * Math.cos(LEAN_B) + (STANDS[1] + c * Math.sin(LEAN_A)) * Math.sin(LEAN_B);
  const away = -(STANDS[0] - c * Math.cos(LEAN_A)) * Math.sin(LEAN_B) + (STANDS[1] + c * Math.sin(LEAN_A)) * Math.cos(LEAN_B);
  const p = program(gl, WHOLE, LOOK.replace("ROOM", inRoom(ROUND)).replace("FOOT)", `${foot.toFixed(4)}, 1.02)`).replace("AWAY_", away.toFixed(4)));
  return {
    look({ t, size, shift }, eye, line, on, glass) {
      setRoom(gl, p, size, shift, t, eye, line, on, soft);
      gl.uniform1f(p.at("uTurn"), glass.turn);
      gl.uniform2f(p.at("uLean"), ...leans(glass.turn));
      gl.uniform1f(p.at("uSpread"), glass.spread);
      gl.uniform1f(p.at("uFire"), glass.fire);
      gl.uniform4fv(p.at("uStreak"), glass.throws.flatMap((s) => [s.way, s.parts, 0, s.strong, s.bend, s.half, s.reach, 0]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
