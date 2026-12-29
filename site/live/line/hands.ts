// The nine hands the line is drawn in, each the medium of the work it passes: one ribbon, one fragment shader.

import { NOISE } from "../gl.ts";

export const HANDS = { crayon: 0, stem: 1, thread: 2, burin: 3, letters: 4, glass: 5, paper: 6, beads: 7, nib: 8 } as const;
export type HandName = keyof typeof HANDS;

/** How far the ribbon reaches to each side of the line, in px: room for shadows, leaves and hatching. */
export const HALF = 24;
/** The room a bead takes on its cord, in px, with its spacers. */
const BEAD = 23;
/** The width a letter takes, in px. */
const ADVANCE = 11.6;

export const LINE_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPlace;   // x y, direction
layout(location=1) in vec4 aRun;     // side, arc length, arc length within the hand, the hand's length
layout(location=2) in vec4 aHand;    // which hand, whether stitched or how wide, tone, mitre
uniform vec2 uView, uFrom;
out vec2 vAt, vNormal; out float vSide; out vec4 vRun; flat out vec2 vHand;
void main() {
  vNormal = vec2(aPlace.w, -aPlace.z); vSide = aRun.x * ${HALF}.;
  vAt = aPlace.xy + vNormal * aHand.w * vSide;
  vRun = vec4(aRun.yzw, aHand.z); vHand = aHand.xy;
  vec2 q = (vAt - uFrom) / uView * 2. - 1.; gl_Position = vec4(q.x, -q.y, 0., 1.);
}`;

export const LINE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt, vNormal; in float vSide; in vec4 vRun; flat in vec2 vHand;
uniform float uHead, uPixel, uNight; uniform vec3 uInk; uniform sampler2D uType; uniform vec2 uCells;   // letters in all, and those that are the name
out vec4 colour;
${NOISE}
float hash1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float noise1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash1(i), hash1(i + 1.), f); }
float edge(float d) { return clamp(.5 - d / uPixel, 0., 1.); }                       // inside where d < 0
vec4 over(vec4 a, vec4 b) { return a + b * (1. - a.a); }
vec4 lay(vec3 c, float a) { return vec4(c * a, a); }
float shadow(vec2 by) { return vSide - dot(by, vNormal); }                           // the line as its shadow sees it
float comb(float x, float gap) { return abs(fract(x / gap) - .5) * gap; }            // how far from the nearest of evenly set lines

// Each hand takes s, how far along; v, how far to the side; and k, how full it is, which swells in and dies away.

vec4 crayon(float s, float v, float k) {
  float a = 0.;
  for (int i = 0; i < 4; i++) {
    float f = float(i), off = (f - 1.5) * .72 + (noise1(s * .021 + f * 17.3) - .5) * 2.5, w = (.42 + .52 * noise1(s * .06 + f * 9.1)) * k;
    a = 1. - (1. - a) * (1. - edge(abs(v - off) - w) * (.42 + .4 * noise1(s * .037 + f * 31.)));
  }
  float tooth = smoothstep(.30, .60, noise(vAt * 1.7) * .62 + noise(vAt * .6 + 7.) * .38 + .12);
  return lay(uInk, a * mix(.22, 1., tooth));
}

vec4 stem(float s, float v, float k) {
  vec4 c = lay(mix(vec3(.373, .518, .290), vec3(.56, .74, .46), uNight), edge(abs(v) - 2.1 * k));
  float at = s / 86., side = mod(floor(at), 2.) * 2. - 1., x = (fract(at) - .5) * 86., y = v * side;      // a leaf to each side in turn
  float q = x - (y - 1.) * .75, leaf = max(abs(q) * .95 - 5.2 + abs(y - 9.5) * .52, -y);
  bool flower = hash1(floor(at) + 3.) > .5 && hash1(floor(at) * 7.) > .6;
  vec3 lit = flower ? vec3(.90, .53, .42) : vec3(.45, .62, .36), dim = flower ? vec3(.78, .36, .29) : vec3(.29, .43, .25);
  return over(c, lay(q > 0. ? lit : dim, edge(leaf) * step(.92, k)));
}

vec4 thread(float s, float v, float k, bool stitched, float free) {
  float hw = 3.3 * k, x = 0., hole = 1e3, sv = shadow(vec2(1.2, 2.6)), d, sd;
  if (stitched) {
    x = (fract(s / 31.) - .5) * 31.; float past = max(abs(x) - 11.2 + hw, 0.);
    d = length(vec2(past, v)) - hw; sd = length(vec2(past, sv)) - hw; hole = length(vec2(abs(x) - 12.4, v)) - 1.5;
  } else {                                                                            // it comes up through the cloth and lies loose
    float past = max(0., hw + 1. - free); d = length(vec2(past, v)) - hw; sd = length(vec2(past, sv)) - hw;
  }
  float r = clamp(v / max(hw, .01), -1., 1.), round_ = sqrt(1. - r * r), ply = .5 + .5 * sin(s * 1.25 + r * 2.1);
  vec3 gold = mix(vec3(.42, .28, .07), vec3(.86, .66, .24), round_ * (.55 + .45 * ply));
  gold += vec3(1., .88, .56) * pow(clamp(1. - abs(r - .32), 0., 1.), 5.) * (.22 + .5 * ply) + (noise(vec2(s * .9, v * 3.)) - .5) * .10;
  if (stitched) gold *= mix(.62, 1., smoothstep(11.6, 7., abs(x)));
  vec4 c = over(lay(gold, edge(d)), lay(vec3(.20, .15, .08), edge(hole) * .55));
  return over(c, lay(vec3(.18, .13, .06), smoothstep(2.6, -1.6, sd) * .34));
}

vec4 burin(float s, float v, float k) {                                               // a line that swells, hatched on one side
  float a = edge(abs(v) - (.55 + 1.5 * noise1(s * .013 + 4.)) * k), u = -v;
  float reach = 9.5 * smoothstep(.25, .85, noise1(s * .009 + 2.)) * k;
  a = max(a, edge(comb(s + u * .5, 4.2) - .42 * (1. - u / max(reach, .1))) * step(0., u) * step(u, reach) * .9);
  return lay(mix(vec3(.118, .110, .102), vec3(.90, .88, .82), uNight), a);
}

vec4 letters(float s, float v, float k) {
  float cell = mod(floor(s / ${ADVANCE}), uCells.x), tall = 21., y = .5 - v / tall; if (y < 0. || y > 1.) return vec4(0.);
  float a = textureLod(uType, vec2((cell + clamp(fract(s / ${ADVANCE}), .03, .97)) / uCells.x, y), max(0., log2(105. * uPixel / tall))).a;
  vec3 leaf = mix(vec3(.306, .42, .231), vec3(.66, .77, .56), uNight);
  return lay(cell >= uCells.y ? leaf : uInk, a * smoothstep(0., .6, k));
}

vec3 spectrum(float t) {
  const vec3 stops[5] = vec3[5](vec3(.18, .29, .95), vec3(.55, .36, .96), vec3(.98, .42, .58), vec3(1., .62, .36), vec3(.36, .76, .92));
  t = fract(t) * 5.; int i = int(t); return mix(stops[i], stops[(i + 1) % 5], smoothstep(0., 1., fract(t)));
}
vec4 glass(float s, float v, float k) {
  float hw = 5.4 * k, r = clamp(v / max(hw, .01), -1., 1.); vec3 c = spectrum(s / 1250. + .08 * sin(s * .01));
  vec3 body = mix(c * c * .82, mix(c, vec3(1.), .30), pow(1. - r * r, .7));
  body = mix(body, vec3(1.), smoothstep(.17, .05, abs(r - .46)) * .85 * smoothstep(.2, .5, noise1(s * .012)));
  body = mix(body, mix(c, vec3(1.), .72), smoothstep(.34, .0, abs(r + .5)) * .4);
  vec4 g = lay(body, edge(abs(v) - hw) * .96);
  g = over(g, lay(mix(c, vec3(1.), .12), exp(-pow(shadow(vec2(2., 7.)) / 7.5, 2.)) * .42 * k * (1. - uNight)));     // colour thrown on the paper by day
  float glow = exp(-max(abs(v) - hw, 0.) / 5.2) * smoothstep(24., 15., abs(v)) * uNight * k;                            // and lit from inside by night
  return over(g, vec4(c * glow * .74, glow * .34));
}

vec4 paper(float s, float v, float k, float tone) {                                   // a strip of stamp paper, folded on itself
  float hw = 8.6 * k, bite = length(vec2(comb(s, 6.6), abs(v) - hw)) - 1.75;
  float wave = v + 1.1 * sin(s * .045) + .5 * sin(s * .13);
  vec3 ox = mix(vec3(.455, .110, .115), vec3(.36, .075, .085), tone);
  ox = mix(ox, vec3(.93, .87, .76), edge(comb(wave, 2.15) - .22 - .5 * noise1(s * .022 + floor(wave / 2.15) * 3.)) * .82);
  vec3 c = mix(vec3(.984, .976, .955) * mix(1., .93, tone), ox, edge(abs(v) - 5.2 * k));
  return over(lay(c, edge(max(abs(v) - hw, -bite))), lay(vec3(.20, .15, .10), smoothstep(5., -4., abs(shadow(vec2(1.6, 4.))) - hw) * .24));
}

// Beads on a cord: stones of five kinds, each between two brass spacers, lit from the upper left. Each is strung whole, as
// the hand reaches it.
vec4 beads(float s, float v, float at, float room) {
  float cell = floor(s / ${BEAD}.), x = (fract(s / ${BEAD}.) - .5) * ${BEAD}., pick = hash1(cell * 1.7 + 5.), here = at - x;
  float whole = step(${BEAD}., here) * step(${BEAD}., room - here), strung = whole * smoothstep(0., 14., uHead - s + x);
  vec4 c = lay(mix(vec3(.16, .20, .36), vec3(.62, .68, .82), uNight), edge(abs(v) - .9) * smoothstep(0., 20., at) * smoothstep(0., 20., room - at));
  if (strung <= 0.) return c;
  vec2 q = vec2(x, v), along = vec2(-vNormal.y, vNormal.x);                          // the way the cord runs on the page
  vec2 size = (pick < .5 ? vec2(7.6, 7.4) : vec2(8.2, 6.4)) * (.86 + .2 * hash1(cell + .3)) * strung;
  bool brass = abs(x) > size.x + .3; vec2 o = brass ? vec2(sign(x) * (size.x + 1.9), 0.) : vec2(0.), r = brass ? vec2(1.9, 4.1) * strung : size;
  vec2 u = (q - o) / r; float d = (length(u) - 1.) * min(r.x, r.y);
  vec3 n = vec3((along * u.x + vNormal * u.y), sqrt(max(0., 1. - dot(u, u)))), light = normalize(vec3(-.5, -.72, .62));
  vec3 body = vec3(.71, .54, .22);
  if (!brass) {
    float vein = noise(q * .55 + cell * 19.), band = sin((x + vein * 2.2) * 1.9);
    if (pick < .24) body = vec3(.88, .29, .20) * (.92 + .16 * vein);                                              // coral
    else if (pick < .46) body = mix(vec3(.22, .66, .62), vec3(.16, .20, .19), smoothstep(.055, .0, abs(vein - .5)));  // turquoise
    else if (pick < .64) body = mix(vec3(.13, .21, .60), vec3(.80, .66, .30), step(.86, noise(q * 1.9 + cell * 7.)));  // lapis
    else if (pick < .80) body = mix(vec3(.93, .90, .82), vec3(.14, .15, .22), smoothstep(.75, .35, abs(abs(x) - 2.6)));   // bone, two rings
    else body = mix(vec3(.10, .40, .27), vec3(.36, .68, .48), smoothstep(-.2, .6, band));                          // malachite
  }
  float lit = max(dot(n, light), 0.), shine = pow(max(dot(n, normalize(light + vec3(0., 0., 1.))), 0.), brass ? 18. : 60.);
  vec3 seen = body * (mix(vec3(.34, .36, .46), vec3(.30, .32, .44), uNight) + lit * mix(.86, .72, uNight)) + shine * (brass ? vec3(.8, .66, .36) : vec3(.72));
  seen *= .72 + .28 * smoothstep(1., .72, length(u));
  float under = (length((vec2(x - dot(vec2(1.6, 3.4), along), v - dot(vec2(1.6, 3.4), vNormal))) / (size + 1.4)) - 1.) * (size.y + 1.4);
  c = over(lay(seen, edge(d)), c);
  return over(c, lay(vec3(.16, .13, .10), smoothstep(2.6, -2.2, under) * .34 * strung));
}

vec4 nib(float along, float v, float k, float wide) {                                 // one stroke of a broad pen, pressed and let go
  float press = .5 - .5 * cos(along / 104. + .9 * sin(along / 390.));
  return lay(mix(vec3(.078, .263, .173), vec3(.34, .61, .46), uNight), edge(abs(v) - mix(.5, wide, press * press) * k));
}

void main() {
  float s = vRun.x, along = vRun.y, length_ = vRun.z, v = vSide; if (s > uHead) discard;
  float k = smoothstep(0., 58., along) * smoothstep(0., 58., length_ - along) * (.35 + .65 * smoothstep(0., 16., uHead - s));
  switch (int(vHand.x + .5)) {
    case ${HANDS.crayon}: colour = crayon(s, v, k); break;
    case ${HANDS.stem}: colour = stem(s, v, k); break;
    case ${HANDS.thread}: colour = thread(s, v, k, vHand.y > .5, vRun.w); break;
    case ${HANDS.burin}: colour = burin(s, v, k); break;
    case ${HANDS.letters}: colour = letters(along, v, k); break;
    case ${HANDS.glass}: colour = glass(s, v, k); break;
    case ${HANDS.beads}: colour = beads(s, v, along, length_); break;
    case ${HANDS.nib}: colour = nib(along, v, k, vHand.y); break;
    default: colour = paper(s, v, k, vRun.w);
  }
}`;
