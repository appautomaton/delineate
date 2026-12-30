// Tile 02: one piece of glass standing on the studio floor. Four programs draw it.
//
//   PRISM_LIGHT   what the glass does to the lamp's light on the floor, into a small map. Every ray that meets the
//                 glass is taken from where it would have fallen (the shadow) and put down where the glass sends it
//                 (the caustic). Each end of it is a soft spot, as wide as the lamp makes it from that far away, so
//                 the shadow is tight at the foot and wide far off, and light and dark are one account.
//   PRISM_NEAR    under that in the same map, the shade close to the foot, where the glass keeps the sky away.
//   PRISM_GROUND  the floor, from that map.
//   PRISM_GLASS   the glass itself: a ray goes in, runs from wall to wall inside, and at each wall some of it leaves
//                 and sees the studio or the floor. The studio is a few large lamps written as a function of the way a
//                 ray goes and how wide it has become, so a rough skin needs six rays and not six hundred.
//
// The solids and where they stand come from crystal.ts. Everything is met in closed form.
import { COMMON_GLSL } from "./common.js?316b76f7";
import { MOST_CUTS } from "../crystal.js?316b76f7";
/** How many rays the lamp sends, along each side of its beam. */
export const RAYS = 112;
const HEAD = /* glsl */ `#version 300 es
precision highp float;
`;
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
const GLASS = /* glsl */ `
uniform vec3 uFoot, uHead;  // what one unit of the body takes away, at the foot and at the top
uniform float uHigh;        // and how high the top one begins
uniform vec4 uBody;         // how it parts the colours, its film, its milk, the drop in it
uniform vec4 uSkin;         // the width of its edges; its roughness; the width of its inner seams, seen and in the light
uniform vec3 uFilm[3];
uniform vec2 uTurn;         // which way the glass is turned
uniform vec3 uEmber; uniform vec4 uEmberAt;

const float INDEX = 1.52;

/** What is thrown back at a wall: c is how squarely the ray meets it, n the index ahead over the index behind. */
float thrown(float c, float n) { float g = n * n - 1. + c * c; if (g <= 0.) return 1.; g = sqrt(g); float a = (g - c) / (g + c), b = (c * (g + c) - 1.) / (c * (g - c) + 1.); return .5 * a * a * (1. + b * b); }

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
// The floor and the studio round it.
const STUDIO = /* glsl */ `
uniform vec3 uGround;            // the floor as the page has it, linear
uniform float uNight;
uniform vec3 uLamp, uLampU, uLampV;
uniform vec3 uPatch;             // what part of the floor the map covers
uniform sampler2D uMap;
uniform vec3 uRoom[2];           // the studio's own two colours: the light on the sweep, and the dark of the room

/** The floor at a place, as wide as lod. Where the glass does nothing it is the page's own colour. */
vec3 floorAt(vec2 g, float lod) {
  vec2 u = (g - uPatch.xy) / uPatch.z; float rim = max(abs(u.x), abs(u.y)); vec4 m = rim < 1. ? textureLod(uMap, u * .5 + .5, lod) * smoothstep(1., .5, rim) : vec4(0);
  vec3 day = uGround * min(max(1. - m.a, 0.) + .72 * m.rgb / (1. + .5 * m.rgb), 1.);
  vec2 q = (g - vec2(.05, .05)) / vec2(.80, 1.35); float pool = exp(-dot(q, q) * 1.5);
  vec3 night = uGround * (1. - .7 * min(m.a, 1.)) + vec3(.034, .043, .070) * pool * max(1. - 1.4 * m.a, 0.) + .30 * m.rgb / (1. + .38 * m.rgb);
  return mix(day, night, uNight);
}

float soft(float x) { return x / sqrt(1. + x * x); }
/** A lamp: how much of it a ray sees that goes at q (from its middle), is s wide, and the lamp h. */
float lit(vec2 q, vec2 h, float s) { return .25 * (soft((q.x + h.x) / s) - soft((q.x - h.x) / s)) * (soft((q.y + h.y) / s) - soft((q.y - h.y) / s)); }
/** The same for a lamp set by the way it stands (c), its breadth along u and its height along v. */
float lampAt(vec3 e, vec3 c, vec3 u, vec3 v, vec2 h, float s) { float f = dot(e, c); return f < .05 ? 0. : lit(vec2(dot(e, u), dot(e, v)) / f, h, s) * smoothstep(.05, .3, f); }

vec3 byDay(vec3 e, float s) {
  // The sweep behind it, lit from below so that it is brightest low down behind the glass and deepens upwards and to the
  // sides; behind the camera the room is dark, in its own colour.
  float h = max(e.y, 0.); vec2 q = vec2(e.x + .22, h) * vec2(1., 1.25); float glow = exp(-dot(q, q) * 1.9);
  vec3 c = mix(uRoom[0] * mix(vec3(.50), uRoom[1] + .12, .35), vec3(1.04, 1.03, 1.02), glow);
  vec3 dark = uRoom[1] * mix(.08, .30, smoothstep(0., .9, h)); c = mix(c, dark, smoothstep(-.40 - s, .55 + s, e.z));
  // Black cards on both sides draw the edges.
  c *= 1. - .55 * lit(vec2(abs(e.x) - .9, 0), vec2(.14, 2.), .06 + s) * 2.;
  // The key, large and soft, behind on the left.
  return c + vec3(1., .985, .955) * 3.6 * lampAt(e, uLamp, uLampU, uLampV, vec2(.34, .26), .05 + s);
}
/** Three tall lamps in front that only the outside of the glass is let to show: the sheen that passes over its faces
    as they turn. */
vec3 sheen(vec3 e, float s) { float turn = atan(e.x, e.z), band = lit(vec2(turn - 1.12, e.y - .42), vec2(.07, .5), .05 + s) + .8 * lit(vec2(turn + .85, e.y - .5), vec2(.10, .5), .07 + s) + .5 * lit(vec2(turn - .1, e.y - .6), vec2(.06, .3), .06 + s);
  return vec3(.97, .985, 1.) * mix(3.4, .35, uNight) * band; }
vec3 byNight(vec3 e, float s) {
  // One wide lamp low behind the glass, which the camera sees only through it, and two tall narrow ones behind on either
  // side for the edges. All else is dark.
  vec3 c = uRoom[1] * .5 + uRoom[0] * mix(.30, .75, smoothstep(-.2, .9, e.z));
  c += vec3(.86, .93, 1.) * 1.5 * lampAt(e, normalize(vec3(-.16, .20, -.96)), vec3(1., 0., 0.), vec3(0., 1., 0.), vec2(.42, .22), .16 + s);
  c += vec3(.90, .95, 1.) * 5. * lampAt(e, uLamp, uLampU, uLampV, vec2(.18, .14), .05 + s);
  c += vec3(.92, .96, 1.) * 5. * lampAt(e, normalize(vec3(.10, .78, -.62)), vec3(1., 0., 0.), normalize(vec3(0., .62, .78)), vec2(.8, .07), .03 + s);
  c += vec3(.80, .90, 1.) * 6. * lampAt(e, normalize(vec3(.90, .20, -.38)), normalize(vec3(.38, 0., .90)), normalize(vec3(-.18, .98, .08)), vec2(.06, .8), .025 + s);
  c += vec3(1., .95, .90) * 4.5 * lampAt(e, normalize(vec3(-.95, .20, -.20)), normalize(vec3(-.20, 0., .95)), normalize(vec3(.19, .98, .04)), vec2(.05, .7), .025 + s);
  return c;
}
/** What a ray sees that leaves p along e and has opened to a cone s wide. */
vec3 around(vec3 p, vec3 e, float s) {
  vec3 up = uNight <= 0. ? byDay(e, s) : uNight >= 1. ? byNight(e, s) : mix(byDay(e, s), byNight(e, s), uNight);
  if (e.y > .02 + s) return up;
  float t = p.y / max(-e.y, .02); vec2 g = p.xz + e.xz * t, b = (g - vec2(-.15, -1.15)) / vec2(1.3, .95); float far = length(g);
  vec3 low = floorAt(g, log2(1. + s * t * 60.)) * mix(1., .55, (1. - uNight) * smoothstep(.9, 3.5, g.y));
  // By night a lit panel lies behind the glass, which the camera sees only through it.
  low += uNight * vec3(.80, .88, 1.) * .95 * exp(-dot(b, b) * 1.6);
  return mix(low, up, max(smoothstep(-.16 - s, .02 + s, e.y), smoothstep(3., 9., far)));
}
`;
// ---------------------------------------------------------------------------------------------------------------- light
export const PRISM_LIGHT_VERTEX = /* glsl */ `${HEAD}
${SOLID}${GLASS}
uniform vec3 uLamp, uLampU, uLampV, uPatch;
uniform float uMapSize;   // how many points the map has along a side
uniform vec3 uBeam;       // half the beam's side; how large the lamp is from here; the height it is aimed at
flat out vec4 vGives; flat out float vWide;
const int N = ${RAYS};

/** A spot on the floor: light (or its lack) of this much, spread this wide. Of the rays that make wide spots, one in four
    or one in sixteen does the work of all. */
void lay(vec2 g, float wide, vec4 much) {
  float step_ = 2. * uBeam.x / float(N), texel = 2. * uPatch.z / uMapSize; int every = wide > .11 ? 4 : wide > .055 ? 2 : 1;
  if (every > 1) { ivec2 k = ivec2(gl_VertexID % N, gl_VertexID / N) % every; if (k.x != every / 2 || k.y != every / 2) return; much *= float(every * every); }
  wide = clamp(wide, max(step_ / uLamp.y * .75, texel * .8), .34);
  float size = ceil(5.6 * wide / texel) + 1.; vWide = wide / (size * texel);
  vGives = much * step_ * step_ / (uLamp.y * 6.2832 * wide * wide); gl_PointSize = size; gl_Position = vec4((g - uPatch.xy) / uPatch.z, 0., 1.);
}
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
export const PRISM_LIGHT_FRAGMENT = /* glsl */ `${HEAD}
flat in vec4 vGives; flat in float vWide; out vec4 outColor;
void main() { vec2 q = (gl_PointCoord - .5) / vWide; float g = exp(-.5 * dot(q, q)) - .02; if (g <= 0.) discard; outColor = vGives * g; }
`;
/** Under all that light: how much of the sky the glass keeps from the floor, close by it. */
export const PRISM_NEAR_FRAGMENT = /* glsl */ `${HEAD}
${SOLID}
in vec2 vUv; out vec4 outColor; uniform vec3 uPatch, uGlow;
void main() { vec2 g = uPatch.xy + (vUv * 2. - 1.) * uPatch.z; float at = max(skin(vec3(g.x, .012, g.y), .03).w, 0.), over = max(skin(vec3(g.x, .30, g.y), .25).w, 0.);
  outColor = vec4(uGlow * exp(-at / .14), .25 * exp(-at / .022) + .12 * exp(-at / .10) + .13 * exp(-over / .30)); }
`;
// --------------------------------------------------------------------------------------------------------------- picture
const VIEW = /* glsl */ `
uniform vec2 uResCss; uniform float uDpr, uCornerRadius;
uniform vec3 uEye; uniform vec4 uView;  // how far the camera looks down, how long its lens is, and what stands in the middle
vec3 looking(vec2 uv) { vec2 s = (uv - .5) * uResCss / min(uResCss.x, uResCss.y) - uView.zw; float c = cos(uView.x), r = sin(uView.x);
  return normalize(vec3(0, -r, -c) * uView.y + vec3(1, 0, 0) * s.x + vec3(0, c, -r) * s.y); }
/** Light above what paper can show runs softly into white. */
vec3 shown(vec3 c) { vec3 x = max(c - .72, 0.) / .28; return min(c, .72) + .28 * x / sqrt(1. + x * x); }
`;
export const PRISM_GROUND_FRAGMENT = /* glsl */ `${HEAD}
in vec2 vUv; out vec4 outColor;
${COMMON_GLSL}${STUDIO}${VIEW}
uniform vec3 uGroundSrgb;
void main() {
  vec3 d = looking(vUv); vec2 g = uEye.xz + d.xz * (uEye.y / -d.y), e = vUv * 2. - 1.;
  // Whatever lies on the floor, the picture falls off round its corners and ends in the page's own colour.
  e *= e; float far = sqrt(sqrt(dot(e * e, vec2(1)))); vec3 c = mix(uGround, min(floorAt(g, 0.), 1.), smoothstep(1., mix(.74, .52, uNight), far));
  vec3 col = applyCornerMask(linearToSrgb(c), uGroundSrgb, vUv, uResCss, uCornerRadius, uDpr);
  outColor = vec4(ditherTri(col, gl_FragCoord.xy), 1.);
}
`;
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
