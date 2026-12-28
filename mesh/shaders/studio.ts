// The studio that tiles 01 and 02 stand in: one floor, one set of lamps, one camera's way of looking.
//
//   STUDIO           what a ray sees that goes out into the room: a few large lamps written as a function of the way it
//                    goes and how wide it has become, and the floor under them.
//   BEAM             the lamp's rays, for a vertex shader that sends each through the glass and lays it on the floor.
//   SPOT_FRAGMENT    one such ray where it lands: a soft spot of light, or of its lack.
//   FLOOR_FRAGMENT   the floor itself, from the map those spots add up to.

import { COMMON_GLSL } from "./common.ts";

/** How many rays the lamp sends, along each side of its beam. */
export const RAYS = 112;

export const HEAD = /* glsl */ `#version 300 es
precision highp float;
`;

/** The glass's own index, and what a wall of it throws back. */
export const WALL = /* glsl */ `
const float INDEX = 1.52;

/** What is thrown back at a wall: c is how squarely the ray meets it, n the index ahead over the index behind. */
float thrown(float c, float n) { float g = n * n - 1. + c * c; if (g <= 0.) return 1.; g = sqrt(g); float a = (g - c) / (g + c), b = (c * (g + c) - 1.) / (c * (g - c) + 1.); return .5 * a * a * (1. + b * b); }
`;

// The floor and the studio round it.
export const STUDIO = /* glsl */ `
uniform vec3 uGround;            // the floor as the page has it, linear
uniform float uNight;
uniform float uPool;             // by Night, how much of the lamp that hangs over the floor there is
uniform float uDusk;             // by Day, how far the floor goes over into the dark of the room behind, as the glass shows it
uniform vec3 uLamp, uLampU, uLampV;
uniform vec3 uPatch;             // what part of the floor the map covers
uniform sampler2D uMap;
uniform vec3 uRoom[2];           // the studio's own two colours: the light on the sweep, and the dark of the room

/** The floor at a place, as wide as lod. Where the glass does nothing it is the page's own colour. */
vec3 floorAt(vec2 g, float lod) {
  vec2 u = (g - uPatch.xy) / uPatch.z; float rim = max(abs(u.x), abs(u.y)); vec4 m = rim < 1. ? textureLod(uMap, u * .5 + .5, lod) * smoothstep(1., .5, rim) : vec4(0);
  vec3 day = uGround * min(max(1. - m.a, 0.) + .72 * m.rgb / (1. + .5 * m.rgb), 1.);
  vec2 q = (g - vec2(.05, .05)) / vec2(.80, 1.35); float pool = exp(-dot(q, q) * 1.5);
  vec3 night = uGround * (1. - .7 * min(m.a, 1.)) + vec3(.034, .043, .070) * uPool * pool * max(1. - 1.4 * m.a, 0.) + .30 * m.rgb / (1. + .38 * m.rgb);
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
  low *= mix(vec3(1), uRoom[1] * .8 + .1, uDusk * (1. - uNight) * smoothstep(.5, 3.4, -g.y));
  // By night a lit panel lies behind the glass, which the camera sees only through it.
  low += uNight * vec3(.80, .88, 1.) * .95 * exp(-dot(b, b) * 1.6);
  return mix(low, up, max(smoothstep(-.16 - s, .02 + s, e.y), smoothstep(3., 9., far)));
}
`;

export const BEAM = /* glsl */ `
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
`;
export const SPOT_FRAGMENT = /* glsl */ `${HEAD}
flat in vec4 vGives; flat in float vWide; out vec4 outColor;
void main() { vec2 q = (gl_PointCoord - .5) / vWide; float g = exp(-.5 * dot(q, q)) - .02; if (g <= 0.) discard; outColor = vGives * g; }
`;

export const VIEW = /* glsl */ `
uniform vec2 uResCss; uniform float uDpr, uCornerRadius;
uniform vec3 uEye; uniform vec4 uView;  // how far the camera looks down, how long its lens is, and what stands in the middle
vec3 looking(vec2 uv) { vec2 s = (uv - .5) * uResCss / min(uResCss.x, uResCss.y) - uView.zw; float c = cos(uView.x), r = sin(uView.x);
  return normalize(vec3(0, -r, -c) * uView.y + vec3(1, 0, 0) * s.x + vec3(0, c, -r) * s.y); }
/** Light above what paper can show runs softly into white. */
vec3 shown(vec3 c) { vec3 x = max(c - .72, 0.) / .28; return min(c, .72) + .28 * x / sqrt(1. + x * x); }
`;

export const FLOOR_FRAGMENT = /* glsl */ `${HEAD}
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
