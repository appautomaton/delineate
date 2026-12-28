// The sky of frames 360 to 399: what one white light is when it is let out. After the burst (light-burst.ts) there is air,
// and the light is far ahead in it: sheets of the finest cloud hang between us and it, over, under and round us. Such cloud is so even that it parts light by its angle and its own thinness, as mother-of-pearl
// does: gold and red about the light, then violet, blue, green, and again, in bands that follow every fold; and between
// the sheets there is nothing, deep blue. In it flies the flock (light-flock.ts). All of it runs the way we fly, so by
// plain perspective its threads meet in the light; and when the light is covered they stand round the dark like the
// corona of an eclipse, or the threads of an iris.

import { HEAD, WHOLE, plate, program, type Program } from "./stage.ts";
import { flock } from "./light-flock.ts";
import { NOISE } from "./light-room.ts";

// The cloud, once, in two square sheets that repeat. First how it flows: r how far across the stream a place lies, gb which
// way it goes there (or, for the flight, how fast its thickness changes), a how thick the sheet is. x is across our way, y along it.
const FLOW = 512, SILK = 2048;
const STREAM = `${HEAD}${NOISE}in vec2 vUv; out vec4 o; uniform float uHow;
float lattice(vec2 p, float n) { ivec2 i = ivec2(floor(p)), m = ivec2(int(n)); vec2 f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.); vec4 g;
  for (int k = 0; k < 4; k++) { ivec2 c = ivec2(k & 1, k >> 1), q = (i + c + m * 8) % m; float a = rnd(q + int(n) * 37) * 6.28318; g[k] = dot(vec2(cos(a), sin(a)), f - vec2(c)); } return mix(mix(g.x, g.y, u.x), mix(g.z, g.w, u.x), u.y); }
float psi(vec2 p) { return .30 * lattice(p * vec2(3., 2.), 3.) * 1. + .105 * lattice(p * 7. + .4, 7.) + .034 * lattice(p * 17. + .2, 17.) + .010 * lattice(p * 39., 39.); }
float thick(vec2 p) { float a = psi(p); return .5 + .95 * lattice(p * 3. + a * 2., 3.) + .36 * lattice(p * 7. + a * 5. + .3, 7.) + .09 * lattice(p * 19. + a * 9., 19.) + .03 * lattice(p * 43. + a * 14., 43.); }
void main() { const float e = 1. / 512.; float a = psi(vUv), x = (psi(vUv + vec2(e, 0)) - psi(vUv - vec2(e, 0))) / (2. * e), y = (psi(vUv + vec2(0, e)) - psi(vUv - vec2(0, e))) / (2. * e); vec2 v = vec2(-y, x + .62);
  if (uHow > .5) v = vec2(thick(vUv + vec2(e, 0)) - thick(vUv - vec2(e, 0)), thick(vUv + vec2(0, e)) - thick(vUv - vec2(0, e))) / (2. * e); o = vec4(a, v, thick(vUv)); }`;
// Then its threads: noise, drawn out along the stream. r fine, g coarser, b where the fine ones gather to bright ones.
const DRAW = `${HEAD}${NOISE}in vec2 vUv; out vec4 o; uniform sampler2D uFlow;
void main() { vec3 s = vec3(0); float all = 0.; for (int way = 0; way < 2; way++) { vec2 p = vUv; for (int i = 0; i < 70; i++) { vec2 v = textureLod(uFlow, p, 0.).gb; float u = float(i) / 70., w = 1. - u * u; ivec2 at = ivec2(floor(fract(p) * ${SILK}.));
    s += w * vec3(rnd(at / 2), rnd(at / 7 + 400), step(.965, rnd(at / 3 + 900))); all += w; p += v / (length(v) + .05) * (way == 0 ? 1.4 : -1.4) / ${SILK}.; } } s /= all;
  o = vec4(clamp((s.r - .5) * 3.2 + .5, 0., 1.), clamp((s.g - .5) * 2.6 + .5, 0., 1.), clamp(s.b * 6. - .12, 0., 1.), 1.); }`;

const SHEETS = 5, SMALL = 0.8, QUICK = 0.04;
const SHOW = `${HEAD}in vec2 vUv; out vec4 o; uniform sampler2D uFrom; uniform vec2 uShift; void main() { o = texture(uFrom, vUv - uShift); }`;
const FLY = `${HEAD}in vec2 vUv; out vec4 o; uniform sampler2D uFlow, uSilk; uniform mat3 uLook, uLookGoes; uniform vec3 uAt; uniform vec2 uWide; uniform float uPhase, uBurst, uRound, uDrawn, uHole, uSun, uTime, uGoes; uniform vec3 uWave;
/** The colours that even cloud makes of white light, going out from the light: gold, coral, rose, violet, blue, sea, green, and gold again. */
const vec3 PEARL[7] = vec3[7](vec3(1., .48, .06), vec3(1., .17, .05), vec3(.85, .03, .22), vec3(.28, .04, .90), vec3(.02, .15, 1.), vec3(.0, .50, .62), vec3(.16, .75, .16));
vec3 pearl(float w) { w = fract(w) * 7.; int i = int(w); float f = fract(w); return mix(PEARL[i], PEARL[(i + 1) % 7], f * f * (3. - 2. * f)); }
float cover(float thick, vec2 s, float need, float edge) { float x = thick + .26 * (s.y - .5) + .14 * (s.x - .5) - need; return smoothstep(0., edge, x) * (.30 + .70 * smoothstep(.0, .75, x)); }
void main() { vec2 c = vUv * 2. - 1.; 
  // Each point is taken at its own instant between this moment and the next, so what moves fast is blurred, not repeated.
  float when = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uPhase) - .5; vec3 d = normalize((uLook + uLookGoes * when) * vec3(c * uWide, 1.)); float off = length(d.xy) / max(d.z, .001), angle = atan(length(d.xy), d.z), round_ = atan(d.y, d.x);
  vec3 sum = vec3(0); float left = 1.;
  float through = .035 + .42 / (1. + off * off * 9.) + 1.3 * exp(-off * 7.);
  for (int i = 0; i < ${SHEETS}; i++) { if (left < .03) break; float k = float(i), high = 2.4 * pow(1.85, k), flat_ = mix(.11, 1., uRound); vec2 across = vec2(d.x * flat_, d.y); float t = high / max(length(across), 1e-4), size = .030 / (1. + .34 * k), wide = high / flat_;
    vec2 seed = fract(vec2(k * .618, k * .383 + .2)), uv; float turns = max(1., floor(4. * high / .11 * size * 1.2 + .5)); vec4 f;
    // Down to the sheet, then again to where it really lies there. Going round it, the sheet closes on itself.
    for (int j = 0; j < 2; j++) { float x = clamp((d.x * t) / wide, -1., 1.), flat01 = d.y > 0. ? .25 - .25 * x : .75 + .25 * x; uv = vec2(mix(flat01, round_ / 6.2831853 + (round_ < 0. ? 1. : 0.), uRound) * turns, (d.z * t + uAt.z + uGoes * when) * size * .7 * uDrawn + .31 * d.y / max(length(d.xy), 1e-4)) + seed; if (j == 0) { f = textureLod(uFlow, uv, 0.); t *= 1. + (.75 * f.r) * (1. - .6 * uRound); } }
    float z = t * d.z; if (z < -4.) continue;
    // How much of the sheet one point of the picture takes in, going as fast as we do.
    vec2 foot = vec2(1. / (6.28 * max(length(d.xy), .02)) * turns, t * size * .7 * uDrawn / max(length(across), .02)) * ${(2 / 1440).toFixed(6)} * uWide.y; vec2 gx = vec2(foot.x, 0.), gy = vec2(0., foot.y + uGoes * size * uDrawn);
    f = textureGrad(uFlow, uv, gx, gy); vec3 s = textureGrad(uSilk, uv, gx, gy).rgb; if (i < 5) s = mix(s, textureGrad(uSilk, uv * vec2(3., 1.9) + .3, gx * 3., gy * 1.9).rgb, .45);
    float sharp = .018 + .016 * k, need = .52 + .07 * sin(k * 2.1), a = cover(f.a, s.rg, need, sharp), b = cover(f.a + .016 * clamp(f.b, -14., 14.), s.rg, need, sharp);
    // Where the sheet ends toward the light its edge takes the light; behind that it is in its own shade.
    float edge = max(a - b, 0.) * 2.4, shade = max(b - a, 0.) * 2., thin = a * (1. - a) * 4., far = exp(-t * .0032) * smoothstep(-4., 6., z) * mix(smoothstep(.98, .72, abs(d.x * t) / wide), 1., uRound);
    float wave = exp(-pow((off - uWave.x) / (.08 + .4 * uWave.x), 2.)) * uWave.y, out_ = angle - uHole * .95, w = out_ * mix(.50 + .62 * out_, 1.2, uRound) + f.r * 1.15 + a * .16 - k * .022 - wave * .10;
    vec3 own = pearl(w), dim = vec3(.004, .012, .06); float thread = .35 + 1.0 * s.r * s.r + 1.6 * s.b * (.5 + edge);
    vec3 lit = own * through * (.22 + 1.0 * thin * thread + 3.4 * edge * (.5 + thread)) * (1. + 2.8 * wave) + dim * thread * (1. - .7 * min(shade, 1.)); lit = mix(lit, vec3(dot(lit, vec3(.4, .4, .2))) * vec3(1.15, 1., .85), .55 * exp(-off * 6.) * uSun);
    if (uHole > 0.) lit *= smoothstep(uHole * .86, uHole * 1.16, off + uHole * .5 * (s.g - .5));
    sum += left * a * lit * far * 1.9; left *= 1. - a * .80 * min(far * 1.4, 1.); }
  // What lies behind it all, and the light itself: more than the eye can hold in the middle, and warmer the further out.
  vec3 deep = mix(vec3(.0004, .0010, .0060), vec3(.002, .010, .060), exp(-off * 2.)); float q = off * off + .00030; vec3 sun = uSun * vec3(.0082, .0023, .00060) * vec3(pow(q, -.80), pow(q, -.95), pow(q, -1.11)) * exp(-off * 5.); 
  sum += (left * deep + (.25 + .75 * left) * sun) * (uHole > 0. ? smoothstep(uHole * .95, uHole * 1.35, off) : 1.);
  o = vec4(sum * (1. + uWave.z) * smoothstep(.6, 3.2, uTime) + uBurst * vec3(1., .95, .88) * exp(-off * 6.) / (off * off + .004), 1.); }`;

export type Flight = { at: [number, number, number]; /** Which way we look off the light (aside, up), and how we lean. */ aside: number; up: number; lean: number; wide: number; /** From sheets over and under us (0) to all round (1); how long its threads are drawn (1 is as they lie, less is longer). */ round: number; drawn: number; /** The dark in the middle; how much of the light itself is seen. */ hole: number; sun: number; /** The glare of the first light. */ burst: number; /** How far we go from one moment to the next. */ goes: number; /** The kick's wave: how far out, how strong; and how much brighter the cloud is, or darker. */ wave: [number, number, number] };
/** `first` draws what is between the sky and the birds. */
export type Sky = { look(ask: { t: number; size: [number, number]; shift: [number, number] }, flight: (t: number) => Flight, step: number, first?: (f: number) => void): void };
export function sky(gl: WebGL2RenderingContext): Sky {
  const to = gl.createFramebuffer()!;
  const sheet = (size: number, format: number, p: Program, set?: () => void) => {
    const texture = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(size) + 1, format, size, size);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fine = gl.getExtension("EXT_texture_filter_anisotropic");
    if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, size === SILK ? 8 : 2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, size, size);
    p.use();
    set?.();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.generateMipmap(gl.TEXTURE_2D);
    return texture;
  };
  const at = (unit: number, texture: WebGLTexture, p: Program, name: string) => (gl.activeTexture(gl.TEXTURE0 + unit), gl.bindTexture(gl.TEXTURE_2D, texture), gl.uniform1i(p.at(name), unit));
  gl.disable(gl.BLEND);
  const [stream, draw, fly, show] = [program(gl, WHOLE, STREAM), program(gl, WHOLE, DRAW), program(gl, WHOLE, FLY), program(gl, WHOLE, SHOW)];
  const birds = flock(gl);
  let small: ReturnType<typeof plate> | undefined;
  const flow = sheet(FLOW, gl.RGBA16F, stream), silk = sheet(SILK, gl.RGBA8, draw, () => at(0, flow, draw, "uFlow")), body = sheet(FLOW, gl.RGBA16F, stream, () => gl.uniform1f(stream.at("uHow"), 1));
  gl.deleteTexture(flow);
  gl.deleteFramebuffer(to);
  return {
    look({ t: open, size: whole, shift: [sx, sy] }, flight, between, first) {
      // Taken with the shutter open for less long than elsewhere, so that wings are seen as wings.
      const began = Math.floor(open), t = began + (open - began) * QUICK, step = between * QUICK, f = flight(t);
      // Drawn a little smaller, each moment from another place in its points, so together they are as sharp as the picture.
      const frame = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null, size: [number, number] = [Math.round(whole[0] * SMALL), Math.round(whole[1] * SMALL)];
      if (small?.size[0] !== size[0] || small.size[1] !== size[1]) {
        if (small) (gl.deleteTexture(small.texture), gl.deleteFramebuffer(small.to));
        small = plate(gl, size);
      }
      const shift = [sx, sy];
      gl.bindFramebuffer(gl.FRAMEBUFFER, small.to);
      gl.viewport(0, 0, ...size);
      fly.use();
      const tall = (f.wide * size[1]) / size[0], [x, y] = [((shift[0] * 2) / size[0]) * f.wide, ((shift[1] * 2) / size[1]) * tall];
      const look = (f: Flight, x = 0, y = 0) => {
        const [ca, sa, cu, su, cl, sl] = [Math.cos(f.aside), Math.sin(f.aside), Math.cos(f.up), Math.sin(f.up), Math.cos(f.lean), Math.sin(f.lean)];
        const on = [sa * cu, su, ca * cu], r0 = [ca, 0, -sa], u0 = [-sa * su, cu, -ca * su];
        const right = r0.map((v, i) => v * cl + u0[i] * sl), top = u0.map((v, i) => v * cl - r0[i] * sl);
        return [...right, ...top, ...on.map((v, i) => v + right[i] * x + top[i] * y)];
      };
      const [a, b] = [flight(Math.max(360, t - step / 2)), flight(t + step / 2)], [was, next] = [look(a), look(b)];
      gl.uniformMatrix3fv(fly.at("uLook"), false, look(f, x, y));
      gl.uniformMatrix3fv(fly.at("uLookGoes"), false, next.map((v, i) => v - was[i]));
      gl.uniform1f(fly.at("uPhase"), sy + 0.5);
      gl.uniform2f(fly.at("uWide"), f.wide, tall);
      gl.uniform3f(fly.at("uAt"), ...f.at);
      for (const [name, v] of [["uRound", f.round], ["uDrawn", f.drawn], ["uHole", f.hole], ["uSun", f.sun], ["uTime", t - 360], ["uGoes", f.goes * QUICK], ["uBurst", f.burst]] as const) gl.uniform1f(fly.at(name), v);
      gl.uniform3f(fly.at("uWave"), ...f.wave);
      at(0, body, fly, "uFlow");
      at(1, silk, fly, "uSilk");
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.viewport(0, 0, ...whole);
      show.use();
      at(0, small.texture, show, "uFrom");
      gl.uniform2f(show.at("uShift"), sx / size[0], sy / size[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      first?.(t - 360);
      // The flock stands still while the shutter is open, so that a wing is one wing; only the far ones are drawn out a little.
      const still = flight(began + 0.01);
      birds.look(whole, [sx, sy], look(still), [f.wide, tall], began - 359.99, 0.04, still.hole);
    },
  };
}
