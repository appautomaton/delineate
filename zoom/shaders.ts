// What the GPU does with a painting. A stroke is one instance: the vertex shader bends a strip along its curve and
// puts it at its depth, and the fragment shader draws the bristles, whose streaks are remade at every octave of the
// zoom, so that a stroke is as sharp a hand's breadth away as it was across a lake.

import { BRUSH, SKIN, SWAY } from "./paint/brush.ts";

// Pieces a stroke is bent from, at most.
export const BENDS = 6;

const CHANCE = `
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }`;

export const STROKE_VERTEX = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec4 aAB;      // the first two points
layout(location=1) in vec4 aC;       // the third, the width, the depth
layout(location=2) in vec4 aDay;     // colour and strength by day
layout(location=3) in vec4 aNight;   // and by night
layout(location=4) in uvec4 aBrush;  // which brush, a seed, how dry, how streaked
layout(location=5) in vec4 aMove;    // the wind at its start and end; how much of the width it starts and ends with
uniform vec4 uView;                  // what is left of the way, how far the depths have opened, night, time
uniform vec4 uEye;                   // home, and how far the eye has moved from it
uniform vec4 uFrame;                 // units to the edges of the target, and its middle, in view units
uniform vec4 uWater;                 // the water's far edge on the screen, pixels to a unit, how far the near depths have opened, what is left of the light on the opening
uniform vec4 uMirrorFrame;
uniform sampler2D uMirror; uniform float uPlain, uBends; uniform vec4 uLights;     // the sun and the moon, in view units
out vec2 vAt; out vec3 vColour; flat out vec4 vSize; flat out vec4 vHand; flat out ivec2 vBrush; flat out float vStart; out float vAlpha;
${CHANCE}
const float SWAY = ${SWAY.toFixed(1)};
void main() {
  float e = uView.x, night = uView.z, time = uView.w;
  float depth = mix(1., aC.w, aC.w < 1. ? uWater.z : uView.y), left = depth - 1. + e;
  float seed = float(aBrush.y) / 255., seed2 = fract(seed * 57.31);
  float grow = depth / left, px = uWater.y;
  vAlpha = mix(aDay.a, aNight.a, night);
  if ((aBrush.x & ${SKIN}u) > 0u) vAlpha *= uWater.w;
  gl_Position = vec4(2., 2., 2., 1.);
  if ((aBrush.x & 15u) == ${BRUSH.cell}u) {
    float far = mix(1., aC.z, aC.z < 1. ? uWater.z : uView.y), left2 = far - 1. + e, u = float(gl_VertexID >> 1) / uBends;
    if (max(left, left2) < .012) return;
    if (depth < .985) vAlpha *= smoothstep(.012, .02, max(left, left2));
    vec2 a = ((aAB.xy - uEye.xy) * depth - uEye.zw) / max(left, .012), b = ((aAB.zw - uEye.xy) * depth - uEye.zw) / max(left, .012);
    vec2 c = ((aC.xy - uEye.xy) * far - uEye.zw) / max(left2, .012), d = ((aAB.xy + aC.xy - aAB.zw - uEye.xy) * far - uEye.zw) / max(left2, .012);
    vec2 p = (gl_VertexID & 1) == 0 ? mix(a, b, u) : mix(d, c, u), mid = (a + b + c + d) * .25;
    p += normalize(p - mid + 1e-6) * (.6 / px + length(p - mid) * .045);     // each laps the next by a hair
    vec2 q = (p - uFrame.zw) / uFrame.xy; gl_Position = vec4(q.x, -q.y, 0., 1.);
    vStart = 0.; vAt = vec2(.5, 0.); vColour = mix(aDay.rgb, aNight.rgb, night); vBrush = ivec2(${BRUSH.flat}, 3); vSize = vec4(9., 9., 1., 1.); vHand = vec4(0.);
    return;
  }
  if (left < .012 || vAlpha < .003) return;

  vec2 a = aAB.xy, b = aAB.zw, c = aC.xy; float wide = aC.z;
  float gust = .6 * sin(time * .8 + seed * 6.283) + .4 * sin(time * 1.7 + seed2 * 6.283);
  int brush = int(aBrush.x & 15u);
  if (uPlain > .5 && (brush == ${BRUSH.air} || brush == ${BRUSH.glow})) return;
  if (brush >= ${BRUSH.flake}) {
    // It falls through a height of its own and begins again, and sidles as it goes; rain goes straight, the way it points.
    vec2 fall_ = brush == ${BRUSH.rain} ? c - a : vec2(0., 1.); float high = 1500., speed = (aMove.y * 2. - 1.) * (brush == ${BRUSH.rain} ? 2600. : 260.);
    fall_ /= max(abs(fall_.y), .2);
    float gone = mod(a.y + 300. + speed * time * (.75 + seed * .5), high) - 300. - a.y;
    vec2 by = vec2(fall_.x * gone, gone);
    if (brush == ${BRUSH.flake}) by.x += (sin(time * (.4 + seed * .5) + seed2 * 6.3) * 22. + sin(time * .9 + seed * 9.) * 7.) * aMove.x * 4.;
    a += by; b += by; c += by;
    vAlpha *= smoothstep(-300., -230., a.y) * smoothstep(1200., 1130., a.y);
  } else if (brush == ${BRUSH.air}) {
    // Air drifts whole, and slowly.
    float drift = sin(time * (.05 + seed * .06) + seed2 * 6.3) * aMove.x * SWAY * 4.;
    vec2 by = vec2(drift, -cos(time * (.07 + seed2 * .05) + seed * 6.3) * aMove.y * SWAY * 1.4);
    a += by; b += by; c += by;
  } else {
    vec2 lean = vec2(1., .16) * gust * SWAY;
    a += lean * aMove.x; c += lean * aMove.y; b += lean * mix(aMove.x, aMove.y, .45);
  }
  vec2 home = uEye.xy, eye = uEye.zw;
  a = ((a - home) * depth - eye) / left; b = ((b - home) * depth - eye) / left; c = ((c - home) * depth - eye) / left;
  wide *= grow;

  vec3 colour = mix(aDay.rgb, aNight.rgb, night);
  if (brush == ${BRUSH.glint}) {
    // The path lies under the light wherever the eye goes, widening as it comes, and is brightest where the light
    // itself is mirrored. Across, a fleck is painted by how far out in the path it lies, a hundred to its edge.
    vec2 sun = mix(uLights.xy, uLights.zw, step(.5, night)); float half_ = abs(c.x - a.x) * .5, y = (a.y + c.y) * .5;
    float down = max(y - uWater.x, 0.), foot = uWater.x - sun.y, out_ = (aAB.x + aC.x) * .5 / 100.;
    float off = (down - foot) / (70. + foot * .7), wink = sin(time * (1.1 + seed * 2.2) + seed2 * 40.) * .5 + .5;
    vAlpha *= exp(-out_ * out_ * 1.6) * (.30 + .70 * exp(-off * off)) * mix(.35, 1., wink * wink) * abs(night * 2. - 1.) * smoothstep(0., 5., down);
    if (vAlpha < .01) return;
    float x = sun.x + out_ * (13. + down * .13) + sin(time * .8 + seed * 6.3) * wide * .7;
    a = vec2(x - half_, y); b = vec2(x, y); c = vec2(x + half_, y);
  }
  if (brush == ${BRUSH.water}) {
    // Water takes the colour of what stands over it, from as far above its edge as this lies below it, shaken.
    if (aBrush.z == 0u) { float t = sin(time * (1.3 + seed * 2.) + seed2 * 40.) * .5 + .5; vAlpha *= mix(1., t * t, float(aBrush.w) / 255.); }
    vec2 mid = (a + c) * .5;
    float down = max(mid.y - uWater.x, 0.), shake = sin(time * (.9 + seed) + seed2 * 6.3) * .6 + sin(time * 2.3 * (.6 + seed2) + seed * 20.) * .4;
    float soft = float(aBrush.w) / 255.;
    vec2 from = vec2(mid.x + shake * (3. + down * .035) * soft, uWater.x - down * (1. + (seed2 - .5) * .75 * soft + shake * .10 * soft) - 1.5);
    vec2 uv = clamp((from - uMirrorFrame.zw) / uMirrorFrame.xy * .5 + .5, .002, .998); uv.y = 1. - uv.y;
    vec3 above = textureLod(uMirror, uv, .6).rgb;
    // The nearer, the steeper the eye looks down, and the less the water gives back.
    float share = float(aBrush.z) / 255. * mix(1., .40, smoothstep(30., 430., down));
    colour = colour + above * share;
    a.x += shake * wide * .8; c.x += shake * wide * .8;
  }

  // A stroke that runs on from another takes up its streaks where that left them.
  vec2 way = aC.xy - aAB.xy; vStart = ((aBrush.x >> 4) & 3u) > 0u && dot(way, way) > 1e-9 ? dot(aAB.xy, normalize(way)) : 0.;

  // Too thin to see is drawn as wide as can be seen, and fainter by as much.
  float w = wide * px, least = brush == ${BRUSH.line} ? 1.1 : 1.25;
  if (w < least) { vAlpha *= w / least; w = least; }
  vec2 ab = b - a, bc = c - b, ac = c - a;
  float len = (length(ab) + length(bc) + length(ac)) * .5 * px;
  if (len + w < .8) return;
  // What is passed fades as it goes by, and is gone before it is behind the eye.
  if (depth < .985) vAlpha *= smoothstep(7., 3., grow * e) * smoothstep(.012, .02, left);
  if (brush == ${BRUSH.air}) vAlpha *= smoothstep(9., 2.2, grow);       // mist parts as the eye comes to it
  if (vAlpha < .003) return;

  float u = float(gl_VertexID >> 1) / uBends, side = float(gl_VertexID & 1) * 2. - 1.;
  vec2 p = mix(mix(a, b, u), mix(b, c, u), u), t = mix(ab, bc, u);
  t = dot(t, t) > 1e-12 ? normalize(t) : vec2(1., 0.);
  float swell = mix(aMove.z, 1., smoothstep(0., .42, u)) * mix(aMove.w, 1., smoothstep(1., .52, u));
  if (brush == ${BRUSH.leaf}) swell = pow(sin(3.14159 * clamp(pow(u, log(.5) / log(clamp(aMove.z, .15, .8))), .02, .985)), mix(1.35, .55, aMove.w));
  if (brush == ${BRUSH.flat} || brush == ${BRUSH.disc} || brush == ${BRUSH.flake}) swell = 1.;
  // A bend sharper than the stroke is wide would fold it over.
  float across = max(w * swell, min(w, 1.)) * .5 / px;
  p += vec2(-t.y, t.x) * side * across;
  vec2 q = (p - uFrame.zw) / uFrame.xy;
  gl_Position = vec4(q.x, -q.y, 0., 1.);
  vAt = vec2(u, side); vColour = colour; vBrush = ivec2(brush, int((aBrush.x >> 4) & 3u));
  vSize = vec4(w * .5, len, grow * px, swell);
  vHand = vec4(seed, seed2, float(aBrush.z) / 255., float(aBrush.w) / 255.);
}`;

export const STROKE_FRAGMENT = `#version 300 es
precision highp float; precision highp int;
in vec2 vAt; in vec3 vColour; flat in vec4 vSize; flat in vec4 vHand; flat in ivec2 vBrush; flat in float vStart; in float vAlpha;
uniform sampler2D uGrain; uniform vec4 uView;
out vec4 colour;
void main() {
  float half_ = vSize.x, len = vSize.y, side = abs(vAt.y), seed = vHand.x, seed2 = vHand.y, dry = vHand.z, streak = vHand.w;
  vec3 c = vColour; float alpha = vAlpha;

  if (vBrush.x == ${BRUSH.glow}) {
    float r = length(vec2(vAt.y, vAt.x * 2. - 1.)); if (r >= 1.) discard;
    float fall = 1. / (1. + r * r * 26.) - 1. / 27.;
    colour = vec4(c * alpha * fall * (1. - r * r) * 1.04, 0.); return;
  }
  if (vBrush.x == ${BRUSH.flake}) {
    float r = length(vec2(vAt.y, vAt.x * 2. - 1.)); if (r >= 1.) discard;
    colour = vec4(c, 1.) * alpha * mix(clamp((1. - r) * half_ + .5, 0., 1.), pow(1. - r * r, 1.5), streak); return;
  }
  // How far in from the edge, 0 to 1: the ends are round.
  float end = min((vBrush.y & 1) == 1 ? 1. : vAt.x, (vBrush.y & 2) == 2 ? 1. : 1. - vAt.x) * len;
  if (vBrush.x == ${BRUSH.flat}) { colour = vec4(c, 1.) * alpha * clamp((1. - side) * half_ + .5, 0., 1.); return; }
  if (vBrush.x == ${BRUSH.disc}) {
    float r = length(vec2(vAt.y, vAt.x * 2. - 1.)), mottle = texture(uGrain, vAt * vec2(.10, .05) + seed).b;
    colour = vec4(c * (1. + (mottle - .5) * streak), 1.) * alpha * clamp((1. - r) * half_ + .5, 0., 1.); return;
  }
  // Leaves come to a point by their shape; a flat brush leaves a squarer end than a round one.
  float round_ = clamp(1. - end / max(half_ * (vBrush.x <= ${BRUSH.dry} ? .42 : .9), 1.), 0., 1.);
  float into = 1. - pow(pow(side, 2.4) + pow(round_, 2.4), 1. / 2.4);
  if (vBrush.x == ${BRUSH.air}) {
    float x = vAt.x * 2. - 1.; float f = (1. - side * side) * (1. - x * x); if (f <= 0.) discard;
    float cloud = texture(uGrain, vec2(vAt.x * .22 + seed + uView.w * .0016, vAt.y * .07 + seed2)).b;
    f *= f; f *= mix(1., smoothstep(.12, .86, cloud) * 1.5, streak);
    colour = vec4(c, 1.) * clamp(f * alpha, 0., 1.); return;
  }

  // Streaks: coarse ones that belong to the stroke, fine ones remade at each octave of the zoom.
  float octave = log2(max(vSize.z, .001)), k = floor(octave), f = octave - k;
  vec2 at = vec2(vAt.x * len, vAt.y * half_ * vSize.w) / vSize.z + vec2(vStart, 0.);
  vec2 where = vec2(at.x * .16, at.y) * exp2(k) / 420.; vec2 off = vec2(seed * 7.3, seed2 * 5.1);
  vec4 fine = mix(texture(uGrain, where + off), texture(uGrain, where * 2. + off), f);
  float coarse = texture(uGrain, vec2(at.x * vSize.z / half_ * .012 + seed, vAt.y * .085 + seed2)).r;
  float bristle = mix(coarse, fine.r, .5);

  if (vBrush.x == ${BRUSH.wash}) {
    float edge = into * half_ - (fine.b * .7 + coarse * .3) * min(half_ * .5, 26.);
    float body = smoothstep(0., 2.2, edge), pool = exp(-max(edge, 0.) / 3.4) * .45;
    float grain = mix(1., .62 + .76 * fine.g, streak);
    colour = vec4(c, 1.) * clamp(alpha * body * (.86 + pool) * grain, 0., 1.); return;
  }
  if (vBrush.x == ${BRUSH.line} || vBrush.x == ${BRUSH.rain}) {
    float edge = into * half_ * 1.2 + .15;
    alpha *= clamp(edge, 0., 1.) * mix(1., smoothstep(.1, .5, bristle), dry * smoothstep(3., 9., half_));
    colour = vec4(c * (1. + (bristle - .5) * streak * .6), 1.) * alpha; return;
  }
  if (vBrush.x == ${BRUSH.leaf}) {
    // One half turns from the light; near to, there are veins, and an edge that was never quite even.
    float near_ = smoothstep(5., 14., half_), edge = into * half_ * 1.5 - (fine.r * .7 + coarse * .3) * min(half_ * .26, 5.);
    float rib = smoothstep(.11, .02, side), vein = pow(1. - abs(2. * fract(vAt.x * 6. - side * 1.15 + seed) - 1.), 7.) * (1. - rib) * smoothstep(1., .5, side);
    c *= 1. + (bristle - .5) * streak * .8 + sign(vAt.y) * (seed - .5) * .5 * streak + side * (seed2 - .5) * .3 - (rib * .30 + vein * .17) * near_;
    colour = vec4(c, 1.) * alpha * clamp(edge, 0., 1.); return;
  }
  if (vBrush.x == ${BRUSH.water} || vBrush.x == ${BRUSH.glint}) {
    float edge = into * half_ * 1.3 - coarse * min(half_ * .4, 5.);
    colour = vec4(c * (1. + (bristle - .5) * .22), 1.) * alpha * clamp(edge + .4, 0., 1.); return;
  }
  // Body colour and the dry brush.
  float ragged = vBrush.x == ${BRUSH.dry} ? .8 : .42;
  float edge = into * half_ - (coarse * .6 + fine.r * .4) * min(half_ * ragged, 20.);
  float cover = clamp(edge * .8 + .35, 0., 1.);
  float spent = vBrush.x == ${BRUSH.dry} ? .34 + dry * .5 * (.4 + vAt.x) : dry * smoothstep(.45, 1.05, vAt.x) * .9;
  float gaps = smoothstep(spent - .16, spent + .10, bristle + .16 * (fine.g - .5) + (vBrush.x == ${BRUSH.dry} ? 0. : .08));
  cover *= mix(1., gaps, smoothstep(1.5, 5., half_));
  // The paint stands up in ridges, and the light catches them.
  float ridge = clamp((dFdx(fine.r) * -.6 + dFdy(fine.r) * .8) * 1.5, -.16, .16) * smoothstep(3., 12., half_);
  c *= 1. + (bristle - .5) * streak * .62 + ridge * streak;
  colour = vec4(c, 1.) * alpha * cover;
}`;

const SCREEN = `#version 300 es
precision highp float;
out vec2 vUv;
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; vUv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
export const SCREEN_VERTEX = SCREEN;

// The grain every brush draws with, tiling: streaks, the tooth of the paper, and clouds.
export const GRAIN_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 colour;
${CHANCE}
float tile(vec2 p, vec2 n, float s) {
  vec2 i = floor(p * n), f = fract(p * n); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  #define H(o) hash(mod(i + o, n) + s)
  return mix(mix(H(vec2(0)), H(vec2(1, 0)), f.x), mix(H(vec2(0, 1)), H(vec2(1)), f.x), f.y);
}
float spread(float x, float k) { return clamp((x - .5) * k + .5, 0., 1.); }
void main() {
  vec2 p = vUv;
  float streak = tile(p, vec2(6, 120), 3.) * .42 + tile(p, vec2(12, 210), 11.) * .33 + tile(p, vec2(4, 50), 17.) * .25;
  float tooth = tile(p, vec2(170), 5.) * .5 + tile(p, vec2(90), 7.) * .3 + tile(p, vec2(256), 2.) * .2;
  float cloud = tile(p, vec2(5), 23.) * .46 + tile(p, vec2(11), 29.) * .27 + tile(p, vec2(23), 31.) * .16 + tile(p, vec2(51), 37.) * .11;
  colour = vec4(spread(streak, 1.9), spread(tooth, 1.7), spread(cloud, 1.8), spread(tile(p, vec2(40), 41.), 1.));
}`;

// The next world, seen through its opening.
export const OPENING_VERTEX = `#version 300 es
precision highp float;
uniform vec4 uPlace, uFrame; out vec2 vAt, vScreen;
void main() {
  vec2 s = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vAt = s * 1.04;
  vScreen = uPlace.xy + vAt * uPlace.zw; vec2 q = (vScreen - uFrame.zw) / uFrame.xy; gl_Position = vec4(q.x, -q.y, 0., 1.);
}`;
export const OPENING_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt, vScreen; out vec4 colour;
uniform sampler2D uInner, uGrain; uniform vec4 uInnerFrame, uShape, uVeil, uView, uPlace; uniform vec3 uGain; uniform float uPx;
// uShape: how square it is, how much its surface moves, how soft its edge is in pixels, how much it bulges as a lens does
void main() {
  float r = pow(pow(abs(vAt.x), uShape.x) + pow(abs(vAt.y), uShape.x), 1. / uShape.x);
  vec2 half_ = uPlace.zw * uPx; float edge = (1. - r) * min(half_.x, half_.y);
  float mask = smoothstep(-.5, uShape.z, edge); if (mask <= 0.) discard;
  vec2 move = vec2(0.);
  if (uShape.y > 0.) {
    float t = uView.w; vec2 q = vAt * vec2(1., 1.);
    move = uShape.y * uPlace.zw * .05 * vec2(sin(q.y * 9. + t * 1.1 + sin(q.x * 5. + t * .7)), cos(q.x * 7. - t * .9 + sin(q.y * 6. - t * .6)));
  }
  move += vAt * uPlace.zw * (dot(vAt, vAt) - 1.) * uShape.w;
  vec2 uv = (vScreen + move - uInnerFrame.zw) / uInnerFrame.xy * .5 + .5; uv.y = 1. - uv.y;
  vec2 half_texel = .5 / vec2(textureSize(uInner, 0)); vec3 c = texture(uInner, clamp(uv, half_texel, 1. - half_texel)).rgb * uGain;
  colour = vec4(mix(c, uVeil.rgb, uVeil.a), 1.) * mask;
}`;

export const SHRINK_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 colour; uniform sampler2D uFrom; uniform vec4 uCrop; uniform vec2 uStep; uniform float uCap;
vec3 take(vec2 o) { return min(texture(uFrom, clamp(vUv * uCrop.xy + uCrop.zw + o * uStep, uCrop.zw + uStep * .5, uCrop.zw + uCrop.xy - uStep * .5)).rgb, vec3(uCap)); }
void main() {
  vec3 c = take(vec2(0)) * .125 + (take(vec2(-1, -1)) + take(vec2(1, -1)) + take(vec2(-1, 1)) + take(vec2(1, 1))) * .125;
  c += (take(vec2(-2, 0)) + take(vec2(2, 0)) + take(vec2(0, -2)) + take(vec2(0, 2))) * .0625;
  c += (take(vec2(-2, -2)) + take(vec2(2, -2)) + take(vec2(-2, 2)) + take(vec2(2, 2))) * .03125;
  colour = vec4(c, 1.);
}`;

export const SPREAD_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 colour; uniform sampler2D uFrom; uniform vec2 uStep; uniform float uShare;
void main() {
  vec3 c = texture(uFrom, vUv).rgb * 4.;
  c += (texture(uFrom, vUv + vec2(uStep.x, 0)).rgb + texture(uFrom, vUv - vec2(uStep.x, 0)).rgb + texture(uFrom, vUv + vec2(0, uStep.y)).rgb + texture(uFrom, vUv - vec2(0, uStep.y)).rgb) * 2.;
  c += texture(uFrom, vUv + uStep).rgb + texture(uFrom, vUv - uStep).rgb + texture(uFrom, vUv + vec2(uStep.x, -uStep.y)).rgb + texture(uFrom, vUv + vec2(-uStep.x, uStep.y)).rgb;
  colour = vec4(c / 16. * uShare, 1.);
}`;

// From light to paper: the glow, the shoulder that keeps a lamp from burning out, and the paper's own tooth, which
// zooms for ever with the picture as a Shepard tone climbs for ever.
export const FINISH_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 colour;
uniform sampler2D uFrom, uGlow, uGrain; uniform vec4 uTooth; uniform vec2 uPixels, uPart; uniform float uNight, uPlain, uRagged;
${CHANCE}
vec3 shoulder(vec3 x) { const float a = .52; return mix(x, a + (1. - a) * (1. - exp(-(x - a) / (1. - a))), step(a, x)); }
void main() {
  vec2 half_texel = .5 / vec2(textureSize(uFrom, 0));
  vec3 c = texture(uFrom, min(vUv * uPart, uPart - half_texel)).rgb, glow = texture(uGlow, vUv).rgb;
  c = mix(c, glow, mix(.085, .12, uNight) * (1. - uPlain));
  vec2 p = (vUv - .5) * uPixels - uTooth.yz; float f = uTooth.x;
  float g0 = texture(uGrain, p * exp2(-f) / 420.).g, g1 = texture(uGrain, p * exp2(1. - f) / 420.).g;
  float tooth = mix(g0, g1, f) - .5;
  float l = dot(c, vec3(.25, .62, .13));
  c = mix(shoulder(c), c * shoulder(vec3(l)) / max(l, 1e-4), .38);
  c = clamp(c, 0., 1.);
  c = mix(12.92 * c, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  c = mix(c, c * c, mix(.12, .04, uNight));       // a little more depth in the middle tones
  c *= 1. + tooth * mix(.026, .05, uNight) * (1. - uPlain);
  c += (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 7.) - 1.) / 255.;
  // The picture is painted on the page: at its edge the brush stopped where it stopped.
  float on = 1.;
  if (uRagged > 0.) {
    vec2 q = vUv * uPixels, in_ = min(q, uPixels - q); bool upright = in_.x < in_.y; vec2 run_ = upright ? q.yx : q;
    float far = min(in_.x, in_.y), side = upright ? step(uPixels.x * .5, q.x) : 2. + step(uPixels.y * .5, q.y);
    float wander = texture(uGrain, vec2(run_.x / uRagged * .00042, side * .23 + .07)).b, hair = texture(uGrain, vec2(far / uRagged * .02 + side * .37, run_.x / uRagged * .017)).r;
    float edge = far - uRagged * (.1 + .7 * wander + .32 * hair * hair);
    on = clamp(edge / max(1., uRagged * .09) + .5, 0., 1.);
    c = mix(c, c * mix(.90, 1., smoothstep(0., uRagged * .5, edge)), .8 * on);      // where it dried, a little deeper
  }
  colour = vec4(c, 1.) * on;
}`;
