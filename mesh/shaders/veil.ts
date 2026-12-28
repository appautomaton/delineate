// Tile 01: a ring of glass that stands on the studio floor, its face frosted and its edges polished. Three programs draw it,
// and FLOOR_FRAGMENT in studio.ts lays the floor from their map.
//
//   VEIL_LIGHT   the lamp's rays, as for the crystal: each is taken from where it would have fallen and put down where the
//                glass sends it.
//   VEIL_NEAR    under that, the shade close to the foot.
//   VEIL_GLASS   the ring. A ray goes in and runs from wall to wall, and at each wall some of it leaves and sees the room or
//                the floor, as in the crystal. Through a polished edge it goes in as one ray and shows all that sharp; through
//                the frosted face it goes in as a wide cone and shows the same things soft.
//
// The outline, the glasses and where the lamp hangs come from halo.ts.

import { WAVES } from "../halo.ts";
import { COMMON_GLSL } from "./common.ts";
import { BEAM, HEAD, STUDIO, VIEW, WALL } from "./studio.ts";

// The ring in its own space: x to the right and y up in its plane, z out of its face.
const RING = /* glsl */ `
uniform vec2 uWave[${WAVES.length}];
uniform vec4 uRing;    // the radius of its middle line, half its width, half its depth, the width of its polished edge
uniform vec3 uStand;   // which way it faces, as seen from above, and how high its middle is
vec3 inward(vec3 v) { return vec3(v.x * uStand.y - v.z * uStand.x, v.y, v.x * uStand.x + v.z * uStand.y); }
vec3 outward(vec3 v) { return vec3(v.x * uStand.y + v.z * uStand.x, v.y, v.z * uStand.y - v.x * uStand.x); }

/** Of the last place aside() was asked for: how fast its measure grows there. */
float grows_;
/** How far a place lies outside the ring's middle line (z), and the way out from it (xy). */
vec3 aside(vec2 g) {
  float l = max(length(g), 1e-3); vec2 z = g / l, z2 = vec2(z.x * z.x - z.y * z.y, 2. * z.x * z.y), k[${WAVES.length}];
  #define TURN(a, b) vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x)
  k[0] = TURN(z2, z); k[1] = TURN(z2, z2); k[2] = TURN(k[1], z); k[3] = TURN(k[0], k[0]); k[4] = TURN(k[1], k[1]); k[5] = TURN(k[4], z); k[6] = TURN(k[2], k[2]); k[7] = TURN(k[3], k[3]);
  const float N[${WAVES.length}] = float[](${WAVES.map((n) => `${n}.`).join(", ")});
  float r = 1., bend = 0.;
  for (int i = 0; i < ${WAVES.length}; i++) { r += dot(uWave[i], k[i]); bend += N[i] * (uWave[i].y * k[i].x - uWave[i].x * k[i].y); }
  // Smaller and larger outlines are the same form, so its corners stay soft all the way in.
  vec2 out_ = (z - vec2(-z.y, z.x) * bend / r) / r; grows_ = length(out_); return vec3(out_ / grows_, l / r - uRing.x);
}
/** Beyond the skin by how much (w; less than 0 inside), and the way out (xyz). The section is one curve with no flat side,
    x^3 + z^3 = 1, so the whole ring is a lens and nothing marks where its face ends. */
vec4 skin(vec3 p) {
  vec3 a = aside(p.xy); vec2 q = max(vec2(abs(a.z) / uRing.y, abs(p.z) / uRing.z), 1e-3), c = q * q; float f = pow(dot(c, q), 1. / 3.);
  vec3 g = vec3(a.xy * (sign(a.z) * c.x * grows_ / uRing.y), sign(p.z) * c.y / uRing.z) / (f * f); float l = length(g); return vec4(g / l, (f - 1.) / l);
}
/** From a place inside to the wall: to where the section, taken as a box, ends in the way the ray goes, and from there back
    on to its curve. n is the way out there. */
float across(vec3 p, vec3 d, out vec3 n) {
  float face = (uRing.z - sign(d.z) * p.z) / max(abs(d.z), 1e-3), t = 0.;
  for (int i = 0; i < 6; i++) { vec3 a = aside(p.xy + d.xy * t); float v = dot(a.xy, d.xy) * grows_, x = v > 0. ? (uRing.y - a.z) / max(v, .01) : (-uRing.y - a.z) / min(v, -.01); t += clamp(x, -.1, .22); if (t > face) break; }
  t = min(t, face);
  for (int i = 0; i < 3; i++) { vec4 s = skin(p + d * t); t -= s.w / max(dot(s.xyz, d), .25); n = s.xyz; }
  return clamp(t, 1e-3, 1.6);
}
/** Where a ray from outside meets the ring: false if it goes by, and then t is where it comes nearest and near how near. */
bool meets(vec3 o, vec3 d, out float t, out float near, out vec4 s) {
  float side = -sign(d.z); t = (side * uRing.z - o.z) / d.z; float end = (-side * uRing.z - o.z) / d.z, at = t; near = 1e3;
  // By steps that never pass it, and near by on to where its tangent is met.
  for (int i = 0; i < 20; i++) {
    s = skin(o + d * t); if (s.w < near) { near = s.w; at = t; } if (abs(s.w) < 4e-4) return true;
    float v = -dot(s.xyz, d); t += s.w * (s.w < .04 && v > 0. ? 1. / max(v, .45) : 1.); if (t > end + .02) break;
  }
  t = at; s = skin(o + d * t); return s.w < 1.5e-3;
}
`;

const BODY = /* glsl */ `
/** How rough the skin is where it looks out along n: frosted in front, polished round the edges and behind. */
float roughAt(vec3 n) { return smoothstep(.90, .985, n.z); }
uniform vec3 uFoot, uHead; uniform vec4 uMilk; uniform float uFrost;
/** What is left of light after a way through the glass; h is how high in the world its middle lies. */
vec3 kept(float h, float l) { return exp(-l * mix(uFoot, uHead, smoothstep(.0, 1.15, h))); }
`;

export const VEIL_LIGHT_VERTEX = /* glsl */ `${HEAD}
${WALL}${RING}${BODY}${BEAM}
void main() {
  gl_Position = vec4(9., 9., 9., 1.); gl_PointSize = 1.; vGives = vec4(0); vWide = 1.;
  vec2 q = (vec2(gl_VertexID % N, gl_VertexID / N) + .5) / float(N) * 2. - 1.; vec3 up = vec3(0, uStand.z, 0);
  vec3 from = up + (uLampU * q.x + uLampV * q.y) * uBeam.x + uLamp * 4., o = inward(from - up), d = inward(-uLamp); float t, near; vec4 s;
  if (!meets(o, d, t, near, s)) return;
  vec3 p = o + d * t; float high = p.y + uStand.z;
  if (gl_InstanceID == 0) { float down = high / uLamp.y; lay((outward(p) + up - uLamp * down).xz, .012 + down * uBeam.y, vec4(0, 0, 0, .60)); return; }
  vec3 n = s.xyz; float c = max(dot(-d, n), .02); vec3 left = vec3(1. - thrown(c, INDEX)); d = refract(d, n, 1. / INDEX);
  for (int i = 0; i < 4; i++) {
    float l = across(p, d, n); vec3 e = p + d * l; left *= kept(.5 * (p.y + e.y) + uStand.z, l) * exp(-l * uMilk.w * .6); c = max(dot(d, n), .001); float f = thrown(c, 1. / INDEX);
    if (f < .7) { vec3 w = outward(refract(d, -n, INDEX)); left *= 1. - f; if (w.y > -.06) return; high = e.y + uStand.z; float down = high / -w.y; if (down > 4.) return;
      // What comes out through the frosted face goes on widely spread.
      float rough = roughAt(n) * uFrost; lay((outward(e) + up + w * down).xz, .010 + .012 * float(i) + down * (uBeam.y * .62 + rough * .55), vec4(left, 0)); return; }
    d = reflect(d, n); p = e - n * 1e-3;
  }
}
`;

export const VEIL_NEAR_FRAGMENT = /* glsl */ `${HEAD}
${RING}
in vec2 vUv; out vec4 outColor; uniform vec3 uPatch, uGlow;
float at(vec2 g, float h) { return max(skin(inward(vec3(g.x, h - uStand.z, g.y))).w, 0.); }
void main() { vec2 g = uPatch.xy + (vUv * 2. - 1.) * uPatch.z; float low = at(g, .01), over = at(g, .30);
  outColor = vec4(uGlow * exp(-low / .14), .34 * exp(-low / .022) + .16 * exp(-low / .10) + .16 * exp(-over / .30)); }
`;

export const VEIL_GLASS_FRAGMENT = /* glsl */ `${HEAD}
in vec2 vUv; out vec4 outColor;
${COMMON_GLSL}${WALL}${RING}${BODY}${STUDIO}${VIEW}
uniform vec3 uGroundSrgb;
vec3 world(vec3 p) { return outward(p) + vec3(0, uStand.z, 0); }

/** Everything seen along one ray that has gone into the glass at p. A wall lets some of it out, to see what is there, and
    throws the rest back; at the frosted face it opens into a wide cone. */
vec3 inside(vec3 p, vec3 d, float cone, int walls) {
  vec3 seen = vec3(0), left = vec3(1), lamp = inward(uLamp);
  for (int i = 0; i < walls; i++) {
    vec3 n; float t = across(p, d, n); vec3 q = p + d * t, m = .5 * (p + q); float h = m.y + uStand.z;
    vec3 k = kept(h, t); float held = 1. - exp(-uMilk.w * t);
    // The milk is seen by the light in the body: more on the lamp's side, and most in the edge away from it, where the ring
    // gathers what has run through it.
    float s = dot(m.xy, normalize(lamp.xy)) / (uRing.x + uRing.y), near_ = .5 + .5 * s, away_ = smoothstep(.55, 1., -s) * smoothstep(-.02, uRing.y, length(m.xy) - uRing.x);
    seen += left * sqrt(k) * held * uMilk.rgb * mix(.30 + .75 * near_ + 1.1 * away_, .08 + .5 * near_ + 1.3 * away_, uNight); left *= k * (1. - held);
    float c = clamp(dot(d, n), .001, 1.), f = thrown(c, 1. / INDEX), rough = roughAt(n); cone += rough * uFrost * 1.6;
    if (f < .999) { vec3 e = refract(d, -n, INDEX); seen += left * (1. - f) * around(world(q), outward(e), cone * (1. + .6 * t)); }
    left *= f; cone = cone * 1.6 + .03; if (max(left.r, max(left.g, left.b)) < .03) break;
    d = reflect(d, n); p = q - n * 1e-3;
  }
  // What is still under way sees, softly, the room that it is making for.
  return seen + left * kept(p.y + uStand.z, .2) * around(world(p), outward(d), .5 + cone);
}

vec4 look(vec2 uv, int turn_) {
  vec3 o = inward(uEye - vec3(0, uStand.z, 0)), d = inward(looking(uv)); float t, near; vec4 s; bool hit = meets(o, d, t, near, s);
  float px = t / (uView.y * min(uResCss.x, uResCss.y) * uDpr), cover = hit ? 1. : clamp(1. - near / px, 0., 1.); if (cover <= 0.) return vec4(0);
  vec3 p = o + d * t, n = s.xyz; float c = clamp(dot(-d, n), .02, 1.), f = thrown(c, INDEX), cone = .6 * px / uRing.w * (1. - step(.999, n.z));
  vec3 r = outward(reflect(d, n)), w = world(p), col;
  // The face is frosted, and the frost thins out as the skin turns towards the edge, which is polished: there the three looks
  // of a pixel go in side by side, and here each its own way, as a cone.
  float rough = roughAt(n), open_ = uFrost * rough, k = float(turn_), wide = open_ * 1.5 * sqrt((k + .5) / 3.);
  vec3 u = normalize(cross(n, vec3(.3, 1., .2))), v = cross(n, u), way = normalize(n + (u * cos(2.4 * k) + v * sin(2.4 * k)) * wide);
  vec3 in_ = inside(p - n * 1e-3, refract(d, way, 1. / INDEX), open_ * .6 + cone, rough > 0. ? 2 : 3);
  col = in_ * (1. - f) + (around(w, r, mix(cone * 1.5, .4, rough)) + sheen(r, mix(cone, .5, rough))) * f + .035 * rough;
  return vec4(min(col, mix(3., 1.6, uNight)), 1.) * cover;
}
void main() {
  vec4 s = vec4(0); vec2 e = .34 / (uResCss * uDpr);
  for (int k = 0; k < 3; k++) s += look(vUv + (k == 0 ? vec2(.87, .5) : k == 1 ? vec2(-.87, .5) : vec2(0, -1.)) * e, k);
  s /= 3.; if (s.a <= 0.) discard;
  vec3 srgb = applyCornerMask(linearToSrgb(shown(s.rgb / s.a)), uGroundSrgb, vUv, uResCss, uCornerRadius, uDpr);
  outColor = vec4(ditherTri(srgb, gl_FragCoord.xy) * s.a, s.a);
}
`;
