// Plate II, Plume: three posters of warm colour rising through still air. On the first it fills the sheet from the left
// and leaves the upper right open, on the second it stands low under clean paper, on the third it gives light in the dark.
//
// All three are thin sheets of silk seen through. Where such a sheet turns back on itself one looks through more and more
// of it, up to a line, and past that line there is none: so a fold is sharp on one side and dissolves on the other. That
// is the whole drawing (`fold`), out of focus by an amount that wanders along each edge, so one edge comes out of vapour,
// turns crisp and goes back into it. Pigment is laid by how much silk there is before a point; its hue is the mean of the
// sheets' own hues in OKLab, never one dye over another, so nothing turns grey.
import { COMMON_GLSL } from "./common.js?316b76f7";
export const PLUME_FRAGMENT = /* glsl */ `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 outColor;

uniform vec2 uResCss;
uniform float uDpr;
uniform float uTime;
uniform float uNight;
uniform vec3 uColors[5]; // the wash, the cool one beside it, the warm one at the foot, and the two that give light
uniform vec3 uGround;
uniform vec3 uMatte;
uniform vec2 uPointer; // from the top left, 0..1
uniform float uHover;
uniform vec2 uMotion;  // y: a click, as a warm breath from below
uniform float uCompact;
uniform float uCornerRadius;
uniform vec4 uSheets[3]; // x, y, w, h from the top left, 0..1

${COMMON_GLSL}

// How much of a folded sheet lies before a point d past its fold, s out of focus, gone after about 1/k: the real part of
// 1/sqrt(d + is), which is the light of a fold spread by its focus.
float fold(float d, float s, float k) {
  float r = sqrt(d * d + s * s);
  return 0.30 * sqrt((r + d) / (2.0 * r * r)) * exp(-0.5 * k * (d + r));
}

// How far out of focus it is here, from a wandering value in -1..1.
float focus(float n, float near, float far) {
  float h = clamp(0.5 + 0.62 * n, 0.0, 1.0);
  return mix(near, far, h * h * (3.0 - 2.0 * h));
}

struct Air { vec2 p; float n1; float n2; float n3; float n4; float n5; };

// The air of one sheet: where a point of it has been carried from, and five slow waves, each bent by the last, that rise.
Air airAt(vec2 su, float phase, vec2 hand) {
  float t = uTime;
  vec2 to = su - hand;
  float near = exp(-dot(to, to) * 7.0) * uHover;
  vec2 p = su + vec2(-to.y * 0.30 + to.x * 0.12, -0.10) * near;
  float breath = exp(-pow((su.y - fract(t * 0.52) * 0.85) * 3.0, 2.0)) * clamp(uMotion.y, 0.0, 1.5);
  p.y -= breath * 0.12;
  Air a;
  a.p = p;
  a.n1 = snoise2(vec2(p.x * 0.95 + phase * 3.1, p.y * 0.56 - t * 0.060));
  a.n2 = snoise2(vec2(p.x * 1.30 - a.n1 * 0.46 + phase * 2.3 + 3.1, p.y * 0.70 - t * 0.082 + 1.7));
  a.n3 = snoise2(vec2(p.x * 1.90 + a.n2 * 0.52 - a.n1 * 0.28 - 1.9 + phase, p.y * 0.92 - t * 0.105 + 4.3));
  a.n4 = snoise2(vec2(p.x * 0.80 + a.n1 * 0.40 + phase * 1.7, p.y * 0.74 - t * 0.050 - 2.6));
  a.n5 = snoise2(vec2(p.x * 1.10 - a.n3 * 0.20 + 7.7 + phase, p.y * 1.50 - t * 0.120 + 0.6));
  return a;
}

// The mean hue of three sheets of silk by how much there is of each. The mean of a warm colour and a cool one lies near
// grey, so it is given back most of the strength that the three have by themselves.
vec3 hueOf(vec3 a, vec3 b, vec3 c, vec3 much) {
  vec3 w = much / max(much.x + much.y + much.z, 1e-4);
  vec3 la = linearToOklab(a), lb = linearToOklab(b), lc = linearToOklab(c), m = la * w.x + lb * w.y + lc * w.z;
  float has = length(m.yz), had = dot(w, vec3(length(la.yz), length(lb.yz), length(lc.yz)));
  m.yz *= mix(1.0, had / max(has, 0.02), 0.7 * smoothstep(0.0, 0.03, has));
  return oklabToLinear(m);
}

// Laid on paper: thin it is a tint, thick it is the colour itself, and where folds pile up it goes a little deeper.
vec3 lay(vec3 paper, vec3 hue, float all) {
  float body = 1.0 - exp(-2.3 * all);
  vec3 deep = pow(max(hue, vec3(1e-4)), vec3(1.0 + 0.55 * smoothstep(0.8, 2.6, all)));
  return mixOklabLin(paper, deep, body);
}

// The full field: colour from the left across to an open upper right.
vec3 washSheet(vec2 su, Air a, vec3 cA, vec3 cB, vec3 cC) {
  float t = uTime, x = a.p.x, y = a.p.y;
  float dA = x - 0.10 - 0.06 * sin(t * 0.13) + a.n1 * 0.26 + a.n2 * 0.10 - y * 0.16;
  float dB = -(x - 0.66 + 0.07 * cos(t * 0.11)) + a.n2 * 0.26 - a.n3 * 0.10 - y * 0.12;
  float dC = x - 0.40 + 0.09 * sin(t * 0.15 + 1.0) + a.n3 * 0.20 + a.n4 * 0.16 - y * 0.24;
  float sA = focus(a.n5, 0.006, 0.16), sB = focus(-a.n5 + 0.3 * a.n1, 0.005, 0.13), sC = focus(a.n4, 0.005, 0.12);

  float open = smoothstep(-0.10, 0.46, dot(su - vec2(0.84, 0.80), vec2(-0.82, -0.52)) + a.n4 * 0.12);
  float body = smoothstep(0.86, 0.0, su.x + 0.10 * a.n1) * (0.40 + 0.22 * a.n4);
  float A = fold(dA, sA, 2.6) + 0.55 * fold(dA - 0.15 - 0.10 * a.n3, sA * 1.3, 4.6);
  float B = fold(dB, sB, 3.0) + 0.50 * fold(dB - 0.12 - 0.09 * a.n1, sB * 1.4, 5.0);
  float C = fold(dC, sC, 3.4) + 0.40 * fold(dC - 0.10 - 0.07 * a.n2, sC * 1.4, 6.0);

  float high = smoothstep(0.28, 0.98, su.y + 0.16 * a.n2);
  vec3 much = open * vec3(
    1.15 * body * (1.0 - 0.72 * high) + 0.74 * A * (1.0 - 0.40 * high),
    body * 0.62 * high + B * (0.20 + 0.52 * high),
    0.52 * C * smoothstep(0.80, 0.05, su.y));

  float all = much.x + much.y + much.z;
  vec3 hue = hueOf(cA, cB, cC, much), day = lay(srgbToLinear(vec3(0.996, 0.996, 0.992)), hue, all);

  // By night the silk gives light, and stays low behind the words.
  float calm = 1.0 - 0.84 * smoothstep(0.60, 0.88, su.y) * smoothstep(0.96, 0.52, su.x);
  vec3 night = filmicEmission(srgbToLinear(vec3(0.048, 0.058, 0.108)) + hue * pow(all, 1.45) * 0.92 * calm);
  return mix(linearToSrgb(day), night, uNight);
}

// The low one: warm colour that stands on the foot of the sheet and never comes higher than a third of it.
vec3 bloomSheet(vec2 su, Air a, vec3 cA, vec3 cB, vec3 cC) {
  float t = uTime, x = a.p.x, y = max(a.p.y, 0.0), up = clamp(uMotion.y, 0.0, 1.5);
  float dA = x - 0.16 + 0.05 * sin(t * 0.14) + a.n2 * 0.17 - y * 0.30;
  float dB = -(x - 0.60 + 0.06 * cos(t * 0.12)) + a.n3 * 0.15 + y * 0.22;
  float dC = x - 0.58 + 0.05 * sin(t * 0.10 + 2.0) + a.n1 * 0.20 - y * 0.34;
  float sA = focus(a.n5, 0.007, 0.12), sB = focus(a.n1, 0.007, 0.10), sC = focus(a.n4, 0.008, 0.12);
  float A = fold(dA, sA, 3.0), B = fold(dB, sB, 4.0), C = fold(dC, sC, 2.6);

  // Each stands as high as its silk is thick there.
  vec3 high = 0.105 + vec3(0.120, 0.110, 0.095) * (1.0 - exp(-1.3 * vec3(A, B, C))) + 0.018 * a.n4 + 0.03 * up;
  vec3 rise = exp(-pow(vec3(y) / high, vec3(2.1)));
  float side = smoothstep(0.10, 0.86, x + 0.12 * a.n1);
  vec3 much = rise * vec3((0.30 + 0.62 * A) * (1.0 - 0.86 * side), 0.44 * B * (1.0 - 0.4 * side), (0.24 + 0.60 * C) * side) * 1.25;

  float all = much.x + much.y + much.z;
  vec3 hue = hueOf(cA, cB, cC, much), day = lay(srgbToLinear(vec3(0.996, 0.996, 0.992)), hue, all);
  vec3 night = filmicEmission(srgbToLinear(vec3(0.052, 0.064, 0.118)) * mix(0.8, 1.0, su.y) + hue * pow(all, 1.5) * 1.15);
  return mix(linearToSrgb(day), night, uNight);
}

// The dark one: three curtains of light that stand on the foot of the sheet, and where they cross they are white.
vec3 lightSheet(vec2 su, Air a, vec3 cA, vec3 cB, vec3 cC) {
  float t = uTime, x = a.p.x, y = max(a.p.y, 0.0), up = clamp(uMotion.y, 0.0, 1.5), sway = sin(t * 0.13) * 0.10;
  float dA = -(x - 0.30 - 0.4 * sway) + a.n1 * 0.10 + y * 0.10;
  float dB = x - 0.30 + 0.5 * sway + a.n2 * 0.13 - y * 0.42;
  float dC = x - 0.62 - 0.5 * sway + a.n3 * 0.12 - y * 0.22;
  float sA = focus(a.n5, 0.012, 0.13), sB = focus(-a.n4, 0.006, 0.10), sC = focus(a.n1, 0.008, 0.11);
  vec3 silk = vec3(fold(dA, sA, 2.4), fold(dB, sB, 2.3), fold(dC, sC, 2.2));

  // Fine rays run up the silk, drawn out with height.
  float ray = snoise2(vec2((x + a.n2 * 0.10 - y * 0.2) * 7.0, y * 0.8 - t * 0.16)), ray2 = snoise2(vec2((x - a.n3 * 0.08) * 17.0 + 4.0, y * 1.1 - t * 0.22));
  vec3 high = vec3(0.160, 0.200, 0.180) * (0.62 + 0.55 * (1.0 - exp(-1.1 * silk))) * (1.0 + 0.10 * ray + 0.05 * ray2) + 0.03 * up;
  vec3 rise = exp(-pow(vec3(y) / high, vec3(1.55))) * smoothstep(0.52, 0.22, y);
  vec3 much = rise * (0.02 + silk) * (1.0 + 0.16 * ray + 0.08 * ray2);

  vec3 light = srgbToLinear(vec3(0.072, 0.072, 0.084)) + 1.02 * (cA * much.x * 0.95 + cB * much.y * 1.25 + cC * much.z * 1.20);
  float core = exp(-pow((x - 0.48 + sway * 0.4) * 3.0, 2.0)) * exp(-pow(y / 0.088, 1.8));
  light += (cB * 0.9 + cA * 0.55 + cC * 0.55) * core * (1.1 + 0.5 * silk.y);
  return filmicEmission(light);
}

float sheetEdge(vec2 p, vec4 r, float round_) {
  vec2 h = r.zw * 0.5, q = abs(p - r.xy - h) - (h - vec2(round_));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - round_;
}

// The tooth of the paper: a grain too fine to see as such, that keeps wide soft tones from looking like plastic.
vec3 tooth(vec3 c, vec2 at) {
  float g = ign(at) + ign(at.yx + vec2(41.0, 13.0)) - 1.0;
  return c + g * 0.011 * (1.0 - 0.5 * uNight);
}

void main() {
  vec2 top = vec2(vUv.x, 1.0 - vUv.y);
  vec3 c0 = srgbToLinear(uColors[0]), c1 = srgbToLinear(uColors[1]), c2 = srgbToLinear(uColors[2]);
  vec3 c3 = srgbToLinear(uColors[3]), c4 = srgbToLinear(uColors[4]);
  vec3 col;

  // On the front page it is one sheet: the wash by day, the light by night.
  if (uCompact > 0.5) {
    vec2 hand = vec2(uPointer.x, 1.0 - uPointer.y);
    vec3 day = uNight < 0.999 ? washSheet(vUv, airAt(vUv, 0.0, hand), c0, c1, c2) : vec3(0.0);
    vec2 low = vec2(vUv.x, vUv.y * 0.52);
    vec3 dark = uNight > 0.001 ? lightSheet(low, airAt(low, 0.9, hand), c0, c3, c4) : vec3(0.0);
    col = tooth(mix(day, dark, uNight), gl_FragCoord.xy);
    outColor = vec4(ditherTri(applyCornerMask(col, uGround, vUv, uResCss, uCornerRadius, uDpr), gl_FragCoord.xy), 1.0);
    return;
  }

  vec2 p = top * uResCss;
  float aa = 0.5 / max(uDpr, 1.0);
  col = uMatte;
  // Paper on a wall: a tight shade where it touches and a wide soft one below.
  for (int i = 0; i < 3; i++) {
    vec4 r = uSheets[i] * vec4(uResCss, uResCss);
    float wide = max(sheetEdge(p - vec2(0.0, 9.0), r, 6.0), 0.0), tight = max(sheetEdge(p - vec2(0.0, 1.0), r, 2.0), 0.0);
    float shade = 0.034 * exp(-wide * wide / 260.0) + 0.070 * exp(-tight * 0.5);
    col *= 1.0 - shade * mix(1.0, 3.6, uNight);
  }
  for (int i = 0; i < 3; i++) {
    vec4 n = uSheets[i];
    float d = sheetEdge(p, n * vec4(uResCss, uResCss), 2.0);
    if (d > aa) continue;
    vec2 su = clamp((top - n.xy) / n.zw, 0.0, 1.0), hand = (uPointer - n.xy) / n.zw;
    su.y = 1.0 - su.y;
    hand.y = 1.0 - hand.y;
    Air a = airAt(su, float(i) * 0.45, hand);
    vec3 s = i == 0 ? washSheet(su, a, c0, c1, c2) : i == 1 ? bloomSheet(su, a, c0, c1, c2) : lightSheet(su, a, c0, c3, c4);
    s = tooth(s, gl_FragCoord.xy);
    s += vec3(0.05) * smoothstep(-1.4, 0.0, d) * uNight;
    col = mix(col, s, 1.0 - smoothstep(-aa, aa, d));
  }
  outColor = vec4(ditherTri(applyCornerMask(col, uGround, vUv, uResCss, uCornerRadius, uDpr), gl_FragCoord.xy), 1.0);
}
`;
