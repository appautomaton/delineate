// The dark room of frames 300 to 359, and the light that makes it. In plan (x to the right, z toward us, metres): the
// slit stands at the origin, between the end of wall A, which is thick and runs to the left and a little toward us, and
// wall B, which runs from the slit's right side to the right and toward us, so the light rakes along it. The words are
// cut into wall B. The floor is dark stone, polished.

import { HEAD, WHOLE, program, type Program } from "./stage.ts";
import type { Word } from "./words.ts";

const rad = Math.PI / 180;
/** How far wall A and wall B lean toward us from a wall that would face us. */
export const LEAN_A = 20 * rad, LEAN_B = 35 * rad;
/** The slit when it is open: its width and height. */
export const OPEN = 0.52, TALL = 5.2;

/** Which way the sun goes in through the slit, in plan (0 is to the right, more is toward us), and how steeply it falls. */
/** `gap` is how far wall B stands off from the slit: at 0 it is the slit's right side. `fill` is what colour the light is
    that has been about the room before it lands, and `air` how much of it hangs in the air. */
export type Sun = { way: number; fall: number; gap: number; fill: [number, number, number]; air: number };
export const LOW: Sun = { way: 30 * rad, fall: 0.16, gap: 0, fill: [1, 1, 1], air: 0.0012 };

/** The plan and the light, for every shader that needs them. */
export const plan = ({ way, fall, gap, fill, air }: Sun) => `
const float PI = 3.14159265, OPEN = ${OPEN}, TALL = ${TALL}, THICK = .75, FLARE = .2, GAP = ${gap.toFixed(3)}, HAZE = ${air}; const vec3 FILL = vec3(${fill});
const vec2 A = vec2(${Math.cos(LEAN_A)}, ${-Math.sin(LEAN_A)}), NA = vec2(${Math.sin(LEAN_A)}, ${Math.cos(LEAN_A)});
const vec2 B = vec2(${Math.cos(LEAN_B)}, ${Math.sin(LEAN_B)}), NB = vec2(${-Math.sin(LEAN_B)}, ${Math.cos(LEAN_B)});
const vec2 C = A * (OPEN * .5 + GAP);
// The low sun outside, and the bright haze round it: which way its light goes in plan, and how steeply it falls.
const float SUN = ${way}, FALL = ${fall};
const vec2 SUNWARD = vec2(${Math.cos(way)}, ${Math.sin(way)});
const vec3 WHITE = vec3(1., .975, .93), GOLD = vec3(1., .905, .755), STONE = vec3(.80, .715, .615);
/** How bright the outside is in the direction light comes in by, given as its way in plan. */
float outside(vec2 way) { float a = (atan(way.y, way.x) - SUN) / .24; return .3 + 1.7 / (1. + a * a * 1.6); }
`;

/** What the eye makes of each wavelength from 685 to 415 nanometres, in the screen's light: the standard observer (in the
    lobes of Wyman, Sloan and Shirley), under a sun a little warm. Yellow is the brightest and violet the faintest. A pure
    wavelength is purer than any screen; the greens are brought in toward white as far as they must be, the ends are cut. */
const SEEN = Array.from({ length: 33 }, (_, k) => {
  const l = 685 - (270 * k) / 32, lobe = (at: number, below: number, above: number) => Math.exp(-0.5 * ((l - at) / (l < at ? below : above)) ** 2);
  const x = 1.056 * lobe(599.8, 37.9, 31) + 0.362 * lobe(442, 16, 26.7) - 0.065 * lobe(501.1, 20.4, 26.2), y = 0.821 * lobe(568.8, 46.9, 40.5) + 0.286 * lobe(530.9, 16.3, 31.1), z = 1.217 * lobe(437, 11.8, 36) + 0.681 * lobe(459, 26, 13.8);
  const c = [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.204 * y + 1.057 * z], least = Math.min(...c), in_ = least < 0 ? y / (y - least) : 1, mid = Math.min(1, Math.max(0, (l - 455) / 25)) * Math.min(1, Math.max(0, (605 - l) / 25));
  return c.map((v) => Math.max(0, y * mid * (1 - in_) + v * (1 - mid * (1 - in_))) * (1 + (0.25 * (l - 550)) / 135));
});
const WHITE_OF = [0, 1, 2].map((i) => SEEN.reduce((s, c) => s + c[i], 0) / SEEN.length);
/** `spectrum(w)`: a wavelength's colour, 0 (red) to 1 (violet); all together they are white. `bent(w)`: how far glass throws
    it aside, 0 to 1, the violet far more than its share. */
export const SPECTRUM = `const vec3 SEEN[33] = vec3[33](${SEEN.map((c) => `vec3(${c.map((v, i) => (v / WHITE_OF[i]).toFixed(3))})`).join(", ")});
vec3 spectrum(float w) { w = clamp(w, 0., 1.) * 31.999; int i = int(w); return mix(SEEN[i], SEEN[i + 1], fract(w)); }
float bent(float w) { float l = 685. / (685. - 270. * w); return (l * l - 1.) / ${((685 / 415) ** 2 - 1).toFixed(4)}; }
`;

export const NOISE = `
uint mixed(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; return x ^ (x >> 16); }
float rnd(ivec2 p) { return float(mixed(uint(p.x) * 73856093u ^ mixed(uint(p.y) * 19349663u))) / 4294967296.; }
vec2 rnd2(ivec2 p) { return vec2(rnd(p), rnd(p + 7919)); }
float grain(vec2 p) { ivec2 i = ivec2(floor(p)); vec2 f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(rnd(i), rnd(i + ivec2(1, 0)), u.x), mix(rnd(i + ivec2(0, 1)), rnd(i + 1), u.x), u.y); }
float cloud(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * grain(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3; a *= .5; } return s; }
`;

// Wall B is 10.24 by 5.12 metres of travertine in slabs, honed, with a word cut into it. First its relief, in metres.
const WALL = [4096, 2048] as [number, number];
export const SPAN = "vec2(10.24, 5.12)";
export type Cut = { word: Word; /** Where the word begins, its baseline, and its size, in metres. */ at: [number, number]; em: number };
const RELIEF = `${HEAD}${NOISE}in vec2 vUv; uniform sampler2D uWord; uniform vec4 uAt; uniform vec2 uWide; out vec4 o;
float letter(vec2 p) { vec2 q = (p - uAt.xy) / uAt.z; q = (q + vec2(.25, .5)) / uWide; if (any(lessThan(q, vec2(0))) || any(greaterThan(q, vec2(1)))) return -1.; 
  vec2 e = .6 / vec2(textureSize(uWord, 0)); return .25 * (texture(uWord, q + e).r + texture(uWord, q - e).r + texture(uWord, q + vec2(e.x, -e.y)).r + texture(uWord, q + vec2(-e.x, e.y)).r) * uAt.z; }
void main() { vec2 p = vUv * ${SPAN};
  float row = floor(p.y / .853), along = p.x / 1.72 + .5 * mod(row, 2.) + .13 * rnd(ivec2(int(row), 3)); ivec2 slab = ivec2(int(floor(along)), int(row));
  vec2 inside = vec2(fract(along) * 1.72, fract(p.y / .853) * .853), edge = min(inside, vec2(1.72, .853) - inside); float joint = min(edge.x, edge.y);
  vec2 q = p + 31.7 * rnd2(slab);                                                       // each slab is cut from another place
  float lean = q.y + .05 * cloud(q * vec2(.7, 1.3)) + .012 * cloud(q * vec2(3., 9.));  // the beds of the stone
  float bed = cloud(vec2(q.x * .5, lean * 13.)), fine = cloud(vec2(q.x * 2.5, lean * 70.));
  float open = smoothstep(.50, .72, cloud(vec2(q.x * .55, lean * 6.) + 40.));
  float holes = smoothstep(.60, .72, cloud(vec2(q.x * 7., lean * 40.) + 9.)) * open + .7 * smoothstep(.66, .73, cloud(vec2(q.x * 26., lean * 110.) + 3.)) * (.07 + open);
  vec2 tilt = (rnd2(slab + 50) - .5) * .007;
  float h = dot(inside - vec2(.86, .43), tilt) + (rnd(slab + 90) - .5) * .0012 + (bed - .5) * .0019 + (fine - .5) * .0005 + (grain(p * 420.) - .5) * .00012;
  h -= holes * .0085;
  h -= .009 * (1. - smoothstep(.0012, .0045, joint)) + .0012 * (1. - smoothstep(.003, .012, joint));
  float d = letter(p), v = max(d, 0.) * 1.05; h = mix(h, h * .5 - v, smoothstep(-.001, .003, d));
  float tint = .80 + .34 * (bed - .5) + .3 * (fine - .5) + .16 * (rnd(slab + 7) - .5) - .22 * holes; tint *= mix(.62, 1., smoothstep(.0008, .004, joint)); if (d > .002) tint = mix(tint, .86, .25);
  o = vec4(h, tint, d, 1.); }`;

// Then what falls on it, each place looking along its own relief toward the sun and toward the open slit: a wall lit
// from its side is nothing but its shadows. R: sun, before the slit cuts it to a beam. G: the haze through the whole slit
// open, and what the cut's lit side gives its dark side. B: the stone's own lightness, darker where it is deep.
const LIT = (sun: Sun) => `${HEAD}${plan(sun)}in vec2 vUv; uniform sampler2D uRelief; out vec4 o;
float at(vec2 p, float l) { return textureLod(uRelief, p / ${SPAN}, l).r; }
float clear(vec2 p, float h, vec3 l, float soft, float j) { float d = .003 * (1. + j), see = 1.; float slope = l.z / length(l.xy); vec2 way = normalize(l.xy);
  for (int i = 0; i < 44; i++) { float up = h + d * slope; if (up > .003) break; see = min(see, .5 + (up - at(p + way * d, 0.)) / (d * soft + .0004)); if (see <= 0.) return 0.; d *= 1.115; } return smoothstep(0., 1., see); }
void main() { vec2 p = vUv * ${SPAN}, e = vec2(${10.24 / 4096}, 0.); vec4 here = texture(uRelief, vUv); float h = here.r + .0002;
  vec3 n = normalize(vec3(at(p - e, 0.) - at(p + e, 0.), at(p - e.yx, 0.) - at(p + e.yx, 0.), 2. * e.x));
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  vec3 sun = normalize(vec3(-dot(SUNWARD, B), FALL, -dot(SUNWARD, NB)));
  float direct = max(dot(n, sun), 0.); if (direct > 0.) direct *= clear(p, h, sun, .012, j);
  vec3 P = vec3(C + B * p.x, p.y).xzy; float haze = 0.;
  for (int a = 0; a < 2; a++) for (int b = 0; b < 18; b++) {
    vec3 S = vec3(A * ((float(a) + .5) / 2. - .5) * OPEN, (float(b) + j) / 18. * TALL).xzy, D = S - P; float r2 = dot(D, D); D /= sqrt(r2);
    vec3 l = vec3(dot(D.xz, B), D.y, dot(D.xz, NB)); float w = max(dot(n, l), 0.) * max(-dot(D.xz, NA), 0.) / r2; if (w > 0.) haze += w * outside(-D.xz) * clear(p, h, l, .09, j); }
  haze *= OPEN * TALL / 36. / PI;
  o = vec4(direct, haze, here.g * (1. / (1. + 7. * max(-h - .01, 0.))) * (here.b > .001 ? .35 + 1.5 * max(dot(n, normalize(vec3(-.75, -.45, .5))), 0.) : 1.), 1.); }`;
const GIVEN = `${HEAD}in vec2 vUv; uniform sampler2D uLit, uRelief; out vec4 o;
void main() { vec4 l = texture(uLit, vUv); float deep = max(-texture(uRelief, vUv).r - .004, 0.); vec2 near = textureLod(uLit, vUv, 4.5).rg * .55 + textureLod(uLit, vUv, 5.5).rg * .45;
  float shut = deep / (deep + .05); o = vec4(l.r + near.r * shut * .30, l.g + near.g * shut * .5, l.b, 1.); }`;

/** The sheet of soft uneven stuff that the floor, wall A and the air are drawn with. */
const PUFFS = `${HEAD}${NOISE}in vec2 vUv; out vec4 o; void main() { vec2 p = vUv * 32.; const float e = .03; o = vec4(vec2(cloud(p + vec2(e, 0)) - cloud(p - vec2(e, 0)), cloud(p + vec2(0, e)) - cloud(p - vec2(0, e))) / (2. * e) * .25 + .5, 0., cloud(p)); }`;
export function puffs(gl: WebGL2RenderingContext): WebGLTexture {
  const texture = gl.createTexture()!, to = gl.createFramebuffer()!, p = program(gl, WHOLE, PUFFS);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, 1024, 1024);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, to);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.viewport(0, 0, 1024, 1024);
  p.use();
  gl.disable(gl.BLEND);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.deleteFramebuffer(to);
  return texture;
}

export type Wall = { lit: WebGLTexture; word: Word; at: [number, number]; em: number };
export function wall(gl: WebGL2RenderingContext, cut: Cut, sun: Sun = LOW): Wall {
  const levels = Math.log2(WALL[0]) + 1;
  const sheet = (format: number) => {
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, levels, format, ...WALL);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return texture;
  };
  const to = gl.createFramebuffer()!;
  const pass = (p: Program, out: WebGLTexture, set: () => void) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0);
    gl.viewport(0, 0, ...WALL);
    p.use();
    set();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, out);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  const from = (p: Program, unit: number, name: string, texture: WebGLTexture) => (gl.activeTexture(gl.TEXTURE0 + unit), gl.bindTexture(gl.TEXTURE_2D, texture), gl.uniform1i(p.at(name), unit));
  gl.disable(gl.BLEND);
  const [relief, first, lit] = [sheet(gl.RGBA16F), sheet(gl.R11F_G11F_B10F), sheet(gl.R11F_G11F_B10F)];
  const [carve, light, give] = [program(gl, WHOLE, RELIEF), program(gl, WHOLE, LIT(sun)), program(gl, WHOLE, GIVEN)];
  pass(carve, relief, () => (from(carve, 0, "uWord", cut.word.texture), gl.uniform4f(carve.at("uAt"), ...cut.at, cut.em, 0), gl.uniform2f(carve.at("uWide"), cut.word.ems * cut.word.aspect, cut.word.ems)));
  pass(light, first, () => from(light, 0, "uRelief", relief));
  pass(give, lit, () => (from(give, 0, "uLit", first), from(give, 1, "uRelief", relief)));
  const fine = gl.getExtension("EXT_texture_filter_anisotropic");
  if (fine) (gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, lit), gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 8));
  for (const t of [relief, first]) gl.deleteTexture(t);
  gl.deleteFramebuffer(to);
  return { lit, word: cut.word, at: cut.at, em: cut.em };
}

/** What a ray meets in the room, and how bright it is. `uLine`: the light's own length, width, how far it has stood up
    (its angle, 0 lying) and how far it swings while the shutter is open. `uGives` is how much light it gives the room. */
export const inRoom = (sun: Sun) => `${plan(sun)}${NOISE}
uniform sampler2D uWall, uWord, uPuffs; uniform vec4 uAt, uLine; uniform vec2 uWide; uniform float uGives, uFrame, uPan;
const float SKY = 9., DAY = 7.6;
/** Soft uneven stuff, kept as a sheet: its height, and (rg) how it slopes; wide is how much of it one point takes in. */
vec4 puffs(vec2 p, float wide) { return textureLod(uPuffs, p / 32., log2(max(wide * 32., 1.))); }
float puff(vec2 p) { return textureLod(uPuffs, p / 32., 0.).a; }
/** The floor's slow waves and its wear. */
vec3 ground(vec2 p, float px, out float worn) { worn = smoothstep(.35, .75, puffs(p * 2.3 + 5., px * 2.3).a); vec2 n = puffs(p * 1.17, px * 1.17).rg * 2. - 1.; return normalize(vec3(-n.x * .021, 1., -n.y * .021)); }
float erfs(float x) { return tanh(1.2 * x); }
/** How much of a box from -h to h lies under a soft spot s wide at x. */
float under(float x, float h, float s) { return .5 * (erfs((x + h) / s) - erfs((x - h) / s)); }

/** The line of light in the plane of wall A, seen through a spot of that size: x along the wall, y up. */
float line(vec2 q, vec2 spot) { float c = cos(uLine.z), s = sin(uLine.z), half_ = .5 * uLine.x; q -= vec2(0., half_ * s + .5 * uLine.y * c); q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
  float along = mix(spot.x, spot.y, s), over = mix(spot.y, spot.x, s), swing = abs(q.x * uLine.w + uPan * s) * 1.7; over = sqrt(over * over + swing * swing);
  float lying = 1. - s, taper = 1. - lying * pow(min(abs(q.x) / half_, 1.), 3.) * .9; return under(q.x, half_, along) * under(q.y, .5 * uLine.y * taper, over); }

/** Where the beam of the sun through the slit passes: 1 inside, soft at its edges as it goes. */
float beam(vec3 p) { if (uGives < .01) return 0.; float t = dot(p.xz, NA) / dot(SUNWARD, NA), a = dot(p.xz - SUNWARD * t, A), up = p.y + t * FALL * 1.0; float soft = .012 + t * .014;
  return under(a, .5 * uLine.y, soft) * under(up - .5 * uLine.x, .5 * uLine.x, soft * 1.5) * step(0., t); }

/** The light that wall B and the floor give back to everything, which is all the far side of the room has. */
vec3 given(vec3 p, vec3 n) { vec3 s = vec3(0); for (int i = 0; i < 3; i++) { float u = 1.3 + 2. * float(i); vec3 q = vec3(C + B * u, 1.7).xzy + vec3(NB.x, 0., NB.y) * .3, d = q - p; float r2 = dot(d, d) + 1.5; d /= sqrt(r2);
    s += max(dot(n, d) * .8 + .2, 0.) * max(-dot(d.xz, NB), 0.) / r2 * (i == 0 ? 1.9 : i == 1 ? 1.2 : .55); } return s * STONE * FILL * uGives * .46; }

vec3 wallB(vec2 q, vec3 p, vec2 dx, vec2 dy, float sun) { const vec2 span = ${SPAN}; vec3 l = textureGrad(uWall, q / span, dx / span, dy / span).rgb;
  return mix(STONE * vec3(.9, .82, .74), STONE * vec3(1.06, 1.05, 1.03), smoothstep(.55, 1., l.b)) * l.b * (GOLD * DAY * l.r * beam(p) * sun + WHITE * FILL * SKY * l.g * uGives + given(p, vec3(NB.x, 0., NB.y)) * .35); }

/** The letters are cut deep enough for their far sides to move behind their near ones: the place the eye really meets. */
vec2 into(vec2 q, vec3 d) { vec2 lo = uAt.xy - vec2(0., .35 * uAt.z), hi = uAt.xy + vec2(uWide.x - .5, .85) * uAt.z; if (any(lessThan(q, lo)) || any(greaterThan(q, hi))) return q;
  vec2 way = vec2(dot(d.xz, B), d.y) / -dot(d.xz, NB); 
  float lo_ = 0., hi_ = 0.; bool cut = false;
#define DEEP(k) (max(textureLod(uWord, ((q + way * (k) - uAt.xy) / uAt.z + vec2(.25, .5)) / uWide, 0.).r, 0.) * uAt.z * 1.05)
  for (int i = 0; i < 16; i++) { hi_ = lo_ + .011; if (hi_ >= DEEP(hi_)) { cut = true; break; } lo_ = hi_; }
  if (cut) for (int i = 0; i < 5; i++) { float m = .5 * (lo_ + hi_); if (m >= DEEP(m)) hi_ = m; else lo_ = m; }
  return q + way * (hi_ < .012 ? 0. : hi_); }

/** Wall A where the ray meets its plane at q. It is thick, and its end is cut back to a flare, which the light runs
    along on its way in; right of the slit there is nothing but wall B going on outside, in full sun. */
vec3 wallA(vec2 q, vec3 p, vec3 d, float px, vec3 more) { float n = max(-dot(d.xz, NA), .05), h = .5 * OPEN; vec3 l;
  if (q.x < -h - FLARE || q.y > TALL + FLARE || (GAP > 0. && q.x > h + FLARE)) { vec2 slab = vec2(q.x / 1.9 + .5 * mod(floor(q.y / .94), 2.), q.y / .94), f = fract(slab), e = min(f, 1. - f) * vec2(1.9, .94); float bed = puffs(vec2(q.x * .6, q.y * 11. + 3. * puff(q)) + 9. * rnd2(ivec2(floor(slab))), px * 11.).a;
    return STONE * (.62 + .5 * bed) * mix(1., smoothstep(-.3 * px, .006 + px, min(e.x, e.y)), min(1., .012 / px)) * (given(p, vec3(NA.x, 0., NA.y)) + more); }
  // In the flare: how deep the ray goes before it meets the left side, the top, or the plane of the glass outside.
  vec2 v = vec2(dot(d.xz, A), d.y) / n; float left = (q.x + h + FLARE) / max(FLARE / THICK - v.x, 1e-3), top = (TALL + FLARE - q.y) / max(v.y + FLARE / THICK, 1e-3), right = GAP > 0. ? (h + FLARE - q.x) / max(v.x + FLARE / THICK, 1e-3) : 1e3, deep = min(min(left, right), top);
  if (deep >= THICK) { vec2 g = q + v * THICK; float w = .5 * uLine.y, soft = 1.5 * px; return WHITE * SKY * smoothstep(-w - soft, -w + soft, g.x) * (1. - smoothstep(w * 1.7 - soft, w * 1.7 + soft, g.x)) * (g.y < 0. ? .55 : 1.) * smoothstep(1.565, 1.5706, uLine.z); } float u = deep / THICK; vec2 g = q + v * deep; vec2 face = min(left, right) < top ? vec2(deep, g.y) : vec2(g.x + 3., deep * 1.4); float bed = puffs(vec2(face.x * 1.1, face.y * 11. + 2. * puff(face * 1.7)), px * 11.).a;
  float near = min(1., .5 * uLine.y / (THICK * (1.02 - u))); return STONE * (.55 + .7 * bed) * more * .5 * (1. - .7 * u) + STONE * (.55 + .7 * bed) * uGives * (min(left, right) < top ? 1. : .55) * (right < left ? 1.8 : 1.) * WHITE * mix(vec3(1), FILL, .6) * SKY * (.028 + .16 * near * near + .03 * u); }

float meet(vec3 o, vec3 d, vec2 n, float at) { float b = dot(d.xz, n); return b < 0. ? (at - dot(o.xz, n)) / b : 1e5; }
`;

/** Frames 300 to 339: the line, and the room it opens. */
const LOOK = `${HEAD}${inRoom(LOW)}in vec2 vUv; out vec4 o; uniform vec3 uEye, uFrom, uAcross, uUp, uEyeGoes, uFromGoes, uAcrossGoes; uniform vec2 uPx; uniform float uPhase;
vec3 reflected(vec3 p, vec3 d, float rough) { float tb = meet(p, d, NB, dot(C, NB)), ta = meet(p, d, NA, 0.), t = min(ta, tb); if (t > 60.) return vec3(0);
  vec3 h = p + d * t; vec2 spot = vec2(.004 + rough * t, .006 + rough * t * (1.2 + .55 / max(d.y + .1, .1)));
  vec3 s; if (tb < ta) { vec2 q = vec2(dot(h.xz - C, B), h.y); s = wallB(q, h, vec2(spot.x * 1.4, 0.), vec2(0., spot.y), 1.); } else s = STONE * .7 * given(h, vec3(NA.x, 0., NA.y));
  if (ta < 60.) { vec3 g = p + d * ta; vec2 q = vec2(dot(g.xz, A), g.y); spot = vec2(.004 + rough * ta, .006 + rough * ta * (1.2 + .55 / max(d.y + .1, .1))); s += WHITE * SKY * line(q, spot); if (uGives > .0) s += STONE * WHITE * SKY * uGives * .09 * under(q.x + .5 * OPEN + .1, .13, spot.x + .06) * under(q.y - .5 * TALL, .5 * TALL, spot.y); } return s; }
void main() { vec2 c = vUv * 2. - 1.;
  // Each point is taken at its own instant between this moment and the next, so what the camera passes is blurred, not repeated.
  float when = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uPhase) - .5; vec3 way = uFrom + uFromGoes * when + (uAcross + uAcrossGoes * when) * c.x + uUp * c.y, d = normalize(way), e = uEye + uEyeGoes * when; float len = 1. / length(way);
  float tf = d.y < 0. ? -e.y / d.y : 1e5, ta = meet(e, d, NA, 0.), tb = meet(e, d, NB, dot(C, NB)), t = min(tf, min(ta, tb)); vec3 h, s = vec3(0); if (uLine.z < .05) t = tf; h = e + d * t;
  if (t > 1e4) { t = 1e4; h = e + d * t; }
  vec3 rx = uAcross * uPx.x * 2. * len, ry = uUp * uPx.y * 2. * len; float px = length(ry) * t;
  if (t == tf) { float worn; vec3 n = ground(h.xz, px * 3., worn), r = reflect(d, n); r.y = abs(r.y); float f = .045 + .955 * pow(1. - clamp(dot(n, -d), 0., 1.), 5.);
    vec3 dim = vec3(.034, .031, .029) * (.7 + .6 * worn); float haze = 0.;
    for (int i = 0; i < 4; i++) { vec3 q = vec3(0., (float(i) + .5) / 4. * TALL, 0.) - h; float r2 = dot(q, q) + .02; q /= sqrt(r2); haze += max(q.y, 0.) * max(-dot(q.xz, NA), 0.) / r2 * outside(-q.xz); }
    s = dim * (GOLD * DAY * FALL * beam(h) + WHITE * SKY * uGives * haze * OPEN * TALL / 4. / PI + given(h, vec3(0, 1, 0)));
    s += f * (.72 * reflected(h, r, .004 + .008 * worn) + .28 * reflected(h, r, .045)); }
  else if (t == 1e4) ;
  else if (t == tb) { vec3 N = vec3(NB.x, 0., NB.y); float dn = dot(d, N); vec3 hx = t * (rx - d * dot(rx, N) / dn), hy = t * (ry - d * dot(ry, N) / dn);
    // The cut sides of the letters are narrower than what the camera passes in one moment, so there it is taken in ten,
    // and reaches over the moments on either side.
    vec2 q = vec2(dot(h.xz - C, B), h.y), m = (q - uAt.xy) / uAt.z; int parts = uPan != 0. && uGives > .02 && m.x > -.4 && m.x < uWide.x && m.y > -.5 && m.y < 1. ? 10 : 1; float own = when;
    for (int i = 0; i < parts; i++) { if (parts > 1) { when = 3. * ((float(i) + own + .5) / float(parts) - .5); way = uFrom + uFromGoes * when + (uAcross + uAcrossGoes * when) * c.x + uUp * c.y; d = normalize(way); e = uEye + uEyeGoes * when; h = e + d * meet(e, d, NB, dot(C, NB)); q = vec2(dot(h.xz - C, B), h.y); }
      s += wallB(into(q, d), h, vec2(dot(hx.xz, B) + abs(uPan) * 1.2 / float(parts), hx.y), vec2(dot(hy.xz, B), hy.y), 1.) / float(parts); } }
  else s = wallA(vec2(dot(h.xz, A), h.y), h, d, px, vec3(0));
  // The light itself. While it lies and turns it is a line in space; standing, it is the slit, at the outer side of wall A.
  { float back = -THICK * smoothstep(.9, 1.55, uLine.z), tl = meet(e, d, NA, back); vec3 g = e + d * tl; vec2 q = vec2(dot(g.xz, A), g.y); if (g.y > -.02) s = mix(s, WHITE * SKY, min(line(q, vec2(tl * px / t * .75)), 1.)); }
  // The air: what the haze of the open slit gives it, and the sheet of sun that crosses it.
  if (uGives > .004) { float end = min(t, 18.), L = dot(d.xz, d.xz), tc = -dot(e.xz, d.xz) / L; vec2 q = e.xz + d.xz * tc; float b = sqrt(dot(q, q) + .05), l = sqrt(L), n0 = dot(q, NA), n1 = dot(d.xz, NA);
    float air = max(n0 / (l * b) * (atan(l * (end - tc) / b) - atan(-l * tc / b)) + n1 / (2. * L) * log((L * (end - tc) * (end - tc) + b * b) / (L * tc * tc + b * b)), 0.);
    vec3 m = e + d * clamp(tc, 0., end); float r = b + .25; s += WHITE * SKY * uGives * air * (atan((TALL - m.y) / r) + atan(m.y / r)) * OPEN * HAZE; }
  if (uGives > .01) {
    float k = dot(SUNWARD, A) / dot(SUNWARD, NA), a0 = dot(e.xz, A) - dot(e.xz, NA) * k , da = dot(d.xz, A) - dot(d.xz, NA) * k, w = .5 * uLine.y, tm = clamp(-a0 / da, 0., t); vec3 m = e + d * tm; float far = dot(m.xz, NA) / dot(SUNWARD, NA);
    if (far > 0.) { float soft = .02 + far * .02, a1 = a0 + da * t; 
#define SUM(x) (.4167 * soft * log(2. * cosh(min(1.2 * abs(x) / soft, 40.))))
      float chord = abs((SUM(a1 + w) - SUM(a1 - w)) - (SUM(a0 + w) - SUM(a0 - w))) / abs(da), up = m.y + far * FALL; vec2 dust = vec2(far * .8 - uFrame * .003, up * 1.1 - uFrame * .004);
      s += GOLD * DAY * chord * under(up - .5 * uLine.x, .5 * uLine.x, .05) * (.85 + .3 * smoothstep(.2, .8, puff(dust * 1.2 + puff(dust * 2.)))) * .02; } }
  o = vec4(s, 1.); }`;

/** Where the camera is, which way it looks (0 is along -z, more is to the left), and how the lens is shifted. */
export type Eye = { at: [number, number, number]; turn: number; shift: [number, number]; wide: number };
export type Line = { long: number; wide: number; stood: number; /** How far it turns, and how far the camera carries it aside, from one moment to the next. */ swing: number; pan: number };

export type Room = { look(ask: { t: number; size: [number, number]; shift: [number, number] }, eye: Eye, line: Line, on: Wall, goes?: [Eye, Eye]): void };
/** `goes` is where the camera is a moment before and after, if it moves fast enough to matter. */
export function setRoom(gl: WebGL2RenderingContext, p: Program, size: [number, number], shift: [number, number], t: number, eye: Eye, line: Line, on: Wall, soft: WebGLTexture, goes?: [Eye, Eye]): void {
  p.use();
  const seen = ({ at, turn, shift: lens, wide }: Eye) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)], tall = (wide * size[1]) / size[0], x = lens[0] + (shift[0] * 2) / size[0], y = lens[1] + (shift[1] * 2) / size[1];
    return { uEye: at, uFrom: [-s + c * wide * x, tall * y, -c - s * wide * x], uAcross: [c * wide, 0, -s * wide], uUp: [0, tall, 0] };
  };
  const now = seen(eye), [was, next] = goes?.map(seen) ?? [now, now];
  for (const k of ["uEye", "uFrom", "uAcross", "uUp"] as const) (gl.uniform3fv(p.at(k), now[k]), gl.uniform3fv(p.at(`${k}Goes`), next[k].map((v, i) => v - was[k][i])));
  gl.uniform1f(p.at("uPhase"), shift[1] + 0.5);
  gl.uniform2f(p.at("uPx"), 1 / size[0], 1 / size[1]);
  gl.uniform1f(p.at("uSeed"), (shift[0] + 0.5) * 7.37 + (shift[1] + 0.5) * 3.11);
  gl.uniform1f(p.at("uFrame"), t);
  gl.uniform4f(p.at("uLine"), line.long, line.wide, line.stood, line.swing);
  gl.uniform1f(p.at("uPan"), line.pan);
  gl.uniform1f(p.at("uGives"), (line.wide / OPEN) * Math.sin(line.stood));
  gl.uniform4f(p.at("uAt"), ...on.at, on.em, 0);
  gl.uniform2f(p.at("uWide"), on.word.ems * on.word.aspect, on.word.ems);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, on.lit);
  gl.uniform1i(p.at("uWall"), 0);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, on.word.texture);
  gl.uniform1i(p.at("uWord"), 1);
  gl.activeTexture(gl.TEXTURE4);
  gl.bindTexture(gl.TEXTURE_2D, soft);
  gl.uniform1i(p.at("uPuffs"), 4);
}

export function room(gl: WebGL2RenderingContext, soft: WebGLTexture): Room {
  const p = program(gl, WHOLE, LOOK);
  return {
    look({ t, size, shift }, eye, line, on, goes) {
      setRoom(gl, p, size, shift, t, eye, line, on, soft, goes);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
