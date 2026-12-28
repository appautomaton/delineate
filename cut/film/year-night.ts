// "In 2027": the page is a black polished wall, and the letters stand out from it, clear glass filled with light. The
// light runs through the word as through a prism, from hot yellow at the I to blue at the 7. The counter of the 0 is an
// opening in the wall, and at its far end is the world that comes next: the real one, frame 40 of the film.

import everyone from "./everyone.ts";
import { HEAD, WHOLE, plate, program, type Ask, type Program, type Size } from "./stage.ts";
import { FIGURES_LAST, INSTANT, LENS, PITCH, TYPE, aim, lay, type Page, type View } from "./year-page.ts";

/** How far the letters stand out, and how deep the opening is, in ems. */
const HIGH = [0.095, 0.42], DEEP = 1.5;
/** The next world stands this far behind the opening's end, and there the camera stops, this far before that end: then
    that world fills the picture, just as the next scene draws it. */
const BEHIND = 1.5, STOPS = 0.2, NEXT = 40;

const FIELD = `${TYPE}
uniform float uWide;
/** All of "In 2027": more than 0 inside a letter. */
float type(vec2 p) { return max(flat_(p), face(p - uWheel, ${FIGURES_LAST.toFixed(1)}) - step(${(PITCH / 2).toFixed(3)}, abs(p.y - uWheel.y)) - step(.49, abs(p.x - uWheel.x))); }
/** The colour of the light at a place along the word, 0 to 1. */
vec3 hue(float s) { vec3 k[6]; k[0] = vec3(1., .52, .012); k[1] = vec3(1., .23, .004); k[2] = vec3(1., .018, .16); k[3] = vec3(.66, .012, .92); k[4] = vec3(.17, .05, 1.); k[5] = vec3(.005, .30, 1.);
  s = pow(clamp(s, 0., 1.), 1.55) * 5.; int i = int(min(s, 4.)); return mix(k[i], k[i + 1], smoothstep(0., 1., s - float(i))); }
float along(vec2 p) { return (p.x + p.y * .16) / uWide; }
`;
// What light falls on the wall at each place from the letters round it: worked out once, from every direction.
const SHED = `${HEAD}${FIELD}
in vec2 vUv; uniform vec4 uField; out vec4 c;
void main() { vec2 p = vUv * uField.zw + uField.xy; vec3 sum = vec3(0.); const int N = 260;
  for (int i = 0; i < N; i++) { float a = float(i) * 2.399963, r = 1.6 * pow((float(i) + .5) / float(N), .9); vec2 q = p + vec2(cos(a), sin(a)) * r; float on = smoothstep(-.012, .03, type(q)), area = r * pow(r, .11), rr = r * r;
    // Orange that is dim is brown, so what falls on the wall is a step farther along: crimson, and then violet.
    sum += hue(along(q) * .74 + .32) * on * area * (.0036 / pow(rr + .0036, 2.) * .20 + .04 / pow(rr + .04, 2.) * .36 + .36 / pow(rr + .36, 2.) * .60); }
  c = vec4(sum * 1.32 / float(N), 1.); }`;

// The letters once more, with the middle of every stroke, where the light is brightest: that is where the distance to the
// edge has its ridge. And the way to the middle from there, smooth, for the edges to mirror by.
const LINE = `${HEAD}${FIELD}
in vec2 vUv; uniform vec4 uField; out vec4 c;
float ridge(vec2 p, float h) { vec2 g = vec2(type(p + vec2(h, 0)) - type(p - vec2(h, 0)), type(p + vec2(0, h)) - type(p - vec2(0, h))) / (2. * h); return 1. - smoothstep(.0, .95, length(g)); }
void main() { vec2 p = vUv * uField.zw + uField.xy; float d = type(p) * .3, wide = 0.; vec2 g = vec2(1e-6); for (int i = 0; i < 12; i++) { float a = float(i) * .5236; vec2 o = vec2(cos(a), sin(a)); if (i < 8) d += type(p + vec2(cos(float(i) * .7854), sin(float(i) * .7854)) * .0032) * .0875; wide += (ridge(p + o * .012, .036) + ridge(p + o * .030, .050)) / 24.; g += o * (type(p + o * .012) + type(p + o * .024)); }
  c = vec4(d, wide * smoothstep(.0, .075, d), normalize(g)); }`;
const SUM = `${HEAD}in vec2 vUv; uniform sampler2D uFrom; uniform float uShare; out vec4 c; void main() { c = vec4(max(texture(uFrom, vUv).rgb, 0.) * uShare, uShare); }`;

const NIGHT = `${HEAD}${FIELD}
in vec2 vUv; uniform vec3 uCam; uniform vec2 uLens, uShift; uniform vec4 uField; uniform vec2 uZero; uniform sampler2D uShed, uLine, uNext; uniform mat3 uLook, uLookGoes; uniform vec3 uCamGoes; uniform float uHigh, uFire, uBeyond, uSmear, uFine; out vec4 c;
const float DEEP = ${DEEP.toFixed(3)}, FACET = .030;
${INSTANT}
/** How deep in a letter, and how near the middle of its stroke. */
vec2 lines(vec2 p) { return texture(uLine, (p - uField.xy) / uField.zw).rg; }
vec2 inward(vec2 p) { return normalize(texture(uLine, (p - uField.xy) / uField.zw).ba + 1e-6); }
/** What stands round the glass and shows in it: the wall with the light on it, and a dark room with two thin tall lights. */
vec3 room(vec3 m, vec2 p) { if (m.z < 0.) return texture(uShed, (p + m.xy * .35 - uField.xy) / uField.zw).rgb * .22; float a = m.x + m.y * .42; return vec3(.010, .016, .05) + vec3(9., 10., 12.) * smoothstep(.055, .012, abs(a + .46)) + vec3(4., 5., 7.) * smoothstep(.020, .003, abs(a + .36)); }
/** The light along a way through the glass, going in at p. At a wall it is thrown back in, once and again, and so one
    sees every edge of the piece from within: that is what makes glass look cut. */
vec3 within(vec2 p, float z, vec3 d) {
  vec3 sum = vec3(0), left = vec3(1); const float GO = .046; int turns = 0; float other = fract(uShift.x * 977. + uShift.y * 613.); p += d.xy * GO * (other - 1.); z += d.z * GO * (other - 1.);
  // The colour changes so slowly along the way that its two ends are enough.
  float s0 = along(p), s1 = along(p + d.xy * .5); vec3 h0 = hue(s0), h1 = hue(s1), deep0 = hue(s0 + .09), deep1 = hue(s1 + .09);
  for (int i = 0; i < 20; i++) { p += d.xy * GO; z += d.z * GO; vec2 k = lines(p); float s = float(i) / 11.; vec3 h = mix(h0, h1, min(s, 1.)), deep = mix(deep0, deep1, min(s, 1.));
    if (k.x < 0. && i > 0) { vec2 g = inward(p); float to = dot(d.xy, g); if (to < 0.) { if (++turns > 2) break; d.xy -= 2. * to * g; p += g * (.003 - k.x); sum += left * deep * .30; left *= .72; } }
    if (z < 0.) { z = -z; d.z = abs(d.z); left *= .86; } else if (z > uHigh && d.z > 0.) break;
    float core = k.y * k.y; sum += left * (deep * .26 + h * 1.7 * core + mix(h, vec3(1), .12) * 2.6 * core * core * core) * GO * 2.0; }
  return sum; }
bool counter(vec2 p) { vec2 q = (p - uZero) / vec2(.225, .315); return dot(q, q) < 1.; }
/** The next world, from the opening's end. Past its frame its sky goes on. */
vec3 next(vec3 o, vec3 d) { vec2 q = (o + d * ((o.z + DEEP + ${BEHIND.toFixed(3)}) / -d.z)).xy - uZero, uv = q / (uLens * ${((STOPS + BEHIND) * 2).toFixed(4)}) + .5; float over = length(max(abs(uv - .5) - .5, 0.)); return textureLod(uNext, uv, min(over * 60., 5.)).rgb; }
/** The wall of the opening behind the letters: it glows, in long streaks that run the way we go. */
vec3 tunnel(vec3 p, vec2 g) { float z = -p.z / DEEP, a = atan(p.y - uZero.y, (p.x - uZero.x) * 1.35), s = .5 + .5 * sin(a * 13. + 2.4 * sin(a * 3. + 1.)), s2 = .5 + .5 * sin(a * 37. + 3. * sin(a * 5.));
  return hue(along(uZero) + .06 * cos(a) + .40 * z) * (.10 + .55 * s * s * s + .35 * s * s2 * s2) * (1.5 - z) + vec3(.04, .34, 1.) * dot(textureLod(uNext, .5 - g * .30, 8.).rgb, vec3(.6)) * uBeyond * exp(-(1. - z) * 3.2); }
void main() {
  float at = instant();
  vec3 d = normalize((uLook + uLookGoes * at) * vec3((vUv * 2. - 1. + uShift) * uLens, -1.)), o = uCam + uCamGoes * at, col = vec3(0);
  // To the letters' faces, or, once we are lower than they are, from where we are.
  float t = max((o.z - uHigh) / -d.z, 0.); vec3 p = o + d * t; float f = lines(p.xy).x, flatness = length(d.xy) + 1e-4; bool hit = false, front = false, through = counter(o.xy + d.xy * (o.z / -d.z)) || o.z < 0.;
  if (f > 0. && p.z > 0.) { hit = true; front = p.z > uHigh - .001; }
  else for (int i = 0; i < 44; i++) { float go = max(-f, .0012) / flatness * .96; p += d * go; if (p.z < 0. && !through) break; if (p.z < -DEEP) break; f = lines(p.xy).x; if (f > -.0008) { hit = true; break; } }
  if (hit) { vec2 g = inward(p.xy);
    if (p.z >= -.0005) {
      // The faces are flat, and every edge is cut off at an angle, as flat and as sharp.
      bool cut = front && f < FACET; vec3 n = front ? normalize(vec3(cut ? -g * .85 : vec2(0.), 1.)) : p.z > uHigh - FACET * .8 ? normalize(vec3(-g, .85)) : vec3(-g, 0.);
      float fr = .04 + .96 * pow(1. - clamp(-dot(n, d), 0., 1.), 5.); vec3 r = refract(d, n, 1. / 1.5), m = reflect(d, n);
      col = within(p.xy + (front ? vec2(0.) : g * .004), min(p.z, uHigh - .001), r) * (1. - fr) * (cut ? 1.55 : 1.) + room(m, p.xy) * fr; if (front) { float w = .0035 + uFine; col += hue(along(p.xy)) * (.7 * smoothstep(w, w * .15, abs(f - FACET)) + 1.1 * smoothstep(w, w * .15, f)) * .0035 / w; } }
    else col = tunnel(p, g); }
  else if (!through) { // The wall is polished: it takes a little of the light that falls on it, and mirrors the letters' feet.
    p = o + d * (o.z / -d.z); vec3 m = vec3(d.xy, -d.z); float fr = .05 + .95 * pow(1. - m.z, 5.); vec2 q = p.xy; float up = 0., k = lines(q).x, go, flat2 = length(m.xy) + 1e-4; vec3 seen_ = vec3(.004, .007, .024);
    for (int i = 0; i < 12; i++) { go = max(-k, .004) / flat2; q += m.xy * go; up += m.z * go; if (up > uHigh) break; k = lines(q).x; if (k > -.002) { seen_ = hue(along(q) * .72 + .34) * (1.3 - .6 * up / uHigh); break; } }
    vec3 s = texture(uShed, (p.xy - uField.xy) / uField.zw).rgb; col = vec3(.0012, .0022, .0085) + s * vec3(.13, .12, .20) + seen_ * fr * 1.6; }
  else { // Out at the far end.
    float lip = smoothstep(0., uSmear + .001, -f); col = next(o, d) * uBeyond; if (lip < 1. && o.z > -DEEP) col = mix(tunnel(vec3(p.xy, -DEEP), inward(p.xy)), col, lip); c = vec4(col, 1.); return; }
  c = vec4(col * uFire, 1.); }`;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, s: number) => a + (b - a) * s;
const heavy = (x: number) => ((x = clamp(x)), x * x * x * (x * (x * 6 - 15) + 10));
/** Slow to begin, fastest at two thirds, and softly down. */
const fall = (x: number) => ((x = clamp(x)), x * x * x * (4 - 3 * x));

/** Frame 40 of the film, as its own scene draws it, in linear light, with smaller and smaller copies of itself. */
async function ahead(gl: WebGL2RenderingContext): Promise<WebGLTexture> {
  const scene = await everyone(gl), size: Size = [1920, 1080], moment = plate(gl, size, gl.RGBA16F, true), add = program(gl, WHOLE, SUM), sum = gl.createTexture()!, to = gl.createFramebuffer()!, many = scene.moments?.(NEXT) ?? 6;
  gl.bindTexture(gl.TEXTURE_2D, sum);
  gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA16F, ...size);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, to);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sum, 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  for (let k = 0; k < many; k++) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, moment.to); gl.viewport(0, 0, ...size);
    gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // The same moments and the same places in the pixel as the stage takes.
    const at = (by: number) => ((0.5 + (k + 1) * by) % 1) - 0.5;
    scene.draw({ t: NEXT + ((k + 0.5) / many) * 0.5, size, shift: [at(0.7548776662), at(0.569840291)], pointer: { x: 0, y: 0, near: 0 } });
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, ...size);
    add.use(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, moment.texture); gl.uniform1i(add.at("uFrom"), 0); gl.uniform1f(add.at("uShare"), 1 / many);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteTexture(moment.texture); gl.deleteFramebuffer(moment.to); gl.deleteFramebuffer(to);
  gl.bindTexture(gl.TEXTURE_2D, sum); gl.generateMipmap(gl.TEXTURE_2D);
  return sum;
}

export async function night(gl: WebGL2RenderingContext, paper: Page): Promise<{ draw(ask: Ask, moments: number, over: (t: number, plan: Page["plan"]) => Pick<View, "at" | "away" | "from" | "level">): void }> {
  const { plan } = paper, shed = plate(gl, [768, 384]), line = plate(gl, [2560, 1280]), cast = program(gl, WHOLE, SHED), draws = program(gl, WHOLE, LINE), show = program(gl, WHOLE, NIGHT);
  const wide = plan.wide, field: [number, number, number, number] = [-1.3, -1.2, wide + 2.6, 3.1], next = await ahead(gl);
  const word = (p: Program) => { lay(gl, p, paper); gl.uniform4f(p.at("uField"), ...field); gl.uniform1f(p.at("uWide"), wide); };
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  for (const [p, to] of [[cast, shed], [draws, line]] as const) { gl.bindFramebuffer(gl.FRAMEBUFFER, to.to); gl.viewport(0, 0, ...to.size); p.use(); word(p); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  const view = (t: number, over: (t: number, plan: Page["plan"]) => Pick<View, "at" | "away" | "from" | "level">): Pick<View, "at" | "away" | "from" | "level"> => {
    // On the kick they come at us, until they are larger than the picture. One heavy camera swings round to face the 0,
    // and from before the next kick it falls toward it, and through, and comes to rest where the next world fills the frame.
    const from = over(t, plan), rush = 1 - Math.exp(-(((t - 20) / 2.2) ** 1.6)), face = heavy((t - 24) / 11), down = fall((t - 27) / 12.15), near = mix(from.away, 2.05, rush) - 0.02 * (t - 20);
    return {
      at: [mix(mix(from.at[0], plan.zero[0] - 0.10, rush), plan.zero[0], face), mix(from.at[1], plan.zero[1], rush)], away: mix(near, STOPS - DEEP, down),
      from: [mix(from.from![0], -0.60, 1 - Math.exp(-(t - 20) / 2.6)) * (1 - face), mix(from.from![1], -0.34, rush) * (1 - face)], level: from.level,
    };
  };
  return {
    draw(ask, moments, over) {
      const { t } = ask, now = view(t, over), then = view(t + 0.5 / moments, over);
      show.use(); word(show);
      for (const [k, name, texture] of [[2, "uShed", shed.texture], [3, "uNext", next], [4, "uLine", line.texture]] as const) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform1i(show.at(name), k); }
      aim(gl, show, ask, now, then);
      gl.uniform1f(show.at("uHigh"), mix(HIGH[0], HIGH[1], 1 - Math.exp(-(t - 20) / 1.6))); gl.uniform2f(show.at("uZero"), ...plan.zero);
      // How far the edge of the opening's end goes from one moment to the next.
      gl.uniform1f(show.at("uSmear"), Math.min(0.12, (0.27 * (now.away - then.away)) / Math.max(0.2, now.away + DEEP)));
      // What is thin and bright grows wide and faint with the way it goes, or one would see it many times.
      gl.uniform1f(show.at("uFine"), Math.min(0.03, 0.5 * Math.hypot(now.away - then.away, (now.from![0] - then.from![0]) * 1.5)));
      // The light comes on: over the first two frames it is brighter than it will be.
      gl.uniform1f(show.at("uFire"), 1 + 0.8 * Math.exp(-(t - 20) / 1.4)); gl.uniform1f(show.at("uBeyond"), heavy((t - 20) / 11));
      gl.disable(gl.DEPTH_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
