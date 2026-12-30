// Plate IV, Lantern: six vessels of milky glass in a dark room, each with a light of its own colour behind it and one
// drawn thing inside: a tangent and its handles, a searchlight, a page of bits, a star between two lobes, a bent lattice,
// and seven reeds.
//
// It is made as a photograph is. LANTERN_SCENE draws the vessels in the light they really give, brighter than a screen
// can show. LANTERN_SPREAD lets that light run into the air twice, near and far. LANTERN_LENS then takes the picture:
// what stands away from the middle is out of focus as a disc, what moves is caught by an open shutter, and a little of
// the spread light lies over everything, as with a mist filter before the lens. The softness is all in those two steps,
// so the drawing itself stays fine.
import { COMMON_GLSL } from "./common.js?316b76f7";
export const LANTERN_SCENE = /* glsl */ `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 outColor;

uniform vec2 uResCss;
uniform float uDpr;
uniform float uTime;
uniform float uNight;
uniform vec3 uColors[5];  // the third is the tone that a palette lays over all six
uniform vec3 uBg;
uniform vec2 uPointer;    // from the top left, 0..1
uniform float uHover;
uniform vec4 uRects[6];   // middle and half size, from the top left, 0..1
uniform float uDists[6];  // how many vessels away from the middle

${COMMON_GLSL}

vec3 rgb(float r, float g, float b) { return srgbToLinear(vec3(r, g, b)); }

// The distance to the outline |x/a|^4.6 + |y|^4.6 = 1, in half heights.
float outline(vec2 q, float a) {
  const float n = 4.6;
  float x = max(abs(q.x) / a, 1e-5), y = max(abs(q.y), 1e-5), s = pow(x, n) + pow(y, n), f = pow(s, 1.0 / n);
  return (f - 1.0) / max(length(vec2(f / s * pow(x, n - 1.0) / a, f / s * pow(y, n - 1.0))), 0.25);
}

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(p - a - v * clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0));
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// A glowing wire of width w, d away: a bright core and the light round it.
float wire(float d, float w) { return exp(-d * d / (w * w)) + 0.10 * exp(-d / (w * 5.0)); }

// A palette's tone over the vessels' own colours.
vec3 toned(vec3 lin) {
  vec3 g = linearToOklab(srgbToLinear(uColors[2]));
  float much = clamp((1.0 - g.x) * 4.2, 0.0, 1.0);
  if (much < 0.002) return lin;
  vec3 lab = linearToOklab(lin);
  lab.yz = lab.yz * mix(1.0, 0.80 + 0.16 * clamp(-g.z * 12.0, 0.0, 1.0), much) + g.yz * (0.48 * much);
  return oklabToLinear(lab);
}

// One vessel. q is measured in half heights from its middle, d is the distance to its outline, hand the pointer inside
// it, and px one CSS pixel.
vec3 vessel(int id, vec2 at, float aspect, float d, vec2 hand, float px) {
  float t = uTime, in_ = max(-d, 0.0);
  // The wall is thick and round, so what stands inside is drawn out towards it.
  vec2 q = at * (1.0 - (id == 0 ? 0.0 : 0.09) * exp(-in_ * 7.0));
  vec2 u = vec2(at.x / aspect, at.y);
  float fog = snoise2(q * 0.85 + vec2(float(id) * 5.3 - t * 0.05, t * 0.07)), fog2 = snoise2(q * 1.7 + fog * 0.4 + vec2(t * 0.06, float(id) * 3.1));

  // The milk in the wall: thickest at the outline, and more of it in the corners.
  float corner = pow(clamp(abs(u.x * u.y), 0.0, 1.0), 1.2);
  float milk = clamp((exp(-in_ * in_ * 150.0) * 0.55 + exp(-in_ * 10.5) * 0.62) * (0.80 + 0.55 * corner), 0.0, 1.0);
  float hair = max(px * 0.85, 0.0042);
  vec3 col, wall;

  if (id == 0) {
    // Tangent: rose and tangerine over pearl, a curve and the line that touches it.
    vec3 pearl = rgb(0.84, 0.89, 1.00), rose = rgb(0.95, 0.20, 0.46), tang = rgb(1.00, 0.40, 0.14), pink = rgb(0.94, 0.56, 0.84);
    vec2 top = vec2(hand.x * 0.22 + 0.012 * sin(t * 0.5), 0.36 + hand.y * 0.08 + 0.010 * sin(t * 0.37));
    vec2 b = (q - vec2(0.0, 0.06)) * vec2(0.72, 0.95);
    float warm = exp(-dot(q - top, q - top) * (2.15 - 0.35 * fog));
    col = mixOklabLin(pink, rose, clamp(exp(-dot(b, b) * 1.18) * (0.96 + 0.10 * fog2), 0.0, 1.0));
    col = mixOklabLin(col, tang, clamp(warm, 0.0, 1.0));
    col = mixOklabLin(col, pearl, clamp(smoothstep(0.20, -0.96, q.y + 0.07 * fog) * 0.62, 0.0, 0.96));
    wall = pearl;
    float bend = 0.52, x = q.x - top.x, arch = top.y - bend * x * x, below = smoothstep(0.03, -0.05, q.y - arch);
    float r = length(q - top);
    col += mix(tang, vec3(1.0, 0.84, 0.90), 0.55) * (exp(-abs(q.y - arch) * 5.2) * smoothstep(1.36, 0.18, abs(x)) * 0.30
      + below * exp(-r * 1.65) * (0.45 + 0.55 * pow(max((top.y - q.y) / max(r, 0.01), 0.0), 1.4)) * 0.26);
    float hold = 0.88, curve = abs(q.y - arch) / sqrt(1.0 + 4.0 * bend * bend * x * x);
    float line = wire(curve, hair) * smoothstep(1.26, 0.80, abs(q.x));
    line += wire(segment(q, top - vec2(hold, 0.0), top + vec2(hold, 0.0)), hair * 0.9) * 0.62 * smoothstep(0.040, 0.052, r) * smoothstep(0.040, 0.050, abs(abs(x) - hold) + abs(q.y - top.y));
    line += wire(abs(r - 0.048), hair) * 1.15;
    line += wire(abs(abs(abs(x) - hold) + abs(q.y - top.y) - 0.046) * 0.7071, hair * 0.95) * 0.80;
    col += vec3(1.0, 0.95, 0.94) * line * 1.35;

  } else if (id == 1) {
    // Aperture: a searchlight turning in deep blue.
    vec3 deep = rgb(0.016, 0.039, 0.141), royal = rgb(0.08, 0.30, 0.94), sapph = rgb(0.12, 0.78, 1.00);
    vec2 from = mix(vec2(0.22 + 0.20 * cos(t * 0.31), 0.24 + 0.13 * sin(t * 0.43)), hand * 0.55, 0.62 * uHover);
    vec2 to = normalize(vec2(-0.62 + 0.24 * sin(t * 0.23), -0.95) - from), v = q - from;
    float r = length(v), turn = dot(v, to) / max(r, 1e-4), off = v.x * to.y - v.y * to.x, dust = snoise2(vec2(off / max(r, 0.05) * 5.0, r * 1.6 - t * 0.25));
    vec2 c = (q - vec2(-0.04, 0.02)) * vec2(1.12, 1.04);
    col = mixOklabLin(royal, deep, clamp(exp(-dot(c, c) * (1.9 + 0.3 * fog)) * 0.93, 0.0, 0.97));
    float beam = pow(max(turn, 0.0), 6.0) * exp(-r * 0.95) * (1.0 + 0.20 * dust) * smoothstep(0.0, 0.10, r), core = pow(max(turn, 0.0), 26.0) * exp(-r * 1.35);
    col = mixOklabLin(col, sapph, clamp(beam * 0.86 + exp(-r * 2.7) * 0.55, 0.0, 0.94));
    col += mix(sapph, vec3(0.92, 0.98, 1.0), 0.70) * (exp(-r * r * 210.0) * 3.0 + exp(-r * 7.5) * 0.95 + core * 0.55 + exp(-abs(v.y) * 34.0) * exp(-abs(v.x) * 4.5) * 0.35);
    wall = rgb(0.72, 0.82, 1.00);

  } else if (id == 2) {
    // Cipher: rows of bits in green phosphor, sharp in the middle and out of focus towards the wall.
    vec3 deep = rgb(0.010, 0.18, 0.032), green = rgb(0.07, 0.76, 0.07), glow = rgb(0.44, 0.98, 0.34);
    vec2 c = (q - vec2(-0.44 + 0.10 * sin(t * 0.21) + hand.x * 0.35, -0.10 + hand.y * 0.2)) * vec2(0.68, 0.95);
    float lit = exp(-dot(c, c) * (1.35 + 0.25 * fog));
    col = mixOklabLin(deep, green, clamp(lit * 0.90 + 0.18, 0.0, 1.0));
    col = mixOklabLin(col, glow, clamp(lit * lit * 0.34, 0.0, 0.65));
    const vec2 cell = vec2(0.098, 0.182);
    float row = floor(q.y / cell.y + 4.0);
    if (row >= 0.0 && row < 8.0) {
      float x = q.x / cell.x + (mod(row, 2.0) < 0.5 ? 1.0 : -0.75) * (t * 0.42 + row * 1.7) + hand.x * 1.2, i = floor(x), one = hash(vec2(i, row * 13.7));
      vec2 p = (vec2(fract(x), fract(q.y / cell.y + 4.0)) - 0.5) * cell;
      float soft = px * 0.55 + 0.020 * smoothstep(0.34, 0.95, abs(u.x)) + 0.012 * smoothstep(0.45, 0.80, abs(u.y));
      vec2 h = abs(p) - vec2(0.0035, 0.029);
      float bit = one > 0.54 ? min(segment(p, vec2(0.004, -0.050), vec2(0.004, 0.050)), segment(p, vec2(0.004, 0.050), vec2(-0.016, 0.034))) : abs(length(max(h, 0.0)) - 0.021);
      float ink = one > 0.14 ? 1.0 - smoothstep(-soft, soft, bit - 0.0068) : 0.0;
      float pulse = 0.55 + 0.45 * sin(i * 0.35 - t * 1.1 + row * 1.9);
      float calm = 1.0 - 0.45 * exp(-dot(q * vec2(1.4, 2.8), q * vec2(1.4, 2.8)) * 2.2);
      col += mix(glow, vec3(0.92, 1.0, 0.90), 0.5) * ink * (0.35 + 0.95 * pulse) * calm * smoothstep(1.0, 0.62, abs(u.x)) * smoothstep(0.84, 0.56, abs(u.y));
    }
    wall = rgb(0.80, 0.99, 0.76);

  } else if (id == 3) {
    // Foci: ivory, with amber gathered above and below a star.
    vec3 ivory = rgb(0.94, 0.90, 0.80), amber = rgb(0.99, 0.62, 0.12), gold = rgb(1.00, 0.82, 0.34);
    vec2 p = q - hand * 0.16, a = (p - vec2(0.0, 0.40)) * vec2(1.05, 1.35), b = (p + vec2(0.0, 0.40)) * vec2(1.05, 1.35);
    float waist = exp(-abs(abs(p.y) - 0.14 - 0.38 * p.x * p.x) * 5.2), lobes = (exp(-dot(a, a) * 2.2) + exp(-dot(b, b) * 2.2)) * (0.94 + 0.12 * fog2) + waist * 0.30;
    col = mixOklabLin(ivory, amber, clamp(lobes, 0.0, 1.0) * 0.90);
    col = mixOklabLin(col, gold, clamp(waist * 0.48, 0.0, 0.72));
    float r = length(p), beat = 0.92 + 0.08 * sin(t * 1.1);
    col += vec3(1.0, 0.97, 0.90) * beat * (exp(-r * r * 16.0) * 1.15 + exp(-r * r * 160.0) * 1.6
      + exp(-abs(p.y) * 22.0) * exp(-abs(p.x) * 2.2) * 0.85 + exp(-abs(p.x) * 20.0) * exp(-abs(p.y) * 3.6) * 0.45);
    wall = rgb(0.99, 0.97, 0.92);

  } else if (id == 4) {
    // Warp: orchid over plum, and a lattice bent as by a weight.
    vec3 plum = rgb(0.024, 0.016, 0.078), violet = rgb(0.54, 0.16, 0.94), orchid = rgb(0.96, 0.32, 1.00);
    vec2 c = (q - vec2(-0.04, -0.18)) * vec2(0.80, 1.12);
    col = mixOklabLin(violet, orchid, clamp(smoothstep(-0.24, 0.86, q.y + 0.18 * sin(q.x * 1.1 + t * 0.35) + 0.08 * fog) * 0.90, 0.0, 1.0));
    col = mixOklabLin(col, plum, clamp(exp(-dot(c, c) * 1.48) * 0.95, 0.0, 0.96));
    vec2 w = q - hand * 0.22 - vec2(0.05 * sin(t * 0.31), 0.03 * cos(t * 0.27));
    float r2 = dot(w, w), grow = 1.0 + 0.30 * r2;
    vec2 g = w * grow * 5.6 + vec2(t * 0.14, 0.0), e = abs(fract(g + 0.5) - 0.5) / (5.6 * (1.0 + 0.62 * r2));
    float net = max(wire(e.x, hair * 0.9), wire(e.y, hair * 0.9)), knot = exp(-dot(e, e) / (hair * hair * 9.0));
    vec2 s = (q - vec2(0.0, -0.06)) * vec2(1.02, 1.50);
    col += mix(orchid, vec3(0.98, 0.94, 1.0), 0.58) * (net * 0.62 + knot * 0.55) * exp(-dot(s, s) * 2.1);
    wall = rgb(0.86, 0.76, 1.00);

  } else {
    // Reeded: tangerine, and on its right half seven round reeds that each gather the light.
    vec3 verm = rgb(0.86, 0.25, 0.03), tang = rgb(0.99, 0.50, 0.10), gold = rgb(1.00, 0.82, 0.34);
    float on = smoothstep(-0.04, 0.03, q.x), n = (fract((q.x + 0.02) * 7.4) - 0.5) * 2.0, z = sqrt(max(1.0 - n * n, 0.02));
    vec2 s = vec2(q.x - n * 0.26 * on, q.y);
    vec2 c = (s - vec2(0.32 + hand.x * 0.25 + sin(t * 0.4) * 0.08, 0.06 + hand.y * 0.18 + 0.05 * sin(t * 0.29))) * vec2(1.25, 0.85);
    float lit = exp(-dot(c, c) * (1.8 - 0.3 * fog)), spine = exp(-pow((s.x - 0.28) * 2.4, 2.0)) * smoothstep(1.05, 0.1, abs(s.y));
    col = mixOklabLin(verm, tang, clamp(0.30 + 0.10 * fog2 + lit * 0.65, 0.0, 1.0));
    col = mixOklabLin(col, gold, clamp(spine * 0.76 + lit * 0.45, 0.0, 0.94));
    float tall = smoothstep(0.94, 0.14, abs(q.y)), gather = z * z * z * z * (0.42 + 0.58 * tall);
    vec3 reed = col * (0.66 + 0.60 * gather) * (1.0 - 0.46 * smoothstep(0.58, 1.0, abs(n)));
    reed += gold * gather * 0.42 + vec3(1.0, 0.96, 0.84) * pow(max(n * 0.62 + z * 0.78, 0.0), 40.0) * tall * 0.75;
    col = mix(col, reed, on * smoothstep(aspect * 0.97, aspect * 0.76, q.x));
    wall = rgb(1.00, 0.80, 0.60);
  }

  // Light runs round inside the wall, a shade lies just within it, and the room's one window is seen in the shoulder.
  col *= 1.0 + 0.10 * fog;
  col *= 1.0 - 0.16 * exp(-pow((in_ - 0.27) / 0.12, 2.0));
  col = mixOklabLin(col, wall, milk * 0.90);
  col += wall * exp(-pow(in_ / max(px * 1.6, 0.010), 2.0)) * 0.55;
  col += vec3(1.0) * 0.055 * smoothstep(0.035, 0.075, in_) * smoothstep(0.19, 0.11, in_) * smoothstep(0.30, 0.85, at.y) * smoothstep(0.80, 0.10, abs(u.x + 0.16));
  return toned(col);
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uResCss;
  vec3 col = srgbToLinear(uBg);
  for (int i = 0; i < 6; i++) {
    vec2 mid = uRects[i].xy * uResCss, half_ = uRects[i].zw * uResCss, off = vec2(p.x - mid.x, mid.y - p.y);
    if (abs(off.x) > half_.x * 1.3 || abs(off.y) > half_.y * 1.6) continue;
    float high = max(half_.y, 1.0), aspect = half_.x / high, px = 1.0 / high;
    vec2 q = off / high;
    float d = outline(q, aspect), aa = max(0.6 * px / uDpr, 0.002);
    // In a light room it stands on the wall with a shade, since its glow cannot be seen there.
    if (uNight < 0.99) col *= 1.0 - 0.20 * exp(-max(outline(q + vec2(0.0, 11.0 / high), aspect), 0.0) * 5.6) * (1.0 - uNight);
    if (d > aa) continue;
    vec2 hand = clamp(vec2(uPointer.x * uResCss.x - mid.x, mid.y - uPointer.y * uResCss.y) / vec2(half_.x, high), -1.0, 1.0);
    vec3 v = vessel(i, q, aspect, d, hand * smoothstep(0.65, 0.05, abs(uDists[i])) * uHover, px);
    col = mix(col, v, 1.0 - smoothstep(-aa, aa, d));
  }
  outColor = vec4(col, 1.0);
}
`;
/** One step of letting the light spread: seventeen points of a bell curve along uStep, or, with no step, four to halve
    and halve again. */
export const LANTERN_SPREAD = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uFrom;
uniform vec2 uStep;
uniform vec2 uTexel;
void main() {
  if (uStep.x + uStep.y == 0.0) {
    outColor = 0.25 * (texture(uFrom, vUv + uTexel * vec2(1.0, 1.0)) + texture(uFrom, vUv + uTexel * vec2(-1.0, 1.0))
      + texture(uFrom, vUv + uTexel * vec2(1.0, -1.0)) + texture(uFrom, vUv - uTexel));
    return;
  }
  vec4 sum = texture(uFrom, vUv) * 0.1000;
  float all = 0.1000;
  for (int i = 1; i <= 8; i++) {
    float x = float(i), w = 0.1000 * exp(-x * x / 24.0);
    sum += (texture(uFrom, vUv + uStep * x) + texture(uFrom, vUv - uStep * x)) * w;
    all += 2.0 * w;
  }
  outColor = sum / all;
}
`;
export const LANTERN_LENS = /* glsl */ `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 outColor;

uniform sampler2D uScene;
uniform sampler2D uNear;
uniform sampler2D uFar;
uniform vec2 uResCss;
uniform float uDpr;
uniform float uNight;
uniform vec3 uGround;
uniform vec2 uAxis;    // the way they go by
uniform vec4 uFocus;   // half the length that is sharp, how far the middle one is from its place, the widest disc and the way gone while the shutter is open, in CSS px
uniform float uCornerRadius;

${COMMON_GLSL}

void main() {
  vec2 px = 1.0 / uResCss;
  float along = abs(dot(vUv - 0.5, uAxis)) * dot(uResCss, uAxis);
  float away = smoothstep(0.0, 0.11 * dot(uResCss, uAxis), along - uFocus.x), going = smoothstep(0.03, 0.40, uFocus.y);
  float disc = uFocus.z * max(away, 0.30 * going), gone = uFocus.w;
  vec3 col;
  if (disc * uDpr < 0.6 && gone * uDpr < 0.8) {
    col = textureLod(uScene, vUv, 0.0).rgb;
  } else {
    // Forty points on a spiral over the disc, each at a moment of its own while the shutter opens and closes.
    float lod = max(log2(max(disc * 0.42, gone * 0.10) * uDpr), 0.0);
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 40; i++) {
      float f = (float(i) + 0.5) / 40.0, a = float(i) * 2.39996323;
      vec2 off = vec2(cos(a), sin(a)) * sqrt(f) * disc + uAxis * gone * 0.75 * (fract(float(i) * 0.61803399) + fract(float(i) * 0.75487767) - 1.0);
      sum += textureLod(uScene, clamp(vUv + off * px, 0.001, 0.999), lod).rgb;
    }
    col = sum / 40.0;
  }
  // The mist: some of what is bright is seen a little beside its place, and some far from it.
  // In the dark it is plain to see; over what is bright already it only softens.
  vec3 near = texture(uNear, vUv).rgb, far = texture(uFar, vUv).rgb;
  float lit = max(col.r, max(col.g, col.b)), dark = 1.0 / (1.0 + 9.0 * lit * lit);
  col = mix(col, near, 0.10) + (near * 0.13 + far * 0.30) * mix(0.10, 1.0, dark) * uNight;
  col = col / (1.0 + col * 0.14);
  vec3 lab = linearToOklab(col);
  lab.x = lab.x < 0.86 ? lab.x : 0.86 + 0.14 * (1.0 - exp(-(lab.x - 0.86) / 0.14));
  vec3 seen = linearToSrgb(oklabToLinear(lab));
  outColor = vec4(ditherTri(applyCornerMask(seen, uGround, vUv, uResCss, uCornerRadius, uDpr), gl_FragCoord.xy), 1.0);
}
`;
