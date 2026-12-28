// Tile 04: six blocks of cast glass in a dark room, each with a lamp behind it. Three programs draw it.
//
//   LANTERN_ROOM      the wall behind them, with the light that each throws on it.
//   LANTERN_GLASS     one block at a time, inside its own box. A ray goes in through the face, through the body and out at the
//                     back, and there it sees the lamp. The face is one lens from the middle to the edge; the body is hollowed
//                     from behind before the lamp and thick at the edge, and that alone makes its colour run. What the block is named for is cut into its back: one sees
//                     it by how it bends that light and by how much less glass there is.
//   LANTERN_SHUTTER   while they glide, the mean of all that passed while the shutter was open.
//
// The colours, the lamps and the camera come from vessels.ts.

import { COMMON_GLSL } from "./common.ts";
import { HEAD, WALL } from "./studio.ts";

const ROOM = /* glsl */ `
uniform vec2 uResCss; uniform float uDpr, uCornerRadius, uDay, uEncode;
uniform vec3 uRoom, uGroundSrgb;       // the room's own colour, linear; what lies round the tile's corners
uniform vec4 uBoxes[6]; uniform vec3 uGives[6];
float soft(float x) { return x / sqrt(1. + x * x); }
/** What the wall behind the vessels has of their light, at a place in CSS pixels. */
vec3 spill(vec2 px) {
  vec3 c = vec3(0);
  for (int i = 0; i < 6; i++) { vec4 b = uBoxes[i]; vec2 q = px - b.xy; float s = b.z * .42;
    c += uGives[i] * .25 * (soft((q.x + b.z) / s) - soft((q.x - b.z) / s)) * (soft((q.y + b.w) / s) - soft((q.y - b.w) / s)); }
  return c;
}
vec3 wallAt(vec2 px) { vec2 u = abs(px / uResCss * 2. - 1.); float edge = smoothstep(1., .55, u.x); return uRoom + spill(px) * mix(.12, .05, uDay) * edge; }
/** Light above what a screen can show runs softly into white. */
vec3 shown(vec3 c) { vec3 x = max(c - .62, 0.) / .38; return min(c, .62) + .38 * x / sqrt(1. + x * x); }
`;

export const LANTERN_ROOM_FRAGMENT = /* glsl */ `${HEAD}
in vec2 vUv; out vec4 outColor;
${COMMON_GLSL}${ROOM}
void main() {
  vec3 c = wallAt(vec2(vUv.x, 1. - vUv.y) * uResCss);
  if (uEncode > .5) c = ditherTri(applyCornerMask(linearToSrgb(c), uGroundSrgb, vUv, uResCss, uCornerRadius, uDpr), gl_FragCoord.xy);
  outColor = vec4(c, 1.);
}
`;

export const LANTERN_GLASS_FRAGMENT = /* glsl */ `${HEAD}
in vec2 vUv; out vec4 outColor;
${COMMON_GLSL}${WALL}${ROOM}
uniform int uKind; uniform vec4 uBox; uniform float uUnit; uniform vec3 uEye, uDye, uLamp, uDeep, uAt, uAbove, uBelow; uniform vec2 uDepth;

const float DEEP = .46;                 // half the block's depth
const float FACE = 2.5, BACK = 5.;      // how soon its face and its back turn towards the edge: 2 is round all over, more is flatter
const float BEHIND = .55;               // how far behind it the lamp hangs
const float HOLLOW = .52;               // how deep it is hollowed from behind, before the lamp

/** The outline is a square drawn out to the half size h, with one curve all the way round; further in, the same curve is an
    ellipse, so that the block magnifies what is behind its middle without a corner. How far out a place lies in it (1 is the
    outline itself), and which way that grows. It holds inside the block's box and not beyond. */
vec3 outline(vec2 p, vec2 h) { vec2 q = p / h, s = q * q; float f = sqrt(max(s.x + s.y - .83 * s.x * s.y, 1e-6)); return vec3(q * (1. - .83 * s.yx) / (h * f), f); }
vec2 half_() { return uBox.zw / uUnit; }
/** How near a place is to the lamp: 1 before it, less away from it. */
float nearLamp(vec2 p, float s) { vec2 w = p - uAt.xy; return exp(-dot(w, w) / s); }
/** The block is one curve in depth as well, so that its face is a lens from the middle to the edge. The way out, and how far. */
vec4 block(vec3 p) {
  vec3 o = outline(p.xy, half_()); float z = max(abs(p.z) / DEEP, 1e-4), k = p.z > 0. ? FACE : BACK, f = pow(pow(o.z, k) + pow(z, k), 1. / k);
  vec3 g = vec3(o.xy * pow(o.z / f, k - 1.), sign(p.z) * pow(z / f, k - 1.) / DEEP); float l = length(g); return vec4(g / l, (f - 1.) / l);
}

// ------------------------------------------------------------------------------------------ what is cut into each back
// Each gives how deep the cut is at a place; its slope is taken from three of these.

float dip(float d, float w) { float x = clamp(1. - abs(d) / w, 0., 1.); return x * x * (3. - 2. * x); }
/** A straight cut and a round one that touch. */
float tangent(vec2 p) { const float top = .22, r = .70; return max(dip(p.y - top, .10), dip(length(p - vec2(0, top - r)) - r, .10)); }
/** A round well with a flat floor. */
float aperture(vec2 p) { return smoothstep(.45, .37, length(p - vec2(0, .06))); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
/** Noughts and ones in rows. */
float cipher(vec2 p) {
  const vec2 cell = vec2(.185, .255); p.y += 1.5 * cell.y - .05; vec2 id = floor(p / cell), q = p - (id + .5) * cell; if (abs(id.x + .5) > 4. || id.y < 0. || id.y > 2.) return 0.;
  float d = hash(id + 5.) > .5 ? length(vec2(q.x, q.y - clamp(q.y, -.055, .055))) : abs(length(vec2(q.x, q.y - clamp(q.y, -.032, .032))) - .046); return dip(d, .052);
}
/** Two points, and the ripples that run round both of them. */
float foci(vec2 p) {
  p = mat2(.94, .342, -.342, .94) * (p - vec2(0, .06)); const float far = .36; float s = .5 * (length(p - vec2(far, 0)) + length(p + vec2(far, 0))) - far; return .5 - .5 * cos(6.2832 * s / .15);
}
/** Reeds that lie down and run in waves, as water does. */
float warp(vec2 p) { float f = fract((p.y + .055 * sin(3.1 * p.x + .6) + .025 * sin(7. * p.x - 1.)) / .15) - .5; return 1. - 4. * f * f; }
/** Upright reeds. */
float reeded(vec2 p) { float f = fract(p.x / .20) - .5; return 1. - 4. * f * f; }
float cut(vec2 p) { return uKind == 0 ? tangent(p) : uKind == 1 ? aperture(p) : uKind == 2 ? cipher(p) : uKind == 3 ? foci(p) : uKind == 4 ? warp(p) : reeded(p); }

// ---------------------------------------------------------------------------------------------------------- the light

/** Where a ray comes into the block's box, and where it leaves it. */
vec2 box(vec3 o, vec3 d) { vec3 k = 1. / d, a = -o * k, b = vec3(half_(), DEEP) * 1.002 * abs(k), m = a - b, n = a + b; return vec2(max(m.x, max(m.y, m.z)), min(n.x, min(n.y, n.z))); }
/** From a place inside to the skin. The block bulges everywhere, so steps back from outside never miss it. */
float across(vec3 p, vec3 d) { float t = box(p, d).y; for (int i = 0; i < 4; i++) { vec4 s = block(p + d * t); t -= s.w / max(dot(s.xyz, d), .05); } return max(t, 1e-3); }
/** The light behind the block, as a ray sees it that leaves it at p along d. */
vec3 behind(vec3 p, vec3 d) {
  float far = BEHIND / max(-d.z, .12); vec2 w = p.xy + d.xy * far; float s = uAt.z * uAt.z, glow = .85 * nearLamp(w, s) + .06;
  return (uLamp * glow + spill(uBox.xy + vec2(w.x, -w.y) * uUnit) * .05 + uRoom) * smoothstep(-.05, .25, -d.z);
}
/** Its neighbours' light, from above and below. */
vec3 beside(vec3 p, vec3 e) { float x = p.x + .5 * e.x; return (uAbove * smoothstep(.2, 1., e.y) + uBelow * smoothstep(.2, 1., -e.y)) * .7 * exp(-1.2 * x * x); }
/** What the face throws back: the neighbours, and the last of the daylight overhead. */
vec3 thrownBack(vec3 p, vec3 e) { return beside(p, e) + uRoom * uDay + vec3(.80, .86, 1.) * .5 * smoothstep(.2, 1., e.y); }
/** What is seen in the glass from p along e. face: how squarely one looks in there; round the edge the cuts are lost to sight. */
vec3 inside(vec3 p, vec3 e, float face) {
  vec3 seen = vec3(0), left = vec3(1); float high = half_().y;
  for (int b = 0; b < 3; b++) {
    float l = across(p, e); vec3 q = p + e * l, n = block(q).xyz; float way = l;
    if (b == 0) {
      // Out at the back, where the block is hollowed and cut; at the edge it is thicker still than it looks.
      float flat_ = smoothstep(.98, .60, outline(q.xy, half_()).z) * smoothstep(.0, -.2, q.z) * face; const float s = .008; float a = cut(q.xy);
      vec2 g = (vec2(cut(q.xy + vec2(s, 0)), cut(q.xy + vec2(0, s))) - a) / s; n = normalize(n + vec3(g, 0) * flat_ * uDepth.x);
      // Only the well has a wall so steep that no light comes through it; every other cut stops short of that.
      if (uKind != 1) n = normalize(n + e * smoothstep(.0, .15, flat_) * 1.8 * max(.84 - dot(e, n), 0.));
      way = max(l - flat_ * a * uDepth.y - HOLLOW * nearLamp(q.xy, .55), .05) + .85 * smoothstep(.45, 1., outline(p.xy, half_()).z);
    }
    // What the body itself holds of the light: its own lamp's, and its neighbours' from above and below.
    vec3 m = .5 * (p + q), k = m - vec3(uAt.xy, -DEEP); float near_ = exp(-dot(k, k) / (uAt.z * uAt.z));
    seen += left * (uDeep * (.05 + .45 * near_) + (uAbove * exp(-3.2 * (high - m.y)) + uBelow * exp(-3.2 * (high + m.y))) * .30) * (1. - exp(-1.1 * l)); left *= exp(-way * uDye);
    float c = max(dot(e, n), .001), g = thrown(c, 1. / INDEX);
    if (g < .999) { vec3 r = refract(e, -n, INDEX); seen += left * (1. - g) * (behind(q, r) + beside(q, r)); }
    left *= g; if (max(left.r, max(left.g, left.b)) < .02) break; e = reflect(e, n); p = q - n * .004;
  }
  return seen;
}

vec4 look(vec2 px, float turn_) {
  vec3 o = uEye, d = normalize(vec3((px.x - uBox.x) / uUnit, (uBox.y - px.y) / uUnit, 0) - o); float one = 1. / (uUnit * uDpr);
  vec2 io = box(o, d); if (io.x > io.y) return vec4(0);
  float t = io.x, near = 1e3, at = t; vec4 s; bool hit = false;
  for (int i = 0; i < 8; i++) { s = block(o + d * t); if (s.w < near) { near = s.w; at = t; } if (s.w < 6e-4) { hit = true; break; } float v = -dot(s.xyz, d); if (v < .01) break; t += s.w / v; if (t > io.y) break; }
  float cover = hit ? 1. : clamp(1. - near / one, 0., 1.); if (cover <= 0.) return vec4(0);
  if (!hit) { t = at; s = block(o + d * t); }
  // The face is not quite smooth, as cast glass is not: so nothing behind it is quite sharp.
  vec3 p = o + d * t, n = normalize(s.xyz + vec3(cos(turn_), sin(turn_), 0) * .008);
  float c = clamp(dot(-d, n), .02, 1.), f = thrown(c, INDEX);
  // Where the edge has all but turned away, the light from behind runs round it: the fine line of its outline.
  vec3 line = uLamp * exp(-.35 * uDye) * 1.6 * smoothstep(.52, .97, f) * (.3 + .7 * smoothstep(-.6, 1., dot(n.xy, vec2(-.5, .87))));
  return vec4(min(line + thrownBack(p, reflect(d, n)) * f + (1. - f) * inside(p, refract(d, n, 1. / INDEX), smoothstep(.35, .80, s.z)), 6.), 1.) * cover;
}
void main() {
  vec2 px = vec2(vUv.x, 1. - vUv.y) * uResCss; float e = .34 / uDpr; vec4 s = vec4(0);
  for (int k = 0; k < 3; k++) s += look(px + (k == 0 ? vec2(.87, .5) : k == 1 ? vec2(-.87, .5) : vec2(0, -1.)) * e, 2.0944 * float(k));
  s /= 3.; if (s.a <= 0.) discard; vec3 c = shown(s.rgb / s.a);
  if (uEncode > .5) c = ditherTri(applyCornerMask(linearToSrgb(c), uGroundSrgb, vUv, uResCss, uCornerRadius, uDpr), gl_FragCoord.xy);
  outColor = vec4(c * s.a, s.a);
}
`;

/** The open shutter: while the vessels glide, each picture is the mean of all that passed while it was open. */
export const LANTERN_SHUTTER_FRAGMENT = /* glsl */ `${HEAD}
in vec2 vUv; out vec4 outColor;
${COMMON_GLSL}
uniform sampler2D uScene; uniform vec2 uWay, uResCss; uniform float uDpr, uCornerRadius; uniform vec3 uGroundSrgb;
void main() {
  vec3 c = vec3(0); for (int i = 0; i < 16; i++) c += textureLod(uScene, clamp(vUv + uWay * ((float(i) + .5) / 16. - .5), .0005, .9995), 0.).rgb;
  outColor = vec4(ditherTri(applyCornerMask(linearToSrgb(c / 16.), uGroundSrgb, vUv, uResCss, uCornerRadius, uDpr), gl_FragCoord.xy), 1.);
}
`;
