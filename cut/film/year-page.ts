// The page: paper, and type that stands on it as solid black pieces, with straight walls and a hair of light along each
// edge. The last figure rides on a wheel nobody sees. When it turns, the figures come up out of the white, over the top
// one after another, and the one that is to stand drops onto the page. `year.ts` opens the film with it and `mark.ts`
// closes the film with it: the mark rides on the same wheel, before the 4, so the end turns into the beginning.
//
// One measure is one em. The type stands on y = 0 and begins at x = 0; the paper is z = 0 and the camera is over it.

import { iris } from "./eye-iris.ts";
import { HALF, MIDDLE, PIECES, REACH, TALL as MEASURES, WINDOW } from "./mark-shape.ts";
import { HEAD, WHOLE, plate, program, type Ask, type Program } from "./stage.ts";
import { type, word, type Word } from "./words.ts";

const SET = 480, ROOM = 0.25, TRACKING = -0.03;
/** The room one figure has in the picture of all figures. */
export const PITCH = 1.08;
const FIGURES = ["4", "5", "6", "7"], CELL = 1.0;
export const FIGURES_LAST = FIGURES.length - 1;
/** What rides on the wheel: the mark first, and then the figures. */
export const MARK = 0;
/** The wheel has eight places. It is drawn up this high to turn. */
const RADIUS = 0.95, STEP = Math.PI / 4;
export const LIFTED = 0.42;

/** One of the mark's own measures (mark-shape.ts), in ems. It is made of the eye and of the slit of light beside it: the
    eye's threads are its bracket, and the light is its stem. */
export const UNIT = 0.72 / MEASURES;
/** The mark's two pieces as distances, sharp enough to fill the picture: this many of its measures wide. */
const SPREAD = 110;

/** Where things are, in ems. */
export type Plan = { /** The middle of the figure on the wheel. */ wheel: [number, number]; /** The middle of the 0. */ zero: [number, number]; /** The width of it all. */ wide: number };

export type Page = {
  plan: Plan;
  letters: Word;
  /** The figures one above the other, as distances. */
  strip: WebGLTexture;
  /** `then` is the view at the next moment: between the two every point of the picture is taken at its own instant. */
  draw(ask: Ask, view: View, then?: View): void;
};
export type View = {
  /** What the camera looks at on the paper, how far from it it is, and from how far to the right and from above, in radians. */
  at: [number, number]; away: number; from?: [number, number]; /** How far the camera is rolled, so that the line of type lies level. */ level?: number;
  /** Which place of the wheel is in front, and how high it is drawn up. */ wheel: number; lift: number; /** The first and the last piece that ride on it now. */ ride: [number, number];
  /** The mark as a living thing: from how far out its threads run, and from what middle, in its own measures; how far the light has gone out into the page, 0 to 1; how much of it is still in the stem. */
  mark?: { counter: number; looks: [number, number]; dawn: number; glow: number };
  /** How far the ink of the standing letters has risen, letter by letter from the wheel to the left: 0 to 1. */ ink: number;
};

const FACE = `${HEAD}
uniform sampler2D uFace; uniform vec4 uAt; in vec2 vUv; out vec4 c;
void main() { vec2 p = (vUv - .5) * vec2(${CELL.toFixed(2)}, ${PITCH.toFixed(3)}); c = vec4(texture(uFace, (p - uAt.xy) / uAt.zw).r, 0., 0., 0.); }`;

/** The type as a field of distances: `flat_` is what stands on the paper, \`face\` is figure k about its own middle. */
export const TYPE = `
uniform sampler2D uLetters, uStrip; uniform vec4 uSheet; uniform vec2 uWheel;
float flat_(vec2 p) { return texture(uLetters, (p + uSheet.xy) / uSheet.zw).r; }
float face(vec2 p, float k) { return texture(uStrip, vec2(p.x / ${CELL.toFixed(2)} + .5, (clamp(p.y / ${PITCH.toFixed(3)} + .5, .003, .997) + k) / ${FIGURES.length.toFixed(1)})).r; }
`;

/** Half the picture's height at one em from the camera. */
export const LENS = 0.3;
/** Where the camera is and the three ways it knows: right, up, back. */
export function pose({ at: [x, y], away, from: [side, over] = [0, 0], level = 0 }: Pick<View, "at" | "away" | "from" | "level">): { eye: number[]; look: number[] } {
  const [cs, ss, co, so] = [Math.cos(side), Math.sin(side), Math.cos(over), Math.sin(over)];
  // Seen from the side and from below at once, a line of type runs downhill; that much the camera is rolled.
  const lie = level * Math.atan2(-ss * so, cs), [cl, sl] = [Math.cos(lie), Math.sin(lie)], [r, u] = [[cs, 0, -ss], [-ss * so, co, -cs * so]];
  return { eye: [x + away * ss * co, y + away * so, away * cs * co], look: [...r.map((_, k) => r[k] * cl + u[k] * sl), ...r.map((_, k) => u[k] * cl - r[k] * sl), ss * co, so, cs * co] };
}
type Seen = Pick<View, "at" | "away" | "from" | "level">;
/** The same for a program with uCam, uLook, uLens and uShift, and what of it changes until the next moment. */
export function aim(gl: WebGL2RenderingContext, p: Program, { size: [w, h], shift }: Pick<Ask, "size" | "shift">, view: Seen, then: Seen = view): void {
  const [a, b] = [pose(view), pose(then)], goes = (to: number[], from: number[]) => to.map((x, k) => x - from[k]);
  gl.uniform3fv(p.at("uCam"), a.eye); gl.uniformMatrix3fv(p.at("uLook"), false, a.look);
  gl.uniform3fv(p.at("uCamGoes"), goes(b.eye, a.eye)); gl.uniformMatrix3fv(p.at("uLookGoes"), false, goes(b.look, a.look));
  gl.uniform2f(p.at("uLens"), (LENS * w) / h, LENS); gl.uniform2f(p.at("uShift"), (2 * shift[0]) / w, (2 * shift[1]) / h);
}
/** Every point of the picture is taken at its own instant within the moment, so nothing that goes fast is seen twice. */
export const INSTANT = `float instant() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uShift.x * 371.3 + uShift.y * 173.7) - .5; }`;

const PAPER = `${HEAD}${TYPE}
in vec2 vUv; uniform vec3 uCam, uCamGoes; uniform mat3 uLook, uLookGoes; uniform vec2 uLens, uShift; uniform vec2 uTurned, uLift; uniform ivec2 uRide; uniform float uInk, uPx, uDawn, uGlow; uniform vec3 uCounter; uniform sampler2D uRelief, uThreads, uPieces; out vec4 c;
const float HIGH = .095, ROUND = .0085, DEEP = .12, RADIUS = ${RADIUS.toFixed(3)}, UNIT = ${UNIT.toFixed(6)};
const vec3 L = vec3(-.6030, .5695, .5583), PAGE = vec3(1.32, 1.295, 1.245);
const vec2 BOWL = vec2(${(WINDOW[0] - MIDDLE[0]).toFixed(3)}, ${(WINDOW[1] - MIDDLE[1]).toFixed(3)}) * UNIT;
const float OUTER = ${REACH.toFixed(3)} * UNIT;
${INSTANT}
float rnd(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + 1.), f.x), f.y); }
/** The mark's bracket and its stem. */
vec2 pieces(vec2 p) { vec2 q = p / (UNIT * ${SPREAD.toFixed(1)}), in_ = clamp(q, -.498, .498); return texture(uPieces, in_ + .5).rg * UNIT - length(q - in_) * UNIT * ${SPREAD.toFixed(1)}; }
float stem(vec2 p) { return pieces(p).y; }
/** Black where it is more than 0. Piece -1 is what stands on the paper: its letters grow out of the middle of each
    stroke. Piece 0 is the mark, and the others are the figures. */
float ink(int piece, vec2 p) {
  if (piece < 0) { float up = clamp(uInk * 1.9 - (uWheel.x - p.x) * .26, 0., 1.); return flat_(p) - .13 * (1. - up * (2. - up)); }
  if (piece == 0) { vec2 two = pieces(p); return max(two.x, two.y); }
  vec2 out_ = max(abs(p) - vec2(.47, .51), 0.); float past = length(out_); return past > 0. ? -.06 - past : face(p, float(piece - 1)); }
/** What a black surface mirrors: a great soft window on the left, a thin light on the right, a dim room, and the paper. */
vec3 room(vec3 d) { vec2 q = d.xy / (max(d.z, 0.) + .4); float a = smoothstep(.34, 0., abs(q.x + .44 + q.y * .45) - .08) * smoothstep(.6, 0., abs(q.y - .2) - .7), b = smoothstep(.06, 0., abs(q.x - 1.35) - .05);
  vec3 up = vec3(.10, .105, .12) + vec3(2.3, 2.42, 2.65) * a * a + vec3(3.2, 3., 2.7) * b; return mix(PAGE * .62, up, smoothstep(-.10, .16, d.z)); }

float turned, lift;
/** While the wheel is down there is only the piece in front; the others are under the page. */
bool rests(int piece) { return lift < .002 && abs(float(piece) - turned) > .5; }
/** A place of the wheel: where the piece there has its middle, on the level of the paper when it stands; and its ways. */
void place(int piece, out vec3 middle, out mat3 ways) { float a = (float(piece) - turned) * ${STEP.toFixed(6)}, down = .24 * (1. - clamp(lift / ${LIFTED.toFixed(2)}, 0., 1.)) * min(1., abs(a) * 2.);
  ways = mat3(vec3(1., 0., 0.), vec3(0., cos(a), -sin(a)), vec3(0., sin(a), cos(a))); middle = vec3(uWheel, lift - RADIUS) + ways[2] * (RADIUS - down); }
/** The light that reaches the ground at p past everything that stands on it or over it. */
float shade(vec2 p, float other) { float shut = 0., d = -ink(-1, p), dark = 1. - .42 * exp(-max(d, 0.) / .045);
  // In every moment of the picture at other heights, so that no step of it is seen.
  if (d < .28) for (int i = 0; i < 14; i++) { float h = HIGH * (float(i) + other) / 14., w = .020 + h * .62; shut = max(shut, smoothstep(w, -w, .003 - ink(-1, p + L.xy / L.z * h))); }
  int near = int(floor(turned)); if (abs(p.x - uWheel.x + .35) < 1.2) for (int k = near - 1; k <= near + 2; k++) { if (k < uRide.x || k > uRide.y || rests(k)) continue; vec3 m; mat3 w3; place(k, m, w3); vec3 o = (vec3(p, 0.) - m) * w3, l = L * w3; if (m.z < -.55) continue;
    float a = (-DEEP - o.z) / l.z, b = (HIGH - o.z) / l.z, from = max(min(a, b), 0.), to = max(a, b); if (to <= 0.) continue;
    for (int i = 0; i < 12; i++) { float s = mix(from, to, (float(i) + other) / 12.), w = .022 + s * .17; shut = max(shut, smoothstep(w, -w, .003 - ink(k, o.xy + l.xy * s)) * (1. - .35 * smoothstep(.1, 1., s))); }
    if (o.z > -DEEP && o.z < HIGH) dark *= 1. - .42 * exp(-max(-ink(k, o.xy), 0.) / .045); }
  return (1. - .86 * shut) * dark; }
vec3 ground(vec2 p, float other) { float fibre = soft(p * vec2(210., 260.)) * .5 + soft(p * vec2(520., 90.) + 9.) * .5, s = shade(p, other); return PAGE * (1. - .03 * (fibre - .5)) * mix(vec3(.93, .97, 1.06) * s, vec3(1.), s); }
/** Whether a way through the space of a piece meets it, and where. */
bool meets(int piece, vec3 o, vec3 d, float low, out float t, out float f, out bool top) {
  t = max(((d.z < 0. ? HIGH : low) - o.z) / d.z, 0.); vec3 p = o + d * t; f = ink(piece, p.xy); top = f > 0. && d.z < 0.; if (f > 0.) return p.z < HIGH + .001;
  float across = length(d.xy) + 1e-4; if (piece < 0 && -f > .30 + HIGH * across) return false;
  for (int i = 0; i < 24; i++) { float go = max(-f, .0009) / across * .94; t += go; p = o + d * t; if (p.z < low || p.z > HIGH + .001) return false; f = ink(piece, p.xy); if (f > -.0006) return true; }
  return false; }
/** The living ring: the eye's own threads, printed fine. Its inner edge is the counter, wherever that looks. */
vec3 threads(vec2 p, mat3 ways, float px) { vec2 q = p - BOWL; float s = .5; for (int i = 0; i < 3; i++) s = clamp((length(q - uCounter.xy * (1. - s)) - uCounter.z) / (OUTER - uCounter.z), 0., 1.);
  vec2 e = q - uCounter.xy * (1. - s); float r = length(e); e /= max(r, 1e-4); vec2 at = vec2(atan(e.y, e.x) / 6.28318530718, .015 + .97 * s), gx = vec2(px / (6.2832 * r), 0.), gy = vec2(0., px / (OUTER - uCounter.z));
  vec4 k = textureGrad(uRelief, at, gx, gy); vec3 own = textureGrad(uThreads, at, gx, gy).rgb; vec2 round_ = vec2(-e.y, e.x); vec3 n = normalize(vec3(-(round_ * k.x * 1.3 + e * k.y * .5), 1.));
  float lit = .30 + .95 * max(dot(ways * n, L), 0.) / .5583; return own * lit * (.35 + .65 * k.w) * 1.25 + own * own * .25; }

void main() {
  float at_ = instant(), other = fract(uShift.x * 977. + uShift.y * 613. + at_ * 3.7); turned = uTurned.x + uTurned.y * at_; lift = uLift.x + uLift.y * at_;
  vec3 o = uCam + uCamGoes * at_, d = normalize((uLook + uLookGoes * at_) * vec3((vUv * 2. - 1. + uShift) * uLens, -1.)), col = vec3(0); float ground_ = o.z / -d.z, best = ground_, t, f, hitF = 0.; bool top, hitTop = false; int hit = -2; mat3 ways = mat3(1.), hitWays = ways; vec3 hitO = o, hitD = d;
  if (meets(-1, o, d, 0., t, f, top) && t < best) { best = t; hit = -1; hitTop = top; hitF = f; }
  int near = int(floor(turned)); for (int k = near - 1; k <= near + 2; k++) { if (k < uRide.x || k > uRide.y || rests(k)) continue; vec3 m; place(k, m, ways); if (m.z < -.55) continue; vec3 w = m - o; if (dot(w, w) - pow(dot(w, d), 2.) > .42) continue;
    vec3 lo = -w * ways, ld = d * ways; if (meets(k, lo, ld, -DEEP, t, f, top) && t < best) { best = t; hit = k; hitTop = top; hitF = f; hitWays = ways; hitO = lo; hitD = ld; } }
  if (hit > -2) { vec3 p = hitO + hitD * best, v = -d; float h = hitTop ? .0028 : .0055; vec2 grad = normalize(vec2(ink(hit, p.xy + vec2(h, 0)) - ink(hit, p.xy - vec2(h, 0)), ink(hit, p.xy + vec2(0, h)) - ink(hit, p.xy - vec2(0, h))) + 1e-6);
    float lean = hitTop ? pow(clamp(1. - hitF / ROUND, 0., 1.), 1.5) : 1. - .75 * smoothstep(HIGH - ROUND, HIGH, p.z); vec3 n = normalize(vec3(-grad * lean, sqrt(max(1. - lean * lean, .0)) + (hitTop ? .0 : .02))); if (!hitTop && ld_down(hitD, p)) n = vec3(0., 0., -1.);
    vec3 wn = hitWays * n, m = reflect(d, wn); float fr = .042 + .958 * pow(1. - clamp(dot(wn, v), 0., 1.), 5.), up = (o + d * best).z, low = hitTop ? 1. : mix(.30, 1., clamp(up / HIGH, 0., 1.));
    col = (vec3(.0075, .0078, .0095) * (.5 + 1.6 * max(dot(wn, L), 0.)) + room(m) * fr) * low;
    if (hit == 0) { vec2 two = pieces(p.xy); bool line = two.y > two.x; float day = uDawn;
      if (line) col = mix(col * day, vec3(1., .975, .94) * 6., uGlow);
      else if (hitTop) { vec3 own = threads(p.xy, hitWays, uPx * best) ; float hem = smoothstep(0., ROUND * 1.2, min(hitF, .02)); col = mix(own * 1.35, own * hem + room(m) * fr * .8, day); }
      else col *= day; } }
  else { vec2 p = (o + d * ground_).xy; col = ground(p, other);
    if (uDawn < 1.) { float r = max(-stem(p - uWheel), 0.), reach = uDawn * uDawn * 5.; col *= smoothstep(reach + .02, reach * .55, r + .02) * (1. + 2.5 * (1. - uDawn)); } }
  c = vec4(col, 1.); }`.replace("ld_down(hitD, p)", "hitD.z > 0. && hitF > 0.");

/** Two scenes use it; it is made once. */
const made = new WeakMap<WebGL2RenderingContext, Promise<Page>>();
export const page = (gl: WebGL2RenderingContext): Promise<Page> => made.get(gl) ?? (made.set(gl, make(gl)), made.get(gl)!);

async function make(gl: WebGL2RenderingContext): Promise<Page> {
  await type();
  const letters = word(gl, "In 202", { weight: 600, em: SET, room: ROOM, tracking: TRACKING }), living = iris(gl);
  const pen = document.createElement("canvas").getContext("2d")!;
  pen.font = `600 ${SET}px "General Sans"`; pen.letterSpacing = `${TRACKING * SET}px`;
  const wide = (s: string) => pen.measureText(s).width / SET;
  const six = wide("6"), x = wide("In 202") + six / 2 + 0.045;

  const strip = gl.createTexture()!, to = gl.createFramebuffer()!, [w, h] = [400, 432 * FIGURES.length];
  gl.bindTexture(gl.TEXTURE_2D, strip);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16F, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, to);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, strip, 0);
  const face = program(gl, WHOLE, FACE);
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  FIGURES.forEach((sign, k) => {
    const figure = word(gl, sign, { weight: 600, em: SET, room: ROOM, tracking: 0 }), across = figure.aspect * figure.ems;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to);
    gl.viewport(0, 432 * k, w, 432);
    face.use();
    gl.uniform1i(face.at("uFace"), 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, figure.texture);
    // Its own middle, across and up, in the middle of its room.
    gl.uniform4f(face.at("uAt"), -across / 2, -(0.35 + ROOM + 0.25), across, figure.ems);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.deleteTexture(figure.texture);
  });
  gl.deleteFramebuffer(to);

  const pieces = plate(gl, [1024, 1024], gl.RG16F), cut = program(gl, WHOLE, `${HEAD}${PIECES}
in vec2 vUv; out vec4 c; void main() { vec2 p = (vUv - .5) * ${SPREAD.toFixed(1)} + vec2(${MIDDLE.map((x) => x.toFixed(4)).join(", ")}); c = vec4(bracket(p), stem(p), 0., 1.); }`);
  gl.viewport(0, 0, 1024, 1024);
  cut.use();
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const paper = program(gl, WHOLE, PAPER);
  const plan: Plan = { wheel: [x, 0.35], zero: [wide("In 2") + wide("0") / 2 - TRACKING / 2, 0.35], wide: x + six / 2 };
  return {
    plan, letters, strip,
    draw(ask, view, then = view) {
      paper.use();
      lay(gl, paper, { plan, letters, strip });
      aim(gl, paper, ask, view, then);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, living.relief); gl.uniform1i(paper.at("uRelief"), 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, living.all); gl.uniform1i(paper.at("uThreads"), 3);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, pieces.texture); gl.uniform1i(paper.at("uPieces"), 4);
      gl.uniform2f(paper.at("uTurned"), view.wheel, then.wheel - view.wheel); gl.uniform2f(paper.at("uLift"), view.lift, then.lift - view.lift); gl.uniform2i(paper.at("uRide"), ...view.ride);
      gl.uniform1f(paper.at("uInk"), view.ink); gl.uniform1f(paper.at("uPx"), (2 * LENS) / ask.size[1]);
      const { counter, looks, dawn, glow } = view.mark ?? { counter: HALF, looks: [0, 0], dawn: 1, glow: 0 };
      gl.uniform3f(paper.at("uCounter"), looks[0] * UNIT, looks[1] * UNIT, counter * UNIT); gl.uniform1f(paper.at("uDawn"), dawn); gl.uniform1f(paper.at("uGlow"), glow);
      gl.disable(gl.DEPTH_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
/** Hands the type to a program that has `TYPE` in it. */
export function lay(gl: WebGL2RenderingContext, p: Program, { plan, letters, strip }: Pick<Page, "plan" | "letters" | "strip">): void {
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, letters.texture);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, strip);
  gl.uniform1i(p.at("uLetters"), 0); gl.uniform1i(p.at("uStrip"), 1);
  gl.uniform4f(p.at("uSheet"), ROOM, ROOM + 0.25, letters.aspect * letters.ems, letters.ems);
  gl.uniform2f(p.at("uWheel"), ...plan.wheel);
}

/** A wheel of figures is a machine, and is to be crisp: while it turns, the shutter is open only half as long. */
export const crisp = (t: number): number => Math.floor(t) + (t - Math.floor(t)) / 2;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const heavy = (x: number) => ((x = clamp(x)), x * x * x * (x * (x * 6 - 15) + 10));
/** Where the wheel is at a frame counted from the film's first (so 479 is -1): at the mark until shortly before the end,
    then away with it, past 4 and 5, and over to the 6, which drops onto the page on the kick at 10. At 17 it is taken
    up again, and what drops at 20 is the 7. */
export function wheel(t: number): Pick<View, "wheel" | "lift" | "ride"> {
  // How it falls: as a weight does, and once more a little, and it lies.
  const drop = (at: number, takes: number) => (t < at - takes ? 1 : t < at ? 1 - ((t - at + takes) / takes) ** 2 : 0), after = (at: number) => (t >= at && t < at + 1.7 ? 0.05 * Math.sin(((t - at) / 1.7) * Math.PI) : 0);
  if (t < 14) {
    const s = clamp((t + 14) / 21.6), run = s * s * (3 - 2 * s) * (1 - s) + (1 - (1 - s) ** 2.4) * s;
    return { wheel: MARK + 3 * run, lift: LIFTED * heavy((t + 15) / 5) * drop(10, 2.8) + after(10), ride: [MARK, 3] };
  }
  return { wheel: 3 + heavy((t - 16.75) / 2.45), lift: LIFTED * heavy((t - 16) / 1.6) * drop(20, 1.9), ride: [3, 4] };
}
