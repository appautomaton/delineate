// Tile 02: one piece of glass standing on the studio floor. Three programs draw it, and FLOOR_FRAGMENT
// in studio.ts lays the floor from their map.
//
//   PRISM_LIGHT   what the glass does to the lamp's light on the floor, into a small map. Every ray that meets the
//                 glass is taken from where it would have fallen (the shadow) and put down where the glass sends it
//                 (the caustic). Each end of it is a soft spot, as wide as the lamp makes it from that far away, so
//                 the shadow is tight at the foot and wide far off, and light and dark are one account.
//   PRISM_NEAR    under that in the same map, the shade close to the foot, where the glass keeps the sky away.
//   PRISM_GLASS   the glass itself: a ray goes in, runs from wall to wall inside, and at each wall some of it leaves
//                 and sees the studio or the floor. Because the studio is written as a function of how wide a ray has
//                 become, a rough skin needs six of them and not six hundred.
//
// The solids and where they stand come from crystal.ts. Everything is met in closed form.

import { COMMON_GLSL } from "./common.ts";
import { MOST_CUTS } from "../crystal.ts";
import { BEAM, HEAD, STUDIO, VIEW, WALL } from "./studio.ts";

// The solid: flats, one ball, four hollow flutes. x is how far a place lies beyond a cut, less than 0 on the glass side.
const SOLID = /* glsl */ `
uniform vec4 uCuts[${MOST_CUTS}];  // the way a flat faces, and how far out it lies
uniform int uCutCount;
uniform vec3 uBall;                // 1 if there is one, its height, its radius
uniform vec4 uFlutes[4];           // the way a flute faces in plan, how far out its axis is, how high
uniform float uFluteR[4];
uniform int uFluteCount;
uniform vec2 uCoats[${MOST_CUTS}], uFluteCoats[4], uBallCoat;  // the film on each: how strong, and which

/** Of the last place skin() was asked for: how near it is to where two cuts meet, the film there, and whether it is round. */
float seam_, round_; vec3 coat_;
void meet(inout vec4 s, inout vec2 two, vec3 way, float x, vec2 coat, float r) {
  two = x > two.x ? vec2(x, two.x) : vec2(two.x, max(two.y, x)); x = max(x + r, 0.); s += vec4(way * x, x * x); coat_ += vec3(coat, 1) * x; }
/** Beyond the skin by how much (w), and the way out (xyz, not of unit length). Where cuts meet, the skin runs round
    from one to the other over the width r: the ground edge every worked glass has. */
vec4 skin(vec3 p, float r) {
  vec4 s = vec4(0); vec2 two = vec2(-9.); coat_ = vec3(0);
  for (int i = 0; i < uCutCount; i++) meet(s, two, uCuts[i].xyz, dot(uCuts[i].xyz, p) - uCuts[i].w, uCoats[i], r);
  float flats = coat_.z;
  if (uBall.x > .5) { vec3 q = p - vec3(0, uBall.y, 0); float l = length(q); meet(s, two, q / l, l - uBall.z, uBallCoat, r); }
  for (int i = 0; i < uFluteCount; i++) { vec4 k = uFlutes[i]; vec2 q = vec2(dot(p.xz, k.xy) - k.z, p.y - k.w); float l = length(q); meet(s, two, -vec3(k.x * q.x, q.y, k.y * q.x) / l, uFluteR[i] - l, uFluteCoats[i], r); }
  float l = sqrt(s.w); seam_ = -two.y; round_ = 1. - flats / max(coat_.z, 1e-6); coat_ /= max(coat_.z, 1e-6); return vec4(s.xyz / max(l, 1e-6), l - r);
}

/** Where a ray from outside goes in and out again, before the edges are rounded. False if it goes by; then in and out
    are still the nearest it comes. */
bool enters(vec3 o, vec3 d, out float a, out float b) {
  a = 0.; b = 1e3;
  for (int i = 0; i < uCutCount; i++) { float v = dot(uCuts[i].xyz, d); if (abs(v) < 1e-6) v = -1e-6; float x = (uCuts[i].w - dot(uCuts[i].xyz, o)) / v; if (v < 0.) a = max(a, x); else b = min(b, x); }
  if (uBall.x > .5) { vec3 q = o - vec3(0, uBall.y, 0); float m = dot(q, d), k = m * m - dot(q, q) + uBall.z * uBall.z, s = sqrt(max(k, 0.)); a = max(a, -m - s); b = min(b, -m + s); if (k < 0.) return false; }
  // Twice for where it comes out of the last hollow in its way, then once for where it goes into the next.
  for (int n = 0; n < 3; n++) for (int i = 0; i < uFluteCount; i++) { vec4 k = uFlutes[i]; vec2 q = vec2(dot(o.xz, k.xy) - k.z, o.y - k.w), e = vec2(dot(d.xz, k.xy), d.y); float g = dot(e, e), m = dot(q, e) / g, h = m * m - (dot(q, q) - uFluteR[i] * uFluteR[i]) / g;
    if (h > 0.) { h = sqrt(h); if (n == 2) { if (-m - h >= a) b = min(b, -m - h); } else if (a > -m - h && a < -m + h) a = -m + h; } }
  return a < b;
}

/** From a place in the glass to its wall. */
float across(vec3 p, vec3 d) {
  float t = 1e3;
  for (int i = 0; i < uCutCount; i++) { float v = dot(uCuts[i].xyz, d); if (v > 1e-5) t = min(t, (uCuts[i].w - dot(uCuts[i].xyz, p)) / v); }
  if (uBall.x > .5) { vec3 q = p - vec3(0, uBall.y, 0); float m = dot(q, d); t = min(t, sqrt(max(m * m - dot(q, q) + uBall.z * uBall.z, 0.)) - m); }
  for (int i = 0; i < uFluteCount; i++) { vec4 k = uFlutes[i]; vec2 q = vec2(dot(p.xz, k.xy) - k.z, p.y - k.w), e = vec2(dot(d.xz, k.xy), d.y); float g = dot(e, e), m = dot(q, e) / g, h = m * m - (dot(q, q) - uFluteR[i] * uFluteR[i]) / g; if (h > 0. && m < 0.) t = min(t, -m - sqrt(h)); }
  return max(t, 0.);
}
`;

// What the glass is made of, and what becomes of light in it.
const GLASS = /* glsl */ `${WALL}uniform vec3 uFoot, uHead;  // what one unit of the body takes away, at the foot and at the top
uniform float uHigh;        // and how high the top one begins
uniform vec4 uBody;         // how it parts the colours, its film, its milk, the drop in it
uniform vec4 uSkin;         // the width of its edges; its roughness; the width of its inner seams, seen and in the light
uniform vec3 uFilm[3];
uniform vec2 uTurn;         // which way the glass is turned
uniform vec3 uEmber; uniform vec4 uEmberAt;

/** What the film on the last place asked for lets through, there at p. Every facet has its own thickness of it, so its own
    colour of the palette's three; the film is a wedge, thicker at one end, so that colour runs on into the next across the
    face, and it does so too when the face is met from further aside. */
vec3 film(float c, vec3 p) { float u = mod(coat_.y + .8 * (1. - c) + 1.05 * (p.y - .55) + .55 * dot(p.xz, uTurn), 3.);
  vec3 k = mix(uFilm[0], uFilm[1], smoothstep(0., 1., u)); k = mix(k, uFilm[2], smoothstep(1., 2., u)); k = mix(k, uFilm[0], smoothstep(2., 3., u)); return mix(vec3(1), k, coat_.x * uBody.y); }

/** What is left of light after a way through the body, from p to q. */
vec3 kept(vec3 p, vec3 q, float l) { return exp(-l * mix(uFoot, uHead, smoothstep(0., uHigh, .5 * (p.y + q.y)))); }
/** How much of the drop inside lies on that way: 0 beside it, 1 where nothing is seen past it. */
float drop(vec3 p, vec3 q, float l) { if (uBody.w < .001) return 0.; vec3 d = (q - p) / max(l, 1e-4), m = p - uEmberAt.xyz; float s = -dot(m, d), r2 = max(dot(m, m) - s * s, 0.), w = uEmberAt.w, a = (l - s) / w, b = -s / w;
  float deep = exp(-pow(r2 / (w * w), 1.6)) * .5 * (a / sqrt(1. + a * a) - b / sqrt(1. + b * b)); return 1. - exp(-uBody.w * deep * 3.); }
`;

// ---------------------------------------------------------------------------------------------------------------- light

export const PRISM_LIGHT_VERTEX = /* glsl */ `${HEAD}
${SOLID}${GLASS}${BEAM}
void main() {
  gl_Position = vec4(9., 9., 9., 1.); gl_PointSize = 1.; vGives = vec4(0); vWide = 1.;
  vec2 q = (vec2(gl_VertexID % N, gl_VertexID / N) + .5) / float(N) * 2. - 1.;
  vec3 o = vec3(0, uBeam.z, 0) + (uLampU * q.x + uLampV * q.y) * uBeam.x + uLamp * 4., d = -uLamp; float a, b;
  if (!enters(o, d, a, b)) return;
  float part = smoothstep(0., .07, b - a); vec3 p = o + d * a;
  if (gl_InstanceID == 0) { float down = p.y / uLamp.y; lay((p + d * down).xz, .012 + down * uBeam.y, vec4(0, 0, 0, .58 * part)); return; }
  float index = INDEX + uBody.x * float(gl_InstanceID - 2); vec3 band = uBody.x > .001 ? vec3(gl_InstanceID == 1, gl_InstanceID == 2, gl_InstanceID == 3) : vec3(1);
  vec3 n = normalize(skin(p, uSkin.w).xyz), left = band * part; float c = dot(-d, n); left *= 1. - thrown(max(c, .02), index); d = refract(d, n, 1. / index);
  for (int i = 0; i < 5; i++) {
    float t = across(p, d); vec3 q1 = p + d * t; left *= kept(p, q1, t) * mix(vec3(1), uEmber, drop(p, q1, t)); n = normalize(skin(q1, uSkin.w).xyz); c = max(dot(d, n), .001); float f = thrown(c, 1. / index);
    if (f < .7) { vec3 e = refract(d, -n, index); left *= (1. - f) * film(c, q1); if (e.y > -.06) return; float down = q1.y / -e.y; if (down > 4.) return;
      // What goes out through the foot lights the floor under it, and the floor hands it on all round.
      lay((q1 + e * down).xz, .008 + .012 * float(i) + down * uBeam.y * .62 + uSkin.y * (.25 + down) * .8 + .13 * smoothstep(.02, .0, q1.y), vec4(left, 0)); return; }
    d = reflect(d, n); p = q1 - n * 1e-4;
  }
}
`;
/** Under all that light: how much of the sky the glass keeps from the floor, close by it. */
export const PRISM_NEAR_FRAGMENT = /* glsl */ `${HEAD}
${SOLID}
in vec2 vUv; out vec4 outColor; uniform vec3 uPatch, uGlow;
void main() { vec2 g = uPatch.xy + (vUv * 2. - 1.) * uPatch.z; float at = max(skin(vec3(g.x, .012, g.y), .03).w, 0.), over = max(skin(vec3(g.x, .30, g.y), .25).w, 0.);
  outColor = vec4(uGlow * exp(-at / .14), .25 * exp(-at / .022) + .12 * exp(-at / .10) + .13 * exp(-over / .30)); }
`;

// --------------------------------------------------------------------------------------------------------------- picture

export const PRISM_GLASS_FRAGMENT = /* glsl */ `${HEAD}
in vec2 vUv; out vec4 outColor;
${COMMON_GLSL}${SOLID}${GLASS}${STUDIO}${VIEW}
uniform vec3 uGroundSrgb;
uniform int uLooks, uDeep;     // how many kinds of ray go in, and how many walls each is followed to

/** Everything seen along one ray that has gone into the glass at p. A wall lets some of it out, to see what is there,
    and throws the rest back. The first two walls are seen sharp; what comes by more of them comes from an ever wider
    cone, and what is still inside at the end is counted as the middle of all it might have seen. */
vec3 inside(vec3 p, vec3 d, float index, float cone) {
  vec3 seen = vec3(0), left = vec3(1);
  for (int i = 0; i < uDeep; i++) {
    float t = across(p, d); vec3 q = p + d * t, k = kept(p, q, t);
    left *= sqrt(k);
    if (uBody.z + uBody.w > .001) {
      // Milk and the drop are seen by the light that fills them, more on the lamp's side; the light in the milk has
      // taken on the colour of the body round it, or it would be grey.
      vec3 mid = .5 * (p + q); float near = dot(mid - vec3(0, .45, 0), uLamp) * 2.2, day = mix(1.06 + .2 * near, .46 * exp(1.6 * near), uNight), m = 1. - exp(-uBody.z * t), h = drop(p, q, t) * (i == 0 ? 1. : .45);
      seen += left * day * mix(m * exp(-.55 * mix(uFoot, uHead, smoothstep(0., uHigh, mid.y))), uEmber * mix(1.5, 2.3, uNight), h); left *= (1. - m) * (1. - h);
    }
    left *= sqrt(k);
    float r = uSkin.z * (i < 2 ? 1. : 2.); vec3 n = normalize(skin(q, r).xyz); float bow = round_, c = clamp(dot(d, n), .001, 1.), f = thrown(c, 1. / index); vec3 pass = film(c, q);
    if (f < .999) { vec3 e = refract(d, -n, index); seen += left * (1. - f) * pass * around(q, e, cone * (1. + .6 * t)); }
    left *= f + (1. - f) * (1. - pass) * .35; cone = cone * 2. + .03 + .22 * bow; if (max(left.r, max(left.g, left.b)) < .04) break;
    d = reflect(d, n); p = q - n * 1e-4;
  }
  return seen + left * mix(uRoom[0] * .22 + uRoom[1] * .5, uRoom[0] * .6, uNight);
}

/** One look at the glass: the light that comes from it, and how much of this point it covers. Through clear glass each look
    sends in one ray, and the looks take turns with the two ends of the colours; through rough glass one look sends in all. */
vec4 look(vec2 uv, int turn_) {
  vec3 o = uEye, d = looking(uv); float a, b; bool hit = enters(o, d, a, b); float px = a / (uView.y * min(uResCss.x, uResCss.y) * uDpr);
  if (!hit && a - b > .3) return vec4(0);
  // Onto the rounded skin: from outside, each step lands where the skin's tangent is met, and never goes past it.
  float t = min(a, .5 * (a + b)), near = 1e3, was = t, fell = -1.; vec4 s; hit = false;
  for (int i = 0; i < 6; i++) { s = skin(o + d * t, uSkin.x); near = min(near, s.w); if (s.w < 2e-4) { hit = true; break; } float v = dot(s.xyz, d); if (v > -.02) { t = mix(was, t, clamp(fell / (fell - v), 0., 1.)); s = skin(o + d * t, uSkin.x); near = min(near, s.w); break; } was = t; fell = v; t -= s.w / v; }
  vec3 pass; vec3 p = o + d * t, n = normalize(s.xyz); float c = clamp(dot(-d, n), .02, 1.), f = thrown(c, INDEX), cone = uSkin.y + uBody.x * mix(.9, 1.8, uNight) + .5 * px / uSkin.x * step(seam_, uSkin.x);
  pass = film(c, p); if (hit) near = b - t > .2 ? -1. : skin(o + d * .5 * (t + b), uSkin.x).w;
  float cover = clamp(.5 - near / px, 0., 1.); if (cover <= 0.) return vec4(0);
  // A ground edge catches more of the lamps than a face does.
  float edge = smoothstep(uSkin.x, .0, seam_);
  vec3 r = reflect(d, n), col = (around(p, r, cone * 1.5) + sheen(r, cone)) * (vec3(f * (1. + 1.8 * edge)) + (1. - f) * (1. - pass) * .05), in_;
  // Inside: at the red end and at the blue if the glass parts them, and over the cone its skin opens if that is rough.
  in_ = vec3(0); vec3 u = normalize(cross(n, vec3(.3, 1., .2))), v = cross(n, u); float parts = min(uBody.x * 200., 1.);
  bool one = uLooks < 3; int rays = one ? 1 : uLooks;
  for (int j = 0; j < rays; j++) {
    int k = one ? turn_ & 1 : j; float at = float(k & 1), turn = 2.4 * float(k), wide = uSkin.y * .62 * sqrt((float(k) + .5) / float(uLooks)) * step(2.5, float(uLooks)), index = INDEX + uBody.x * (2. * at - 1.);
    vec3 band = mix(vec3(1), vec3(2. - 2. * at, 1., 2. * at), parts), e = refract(d, normalize(n + (u * cos(turn) + v * sin(turn)) * wide * 2.4), 1. / index);
    in_ += band * inside(p, e, index, cone) / float(rays);
  }
  // No single look may outshine the other three so far that it stands alone as a speck.
  return vec4(min(col + (1. - f) * pass * in_, mix(3., 1.3, uNight)), 1.) * cover;
}

void main() {
  // Four looks inside each point, two and two across its middle, so that the ends of the colours fall together. They are
  // turns of one loop: written out one after the other they cost ten times as much. Rough glass hides its own seams, and
  // is looked at again only where it ends.
  vec4 s = vec4(0); vec2 e = .36 / (uResCss * uDpr); int turns = uLooks < 3 ? 4 : 1;
  for (int k = 0; k < turns; k++) {
    vec4 one = look(vUv + (turns == 1 ? vec2(0) : k == 0 ? vec2(1., .35) : k == 1 ? vec2(-.35, 1.) : k == 2 ? vec2(-1., -.35) : vec2(.35, -1.)) * e, k);
    s += one; if (turns == 1 && one.a > 0. && one.a < 1.) turns = 4;
  }
  s /= float(turns);
  if (s.a <= 0.) discard;
  vec3 srgb = applyCornerMask(linearToSrgb(shown(s.rgb / s.a)), uGroundSrgb, vUv, uResCss, uCornerRadius, uDpr);
  outColor = vec4(ditherTri(srgb, gl_FragCoord.xy) * s.a, s.a);
}
`;
