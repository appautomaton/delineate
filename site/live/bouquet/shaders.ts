// The two sides of the drawing: wax on toothy paper, and the same things standing in light.

import { NOISE } from "../gl.ts";
import { INKS } from "./palette.ts";

// A change of state spreads from a point as a torn edge: inside uWipe's radius the thing is solid, outside it is wax.
const WIPE = `float torn(vec2 p) { return uWipe.z - distance(p, uWipe.xy) + (noise(p * .11) - .5) * 22.; }`;

export const WAX_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPlace;  // x y, across the strand, its half width
layout(location=1) in vec4 aTime;   // along the stroke, alpha, when the hand began it, how long it took
layout(location=2) in vec4 aKind;   // ink, height up the plant, plant, whether it clears the paper
uniform vec2 uSize, uOrigin; uniform float uScale, uLean, uClock;
out vec4 vStrand; out vec3 vTime; flat out int vInk; flat out float vClears; out vec2 vPixel, vAt;
void main() {
  float lean = uLean * pow(max(aKind.y, 0.), 1.7);
  vec2 p = aPlace.xy - uOrigin;
  vPixel = p * uScale;                                       // the tooth belongs to the paper, and does not lean
  p += vec2(lean, lean * lean * .0009);
  vAt = p + uOrigin;
  vStrand = vec4(aPlace.zw, aTime.xy); vTime = vec3(aTime.zw, uClock);
  vInk = int(aKind.x + .5); vClears = aKind.w;
  vec2 q = p / uSize * 2. - 1.; gl_Position = vec4(q.x, -q.y, 0., 1.);
}`;

export const WAX_FRAGMENT = `#version 300 es
precision highp float;
in vec4 vStrand; in vec3 vTime; flat in int vInk; flat in float vClears; in vec2 vPixel, vAt;
uniform float uScale, uDpr; uniform vec3 uInk[${INKS.length}], uWipe; uniform sampler2D uTooth;
out vec4 colour;
${NOISE}
${WIPE}
void main() {
  float drawn = clamp((vTime.z - vTime.x) / vTime.y, 0., 1.);
  if (drawn <= 0. || torn(vAt) > 0.) discard;
  if (vClears > .5) { colour = vec4(uInk[0], 1.) * vStrand.w * drawn; return; }
  if (vStrand.z > drawn) discard;
  float half_ = vStrand.y * uScale;
  float edge = clamp(half_ + .5 - abs(vStrand.x) * (half_ + .9), 0., 1.) * min(1., half_ / .4);
  float wax = mix(.80, 1.12, noise(vPixel * .16)) * mix(.86, 1.06, noise(vPixel * .9));
  colour = vec4(uInk[vInk], 1.) * clamp(edge * vStrand.w * wax, 0., 1.) * texture(uTooth, vPixel / uDpr / 256.).a;
}`;

// The same solid is drawn twice: from the light, for its shadow, and from the reader.
export const solidVertex = (from: "light" | "reader") => `#version 300 es
precision highp float;
layout(location=0) in vec3 aAt; layout(location=1) in vec3 aNormal; layout(location=2) in vec2 aSkin;
layout(location=3) in vec4 aInks; layout(location=4) in vec4 aKind;   // kind, on the flower's face, height, unused
uniform vec2 uSize, uOrigin; uniform vec4 uHead; uniform float uLean; uniform vec3 uLight;
out vec3 vAt, vNormal; out vec2 vSkin; flat out vec4 vInks; flat out float vKind; out vec3 vShade;
vec3 turn(vec3 p) {
  float cp = cos(uHead.z), sp = sin(uHead.z), cw = cos(uHead.w), sw = sin(uHead.w);
  float y = p.y * cp - p.z * sp, z = p.y * sp + p.z * cp;
  return vec3(p.x * cw + z * sw, y, -p.x * sw + z * cw);
}
void main() {
  vec3 p = aAt, n = aNormal;
  if (aKind.y > .5) { p = turn(p); n = turn(n); p = vec3(uHead.xy + p.xy * (1. + p.z * .0006), p.z); }
  float lean = uLean * pow(max(aKind.z, 0.), 1.7);
  p.x += lean; p.y += lean * lean * .0009;
  vAt = p; vNormal = n; vSkin = aSkin; vInks = aInks; vKind = aKind.x;
  vShade = vec3((p.xy - p.z * uLight.xy / uLight.z - uOrigin) / uSize, clamp(p.z / 700. + .5, 0., 1.));
  ${
    from === "light"
      ? "gl_Position = vec4(vShade.xy * 2. - 1., 1. - vShade.z * 2., 1.);"
      : "vec2 q = (p.xy - uOrigin) / uSize * 2. - 1.; gl_Position = vec4(q.x, -q.y, -p.z / 700., 1.);"
  }
}`;

export const SHADOW_FRAGMENT = `#version 300 es
precision highp float; void main() {}`;

export const SOLID_FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vAt, vNormal; in vec2 vSkin; flat in vec4 vInks; flat in float vKind; in vec3 vShade;
uniform vec3 uInk[${INKS.length}], uLight, uWipe; uniform float uNight; uniform sampler2DShadow uShadow;
out vec4 colour;
${NOISE}
${WIPE}
vec3 linear(float ink) { return pow(uInk[int(ink + .5)], vec3(2.2)); }
vec3 bump(vec3 n, float height) {
  vec3 px = dFdx(vAt), py = dFdy(vAt), r1 = cross(py, n), r2 = cross(n, px); float d = dot(px, r1);
  return normalize(abs(d) * n - sign(d) * (dFdx(height) * r1 + dFdy(height) * r2));
}
void main() {
  float edge = torn(vAt.xy); if (edge < 0.) discard;
  vec3 n = normalize(vNormal); if (n.z < 0.) n = -n;
  float u = vSkin.x, w = vSkin.y;
  vec3 body = linear(vInks.x), dark = linear(vInks.y), deep = linear(vInks.z), under = linear(vInks.w), c;
  float open = 1., thin = 0., gloss, tight = 26., sheen = .25;    // open to the sky; how much light comes through; the highlight

  if (vKind < .5) {                                               // a petal: veined, creased like silk, lit through
    float fan = u * 20. / (.55 + w), far = 1. - smoothstep(.10, .42, fwidth(fan));     // too fine to see from here: leave it out
    float vein = pow(1. - abs(2. * noise(vec2(fan, w * 2.2)) - 1.), 6.) * far;
    float fine = mix(.5, noise(vec2(fan * 2.6, w * 5.)), 1. - smoothstep(.04, .20, fwidth(fan)));
    c = mix(body, under, .16 * smoothstep(.60, 1., w) + .05 * fine);
    c = mix(c, dark, clamp(.80 * smoothstep(.70, .04, w + .12 * noise(vec2(u * 7., w * 3.))) + .26 * vein * (1. - w * .4), 0., 1.));
    if (vInks.z > .5) c = mix(c, deep, smoothstep(.34, .20, w + .10 * noise(vec2(fan * .8, 2.))) * .94);
    n = bump(n, noise(vec2(fan * .36, w * 2.4)) * 3.4 * far + noise(vec2(fan * .9, w * 4.)) * .8 * far * far);
    open = mix(.34, 1., smoothstep(.0, .62, w)); thin = .42; sheen = .42; gloss = .05;
  } else if (vKind < 1.5) {                                       // a leaf: waxy, its veins sunk
    float side = abs(u), rib = smoothstep(.07, .02, side), vein = pow(1. - abs(2. * fract(w * 11. - side * 1.7) - 1.), 9.) * (1. - rib);
    c = mix(body, dark, .55 * smoothstep(-.2, 1., -u) + .22 * noise(vec2(u * 14., w * 40.)));
    c = mix(c, under, rib * .7 + vein * .28);
    n = bump(n, -vein * 1.3 - rib * 1.8 + noise(vec2(u * 9., w * 30.)) * .4);
    thin = .30; gloss = .30; tight = 34.; sheen = .2;
  } else if (vKind < 2.5) {                                       // a stem
    c = mix(body, dark, .55 * smoothstep(.2, 1., noise(vec2(u * 9., w * 7.)))); gloss = .18;
  } else {                                                        // the small parts
    c = mix(body, dark, .35 * noise(vAt.xy * .9)); gloss = .22; tight = 40.; sheen = .15;
  }

  float lit = 0.;                                                 // its own shadow, softened over a turned disc
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 2.39996 + hash(vAt.xy) * 6.28, r = sqrt((float(i) + .5) / 12.) * .0052;
    lit += texture(uShadow, vec3(vShade.xy + vec2(cos(a), sin(a)) * r, 1. - vShade.z - .0065)) / 12.;
  }
  float facing = dot(n, uLight), wrap = clamp((facing + .28) / 1.28, 0., 1.), through = pow(clamp(.7 - facing * .5, 0., 1.), 2.) * thin;
  vec3 key = vec3(1.18, 1.08, .94) * mix(1.42, 1.50, uNight);
  vec3 sky = mix(vec3(.36, .41, .52), vec3(.16, .22, .38), uNight), ground = mix(vec3(.25, .19, .17), vec3(.07, .07, .12), uNight);
  vec3 r = c * (key * wrap * mix(.10, 1., lit) + mix(ground, sky, .5 - n.y * .5) * open) + c * sqrt(c) * through * key * mix(.45, 1., lit);
  r += key * gloss * pow(max(dot(n, normalize(uLight + vec3(0, 0, 1))), 0.), tight) * lit;
  r += mix(c, vec3(1.), .35) * pow(1. - clamp(n.z, 0., 1.), 3.) * sheen * sky;
  r = r * (1. + r * .10) / (1. + r * .46);
  r = pow(clamp(r, 0., 1.), vec3(1. / 2.2));
  r = mix(vec3(dot(r, vec3(.3, .59, .11))), r, 1.12);
  r = mix(r, vec3(1., .97, .88), smoothstep(14., 0., edge) * .55);                    // the edge glows as it spreads
  colour = vec4(r, 1.) * smoothstep(0., 3., edge);
}`;
