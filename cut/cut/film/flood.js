// Frames 100 to 159, and after them BUT, which flood-but.ts draws, to 179. Enter: one product stands there as one shining window, on black water. Then we are pulled back, and
// on each kick there are four times as many: 4, 16, 64, a street, a city, a galaxy. It is one place, one camera and one
// movement; nothing is swapped on the way.
//
// - The plan is in flood-town.ts: 660,000 windows on 5,000 pieces of wall. Near ones are drawn as what they are, with
//   their picture, their edge and the light they throw on what they hang on. Ones too small to have a shape are points,
//   as large as the window would be and exactly as bright.
// - They light the place. At the start all of their light is let fall on the plan and spreads, which gives how bright
//   every spot on the water and in the air over it is. The mist and the water take their colour from that map.
// - The water is a mirror with ripples: the walls are drawn once more upside down and the ripples look into that.
// - The camera's path is laid in steps that multiply, so that it can go from three window widths to two thousand and
//   feel like one pull. It heaves between the kicks and lands on them, until the last one, when it no longer can.
import but from "./flood-but.js?316b76f7";
import { chance, level, mix, reach, smooth, view } from "./flood-space.js?316b76f7";
import { FOOT, MID, STRIDE, THICK, WITH_CITY, town } from "./flood-town.js?316b76f7";
import { HEAD, plate, program, WHOLE } from "./stage.js?316b76f7";
import { COUNT, KEY, LIGHT, windows } from "./windows/windows.js?316b76f7";
export { stream } from "./flood-stream.js?316b76f7";
/** The product that stands there first; its place in the block is fixed by the plan. */
const HERO = (3 + 9) % 12;
/** What a window is when it is too small for a picture. Its whole light would be a grey for most of them, since a page is
    mostly paper; from far the eye keeps the colour it would name it by, so that weighs more. */
const OWN = LIGHT.map((light, k) => {
    const c = light.map((l, i) => 0.25 * l + 0.75 * KEY[k][i]), grey = 0.25 * c[0] + 0.6 * c[1] + 0.15 * c[2];
    return c.map((v) => Math.max(0, grey + (v - grey) * 1.25));
});
/** Half the plan's width that the map of light takes in, and its side in texels. */
const PLAN = 1100;
const MAP = 1024;
// ---- What all of it shares -------------------------------------------------------------------------------------------
const PLACE = `
uniform mat4 uView; uniform vec3 uEye; uniform float uT, uMirror; uniform sampler2D uGlow;
uniform vec4 uBlock; uniform vec3 uBlockLight; uniform float uMist, uBetween; uniform vec3 uNight;
const vec2 MID = vec2(${MID[0].toFixed(3)}, ${MID[2].toFixed(3)});
/** When the city lights up here: from the block outward, over the near half on the kick at 140, over the rest at 150. */
float wave(vec2 at) { float d = length(at); return d < 640. ? 139.5 + 3.6 * d / 640. : 149.4 + 3. * (d - 640.) / 800.; }
float lit(float since) { return since <= 0. ? 0. : smoothstep(0., .7, since) * (1. + 1.1 * exp(-since * .6)); }
/** The light that lies on the plan here. */
vec3 glow(vec2 at) {
  vec2 uv = (at - MID) / ${(2 * PLAN).toFixed(1)} + .5, e = smoothstep(vec2(.5), vec2(.46), abs(uv - .5));
  return textureLod(uGlow, uv, 0.).rgb * e.x * e.y * lit(uT - wave(at));
}
/** What the air between two places adds, and in .a how much gets through it. It is thickest on the water. Clean air gives
    back blue light far more readily than red, so over a street of every colour the night is blue, and black higher up;
    in the mist that lies over the whole city all of them come back. */
const float TALL = 26.;
vec4 air(vec3 from, vec3 to, int most) {
  vec3 way = to - from; float far = length(way); vec3 dir = way / far;
  // Only the low layer holds any mist worth counting.
  float top = 110., s0 = 0., s1 = far;
  if (from.y > top) s0 = min(far, (from.y - top) / max(-dir.y, 1e-4)); else if (dir.y > 1e-4) s1 = min(far, (top - from.y) / dir.y);
  vec3 sum = vec3(0); float through = 1., was = 0.;
  if (s1 > s0 && uT > 139.2) { int steps = from.y > top ? 4 : most; for (int k = 0; k < steps; k++) {
    // Steps grow with the distance, since what is near is seen near.
    float a = (float(k) + 1.) / float(steps); a = mix(a, a * a, .75); float s = (s1 - s0) * mix(was, a, uBetween), ds = (s1 - s0) * (a - was); was = a;
    vec3 p = from + dir * (s0 + s); float thick = uMist * exp(-max(p.y, 0.) / TALL);
    float stops = exp(-thick * ds); sum += through * (1. - stops) * glow(p.xz) * 1.5; through *= stops;
  } }
  // The first block stands alone before the city is lit; its glow in the mist has an exact sum along the line.
  vec3 b = uBlock.xyz - from; float s = dot(b, dir), d = sqrt(max(dot(b, b) - s * s, 0.) + uBlock.w);
  sum += uBlockLight * (atan((far - s) / d) + atan(s / d)) / d;
  return vec4(sum * uNight, through);
}`;
const PANE = `
layout(location = 0) in vec3 aAt; layout(location = 1) in vec2 aFace; layout(location = 2) in uvec4 aKind;
/** Since when this one is lit. In the city the large ones come first and the small ones patter in after them. */
float since() { return aKind.z < ${WITH_CITY}u ? uT - (aKind.z == 0u ? 99. : 99.6 + 10. * float(aKind.z) + float(aKind.w) / 700.) : uT - wave(aAt.xz) - (aKind.y > 2u ? 0. : float(aKind.w) / 480.); }
/** How bright a window is: one to read by when it is close, one that carries when it is far. */
float strength(float far) { return mix(mix(1.08, 2.7, smoothstep(5., 260., far)), 4.4, smoothstep(600., 1500., far)); }
vec2 halfOf(float wide) { vec2 room = vec2(1.7, 1.) * wide - .1; float w = min(room.x, room.y * 1.77778) * .5; return vec2(w, w * .5625); }`;
// ---- The windows near enough to have a shape --------------------------------------------------------------------------
const NEAR = `${HEAD}${PLACE}${PANE}
out vec2 vP; out vec3 vAt; out vec4 vAir; flat out vec3 vOut, vOwn; flat out vec2 vHalf; flat out float vWhich, vShine, vFirst, vNamed; uniform float uScale; uniform vec3 uOwn[${COUNT}];
void main() {
  vec2 k = vec2(gl_VertexID & 1, gl_VertexID >> 1); float wide = float(aKind.y);
  vec3 right = vec3(aFace.x, 0., -aFace.y), eye = vec3(uEye.x, uEye.y * uMirror, uEye.z); vOut = vec3(aFace.y, 0., aFace.x);
  // Its back, or a dark one that is too far to be seen, need no work.
  if (dot(vOut, eye - aAt) < 0. || (uT < 139. && distance(eye, aAt) > 90.)) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vP = (k - .5) * vec2(1.7, 1.) * wide; vHalf = halfOf(wide); vWhich = float(aKind.x); vFirst = aKind.z == 0u ? 1. : 0.;
  vAt = aAt + right * vP.x + vec3(0., vP.y, 0.);
  vShine = lit(since()) * strength(distance(uEye, aAt));
  vAir = air(eye, vAt, 4);
  gl_Position = uView * vec4(vAt.x, vAt.y * uMirror, vAt.z, 1.);
  // As it gets too small to read it turns, little by little, into its one colour.
  vOwn = uOwn[aKind.x]; vNamed = .7 * smoothstep(120., 14., 2. * vHalf.x * uScale / max(distance(eye, aAt), .1));
}`;
const NEARLY = `${HEAD}precision highp sampler2DArray;
${PLACE.replace("uniform mat4 uView;", "")}
in vec2 vP; in vec3 vAt; in vec4 vAir; flat in vec3 vOut, vOwn; flat in vec2 vHalf; flat in float vWhich, vShine, vFirst, vNamed;
uniform sampler2DArray uPanes; uniform sampler2D uHero; uniform float uHas; out vec4 c;
void main() {
  float r = vHalf.x * .026; vec2 q = abs(vP) - vHalf + r;
  float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r, soft = max(fwidth(edge), 1e-5), is = clamp(.5 - edge / soft, 0., 1.);
  vec2 uv = vP / (2. * vHalf) + .5;
  vec3 seen = texture(uPanes, vec3(uv, vWhich)).rgb, rim = seen; vec2 dx = dFdx(uv), dy = dFdy(uv);
  if (vFirst > .5 && uHas > .5) seen = textureGrad(uHero, uv, dx, dy).rgb;
  seen = mix(seen, vOwn, vNamed);
  // Its light at the rim, spread by the glass: on the glass's own edge, and on the dark wall behind it.
  if (vNamed < .69) rim = textureLod(uPanes, vec3(clamp(uv, .02, .98), vWhich), 4.5).rgb;
  float bevel = smoothstep(.016, .004, abs(edge + .009)) * smoothstep(14., 3., length(uEye - vAt));
  vec3 eye = vec3(uEye.x, uEye.y * uMirror, uEye.z), v = normalize(vAt - eye), back = reflect(v, vOut);
  float grazing = .035 + .965 * pow(1. - abs(dot(v, vOut)), 5.);
  // The glass shows the other side of the street, as the soft light it is from here.
  vec3 other = glow(vAt.xz + back.xz * 24.) * exp(-max(vAt.y + back.y * 24., 0.) / 30.);
  vec3 glass = seen * vShine * (1. - grazing) + rim * vShine * bevel * .55 + other * grazing * .3 + vec3(.0012, .0015, .0028);
  vec3 wall = (rim * vShine * .42 * exp(-max(edge, 0.) / .013) + glow(vAt.xz + vOut.xz * 6.) * vec3(.008, .01, .05));
  c = vec4(mix(wall, glass, is) * vAir.a + vAir.rgb, 1.);
}`;
// ---- The ones too small for a shape -----------------------------------------------------------------------------------
const FAR = `${HEAD}${PLACE}${PANE}
uniform mat4 uNext; uniform float uLeast; uniform vec2 uHalf; uniform vec3 uOwn[${COUNT}];
flat out vec4 vSides; flat out vec2 vRun; flat out vec3 vShine, vOwn; flat out float vPicture, vWhich, vFine;
float area(vec2 a, vec2 b) { return abs(a.x * b.y - a.y * b.x); }
void main() {
  vec3 eye = vec3(uEye.x, uEye.y * uMirror, uEye.z), v = aAt - eye; float far = length(v); v /= far;
  gl_Position = uView * vec4(aAt.x, aAt.y * uMirror, aAt.z, 1.);
  float on = lit(since());
  if (dot(v, vec3(aFace.y, 0., aFace.x)) >= 0. || on <= 0. || any(greaterThan(abs(gl_Position.xy), vec2(gl_Position.w * 1.02)))) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; return; }
  // Its two sides as they lie in the picture, in pixels: a point is cut to exactly the shape the window has from here, so
  // it cannot be told where windows end and points begin. Never thinner than a pixel, and then so much fainter.
  vec2 half_ = halfOf(float(aKind.y)), at = gl_Position.xy / gl_Position.w; vec4 across = uView * vec4(aFace.x * half_.x, 0., -aFace.y * half_.x, 0.), up = uView * vec4(0., half_.y * uMirror, 0., 0.);
  vec2 a = 2. * (across.xy - at * across.w) / gl_Position.w * uHalf, b = 2. * (up.xy - at * up.w) / gl_Position.w * uHalf; float is = area(a, b), wide = length(a), high = length(b);
  if (is < 2.6 * max(wide, high)) { a = vec2(max(is / high, uLeast), 0.); b = vec2(0., max(high, uLeast)); }
  // Between this moment and the next it runs a little way across the picture; it is drawn over all of that way.
  vec4 next = uNext * vec4(aAt.x, aAt.y * uMirror, aAt.z, 1.); vRun = (next.xy / next.w - at) * uHalf; vRun *= min(1., 60. / max(length(vRun), 1e-3));
  gl_PointSize = max(abs(a.x) + abs(b.x) + abs(vRun.x), abs(a.y) + abs(b.y) + abs(vRun.y));
  vSides = vec4(a, b); vWhich = float(aKind.x); vFine = log2(640. / wide); vOwn = uOwn[aKind.x]; vPicture = .3 + .7 * smoothstep(7., 60., wide); vPicture *= smoothstep(2.5, 7., high);
  vShine = vec3(on * strength(far) * is / (area(a, b) + area(vRun, a) + area(vRun, b)) * exp(-uMist * TALL * (1. - exp(-aAt.y / TALL) * .5) / max(abs(v.y), .04)));
}`;
const FARTHER = `${HEAD}precision highp sampler2DArray;
flat in vec4 vSides; flat in vec2 vRun; flat in vec3 vShine, vOwn; flat in float vPicture, vWhich, vFine; uniform sampler2DArray uPanes; out vec4 c;
void main() {
  vec2 a = vSides.xy, b = vSides.zw, q = (gl_PointCoord - .5) * vec2(1., -1.) * max(abs(a.x) + abs(b.x) + abs(vRun.x), abs(a.y) + abs(b.y) + abs(vRun.y));
  q -= vRun * clamp(dot(q, vRun) / max(dot(vRun, vRun), 1e-6), -.5, .5);
  vec2 p = vec2(q.x * b.y - q.y * b.x, a.x * q.y - a.y * q.x) / (a.x * b.y - a.y * b.x); if (max(abs(p.x), abs(p.y)) > .5) discard;
  vec3 seen = vPicture > 0. ? mix(vOwn, textureLod(uPanes, vec3(p + .5, vWhich), vFine).rgb, vPicture) : vOwn;
  c = vec4(seen * vShine, 0.);
}`;
// ---- The walls' dark bodies, which hide what is behind them ------------------------------------------------------------
const BODY = `${HEAD}${PLACE}
layout(location = 0) in vec4 aWall; layout(location = 1) in float aHigh; out vec4 vAir; out vec3 vAt;
void main() {
  // The fourteen corners of a box as one strip.
  int b = 1 << gl_VertexID; vec3 k = vec3((0x287a & b) != 0, (0x02af & b) != 0, (0x31e3 & b) != 0);
  float x = (k.x - .5) * 13.5, z = (k.z - .5) * ${(THICK - 0.08).toFixed(3)};
  vAt = vec3(aWall.x + aWall.z * x + aWall.w * z, k.y * aHigh + ${(FOOT * 0.4).toFixed(3)}, aWall.y - aWall.w * x + aWall.z * z);
  vec3 eye = vec3(uEye.x, uEye.y * uMirror, uEye.z);
  vAir = air(eye, vAt, 5);
  gl_Position = uView * vec4(vAt.x, vAt.y * uMirror, vAt.z, 1.);
}`;
const BODILY = `${HEAD}${PLACE.replace("uniform mat4 uView;", "")}
in vec4 vAir; in vec3 vAt; out vec4 c;
void main() { c = vec4((glow(vAt.xz) * vec3(.004, .005, .03) + vec3(.0002, .0002, .0009)) * vAir.a + vAir.rgb, 1.); }`;
// ---- The water, and the sky over it -----------------------------------------------------------------------------------
const WATER = `${HEAD}${PLACE}
in vec2 vUv; uniform vec3 uX, uY, uZ; uniform vec3 uLens; uniform sampler2D uTurned, uRipple; uniform float uMirrored, uCalm; out vec4 c;
void main() {
  vec2 s = (vUv * 2. - 1.) + uLens.yz; vec3 dir = normalize(uX * s.x * uLens.x * ${(16 / 9).toFixed(6)} + uY * s.y * uLens.x - uZ);
  if (dir.y > -.0004) { c = vec4(air(uEye, uEye + dir * 5000., 5).rgb + vec3(.0006, .0009, .0024) * exp(-max(dir.y, 0.) * 5.), 1.); return; }
  float far = -uEye.y / dir.y; vec3 at = uEye + dir * far;
  // From high up it is only a dark floor with light in it, and beyond the last walls there is nothing at all, but for the
  // air over the city, as long as we are still in it.
  if (uMirrored < .001) {
    if (distance(at.xz, MID) > 1250.) { c = vec4(uEye.y < 200. ? air(uEye, at, 5).rgb * smoothstep(200., 110., uEye.y) : vec3(0), 1.); return; }
    vec3 lit_ = glow(at.xz); vec4 mist = air(uEye, at, 4); float face = -dir.y, mirror = .05 + .95 * pow(1. - face, 5.);
    c = vec4(lit_ * (.35 * mirror * mix(vec3(.25, .3, 1.), vec3(1), uNight.x) + vec3(.004, .007, .024)) * mist.a + mist.rgb, 1.); return;
  }
  // Two sheets of ripples, one a hand long and one as long as a boat, both going their own way.
  vec2 dx = dFdx(at.xz), dy = dFdy(at.xz);
  vec2 tilt = textureGrad(uRipple, at.xz / 5.3 + uT * vec2(.0009, .0021), dx / 5.3, dy / 5.3).xy * .55
            + textureGrad(uRipple, at.zx / 41. - uT * vec2(.0011, .0004), dx.yx / 41., dy.yx / 41.).xy;
  vec3 n = normalize(vec3(tilt.x * uCalm, 1., tilt.y * uCalm)), up = reflect(dir, n); up.y = abs(up.y);
  float face = max(dot(-dir, n), 0.), mirror = .05 + .95 * pow(1. - face, 5.);
  vec3 seen = vec3(0);
  if (uMirrored > .001) {
    // Where the turned-over city stands in that direction. What is reflected is about as far behind the water as we are
    // before it, so the ripples draw it out toward us, more the farther it is.
    float reach = clamp(far * .8, .6, 60.);
    // Before the city is there, there is only the one wall, and its distance is known.
    reach = mix(min(reach, (at.z - ${(THICK / 2).toFixed(2)}) / max(-up.z, .05)), reach, smoothstep(131., 139., uT));
    for (int k = 0; k < 3; k++) {
      float rough = (float(k) + uBetween - 1.5) * .42 * uCalm; vec3 to = up; to.y = max(to.y * (1. + rough * 1.6) , .001);
      vec3 q = at + normalize(to) * reach; vec4 on = uView * vec4(q.x, -q.y, q.z, 1.);
      vec2 uv = on.xy / on.w * .5 + .5; seen += min(textureLod(uTurned, uv, 1.2).rgb, 12.) * .3333;
    }
    // As we rise, every colour there is runs together in it; the night keeps the blue of them.
    seen *= uMirrored * mix(vec3(.3, .42, 1.25), vec3(1), smoothstep(.45, 1., uMirrored));
  }
  seen += glow(at.xz + up.xz * 30.) * .35 * (1. - uMirrored);
  // A little of the light goes in and comes back up out of the deep.
  vec3 deep = glow(at.xz) * vec3(.002, .004, .024);
  vec4 mist = air(uEye, at, 5);
  c = vec4((seen * mirror + deep * (1. - mirror)) * mist.a + mist.rgb, 1.);
}`;
// ---- The other cities --------------------------------------------------------------------------------------------------
// From far enough ours is one of many. They are its own plan seen from outside, each turned, sized and coloured its own way.
const OTHER = `${HEAD}uniform mat4 uView; uniform vec3 uEye; uniform float uT, uScale; layout(location = 0) in vec4 aAt; layout(location = 1) in vec4 aTurn; out vec2 vUv; flat out float vOn, vKind;
void main() {
  vec2 k = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vUv = k * .5 + .5; vKind = aTurn.w;
  vec3 n = normalize(aTurn.xyz), x = normalize(cross(n, vec3(.31, .2, .93))), y = cross(n, x);
  vOn = smoothstep(0., 1.4, uT - 150.4 - 3. * fract(aTurn.w * 5.7));
  // Never smaller than a point, and then as much fainter as it is larger than it should be.
  vec4 at = uView * vec4(aAt.xyz, 1.); float px = aAt.w * uScale / at.w, large = max(1., 1.6 / px); vOn /= large * large;
  // Ours stands on black water, and hides what is behind it.
  vec3 way = aAt.xyz - uEye; vec2 on = uEye.xz - way.xz * uEye.y / way.y - vec2(${MID[0].toFixed(1)}, ${MID[2].toFixed(1)}); if (way.y < 0. && length(on) < 1040.) vOn = 0.;
  gl_Position = uView * vec4(aAt.xyz + (x * k.x + y * k.y) * aAt.w * large, 1.);
}`;
const OTHERLY = `${HEAD}in vec2 vUv; flat in float vOn, vKind; uniform sampler2D uPlan; out vec4 c;
void main() { vec3 l = texture(uPlan, vUv).rgb * smoothstep(1., .9, length(vUv * 2. - 1.)) * vOn * 1.5; int k = int(vKind * 3.); c = vec4(k == 0 ? l : k == 1 ? l.gbr : l.brg, 0.); }`;
// ---- The light on the plan -------------------------------------------------------------------------------------------
const FALL = `${HEAD}layout(location = 0) in vec3 aAt; layout(location = 1) in vec2 aFace; layout(location = 2) in uvec4 aKind;
uniform vec3 uLight[${COUNT}]; flat out vec3 vLight;
void main() { float wide = float(aKind.y); vec2 at = aAt.xz + aFace.yx * 3.; vec3 own = uLight[aKind.x]; vLight = max(mix(vec3(dot(own, vec3(.3, .6, .1))), own, 1.6), 0.) * wide * wide * 1.44 / ${((2 * PLAN) / MAP) ** 2};
  gl_Position = vec4((at - vec2(${MID[0].toFixed(3)}, ${MID[2].toFixed(3)})) / ${PLAN.toFixed(1)}, 0., 1.); gl_PointSize = 1.; }`;
const FALLEN = `${HEAD}flat in vec3 vLight; out vec4 c; void main() { c = vec4(vLight, 1.); }`;
const SPREAD = `${HEAD}in vec2 vUv; uniform sampler2D uFrom; uniform vec2 uPx; uniform float uShare; out vec4 c;
void main() { vec3 s = vec3(0); for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { float w = float((3 - abs(x)) * (3 - abs(y))) / 81.; s += texture(uFrom, vUv + vec2(x, y) * uPx).rgb * w; } c = vec4(s * uShare, 1.); }`;
// ---- The camera -------------------------------------------------------------------------------------------------------
/** The camera heaves between the kicks and lands on them, so what each kick lights stands still to be seen. */
const heaved = (t, hard) => { const p = t / 10; return 10 * (p - (hard * Math.sin(2 * Math.PI * p)) / (2 * Math.PI)); };
const path = (points) => { const [x, y, z] = [1, 2, 3].map((k) => reach(points.map((p) => [p[0], p[k]]))); return (t) => [x(t), y(t), z(t)]; };
const EYE = path([
    [92, -0.85, 0.44, 3.6], [100, -0.85, 0.44, 3.6], [104, -0.83, 0.46, 3.85], [110, -0.1, 0.8, 5.5], [120, 0.7, 1.5, 8.3], [130, 2.2, 3.2, 12.6],
    [134, 9, 3.8, 16.5], [138, 27, 4.2, 20.5], [142, 35, 4.8, 22], [144, 51, 13, 26], [146, 108, 72, 72], [148, 195, 235, 235], [150, 240, 500, 420], [152.5, 260, 860, 640], [156, 330, 1420, 1090], [160, 470, 2350, 1850],
]);
const AT = path([
    [92, -0.85, 0.47, 0], [100, -0.85, 0.47, 0], [104, -0.83, 0.5, 0], [110, 0, 0.93, 0], [120, 0, 1.75, 0], [130, -0.5, 3.5, 0],
    [134, -3, 4.4, 1], [138, -13, 6.2, 2], [142, -24, 8.4, 2], [144, -40, 6, -8], [146, -62, 0, -60], [148, -84, 0, -180], [150, -100, 0, -300], [152.5, MID[0], 0, -385], [156, MID[0], 0, MID[2]], [160, MID[0], 0, MID[2]],
]);
const LENS = level([[96, 28], [100, 28], [104, 28.5], [110, 32], [120, 39], [130, 50], [137, 66], [143, 74], [147, 70], [150, 60], [155, 50], [160, 46]]);
const ROLL = level([[96, 0], [130, 0], [137, -3], [142, -9], [146, -14], [150, 0], [155, 14], [160, 22]]);
export function camera(frame) {
    const t = frame < 101 ? 100 : heaved(frame, 0.72 * smooth(146, 141, frame)), eye = EYE(t), at = AT(t), far = Math.hypot(eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]);
    return { eye, at, lens: LENS(t), roll: ROLL(t), near: Math.min(far * 0.04, 0.3 + eye[1] * 0.25), far: 600000 };
}
/** The moments of one picture: more where near things fly past. */
const moments = (frame) => (frame < 104 ? 8 : frame < 142 ? 10 : frame < 149 ? 26 : 10);
/** Where we are thrown up out of the street, the shutter is open for a fifth of a frame and not for half: every
    window stays a window, and the eye gets the speed in full. */
const shut = (t) => { const frame = Math.floor(t); return frame + (t - frame) * mix(1, 0.3, smooth(137, 142, frame)); };
// ---- The scene -------------------------------------------------------------------------------------------------------
export default async function (gl) {
    const panes = await windows(gl), plan = town(), word = but(gl);
    await panes.ready([HERO]);
    const programs = { other: program(gl, OTHER, OTHERLY), near: program(gl, NEAR, NEARLY), far: program(gl, FAR, FARTHER), body: program(gl, BODY, BODILY), water: program(gl, WHOLE.replace("0., 1.)", "1., 1.)"), WATER) };
    const bare = gl.createVertexArray(), own = new Float32Array(OWN.flat());
    // The large windows are always drawn whole and are kept apart; the rest are drawn whole only near the camera.
    const all = new Uint8Array(plan.panes), wide = (i) => all[i * STRIDE + 17];
    const large = new Uint8Array(plan.count * STRIDE), small = new Uint8Array(plan.count * STRIDE);
    let [larges, smalls] = [0, 0];
    const modules = plan.modules.map((m) => {
        const first = smalls;
        for (let i = m.first; i < m.first + m.count; i++) {
            const one = all.subarray(i * STRIDE, (i + 1) * STRIDE);
            if (wide(i) >= 4)
                large.set(one, larges++ * STRIDE);
            else
                small.set(one, smalls++ * STRIDE);
        }
        return { ...m, first, count: smalls - first };
    });
    const lay = (data, each) => {
        const made = gl.createVertexArray(), buffer = gl.createBuffer();
        gl.bindVertexArray(made);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        if (typeof data === "number")
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        else
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        for (let k = 0; k < 3; k++)
            (gl.enableVertexAttribArray(k), gl.vertexAttribDivisor(k, each));
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE, 0);
        gl.vertexAttribPointer(1, 2, gl.SHORT, true, STRIDE, 12);
        gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, STRIDE, 16);
        gl.bindVertexArray(bare);
        return { lay: made, buffer };
    };
    const MOST = 160_000, picked = new Uint8Array(MOST * STRIDE);
    const [points, big, near, every] = [lay(small.subarray(0, smalls * STRIDE), 0), lay(large.subarray(0, larges * STRIDE), 1), lay(MOST * STRIDE, 1), lay(all, 0)];
    const walls = gl.createVertexArray();
    gl.bindVertexArray(walls);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, plan.walls, gl.STATIC_DRAW);
    for (const [k, n, from] of [[0, 4, 0], [1, 1, 16]])
        (gl.enableVertexAttribArray(k), gl.vertexAttribPointer(k, n, gl.FLOAT, false, 20, from), gl.vertexAttribDivisor(k, 1));
    gl.bindVertexArray(bare);
    const { glow, seen } = fall(gl, every.lay, plan.count, bare), ripple = ripples(gl);
    const others = gl.createVertexArray(), far = cities();
    gl.bindVertexArray(others);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, far, gl.STATIC_DRAW);
    for (const k of [0, 1])
        (gl.enableVertexAttribArray(k), gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, k * 16), gl.vertexAttribDivisor(k, 1));
    gl.bindVertexArray(bare);
    gl.deleteVertexArray(every.lay);
    gl.deleteBuffer(every.buffer);
    // What the first block sends out, as its windows come on.
    const block = [];
    const f = new Float32Array(plan.panes);
    for (let i = 0; i < plan.count; i++)
        if (all[i * STRIDE + 18] < WITH_CITY)
            block.push({ when: all[i * STRIDE + 18], at: [f[i * 5], f[i * 5 + 1], f[i * 5 + 2]], light: OWN[all[i * STRIDE + 16]] });
    const lit = (since) => (since <= 0 ? 0 : smooth(0, 0.7, since) * (1 + 1.1 * Math.exp(-since * 0.6)));
    // The world upside down, at half the size, for the water to look into.
    let turned = null;
    const fit = ([w, h]) => {
        const size = [Math.ceil(w / 2), Math.ceil(h / 2)];
        if (turned && turned.size[0] === size[0] && turned.size[1] === size[1])
            return turned;
        if (turned)
            (gl.deleteTexture(turned.texture), gl.deleteFramebuffer(turned.to));
        const texture = gl.createTexture(), to = gl.createFramebuffer(), store = gl.createRenderbuffer();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA16F, ...size);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
            gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.bindFramebuffer(gl.FRAMEBUFFER, to);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        gl.bindRenderbuffer(gl.RENDERBUFFER, store);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, ...size);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, store);
        return (turned = { texture, to, size });
    };
    // Once a picture: which pieces of wall are near enough to be drawn whole, and which are in view at all.
    let sorted = { key: "", near: 0, runs: [], close: [] };
    const sort = (frame, [w, h]) => {
        const key = `${frame} ${w} ${h}`;
        if (sorted.key === key)
            return sorted;
        const cam = camera(frame + 0.25), v = view(cam, w / h, [0, 0], [w, h]), whole = frame < 138 ? 60 : (0.8 * v.long * h) / 11, side = 1 / Math.hypot(1, v.long * (h / w)), sideY = 1 / Math.hypot(1, v.long);
        // Of what is only points, the ones within reach of the mirror are listed by themselves too.
        const runs = [], close = [];
        const list = (to, m) => { const last = to[to.length - 1]; if (last && last[0] + last[1] === m.first)
            last[1] += m.count;
        else
            to.push([m.first, m.count]); };
        let many = 0;
        for (const m of modules) {
            const [x, y, z] = [m.x - v.eye[0], m.y - v.eye[1], m.z - v.eye[2]], far = Math.hypot(x, y, z), round = m.round + 1 + far * 0.03;
            const deep = -(x * v.z[0] + y * v.z[1] + z * v.z[2]), over = Math.abs(x * v.x[0] + y * v.x[1] + z * v.x[2]), up = x * v.y[0] + y * v.y[1] + z * v.y[2];
            // A face that looks away from us, all of it.
            if (x * m.sin + z * m.cos > round)
                continue;
            if (deep < -round || over * v.long * (h / w) * side - deep * side > round)
                continue;
            // The mirror sees what stands above the picture's upper edge, so only what is far below is let go.
            if (Math.abs(up) * v.long * sideY - deep * sideY > round + 2 * v.eye[1] + m.y * 2)
                continue;
            if (far - m.round < whole && many + m.count <= MOST)
                (picked.set(small.subarray(m.first * STRIDE, (m.first + m.count) * STRIDE), many * STRIDE), (many += m.count));
            else if (list(runs, m), far < 420)
                list(close, m);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, near.buffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, picked.subarray(0, many * STRIDE));
        return (sorted = { key, near: many, runs, close });
    };
    const bind = (unit, kind, texture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, texture); };
    const hero = () => panes.large(HERO);
    let blank = null;
    return {
        moments: (frame) => (frame < 160 ? moments(frame) : word.moments(frame)),
        taken: (frame) => (frame < 160 ? { spill: 0.06 } : word.taken(frame)),
        draw(ask) {
            if (ask.t >= 160)
                return word.draw(ask);
            const { t: when, size, shift } = ask;
            const t = shut(when), cam = camera(t), v = view(cam, size[0] / size[1], shift, size), now = sort(Math.floor(t), size), scale = v.long * size[1] * 0.5;
            const later = camera(shut(when + 0.5 / moments(Math.floor(when)))), next = view(later, size[0] / size[1], shift, size);
            const to = gl.getParameter(gl.FRAMEBUFFER_BINDING);
            let [flux, sum] = [[0, 0, 0], [0, 0, 0]], weight = 0;
            for (const w of block) {
                const on = lit(w.when ? t - 99.7 - 10 * w.when : t - 99) * 1.44;
                w.light.forEach((l, k) => (flux[k] += l * on));
                w.at.forEach((p, k) => (sum[k] += p * on));
                weight += on;
            }
            const alone = 1 - 0.85 * smooth(134, 142, t), middle = sum.map((s) => s / Math.max(weight, 1e-6));
            const share = (p, mirror, matrix = v) => {
                p.use();
                gl.uniformMatrix4fv(p.at("uView"), false, matrix.matrix);
                gl.uniform3f(p.at("uEye"), ...v.eye);
                gl.uniform1f(p.at("uT"), t);
                gl.uniform1f(p.at("uMirror"), mirror);
                gl.uniform4f(p.at("uBlock"), middle[0], middle[1], middle[2] + 0.4, 0.25 + weight * 0.18);
                gl.uniform3f(p.at("uBlockLight"), ...flux.map((l) => (l * 0.0016 * alone) / (1 + weight * 0.02)));
                const day = smooth(147, 152, t);
                gl.uniform3f(p.at("uNight"), mix(0.1, 0.62, day), mix(0.13, 0.72, day), mix(1.05, 1.1, day));
                gl.uniform1f(p.at("uMist"), mix(0.0008, 0.003, smooth(143, 152, t)));
                // Each moment looks at the air in other places between its steps, so the steps do not show.
                gl.uniform1f(p.at("uBetween"), ((t * 97.31) % 1 + shift[0] + 1) % 1);
                bind(0, gl.TEXTURE_2D, glow);
                gl.uniform1i(p.at("uGlow"), 0);
            };
            const city = (mirror, height, between) => {
                gl.enable(gl.DEPTH_TEST);
                gl.depthFunc(gl.LEQUAL);
                gl.depthMask(true);
                share(programs.body, mirror);
                gl.bindVertexArray(walls);
                gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 14, plan.walls.length / 5);
                share(programs.near, mirror);
                bind(1, gl.TEXTURE_2D_ARRAY, panes.small);
                gl.uniform1i(programs.near.at("uPanes"), 1);
                gl.uniform3fv(programs.near.at("uOwn"), own);
                gl.uniform1f(programs.near.at("uScale"), (scale * height) / size[1]);
                const close = hero();
                blank ??= glow;
                bind(2, gl.TEXTURE_2D, close ?? blank);
                gl.uniform1i(programs.near.at("uHero"), 2);
                gl.uniform1f(programs.near.at("uHas"), close ? 1 : 0);
                if (now.near)
                    (gl.bindVertexArray(near.lay), gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, now.near));
                gl.bindVertexArray(big.lay);
                gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, larges);
                between?.();
                if (t >= 139) {
                    share(programs.far, mirror);
                    bind(1, gl.TEXTURE_2D_ARRAY, panes.small);
                    gl.uniform1i(programs.far.at("uPanes"), 1);
                    gl.uniform1f(programs.far.at("uLeast"), 1.25);
                    gl.uniform3fv(programs.far.at("uOwn"), own);
                    gl.uniformMatrix4fv(programs.far.at("uNext"), false, next.matrix);
                    gl.uniform2f(programs.far.at("uHalf"), (height * size[0]) / size[1] / 2, height / 2);
                    gl.depthMask(false);
                    gl.enable(gl.BLEND);
                    gl.blendFunc(gl.ONE, gl.ONE);
                    gl.bindVertexArray(points.lay);
                    for (const [first, count] of mirror < 0 ? now.close : now.runs)
                        gl.drawArrays(gl.POINTS, first, count);
                    gl.disable(gl.BLEND);
                    gl.depthMask(true);
                }
                gl.bindVertexArray(bare);
            };
            const mirrored = 1 - smooth(18, 55, v.eye[1]);
            const pool = fit(size);
            gl.bindFramebuffer(gl.FRAMEBUFFER, to);
            // Where there are many moments they lie so close that two can share what the water shows.
            const many = moments(Math.floor(when)), nth = Math.floor((when % 1) * 2 * many);
            if (mirrored > 0 && (many < 20 || nth % 2 === 0)) {
                gl.bindFramebuffer(gl.FRAMEBUFFER, pool.to);
                gl.viewport(0, 0, ...pool.size);
                gl.clearColor(0, 0, 0, 1);
                gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
                city(-1, pool.size[1]);
                bind(3, gl.TEXTURE_2D, pool.texture);
                gl.generateMipmap(gl.TEXTURE_2D);
                gl.bindFramebuffer(gl.FRAMEBUFFER, to);
                gl.viewport(0, 0, ...size);
            }
            // The water and the sky fill what the walls leave open; what shines without a shape comes last, on top of them.
            city(1, size[1], () => {
                gl.depthMask(false);
                share(programs.water, 1);
                const p = programs.water;
                gl.uniform3f(p.at("uX"), ...v.x);
                gl.uniform3f(p.at("uY"), ...v.y);
                gl.uniform3f(p.at("uZ"), ...v.z);
                gl.uniform3f(p.at("uLens"), 1 / v.long, (2 * -shift[0]) / size[0], (2 * -shift[1]) / size[1]);
                bind(3, gl.TEXTURE_2D, pool.texture);
                gl.uniform1i(p.at("uTurned"), 3);
                bind(4, gl.TEXTURE_2D, ripple);
                gl.uniform1i(p.at("uRipple"), 4);
                gl.uniform1f(p.at("uMirrored"), mirrored);
                gl.uniform1f(p.at("uCalm"), mix(0.035, 0.07, smooth(110, 138, t)));
                gl.bindVertexArray(bare);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
                gl.depthMask(true);
            });
            if (t > 150) {
                programs.other.use();
                gl.uniformMatrix4fv(programs.other.at("uView"), false, v.matrix);
                gl.uniform1f(programs.other.at("uT"), t);
                gl.uniform1f(programs.other.at("uScale"), scale);
                gl.uniform3f(programs.other.at("uEye"), ...v.eye);
                bind(0, gl.TEXTURE_2D, seen);
                gl.uniform1i(programs.other.at("uPlan"), 0);
                gl.depthMask(false);
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.ONE, gl.ONE);
                gl.bindVertexArray(others);
                gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, far.length / 8);
                gl.bindVertexArray(bare);
                gl.disable(gl.BLEND);
                gl.depthMask(true);
            }
            gl.activeTexture(gl.TEXTURE0);
        },
    };
}
/** Where the other cities are, how large, how they lie. They hang together in threads and leave great holes, as such
    things do; most are so far that they are only points. */
function cities() {
    const rnd = chance(11), out = [], node = Array.from({ length: 26 }, () => { const a = rnd() * 6.2832, y = rnd() * 2 - 1, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; });
    while (out.length < 5200 * 8) {
        // A place between two neighbours of the net, and a little off the line.
        const a = node[Math.floor(rnd() * node.length)], b = node.map((n) => ({ n, d: Math.hypot(n[0] - a[0], n[1] - a[1], n[2] - a[2]) })).sort((p, q) => p.d - q.d)[1 + Math.floor(rnd() * 3)].n;
        const along = rnd(), loose = 0.05 + 0.3 * rnd() ** 3, [x, y, z] = [0, 1, 2].map((k) => mix(a[k], b[k], along) + (rnd() + rnd() - 1) * loose), l = Math.hypot(x, y, z) || 1;
        const far = 34000 + 420000 * rnd() ** 0.55;
        out.push(MID[0] + (x / l) * far, (y / l) * far, MID[2] + (z / l) * far, 700 + 900 * rnd() ** 3, rnd() - 0.5, rnd() * 0.9 + 0.1, rnd() - 0.5, rnd());
    }
    return new Float32Array(out);
}
/** Lets the light of every window fall on the plan, and spreads it: near a wall it is bright, and a little goes far. */
function fall(gl, every, count, bare) {
    const drop = program(gl, FALL, FALLEN), spread = program(gl, WHOLE, SPREAD), was = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    const steps = Array.from({ length: 8 }, (_, k) => plate(gl, [MAP >> k, MAP >> k])), sums = steps.map((s) => plate(gl, s.size));
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, steps[0].to);
    gl.viewport(0, 0, MAP, MAP);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    drop.use();
    gl.uniform3fv(drop.at("uLight"), new Float32Array(OWN.flat()));
    gl.bindVertexArray(every);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.bindVertexArray(bare);
    gl.disable(gl.BLEND);
    // The plan as it falls is also what the city looks like from very far.
    const seen = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, seen);
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(MAP) + 1, gl.RGBA16F, MAP, MAP);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, MAP, MAP);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const more = gl.getExtension("EXT_texture_filter_anisotropic");
    if (more)
        gl.texParameterf(gl.TEXTURE_2D, more.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    spread.use();
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(spread.at("uFrom"), 0);
    const pass = (from, to, share, on) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to.to);
        gl.viewport(0, 0, ...to.size);
        gl.bindTexture(gl.TEXTURE_2D, from.texture);
        gl.uniform2f(spread.at("uPx"), 1 / from.size[0], 1 / from.size[1]);
        gl.uniform1f(spread.at("uShare"), share);
        if (on)
            (gl.enable(gl.BLEND), gl.blendFunc(gl.ONE, gl.ONE));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.BLEND);
    };
    for (let k = 1; k < steps.length; k++)
        pass(steps[k - 1], steps[k], 1, false);
    const SHARE = [0.26, 0.2, 0.17, 0.13, 0.1, 0.07, 0.04, 0.03];
    for (let k = steps.length - 1; k >= 0; k--) {
        pass(steps[k], sums[k], SHARE[k], false);
        if (k < steps.length - 1)
            pass(sums[k + 1], sums[k], 1, true);
    }
    for (const [k, s] of [...steps, ...sums].entries())
        (gl.deleteFramebuffer(s.to), k !== steps.length && gl.deleteTexture(s.texture));
    gl.bindFramebuffer(gl.FRAMEBUFFER, was);
    return { glow: sums[0].texture, seen };
}
/** A square of still water that repeats: its slopes both ways, from forty waves, the short ones flat. */
function ripples(gl) {
    const N = 256, slope = new Float32Array(N * N * 2), waves = Array.from({ length: 40 }, (_, k) => {
        const long = 2 + k * 0.62, turn = k * 2.39996 * 0.5 + 0.3, a = Math.round(Math.cos(turn) * long), b = Math.round(Math.sin(turn) * long * 1.5);
        return { a, b, high: 1 / Math.hypot(a, b, 1) ** 0.55, from: (k * 0.618034 * 7) % 1 };
    });
    const all = Math.sqrt(waves.reduce((s, w) => s + (w.high * w.high) / 2, 0)), turns = Float32Array.from({ length: N }, (_, i) => Math.cos((2 * Math.PI * i) / N));
    for (const { a, b, high, from } of waves) {
        const long = Math.hypot(a, b) || 1, [x, y] = [(a / long) * (high / all), (b / long) * (high / all)], start = Math.round(from * N);
        for (let j = 0; j < N; j++)
            for (let i = 0; i < N; i++) {
                const c = turns[(((a * i + b * j + start) % N) + N) % N];
                slope[(j * N + i) * 2] += c * x;
                slope[(j * N + i) * 2 + 1] += c * y;
            }
    }
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, N, N, 0, gl.RG, gl.FLOAT, slope);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const more = gl.getExtension("EXT_texture_filter_anisotropic");
    if (more)
        gl.texParameterf(gl.TEXTURE_2D, more.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return texture;
}
