// Frames 240 to 299: the dark. Before it, millions were small and alike; here one thing at a time has the whole picture.
// Six grains did not go out. On each kick the camera is already there, close to one of them, and it becomes a mark: one
// idea, one colour, one material, and it does one thing.
//
//   240  the knot     yellow       Tie a strip of paper and it is a pentagon. It folds itself. Paper against a lamp.
//   250  the corner   ultramarine  A cube is most a cube when its corner is gone. The corner is lifted out. Cast cobalt glass.
//   260  the curl     rose         One line that comes home to itself. It rolls up. Thick glaze, and a pearl.
//   270  the waist    green        Straight threads and one turn: a curve with nothing curved in it. Silk.
//   280  the crown    violet       A still black pool hears the kick, and stands up. Liquid.
//   290  the slip     red          Whole, cut once, moved once. Lacquer.
//
// The ones that have been stay as far points in the dark behind the next. From 294 all six fall together. Earlier every
// colour there is came to grey; these six, being light, come to white: at 299 there is one white point, and light.ts has
// it from there.
//
// How they are lit: as one lights one precious thing for a photograph. Black all round, and a few large soft lamps that fall
// off over their own width (`softbox`, `longbox`). No mark has one flat colour: each goes through the neighbours of its hue
// as the stuff gets thicker, or lies farther off, or turns from the light. Only the liquid has lamps with edges (`panel`).
import { chance, smooth, view } from "./flood-space.js?316b76f7";
import { SIX, six, stayed } from "./noise-six.js?316b76f7";
import { HEAD, program, WHOLE } from "./stage.js?316b76f7";
/** Where all six go, and how large the point is that they make: from its middle, both in halves of the picture's height,
    like SIX. light.ts begins with the same. */
export const POINT = { x: 0, y: -0.445, half: 0.0046 * (16 / 9) };
/** How much of each colour it takes for all six to come to white. */
const PART = [1.2, 1.4, 0.6, 2.3, 0.5, 0.6];
/** How bright the point is: at 4.4 its glow is that of light.ts at 300, measured. */
const WHITE = 4.4;
/** When mark k lets go, and when it is there. */
const leaves = (k) => 293.8 + ((k * 0.37) % 1) * 0.8, there = (k) => 297.4 + ((k * 0.61) % 1) * 1;
/** How far mark k has fallen, 0 to 1, and where from (x, y) that has brought it. */
function fallen(k, t, x, y) {
    const gone = Math.min(1, Math.max(0, (t - leaves(k)) / (there(k) - leaves(k)))) ** 2.4;
    // They fall round the point, not straight at it.
    const [dx, dy] = [x - POINT.x, y - POINT.y], a = gone * 1.1, c = Math.cos(a) * (1 - gone), s = Math.sin(a) * (1 - gone);
    return { x: POINT.x + dx * c - dy * s, y: POINT.y + dx * s + dy * c, gone };
}
const LOCAL = `${HEAD}in vec2 vUv; uniform vec2 uSize, uShift; uniform vec3 uAt; uniform float uS; out vec4 c;
/** Where in the picture this is, in halves of its height, from the middle of the mark and in its measure; and a pixel. */
vec2 here() { return (((gl_FragCoord.xy + uShift) / uSize * 2. - 1.) * vec2(uSize.x / uSize.y, 1.) - uAt.xy) / uAt.z; }
float pixel() { return 2. / (uSize.y * uAt.z); }
mat2 rot(float a) { float s = sin(a), k = cos(a); return mat2(k, s, -s, k); }
/** 0 before a, 1 after b: starts at once and lands softly; or heavy at both ends. */
float land(float a, float b, float v) { float t = clamp((v - a) / (b - a), 0., 1.); return 1. - pow(1. - t, 3.); }
float heavy(float a, float b, float v) { float t = clamp((v - a) / (b - a), 0., 1.); return t * t * t * (t * (t * 6. - 15.) + 10.); }
float dice(vec2 p) { uvec2 v = uvec2(ivec2(floor(p)) + 32768) * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; return float(v.x) / 4294967296.; }
float cloud(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + 1.), f.x), f.y); }
/** A lamp with an edge: how much of what is seen from o along d is the plate at \`at\`, spanned by u and v (half its sides). */
float panel(vec3 o, vec3 d, vec3 at, vec3 u, vec3 v, float soft) {
  vec3 n = cross(u, v); float t = dot(at - o, n) / dot(d, n); if (t <= 0.) return 0.; vec3 q = o + d * t - at;
  vec2 k = abs(vec2(dot(q, u) / dot(u, u), dot(q, v) / dot(v, v))); vec2 e = smoothstep(vec2(1. + soft), vec2(1. - soft), k); return e.x * e.y;
}
`;
/** What the marks have in common beside that: a softbox. It is brightest in its middle and falls off over its whole width,
    so what it leaves on a surface is a gradient and never the shape of a window. And how much a polished surface mirrors. */
const SOFT = `
float softbox(vec3 o, vec3 d, vec3 at, vec3 u, vec3 v) { vec3 n = cross(u, v); float t = dot(at - o, n) / dot(d, n); if (t <= 0.) return 0.; vec3 q = o + d * t - at; vec2 k = vec2(dot(q, u) / dot(u, u), dot(q, v) / dot(v, v)); return exp(-1.7 * dot(k, k)); }
/** The same, turned to face the thing, \`along\` its long side; polished work mirrors its upper edge clearly, and from there
    the light falls off over its whole width. */
float longbox(vec3 o, vec3 d, vec3 at, vec3 along, vec2 size, float clear) {
  vec3 n = normalize(at), u = normalize(along - n * dot(along, n)), v = cross(n, u); float t = dot(at - o, n) / dot(d, n); if (t <= 0.) return 0.; vec3 q = o + d * t - at; vec2 k = vec2(dot(q, u), dot(q, v)) / size;
  return exp(-1.9 * k.x * k.x) * smoothstep(-.8 - clear, -.8, k.y) * exp(-1.75 * max(k.y + .8, 0.));
}
float glance(float c, float least) { return least + (1. - least) * pow(1. - clamp(c, 0., 1.), 5.); }
`;
const KNOT = `
// A strip as wide as a pentagon's side is from its diagonal lies along four of the five sides, folded over the edges between
// them. Paper lets the light of the lamp behind it through; where it lies double and threefold the light has gone deeper.
uniform sampler2D uPaper;
vec2 corner(int k) { float a = .314159 + 1.256637 * float(k); return vec2(cos(a), sin(a)); }
vec2 left_(vec2 v) { return vec2(-v.y, v.x); }
/** The light that is left behind so many sheets: yellow, then orange, then vermilion. */
vec3 through(float sheets) { return vec3(exp(-.03 * sheets), exp(-.4 * pow(sheets, 1.5)), .16 * exp(-3.2 * sheets)); }
void main() {
  vec2 p = rot(.045) * here() / .86 + vec2(0., .1); float px = pixel(), is = 0., far = length(corner(1) - corner(0)), sheets = 0., lies = 0., dark = 1.; vec3 shine = vec3(0);
  const float TAIL = 1.06, LAID = 1.86;
  for (int n = 0; n < 4; n++) {
    // Each fold turns the rest of the strip over, one after the other.
    float from = 1.1 + 1.45 * float(n - 1), over = n == 0 ? 1. : heavy(from, from + 1.9, uS), turned = n == 0 ? 1. : -cos(3.14159 * over); if (n > 0 && uS <= from) break;
    bool more = n < 3 && uS > from + 1.45;
    int k = (n * 2) % 5; vec2 a = corner(k), b = corner((k + 1) % 5), z = corner((k + 4) % 5), y = corner((k + 2) % 5), u = normalize(b - a), v = left_(u);
    if (dot(z - a, v) < 0.) v = -v;
    vec2 f0 = left_(normalize(z - a)), f1 = left_(normalize(y - b)); if (dot(f0, u) > 0.) f0 = -f0; if (dot(f1, u) < 0.) f1 = -f1;
    vec2 at = p; if (n > 0) { float in_ = -dot(p - a, f0), on = in_ / (abs(turned) < .02 ? .02 : turned); if (on < 0.) continue; at = p + f0 * (in_ - on); }
    vec2 q = at - a; float across = dot(q, v), wide = dot(z - a, v), along = dot(q, u);
    float e0 = n == 0 ? -along - TAIL - .5 * (1. - land(0., 1., uS)) * -2. : dot(q, f0) * abs(turned), e1 = n == 3 ? along - far - TAIL : more ? dot(at - b, f1) : along - far - TAIL - LAID * float(3 - n);
    float edge = max(-across, across - wide);
    // A sheet that lies on others stands a hair above them, and keeps a little of the light off them just beside its edge.
    float d = max(max(edge, e0), e1); if (n > 0 && lies > 0.) dark *= 1. - .34 * exp(-max(d, 0.) / .011) * step(0., d) * abs(turned) - .1 * exp(-max(d, 0.) / .05) * step(0., d);
    float cover = clamp(.5 - d * .86 / px, 0., 1.); if (cover <= 0.) continue;
    vec2 pulp = texture(uPaper, rot(1.3 * float(n)) * vec2(along, across) * .41 + .37 * float(n)).rg; float thick = 1. + 1.05 * (pulp.r - .4) + .75 * pulp.g;
    // In a fold it cannot lie flat: there is a crest that catches the light, and close behind it, inside, a thin shadow.
    float fold = max(n > 0 ? e0 : -1., more ? e1 : -1.), crest = exp(-pow((fold + .004) / .0032, 2.)), inside = exp(-pow((fold + .017) / .009, 2.));
    // Its cut edge is as thick as the paper is: a pale line toward the lamp, and just within it the sheet is a little denser.
    float cut = max(edge, n == 0 ? e0 : n == 3 ? e1 : -1.), rim = exp(-pow((cut + .0035) / .003, 2.)), under = exp(-pow((cut + .012) / .007, 2.));
    sheets += cover * (thick + .3 * inside + .22 * under + .35 * (1. - abs(turned))); dark *= 1. - cover * (.2 * inside + .07 * under); lies = max(lies, cover); is = max(is, cover);
    float lean = .55 + .45 * dot(normalize(p + .001), vec2(-.4, .9)); shine = mix(shine, shine * .4, cover) + cover * vec3(1., .8, .42) * (.5 * rim * lean + .34 * crest) + cover * vec3(1., .72, .3) * (.012 + .05 * (pulp.r - .4) + .07 * pulp.g);
  }
  // The lamp behind is a wide one, warm and low; it is hottest a little under the middle and dies away toward the ends.
  vec2 l = p - vec2(.04, -.02); float r2 = dot(l, l), lamp = .95 * exp(-r2 / (.2 + .1 * sheets)) + 1.15 * exp(-r2 / 1.) + .3 * exp(-r2 / 3.2) + .03;
  c = vec4((through(sheets) * lamp * mix(vec3(1.2, .52, .1), vec3(1.12, 1.08, 1.), exp(-r2 * .62)) * dark + shine * (.3 + .7 * exp(-r2 * .6))) * is, is);
}`;
const CORNER = `
// A cube from -1 to 1 whose corner toward us, from 0 to 1, comes away. Both are solid glass and are traced as glass: the ray
// bends in and is thrown about by the walls until one lets it out. Its colour is only how far it has come inside: through a
// little of this glass light is nearly clear, then it is cobalt, and through all of it a violet that is almost black.
float gLift; const float BEVEL = .017;
/** What is left of white light after so much glass. Cobalt lets a little deep red through long after the rest of it is gone. */
vec3 dye(float far) { return vec3(.86 * exp(-9. * far) + .14 * exp(-.95 * far), exp(-1.9 * far), exp(-.45 * far)); }
vec2 slab(vec3 o, vec3 d, vec3 a, vec3 b, out vec3 na, out vec3 nb) { vec3 m = 1. / d, x = (a - o) * m, y = (b - o) * m, t0 = min(x, y), t1 = max(x, y); float s = max(max(t0.x, t0.y), t0.z), e = min(min(t1.x, t1.y), t1.z); na = -sign(d) * step(t0.yzx, t0.xyz) * step(t0.zxy, t0.xyz); nb = -sign(d) * step(t1.xyz, t1.yzx) * step(t1.xyz, t1.zxy); return vec2(s, e); }
/** From outside: where the ray meets the block, and the side it meets. The hollow is only there once the corner has gone. */
float meet(vec3 o, vec3 d, bool hollow, out vec3 n) {
  vec3 na, nb, ha, hb; vec2 t = slab(o, d, vec3(-1), vec3(1), na, nb); n = na; if (t.x > t.y || t.y < 0.) return -1.;
  float s = max(t.x, 1e-4); if (hollow) { vec2 h = slab(o, d, vec3(0), vec3(1.5), ha, hb); if (h.x < s + 1e-3 && h.y > s) { s = h.y; n = hb; if (s > t.y - 1e-3) return -1.; } } return s;
}
/** From inside: how far to the next wall. */
float wall(vec3 o, vec3 d, bool hollow, out vec3 n) { vec3 na, nb, ha, hb; float t = slab(o, d, vec3(-1), vec3(1), na, nb).y; n = nb; if (hollow) { vec2 h = slab(o, d, vec3(0), vec3(1.5), ha, hb); if (h.x > 1e-3 && h.x < h.y && h.x < t) { t = h.x; n = ha; } } return t; }
/** What stands round it, all of it out of the picture: a great cloth over it to the left, and behind it, low, two sheets
    that are lit, since glass has only the light that comes through it. */
vec3 room(vec3 o, vec3 d) {
  float over = softbox(o, d, vec3(-3.4, 4.2, 2.6), vec3(1.9, 0., 1.1), vec3(-.6, 0., 1.5)), back_ = softbox(o, d, vec3(3., 3.8, -3.6), vec3(1.5, 0., 1.), vec3(-.5, 1.1, .8)), left_ = softbox(o, d, vec3(-4.2, 2.1, -3.7), vec3(0., 0., 1.1), vec3(0., .85, 0.)), right = softbox(o, d, vec3(-3.9, 2., -4.2), vec3(1.25, 0., 0.), vec3(0., 1.05, 0.));
  return vec3(.8, .94, 1.) * (5. * over + 5.5 * back_ + 2.5 * left_ + 2.2 * right);
}
/** Every edge is ground off at half its angle and polished. */
vec3 bevel(vec3 p, vec3 n, bool hollow, float wide) {
  vec3 other = 1. - abs(n), at = abs(p) * other; if (max(at.x, max(at.y, at.z)) > 1. - wide) return normalize(n + sign(p) * step(1. - wide, at));
  if (hollow && dot(n, vec3(1)) > .5 && max(p.x, max(p.y, p.z)) > .999) { vec3 q = p + n * -9.; vec3 in_ = step(-wide, p) * step(p, vec3(1e-3)) * other; vec3 past = step(vec3(-wide), p) + n; if (past.x * past.y * past.z > .5 && dot(in_, vec3(1)) > .5) return normalize(n + in_); }
  return n;
}
vec3 glass(vec3 o, vec3 d, float t, vec3 n, bool hollow, float large) {
  vec3 p = o + d * t, m = bevel(p, n, hollow, BEVEL / large); if (dot(-d, m) < .12) m = n; float f = glance(dot(-d, m), .045); vec3 sum = room(p, reflect(d, m)) * f * (m == n ? 1. : 3.2);
  vec3 r = refract(d, m, 1. / 1.52), q = p - n * 1e-3; float bend = 1. - f, far = 0., from = fract(uShift.x * 7.3 + uShift.y * 3.1 + .5);
  for (int k = 0; k < 6; k++) {
    vec3 w; float s = wall(q, r, hollow, w);
    // The glass is not quite empty: what light there is in it shows, and has come its own way through it first.
    if (k < 2) for (int i = 0; i < 3; i++) { float at = s * (float(i) + from) / 3.; vec3 g = q + r * at, x; float up = wall(g, normalize(vec3(-3.4, 2.6, -2.2) - g), hollow, x); sum += bend * dye((far + at + up * 1.15) * large) * vec3(.3, .82, 1.) * s * large * .26 * (.6 + .4 * g.y); }
    far += s; q += r * s; vec3 b = -bevel(q, -w, hollow, BEVEL / large), out_ = refract(r, b, 1.52);
    if (dot(out_, out_) > 0.) { float g = glance(dot(-out_, b), .045); sum += bend * dye(far * large) * room(q, out_) * (1. - g) * large; bend *= g; if (bend < .02) break; }
    vec3 on = reflect(r, b); r = dot(on, w) > .02 ? on : reflect(r, w); q += w * 1e-3;
  }
  return sum;
}
/** The three sides where it was broken out are ground, not polished: they hold the light that falls on them. */
vec3 ground(vec3 p, vec3 n, vec3 through) {
  vec3 other = 1. - n, a = mix(vec3(1), smoothstep(-.12, .75, p), other); float shut = a.x * a.y * a.z, open = dot(p * other, vec3(.5));
  float lamp = n.y > .5 ? .95 : n.x > .5 ? .2 : .42; vec3 inner = dye(.25 + .9 * (1. - open));
  return through * .3 + inner * vec3(.42, .85, 1.) * lamp * (.12 + .88 * shut) * .62;
}
void main() {
  vec2 p = here() * 1.83 + vec2(0., -.03); float turn = -.7 * (1. - land(0., 2.4, uS)) - .05 + .008 * uS, e = max(uS - 2.6, 0.); gLift = .17 * e * e + .02 * e; bool hollow = uS > 2.6;
  vec3 z = normalize(vec3(1, .92, 1)), x = normalize(cross(vec3(0, 1, 0), z)), y = cross(z, x), o = z * 11., d = normalize(x * p.x + y * p.y - z * 11.);
  o.xz = rot(turn) * o.xz; d.xz = rot(turn) * d.xz; vec3 n, m, col = vec3(0); float is = 0., t = meet(o, d, hollow, n);
  // The corner on its way up is a small block of the same glass; there is less of it, so it is paler.
  vec3 so = (o - vec3(.5, .5 + gLift, .5)) * 2., sd = d; float s = hollow && gLift < 4. ? meet(so, sd, false, m) : -1.;
  if (t > 0.) { vec3 q = o + d * t; col = glass(o, d, t, n, hollow, 1.); if (hollow && dot(n, vec3(1)) > .5 && max(q.x, max(q.y, q.z)) < .999) col = ground(q, n, col); is = 1.; }
  else if (d.y < 0.) {
    // The table is black. All it shows is the light that has come through the block, wide and soft, brightest close to it.
    vec3 f = o + d * ((-1. - o.y) / d.y); vec2 way = normalize(vec2(.86, .52)), k = f.xz - vec2(.35, .2); float along = dot(k, way), aside = dot(k, vec2(-way.y, way.x)), wide = 1.05 + .22 * along;
    float lit = exp(-pow(aside / wide, 2.) * 1.6) * smoothstep(-.6, 1.3, along) * exp(-max(along - .9, 0.) * .85); col = dye(.7 + .7 * exp(-aside * aside * 2.)) * vec3(.3, .7, 1.) * lit * lit * .55; is = clamp(col.b * 6., 0., 1.);
  }
  if (s > 0. && (t < 0. || s * .5 < t + .02)) { col = glass(so, sd, s, m, false, .5); is = 1.; }
  c = vec4(col, is);
}`;
const CURL = `
// A rope of clay comes in along the ground and rolls itself up: each turn is 1.72 times the one inside it, and so is its thickness, so that every turn lies
// against the next. Its glaze ran while it was hot: on the crests it is so thin that the pale clay shows, in the grooves it
// stands deep and is almost black. In the middle lies a pearl.
const float B = .0863, W = .292, OUT = .92; float gTip, gRest, gBud; const float END = 12.56637;
float turnAt(float a) { return OUT * exp(B * (a - END)); }
/** The distance, and in y how near the next turn is: there the glaze stands deep. */
vec2 clay(vec3 p) {
  float r = length(p.xy), a = atan(-p.y, p.x), k = floor((END + log(max(r, 1e-3) / OUT) / B - a) / 6.283185); vec2 best = vec2(1e3, 1e3);
  for (int i = 0; i < 2; i++) { float w = a + 6.283185 * (k + float(i)); if (w > END || w < gTip) continue; float at = turnAt(w), d = length(vec2(r - at, p.z)) - W * at * (1. - gRest * smoothstep(gTip + 2.6, gTip + .3, w)) + .4 * gRest * smoothstep(gTip + 1.2, gTip, w); if (d < best.x) best = vec2(d, best.x); else best.y = min(best.y, d); }
  // It goes on straight from where the outermost turn ends, and the tip is a bud.
  float out_ = OUT + B * .25 * (1. - exp(min(p.y, 0.) * 4.)), stem = p.y > 0. ? 1e3 : length(vec2(p.x - out_, p.z)) - W * out_; if (stem < best.x) best = vec2(stem, best.x); else best.y = min(best.y, stem);
  // At last it lies in the very middle.
  float at = turnAt(gTip), home = gRest; float bud = length(p - vec3(cos(gTip) * at, -sin(gTip) * at, 0.) * (1. - home)) - at * mix(W * 1.22, .98, home); gBud = best.x - bud; best.x = min(best.x, bud);
  float s = .075, h = max(s - (best.y - best.x), 0.) / s; return vec2(best.x - h * h * s * .25, best.y - best.x);
}
/** In the picture's own directions: a great softbox above on the left, a long one low on the right, and the pale ground. */
vec3 room(vec3 o, vec3 d) {
  float key = longbox(o, d, vec3(-2.5, 4.1, 2.1), vec3(.85, .5, 0.), vec2(3., 2.5), .3), side = softbox(o, d, vec3(3.9, -.6, 1.4), vec3(.4, 0., 1.), vec3(0., 2., 0.));
  return vec3(1., .88, .86) * 6.5 * key + vec3(1., .2, .24) * .8 * side;
}
void main() {
  gTip = mix(END - .2, END - 20.5, heavy(-1.2, 6.2, uS)); gRest = heavy(3.6, 6.4, uS); vec2 p = here() * 1.29 + vec2(-.16, .06); vec3 o = vec3(p * .92 + vec2(0., .25), 5.), d = normalize(vec3(p, 0.) - o); o += d * ((.36 - o.z) / d.z);
  // It is worked out standing up, and lies on its side.
  o.xy = vec2(-o.y, o.x); d.xy = vec2(-d.y, d.x); float t = 0.; vec2 e = vec2(1); int k = 0;
  for (; k < 34; k++) { e = clay(o + d * t); if (e.x < .0012 || t > .85) break; t += e.x * .86; }
  float px = pixel() * 1.3; if (e.x > px * 2.) { c = vec4(0); return; }
  vec3 q = o + d * t; float bud = clamp(gBud / .004, 0., 1.) * gRest; vec2 h = vec2(1., -1.) * .003; vec3 n = normalize(h.xyy * clay(q + h.xyy).x + h.yyx * clay(q + h.yyx).x + h.yxy * clay(q + h.yxy).x + h.xxx * clay(q + h.xxx).x);
  // How open the place lies, and what stands between it and the lamp.
  float open = clamp(clay(q + n * .11).x / .11, 0., 1.) * .55 + .45 * clamp(clay(q + n * .3).x / .3, 0., 1.); vec3 lamp = normalize(vec3(-.6, -.55, .6)), side = vec3(-.1, .92, .3);
  float near = 1.; for (int i = 1; i < 5; i++) near = min(near, clamp(clay(q + n * .02 + lamp * .075 * float(i)).x / (.024 * float(i)), 0., 1.));
  float face = max(dot(n, -d), 0.), key = clamp(dot(n, lamp) * .62 + .38, 0., 1.) * mix(.35, 1., near), back_ = max(dot(n, side), 0.), up = -n.x;
  // How thick the glaze is: it has left the crest, run down in streaks to the side that hangs, and stands in the groove.
  // The lamp is close, so what lies far from it is in the dark, and there the colour is deeper too.
  vec3 r = reflect(d, n), g = vec3(q.y, -q.x, q.z); float fall = .1 + 1.07 * exp(-dot(g.xy - vec2(-.45, .75), g.xy - vec2(-.45, .75)) * .3);
  vec2 s1 = rot(.21) * vec2(q.y * 8., q.x * 1.7), s2 = rot(1.1) * q.xy; float mist = .6 * cloud(s2 * 2.3 + 7.) + .4 * cloud(rot(.9) * s2 * 5.1 + 19.) - .5, ran = .65 * cloud(s1 + 2.4 * mist + 30.) + .35 * cloud(rot(.5) * s1 * 2.3 + 51.) - .5;
  float groove = smoothstep(.2, 0., e.y), crest = pow(1. - clamp(n.z, 0., 1.), .5), thick = clamp(1.62 * crest * (1. + .05 * ran) - .12 * up + 1.1 * groove * groove + .1 + (.07 * ran + .05 * mist + .3 * (1. - fall)) * (1. - crest), .03, 1.7);
  // Thin it is the pale rose of the clay under it; then rose, then crimson, then the brown-black of oxblood.
  vec3 glaze = mix(vec3(1., .17, .3), vec3(1., .42, .5), smoothstep(.45, 1.05, fall)) * exp(-vec3(.42, 4.4, 2.7) * thick) * exp(-vec3(1.2, 1.2, 1.2) * max(thick - .55, 0.) * 1.5);
  vec3 col = glaze * (key * 1.75 * (.3 + .7 * open) + back_ * .14 * open + .03 * open) * fall;
  vec3 v = vec3(r.y, -r.x, r.z); float look = clamp(clay(q + r * .16).x / .1, 0., 1.), look2 = clamp(clay(q + r * .4).x / .2, 0., 1.);
  col += room(g, v) * glance(max(face, .3), .05) * look * look2 * (.35 + .65 * open) * (.3 + .7 * fall) * (1. - groove) * (1. - groove);
  if (bud > 0.) {
    // The pearl: light goes a little way in and comes back from many thin skins, so it glows from inside its edge, and
    // where it turns away it goes from rose to green. It shows the clay round it, softly.
    vec3 hl = normalize(lamp - d), body = vec3(1.1, .92, .84) * (.05 + 1.05 * key * key) * (.5 + .5 * open); float edge = 1. - face;
    vec3 skin = .5 + .5 * cos(6.2832 * (vec3(.02, .4, .7) + 1.2 * edge + .16 * n.y)); body *= mix(vec3(1), .5 + .95 * skin, .5 * smoothstep(.06, .5, edge)); body = mix(body, vec3(.2, .012, .025), .6 * smoothstep(.25, .8, edge) * (1. - key));
    vec3 pearl = body + vec3(1., .74, .7) * .16 * pow(edge, 3.) + vec3(1., .96, .93) * (.3 * pow(max(dot(n, hl), 0.), 18.) + .8 * pow(max(dot(n, hl), 0.), 190.)); col = mix(col, pearl, bud);
  }
  c = vec4(col, clamp(1.5 - e.x / px, 0., 1.)); c.rgb *= c.a;
}`;
const CROWN = `
// A pool, and what a magnet under it does: one tall spine, six round it, twelve round them, each ring half as high. They
// come up ring after ring, too far, and stand. All of it is black; what is violet is the lamps.
float gUp[3];
float spine(vec3 p, float at, float high, float wide) { if (high < .004) return 1e3; float r = length(vec2(p.x - at, p.z)), y = p.y, a = wide / high; vec2 n = normalize(vec2(1., a));
  // While it is still low it is a round swelling; it gets its point as it goes up.
  if (high < .3) { float round_ = .06 * smoothstep(.3, .05, high), up = y - high + round_ / n.y; return (r * n.y < up * n.x ? length(vec2(r, up)) : dot(vec2(r, up), n)) - round_; }
  float d = dot(vec2(r, y - high), n), tip = length(vec2(r, y - high + .02)) - .014; return max(d, -y - .4) < tip && y > high - .03 ? tip : d; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * h * k * (1. / 6.); }
float pool(vec3 p) {
  float r = length(p.xz), a = atan(p.z, p.x), d = p.y + .012 * sin(r * 15. - uS * 1.5) * exp(-r * .5) * exp(-uS * .22) * smoothstep(.2, 1.6, r);
  d = smin(d, spine(p, 0., 1.52 * gUp[0], .34), .5);
  // Half way between two of a ring the angle turns back gently, or a crease would stand in the water there.
  float s = 1.047198, b = abs(mod(a + s * .5, s) - s * .5); b = smin(b, s - b, .4); vec3 q = vec3(cos(b) * r, p.y, sin(b) * r); d = smin(d, spine(q, .6, .84 * gUp[1], .24), .36);
  float s2 = .523599, b2 = abs(mod(a, s2) - s2 * .5); b2 = smin(b2, s2 - b2, .2); q = vec3(cos(b2) * r, p.y, sin(b2) * r); return smin(d, spine(q, 1.12, .38 * gUp[2], .16), .24);
}
/** Everything that stands up stays inside one cone: where the ray goes in and comes out. x > y: it goes past. */
vec2 inside(vec3 o, vec3 d) { const float K = .6; float u = 2. - o.y, a = dot(d.xz, d.xz) - K * d.y * d.y, b = dot(o.xz, d.xz) + K * u * d.y, k = b * b - a * (dot(o.xz, o.xz) - K * u * u); if (k < 0. || a < 1e-4) return a < 1e-4 ? vec2(0., 9.) : vec2(1., 0.); k = sqrt(k); return vec2(-b - k, -b + k) / a; }
/** The lamps: two long ones standing left and right behind, one lying in front, low, and the glow of the far wall. */
vec3 room(vec3 o, vec3 d) {
  float a = panel(o, d, vec3(-3.2, 1.6, .5), vec3(.3, 0., 1.5), vec3(0., 2.4, 0.), .3), b = panel(o, d, vec3(3.2, 1.4, .3), vec3(.05, 0., .42), vec3(0., 2.6, 0.), .1), e = panel(o, d, vec3(-1.2, 3.8, 2.6), vec3(1.5, 0., .4), vec3(0., .25, .5), .1);
  return vec3(.3, .012, 1.) * (5.5 * a + 8. * b + 1.9 * e) + vec3(.2, .004, .8) * 2.4 * exp(-abs(d.y) * 13.) * exp(-d.x * d.x * 9.) * smoothstep(-.2, -.9, d.z);
}
void main() {
  for (int k = 0; k < 3; k++) { float s = uS - .35 - 1.15 * float(k); gUp[k] = s <= 0. ? 0. : 1. - exp(-s * .78) * cos(s * 1.35); }
  vec2 p = here(); vec3 o = vec3(0., 1.02 + .012 * uS, 4.7), at = vec3(0., .52, 0.), z = normalize(o - at), x = normalize(cross(vec3(0, 1, 0), z)), y = cross(z, x), d = normalize(x * p.x + y * p.y - z * 3.3); float e = 1., floor_ = d.y < -.001 ? (.03 - o.y) / d.y : 99.; vec2 in_ = inside(o, d); float t = in_.x < in_.y ? min(in_.x, floor_) : floor_;
  float edge = smoothstep(2.35, 1.85, abs(p.x)) * smoothstep(-1.9, -1.2, p.y); if (d.y > .25 || edge <= 0.) { c = vec4(0); return; }
  for (int k = 0; k < 70; k++) { if (t > in_.y && t < floor_) t = floor_; if (t > 9.) break; e = pool(o + d * t); if (e < .0009 * t) break; t += t < in_.x || t > in_.y || in_.x > in_.y ? e * .95 / max(-d.y, .06) : e * .8; }
  if (t > 9. || e > .02) { c = vec4(0); return; }
  vec3 q = o + d * t; vec2 h = vec2(1., -1.) * .0012 * t; vec3 n = normalize(h.xyy * pool(q + h.xyy) + h.yyx * pool(q + h.yyx) + h.yxy * pool(q + h.yxy) + h.xxx * pool(q + h.xxx)), r = reflect(d, n);
  float f = .16 + .84 * pow(1. - max(dot(n, -d), 0.), 5.), s = .03, m = 1.; vec3 mirror = room(q, r), still = vec3(.2, .004, .8) * 2.4 * exp(-abs(r.y) * 13.) * exp(-r.x * r.x * 9.);
  // One spine stands in the next: what the liquid shows is first of all itself.
  vec2 to = inside(q, r); if (to.x < to.y && to.y > 0.) for (int k = 0; k < 30; k++) { m = pool(q + n * .004 + r * s); if (m < .004 || s > to.y) break; s += max(m, .012); }
  if (m < .004 && q.y + r.y * s > .04) { vec3 g = q + r * s; float u = .004; vec3 n2 = normalize(vec3(pool(g + vec3(u, 0, 0)) - m, pool(g + vec3(0, u, 0)) - m, pool(g + vec3(0, 0, u)) - m)); mirror = room(g, reflect(r, n2)) * .55 * (.1 + .9 * pow(1. - max(dot(n2, -r), 0.), 3.)); // The outer ring is mirrored once it is up.
    mirror = mix(still, mirror, smoothstep(.04, .2, g.y) * (length(g.xz) > .88 ? smoothstep(.4, .8, gUp[2]) : 1.)); }
  // The still water itself shows only the far glow; the lamps stand beside it, out of its sight.
  else mirror = mix(mirror, still, smoothstep(.95, .982, n.y));
  vec3 col = mirror * f * 1.9 + vec3(.05, .001, .19) * max(n.y, 0.) * .05 * exp(-dot(q.xz, q.xz) * .3); col *= exp(-max(length(q.xz) - 1.6, 0.) * .5) * edge;
  c = vec4(col, smoothstep(0., .012, q.y) * .98 + clamp(max(col.r, col.b) * 3., 0., 1.) * (1. - smoothstep(0., .012, q.y)));
}`;
const SLIP = `
// A ball, cut through the middle once, and the halves moved along the cut. Its skin is lacquer, coat on coat: so deep that it
// is black until light gets down into it, and then red. The cut is another thing: matt vermilion, and gold round its rim.
const float A = .55; float gSlid; vec3 gCut, gWay;
float half_(vec3 o, vec3 d, float side, out vec3 n) {
  vec3 at = gWay * gSlid * side, q = o - at; float b = dot(q, d), k = b * b - dot(q, q) + 1.; if (k < 0.) return -1.; k = sqrt(k); float t0 = -b - k, t1 = -b + k, up = dot(o, gCut) * side, by = dot(d, gCut) * side, tp = -up / by;
  if (up + by * t0 >= 0.) { n = q + d * t0; return t0 > 1e-3 ? t0 : -1.; } if (by > 0. && tp > t0 && tp < t1) { n = -gCut * side; return tp > 1e-3 ? tp : -1.; } return -1.;
}
float ball(vec3 o, vec3 d, out vec3 n, out bool flat_) { vec3 a, b; float s = half_(o, d, 1., a), t = half_(o, d, -1., b); bool first = s > 0. && (t < 0. || s < t); n = first ? a : b; flat_ = abs(dot(n, gCut)) > .9999 && (gSlid > .001); return first ? s : t; }
/** One long softbox over it from the left, that wraps the form; and on the other side, far off and low, a sheet that only
    draws the rim. */
vec3 room(vec3 o, vec3 d) {
  float over = longbox(o, d, vec3(-3.1, 3.7, 1.7), vec3(.72, .5, .2), vec2(3.4, 1.7), .2), rim = softbox(o, d, vec3(4.6, -.6, -2.6), vec3(.8, 0., 1.6), vec3(0., 3., 0.));
  return vec3(1., .82, .74) * 11. * over + vec3(1., .3, .2) * 1.3 * rim;
}
const vec3 LAMP = vec3(-.62, .62, .48);
vec3 skin(vec3 p, vec3 d, vec3 n) {
  float key = clamp(dot(n, LAMP) * .62 + .38, 0., 1.), face = max(dot(n, -d), 0.), in_ = key * key * key * (.35 + .65 * face);
  // How far down the light gets: brown-black, then crimson, and only where it stands straight on it, cinnabar.
  return vec3(.016, .0005, .0007) * (.55 - .45 * n.y) * (1.3 - face) + mix(vec3(.0025, .0001, .0002), vec3(.16, .0014, .0034), smoothstep(0., .5, in_)) + vec3(.5, .014, .003) * smoothstep(.3, 1.1, in_);
}
vec3 gold(vec3 n, vec3 d) { vec3 r = reflect(d, n); return vec3(1., .56, .16) * (.1 + .5 * pow(max(dot(n, LAMP), 0.), 2.) + 1.9 * pow(max(dot(r, LAMP), 0.), 5.)); }
void main() {
  gSlid = .43 * (uS < 1. ? 0. : 1. - exp(-(uS - 1.) * 1.9) * cos((uS - 1.) * 1.7)); gWay = vec3(cos(A), sin(A), 0.); gCut = normalize(vec3(-sin(A), cos(A), .2)); gCut = normalize(gCut - gWay * dot(gCut, gWay));
  vec2 p = here() * 1.5 + vec2(0., -.02); vec3 o = vec3(0., .35, 7.), t0 = vec3(p, 0.), d = normalize(t0 - o), n; bool flat_; float t = ball(o, d, n, flat_), down = -1.33; vec3 col = vec3(0); float is = 0., px = pixel() * 1.5, open = smoothstep(.0, .06, gSlid);
  if (t > 0.) {
    vec3 q = o + d * t, m; bool g; float high = dot(q, gCut); flat_ = flat_ && abs(high) < .003; float side = flat_ ? -sign(dot(n, gCut)) : sign(high); vec3 own = q - gWay * gSlid * side, other = q + gWay * gSlid * side;
    if (flat_) {
      // Ground flat and left matt: it takes the light broadly, most toward the lamp, and the half above keeps it off, more
      // the closer it stands.
      float away = max(length(other) - 1., 0.), shade = 1. - .93 * exp(-away * 5.5) - .07 * exp(-away * 40.), along = dot(own, gWay) * side, sheen = pow(max(dot(reflect(d, n), LAMP), 0.), 3.);
      col = mix(vec3(.13, .0022, .002), vec3(.86, .05, .012), smoothstep(-.75, 1.1, along + .25 * own.z)) * (.3 + .7 * shade) * shade + vec3(1., .4, .26) * sheen * .13 * shade;
      float edge = 1. - length(own); col = mix(col, gold(normalize(n + own * .9), d) * (.35 + .65 * shade), smoothstep(.02 + px * .5, .02 - px * .5, edge) * open);
    } else {
      float f = glance(dot(n, -d), .042); vec3 r = reflect(d, n), w; float u = ball(q + n * .002, r, w, g), away = side < 0. ? abs(high) + max(length(other - gCut * high) - 1., 0.) : 1.;
      // Under the upper half the lower one lies in its shade.
      float shade = side < 0. ? 1. - .9 * exp(-max(abs(high) - .0, 0.) * 2.4) * smoothstep(-.35, .5, dot(own, gWay)) : 1.;
      vec3 mirror = u > 0. ? (g ? vec3(.1, .002, .001) : skin(q + r * u, r, w)) : room(q, r); col = skin(q, d, n) * shade + mirror * f * mix(.35, 1., shade);
      col = mix(col, gold(normalize(n - gCut * side * .8), d) * mix(.4, 1., shade), smoothstep(.011 + px * .5, .011 - px * .5, abs(high)) * open);
    }
    is = 1.;
  } else if (d.y < 0.) {
    float g = (down - o.y) / d.y; vec3 q = o + d * g, r = vec3(d.x, -d.y, d.z); float u = ball(q, r, n, flat_), f = .05 + .95 * pow(1. + d.y, 5.); if (u > 0.) { vec3 w = q + r * u; col = (skin(w, r, n) + room(w, reflect(r, n)) * .04) * f * 1.4 * exp(-u * .8) * smoothstep(0., .5, dot(-r, n)); }
    is = clamp(col.r * 4., 0., 1.);
  }
  c = vec4(col, is);
}`;
// The waist is drawn as what it is: threads. They are silk, round and solid, so the near ones stand before the far ones.
const THREADS = 108, STEPS = 26;
const THREAD = `${HEAD}uniform mat4 uView; uniform vec2 uSize, uShift; uniform vec3 uAt, uEye; uniform float uS, uTurned; out vec2 vK; out vec3 vAt, vWay; out float vFaint; flat out float vN;
float land(float a, float b, float v) { float t = clamp((v - a) / (b - a), 0., 1.); return 1. - pow(1. - t, 3.); }
vec3 place(float k, float s) {
  float open = land(.2, 2.2, uS), e = max(uS - 1.9, 0.), twist = 2.42 * (1. - exp(-e * .8) * cos(e * .75)) + .012 * uS, a = 6.283185 * k / ${THREADS}.;
  vec3 p = vec3(cos(a) * open, -1.42, sin(a) * open), q = vec3(cos(a + twist) * open, 1.42, sin(a + twist) * open), at = mix(p, q, s);
  // Every one hums, each at its own pitch, less and less.
  vec3 aside = normalize(vec3(at.x, 0., at.z) + 1e-4); return at + aside * sin(3.14159 * s) * .055 * exp(-uS * .3) * cos(uS * (2.1 + .9 * fract(k * .618)) + k);
}
vec4 seen(vec3 p) { return uView * vec4(p.x, uTurned < 0. ? -2.88 - p.y : p.y, p.z, 1.); }
void main() {
  float k = float(gl_InstanceID), s = float(gl_VertexID >> 1) / ${STEPS}., side = float(gl_VertexID & 1) * 2. - 1.; vAt = place(k, s); vec3 on = place(k, s + .01); vWay = normalize(on - vAt); vN = k; vec4 a = seen(vAt), b = seen(on); float wide = uSize.x / uSize.y;
  vec2 way = normalize((b.xy / b.w - a.xy / a.w) * vec2(wide, 1.)), n = vec2(-way.y, way.x); float deep = 4.6 / a.w, thin = max(.0028 * deep * deep * deep * uAt.z, .95 / uSize.y);
  // The lens is on the near ones; the farther behind them one runs the wider and fainter it is, till they are one veil.
  float soft = .05 * max(-vAt.z, 0.) * uAt.z, w = thin + soft; vK = vec2(side, s); vFaint = thin / w;
  gl_Position = vec4((a.xy / a.w * vec2(wide, 1.) * uAt.z + uAt.xy + n * side * w) / vec2(wide, 1.) + 2. * uShift / uSize, a.z / a.w, 1.);
}`;
const THREADED = `${HEAD}in vec2 vK; in vec3 vAt, vWay; in float vFaint; flat in float vN; uniform vec3 uEye; uniform float uS, uTurned, uNear; out vec4 c;
void main() {
  if ((vAt.z < 0.) == (uNear > .5)) discard;
  vec3 t = normalize(vWay), v = normalize(uEye - vAt), b = normalize(cross(t, v)), n = b * vK.x + cross(b, t) * sqrt(max(0., 1. - vK.x * vK.x)), lamp = vec3(-2.4, 2.9 - .42 * uS, 3.2) - vAt; if (dot(n, v) < 0.) n = -n;
  // Silk shines where it lies square to the light and the eye, all along the bundle at once: one soft band across all threads.
  vec3 l = normalize(lamp), h = normalize(l + v); float th = dot(t, h), band = pow(max(1. - th * th, 0.), 60.), key = max(dot(n, l) * .6 + .4, 0.), waist = exp(-vAt.y * vAt.y * 5.), near = mix(smoothstep(-.75, 1., vAt.z), 1., waist * .9);
  // And a light runs up each of them, one after the other.
  float run = fract(uS * .085 + vN * .381966) - vK.y, lit = exp(-run * run * 130.) * smoothstep(1.2, 4., uS);
  // Far ones are deep emerald and near ones green; where all of them cross, the light goes through so much silk that it is lime.
  vec3 body = mix(vec3(.0002, .009, .0065), vec3(.004, .34, .1), near * near); body = mix(body, vec3(.33, .8, .06), waist * waist * .9);
  vec3 col = body * (.14 + .9 * key) + mix(vec3(.12, .9, .25), vec3(.62, 1., .3), max(waist, near)) * (band * 1.1 + lit * 1.3) * (.03 + .97 * near * near) * pow(key, 3.);
  float is = mix(1., 1.5 * vFaint * pow(1. - vK.x * vK.x, 1.5), smoothstep(1., .8, vFaint)); c = vec4(col * (uTurned < 0. ? .14 * exp(-vK.y * 5.) : 1.), 1.) * min(is, 1.);
}`;
/** Paper made by hand, drawn once: in red the clouds of thick and thin, as the pulp settled; in green the fibres, long,
    curved, lying as they fell, not many. It repeats. */
function washi(gl) {
    const N = 2048, rnd = chance(17);
    /** A sheet drawn at 1/`by` of the size, and laid down at full size, softened once. */
    const sheet = (by, blur, draw) => {
        const [small, full] = [N / by, N].map((n) => Object.assign(document.createElement("canvas"), { width: n, height: n }).getContext("2d", { willReadFrequently: true }));
        small.fillStyle = "#000";
        small.fillRect(0, 0, N, N);
        small.globalCompositeOperation = "lighter";
        draw(small);
        full.filter = `blur(${blur}px)`;
        full.drawImage(small.canvas, 0, 0, N, N);
        return full.getImageData(0, 0, N, N).data;
    };
    // What leaves on one side comes in on the other.
    const round = (pen, x, y, far, draw) => {
        const k = pen.canvas.width / N;
        for (const i of [-N, 0, N])
            for (const j of [-N, 0, N])
                if (x + i > -far && x + i < N + far && y + j > -far && y + j < N + far)
                    (pen.setTransform(k, 0, 0, k, (x + i) * k, (y + j) * k), draw());
    };
    const clouds = sheet(8, 4, (pen) => {
        for (let k = 0; k < 900; k++) {
            const r = 40 + 190 * rnd() ** 2, shade = pen.createRadialGradient(0, 0, 0, 0, 0, r), a = 0.035 + 0.05 * rnd();
            shade.addColorStop(0, `rgba(255,255,255,${a})`);
            shade.addColorStop(0.5, `rgba(255,255,255,${a * 0.45})`);
            shade.addColorStop(1, "rgba(255,255,255,0)");
            pen.fillStyle = shade;
            round(pen, rnd() * N, rnd() * N, r, () => pen.fillRect(-r, -r, 2 * r, 2 * r));
        }
    });
    const fibre = (pen, long, wide, a) => {
        // It turns a little all along, now this way and now that.
        let way = rnd() * 6.2832, bend = (rnd() - 0.5) * 0.005, x = 0, y = 0;
        const path = new Path2D();
        path.moveTo(0, 0);
        for (let s = 0; s < long; s += 12)
            (bend += (rnd() - 0.5) * 0.0026, (bend *= 0.96), (way += bend * 12 * 0.5), path.lineTo((x += Math.cos(way) * 12), (y += Math.sin(way) * 12)));
        pen.lineCap = pen.lineJoin = "round";
        pen.strokeStyle = `rgba(255,255,255,${a})`;
        pen.lineWidth = wide;
        round(pen, rnd() * N, rnd() * N, long, () => pen.stroke(path));
    };
    const fibres = sheet(1, 1.1, (pen) => {
        for (let k = 0; k < 420; k++)
            fibre(pen, 250 + 700 * rnd(), 1.4 + 1.2 * rnd(), 0.12 + 0.16 * rnd());
        for (let k = 0; k < 60; k++)
            fibre(pen, 500 + 900 * rnd(), 2.4 + 2.6 * rnd() ** 2, 0.3 + 0.35 * rnd());
    });
    const both = new Uint8Array(N * N * 2);
    for (let i = 0; i < N * N; i++)
        ((both[i * 2] = clouds[i * 4]), (both[i * 2 + 1] = fibres[i * 4]));
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, N, N, 0, gl.RG, gl.UNSIGNED_BYTE, both);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return texture;
}
/** The one that has the picture springs out of its grain: in two frames it is there. */
const sprung = (s) => 0.012 + 0.988 * (1 - Math.exp(-s * 1.7) * Math.cos(s * 0.9)) + 0.004 * s;
const DOT = `${HEAD}uniform vec3 uAt; uniform vec2 uSize, uShift; out vec2 vP; void main() { vP = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.) * 1.3; gl_Position = vec4((uAt.xy + vP * uAt.z) * vec2(uSize.y / uSize.x, 1.) + 2. * uShift / uSize, 0., 1.); }`;
const DOTTED = `${HEAD}in vec2 vP; uniform vec3 uColour; uniform float uPx; out vec4 c; void main() { c = vec4(uColour * clamp(.5 - (length(vP) - 1.) / uPx, 0., 1.), 0.); }`;
/** How many moments: enough that no single step shows. Most while one springs up, and while they fall; the crown, which
    costs most, has them while it rises. */
const moments = (frame) => {
    const mark = Math.floor(frame / 10) - 24, on = frame % 10;
    return frame >= 294 ? 40 : on === 0 ? 32 : mark === 4 ? ([20, 14, 11][on - 1] ?? 10) : mark === 0 && on < 7 ? [24, 44, 30, 24, 26, 24][on - 1] : [16, 24, 16, 24, 0, 24][mark];
};
/** For how much of its time the shutter is open: less where a thing is thrown about, so that it can still be told. */
const shutter = (frame) => (frame >= 294 ? 0.6 : frame > 240 && frame < 247 ? 0.16 : frame > 260 && frame < 266 ? 0.3 : frame > 252 && frame < 257 ? 0.4 : frame > 280 && frame < 285 ? 0.3 : 1);
export default async function (gl) {
    const grains = stayed(gl), paper = washi(gl), dot = program(gl, DOT, DOTTED), thread = program(gl, THREAD, THREADED);
    const whole = [KNOT, CORNER, CURL, "", CROWN, SLIP].map((m) => (m ? program(gl, WHOLE, LOCAL + SOFT + m) : null));
    const set = (p, size, shift, at, s) => {
        p.use();
        gl.uniform2f(p.at("uSize"), ...size);
        gl.uniform2f(p.at("uShift"), ...shift);
        gl.uniform3f(p.at("uAt"), ...at);
        gl.uniform1f(p.at("uS"), s);
    };
    return {
        moments,
        taken: () => ({ spill: 0.05 }),
        draw({ t: when, size, shift }) {
            const t = Math.floor(when) + (when % 1) * shutter(Math.floor(when)), now = Math.min(5, Math.floor((t - 240) / 10)), s = t - 240 - 10 * now;
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE);
            // The ones that have been.
            six(gl, grains, size, shift, (k) => (k < now ? 1 - smooth(there(k) - 0.4, there(k), t) : 0), (k) => { const f = fallen(k, t, SIX[k].x, SIX[k].y); return [f.x, f.y]; });
            const f = fallen(5, t, 0, 0), at = now < 5 ? [0, 0, sprung(s)] : [f.x, f.y, sprung(s) * (1 - f.gone) ** 1.3];
            if (at[2] > 0.004) {
                const p = whole[now];
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
                if (p) {
                    set(p, size, shift, at, s);
                    if (now === 0)
                        (gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, paper), gl.uniform1i(p.at("uPaper"), 0));
                    gl.drawArrays(gl.TRIANGLES, 0, 3);
                }
                else {
                    const v = view({ eye: [0, 0.62, 4.5], at: [0, -0.04, 0], lens: 41, near: 0.1, far: 20 }, size[0] / size[1], [0, 0], size);
                    set(thread, size, shift, at, s);
                    gl.uniformMatrix4fv(thread.at("uView"), false, v.matrix);
                    gl.uniform3f(thread.at("uEye"), ...v.eye);
                    gl.depthFunc(gl.LEQUAL);
                    for (const turned of [-1, 1])
                        for (const near of [0, 1]) {
                            if (near)
                                gl.enable(gl.DEPTH_TEST);
                            gl.uniform1f(thread.at("uTurned"), turned);
                            gl.uniform1f(thread.at("uNear"), near);
                            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, STEPS * 2 + 2, THREADS);
                            gl.disable(gl.DEPTH_TEST);
                        }
                }
            }
            // Each that arrives gives the point its colour; it flares with them, and is still by the last frame.
            const sum = [0, 0, 0], half = POINT.half * (1 + 2.6 * smooth(297.4, 298.3, t) * smooth(299, 298.4, t));
            SIX.forEach(({ colour }, k) => colour.forEach((v, i) => (sum[i] += v * PART[k] * smooth(there(k) - 0.5, there(k), t))));
            if (sum.some((v) => v > 0)) {
                set(dot, size, shift, [POINT.x, POINT.y, half], 0);
                gl.blendFunc(gl.ONE, gl.ONE);
                gl.uniform3f(dot.at("uColour"), sum[0] * WHITE, sum[1] * WHITE, sum[2] * WHITE);
                gl.uniform1f(dot.at("uPx"), 2 / (size[1] * half));
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            }
            gl.disable(gl.BLEND);
        },
    };
}
