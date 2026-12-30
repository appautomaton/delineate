// Plate I, Veil: a ring of frosted glass seen from so near that only one side of it is in focus. At the upper right its
// edge is as sharp as a cut; from there it goes out of focus all the way round, until at the lower left it is only colour
// in the air.
//
// The ring is a form and the same form smaller inside it. Its outline is the smooth greatest of a few half planes
// (`form`), which has no crease anywhere, and is rounder the further it is out of focus, as a blurred corner is. How much
// of a point lies behind the outline is the area under a bell curve as wide as the blur there. So nothing is sampled, and
// there is no grain but the frost's own.
import { COMMON_GLSL } from "./common.js?316b76f7";
export const VEIL_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 outColor;

uniform vec2 uResCss;
uniform float uDpr;
uniform float uTime;
uniform float uNight;
uniform vec3 uColors[5]; // deep, crown, right, mist, gleam
uniform vec3 uGround;
uniform vec2 uPointer;   // from the top left, 0..1
uniform float uHover;
uniform int uFrom;
uniform int uTo;
uniform float uMorph;
uniform vec2 uMotion;    // y: a click
uniform float uCompact;
uniform float uCornerRadius;

${COMMON_GLSL}

// The smooth greatest of n half planes, each r from the middle: a polygon with corners about 1/k round.
float planes(vec2 p, int n, float r, float k, float turn) {
  float top = -1e3, d[5];
  for (int i = 0; i < n; i++) {
    float a = turn + TAU * float(i) / float(n);
    d[i] = p.x * cos(a) + p.y * sin(a) - r;
    top = max(top, d[i]);
  }
  float sum = 0.0;
  for (int i = 0; i < n; i++) sum += exp(k * (d[i] - top));
  return top + log(sum) / k;
}

// Squircle, circle, reuleaux and pentagon of size R, seen with a blur of s.
float form(int id, vec2 p, float R, float s) {
  if (id == 0) return planes(p, 4, R * 0.95, 1.0 / (R * 0.17 + 0.55 * s), 0.0);
  if (id == 1) return length(p) - R * 1.03;
  if (id == 2) return mix(planes(p + vec2(0.0, 0.05 * R), 3, R * 0.80, 1.0 / (R * 0.26 + 0.55 * s), -0.5 * PI), length(p) - R * 1.03, 0.36);
  return planes(p, 5, R * 0.96, 1.0 / (R * 0.12 + 0.55 * s), 0.5 * PI + 0.18);
}

float ring(vec2 p, float R, float s) {
  float m = clamp(uMorph, -0.15, 1.15), turn = sin(clamp(uMorph, 0.0, 1.0) * PI) * 0.34 + sin(uTime * 0.31) * 0.055;
  vec2 q = rot2(turn) * p;
  if (uFrom == uTo || m <= 0.001) return form(uFrom, q, R, s);
  if (m >= 0.999) return form(uTo, q, R, s);
  return mix(form(uFrom, q, R, s), form(uTo, q, R, s), m);
}

// How much of a bell curve s wide, d outside an edge, lies within it.
float within(float d, float s) { return 0.5 - 0.5 * erfApprox(d / (1.41421356 * s)); }

float bell(float d, float s) { return exp(-d * d / (s * s)); }

void main() {
  float side = min(uResCss.x, uResCss.y), px = 1.0 / (side * uDpr);
  vec2 span = uResCss / side, p = (vUv - 0.5) * span, hand = vec2(uPointer.x - 0.5, 0.5 - uPointer.y) * span;
  float R = mix(0.300, 0.318, uCompact) * (1.0 + 0.012 * sin(uTime * 0.47) + 0.020 * uMotion.y);
  p -= hand * 0.048 * uHover * (1.0 - 0.35 * uCompact);
  p += mix(vec2(-0.012, 0.004), vec2(-0.045, -0.02), uCompact);

  // Where it is in focus: a side that wanders slowly round, or turns towards the hand.
  float a = 0.62 + 0.24 * sin(uTime * 0.19);
  vec2 keen = vec2(cos(a), sin(a));
  keen = normalize(mix(keen, normalize(hand + keen * 0.42), 0.55 * uHover));
  float across = clamp(dot(p, keen) / (1.12 * R), -1.25, 1.0);
  float far = pow(max(0.5 - 0.5 * across, 1e-5), 1.35);           // 0 in focus, 1 and more at the other side
  float unit = R / 0.285, sOut = (0.0022 + 0.146 * far) * unit, sIn = (0.0020 + 0.044 * far) * unit;

  float dOut = ring(p, R, sOut), dIn = ring(p, R * 0.68, sIn);
  float frost = (ign(gl_FragCoord.xy) + ign(gl_FragCoord.yx + vec2(23.0, 5.0)) - 1.0) * 0.0016 * unit;
  float outer = within(dOut + frost, sOut), wide = within(dOut, sOut * 1.9 + 0.010), inner = within(dIn + frost * 0.5, sIn);
  float body = max(outer - inner, 0.0), air = max(wide - inner, 0.0);
  float glass = clamp(body * (1.0 + 0.55 * far) + air * 0.40 * far, 0.0, 1.0);

  // It ends inside its tile.
  float r = length((vUv - 0.5) * 2.0), fade = smoothstep(1.02, 0.66, r);
  glass *= fade;
  inner *= fade;
  air *= pow(smoothstep(1.0, 0.28, r), 1.5);

  vec3 deep = srgbToLinear(uColors[0]), crown = srgbToLinear(uColors[1]), right = srgbToLinear(uColors[2]);
  vec3 mist = srgbToLinear(uColors[3]), gleam = srgbToLinear(uColors[4]), ground = srgbToLinear(uGround);
  vec2 u = clamp(p / (1.05 * R), -1.0, 1.0);

  // The colour of the ring: deep on the left, rose at the crown, cool on the right. Light gathers along its middle, and
  // the glass is deepest close to its edges.
  float left = smoothstep(-0.32, 0.82, -u.x * 0.92 + u.y * 0.14), up = pow(clamp(dot(u, vec2(0.10, 0.995)), 0.0, 1.0) + 1e-4, 1.45);
  float low = pow(clamp(dot(u, vec2(0.32, -0.947)), 0.0, 1.0) + 1e-4, 1.5);
  vec3 hue = mixOklabLin(right, deep, left * 0.95);
  hue = mixOklabLin(hue, crown, up * 0.86);
  hue = mixOklabLin(hue, deep, low * 0.28);
  float mid = bell((dOut + dIn) * 0.5, 0.090 * R / 0.3), close = 1.0 - smoothstep(0.0, 0.9, far);
  hue = mixOklabLin(hue, mix(crown, gleam, 0.45), mid * 0.26 * close * (0.35 + 0.65 * up));
  hue = mixOklabLin(hue, deep, (bell(dOut, 0.030 * unit) * 0.34 + bell(dIn, 0.022 * unit) * 0.20) * close);

  // Within it a shallow dish, pale above and holding the ring's colour below, with the light that the far wall sends
  // back lying in it.
  vec2 pool = p - vec2(0.18, -0.24) * R, pearl = p - vec2(-0.18, 0.28) * R;
  float hold = clamp(exp(-dot(pool, pool) / (0.38 * R * R)) * 0.62 + smoothstep(-0.85, 0.95, dot(u, vec2(0.38, -0.92))) * 0.28, 0.0, 0.78);
  float lift = exp(-dot(pearl, pearl) / (0.42 * R * R));
  vec3 dish = mixOklabLin(mist, mixOklabLin(deep, right, 0.38), hold * mix(0.66, 0.52, uNight));
  dish = mixOklabLin(dish, mixOklabLin(mix(vec3(0.99, 0.985, 1.0), crown, 0.32), crown, uNight * 0.45), lift * mix(0.54, 0.30, uNight));
  float sent = bell(dIn + 0.060 * unit, 0.030 * unit) * smoothstep(0.1, 0.9, dot(u, -keen) + 0.35);
  dish = mixOklabLin(dish, mix(crown, gleam, 0.7), sent * 0.30);

  // The polished lip, where it is in focus: one bright line inside, a faint one outside, each with its colours a little
  // apart, as glass parts them.
  vec2 e = vec2(0.002, 0.0);
  float near = smoothstep(0.50, 0.08, far);
  vec3 lip = vec3(0.0), rim = vec3(0.0);
  if (near > 0.0 && (abs(dIn) < 0.05 || abs(dOut) < 0.05)) {
    float Q = R * 0.68;
    vec2 nIn = normalize(vec2(ring(p + e.xy, Q, sIn) - ring(p - e.xy, Q, sIn), ring(p + e.yx, Q, sIn) - ring(p - e.yx, Q, sIn)) + 1e-6);
    vec2 to = normalize(mix(vec2(0.80, -0.38), normalize(vec2(hand.x + 0.55, hand.y - 0.44)), 0.44 * uHover));
    float w = max(px * 1.25, 0.0014), apart = max(px * 0.8, 0.0009), arc = smoothstep(0.10, 0.86, dot(nIn, to)) * near;
    vec3 d3 = vec3(dIn - apart, dIn, dIn + apart);
    lip = (exp(-d3 * d3 / (w * w)) + 0.24 * bell(dIn, w * 5.5)) * arc;
    lip += 0.30 * bell(dIn, w * 2.6) * smoothstep(0.45, 0.96, dot(nIn, vec2(0.14, 0.99))) * near;
    d3 = vec3(dOut - apart, dOut, dOut + apart) + w * 2.2;
    rim = exp(-d3 * d3 / (w * w * 1.6)) * smoothstep(0.25, 0.95, dot(normalize(p), keen)) * near;
  }

  // By day it takes from white paper; by night it is a lamp.
  vec3 day = mixOklabLin(ground, dish, inner * 0.88);
  day = mixOklabLin(day, hue, glass * 0.98);
  day = mix(day, gleam, clamp(lip + rim * 0.55, 0.0, 1.0));

  vec3 night = ground;
  float spill = exp(-max(dOut, 0.0) / (0.20 * unit)) * (0.15 + 0.17 * far) * pow(smoothstep(1.0, 0.28, r), 1.5);
  night += mixOklabLin(deep, crown, up * 0.68) * spill * 0.56;
  night = mix(night, dish * (1.06 + 0.22 * lift), inner * 0.90);
  night = mix(night, hue * (1.04 + 0.40 * (1.0 - min(far, 1.0))), glass * 0.94);
  night += hue * air * 0.28 * min(far, 1.0) + gleam * (lip * 1.25 + rim * 0.60);
  night = night / (1.0 + night * 0.16);

  vec3 col = applyCornerMask(linearToSrgb(mix(day, night, uNight)), uGround, vUv, uResCss, uCornerRadius, uDpr);
  outColor = vec4(ditherTri(col, gl_FragCoord.xy), 1.0);
}
`;
