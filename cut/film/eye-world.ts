// What the eye has in front of it, as one round picture of everything from straight ahead (the middle) to far behind
// its own temples (the rim). It is the only light there is: the wet surface mirrors it, the skin and the white are lit by
// it blurred, and the cornea gathers it onto the iris. The lids and lashes are drawn into it too, so that they shade the
// eye and show in its shine.

import { HEAD, WHOLE, program, type Program } from "./stage.ts";
import { NOISE } from "./eye-iris.ts";
import { COUNT, windows } from "./windows/windows.ts";

export const WORLD = 1536;
/** From a direction to its place in the round picture, and back. */
export const ROUND = `
const float WIDE = 2.6;
vec2 spot(vec3 d) { float l = length(d.xy); return .5 + .5 * d.xy / max(l, 1e-5) * acos(clamp(d.z, -1., 1.)) / WIDE; }
vec3 way(vec2 uv) { vec2 q = uv * 2. - 1.; float l = length(q), a = l * WIDE; return vec3(q / max(l, 1e-5) * sin(a), cos(a)); }
`;

/** Paints what is in front of the eye into the bound framebuffer, `WORLD` square, as seen at frame `t`. */
export type Outlook = (t: number) => void;

// The flood: a tunnel hung with the film's own windows, seven walls deep, rushing away from the eye. In a mirror that
// bulges, what goes away goes to the middle: they run in from the edge of the eye to the pupil, and grow small.
const FLOOD = `${HEAD}precision highp sampler2DArray;${NOISE}${ROUND}
in vec2 vUv; uniform sampler2DArray uPanes; uniform float uGone, uStep, uLight, uEven; out vec4 c;
float inside(float x, float half_, float w) { return clamp((half_ - abs(x)) / w + .5, 0., 1.) * min(1., 2. * half_ / w); }
void main() { vec3 d = way(vUv); float a = acos(clamp(d.z, -1., 1.)), az = atan(d.y, d.x) / 6.28318530718 + .5; if (length(vUv * 2. - 1.) > 1.) { c = vec4(0); return; }
  float px = 2. * WIDE / float(${WORLD}), s = max(sin(a), .004); vec3 light = vec3(0); float clear = 1., rho = 4.2;
  for (int k = 0; k < 7; k++) { float cells = floor(6.2832 * rho / 1.1), z = rho * cos(a) / s, go = uGone * (1. + .22 * hash(ivec2(k, 5))) + float(k) * 31.7;
    float z0 = z - go, row = floor(z0 / .66), x = az * cells + hash(ivec2(int(row), k * 31)) * 7.; ivec2 id = ivec2(int(mod(floor(x), cells)) + k * 211, int(row));
    // The shutter is open while they pass, and far down they are smaller than one point of the picture.
    float fz = rho / (s * s) * px + uStep, fx = px / s * rho * .7;
    vec2 q = vec2((fract(x) - .5) * 1.1, (fract(z0 / .66) - .5) * .66); float r = hash(id), r2 = hash(id + 77), r3 = hash(id + 191), big = mix(.34, .52, r2 * r2), w = big, h = big * .5625; q.x += (r3 - .5) * .2 * (1. - big);
    float cover = step(.26, r) * inside(q.x, w, fx) * inside(q.y, h, fz);
    if (cover > .001) { vec2 uv = vec2(q.x / w, q.y / h * (d.y > 0. ? -1. : 1.)) * .5 + .5; vec3 pane = textureGrad(uPanes, vec3(uv, floor(fract(r3 * 7.7 + r) * ${COUNT}.)), vec2(fx / w * .5, 0.), vec2(0., fz / h * .5)).rgb;
      // Nearly all of them are dim, and a few are lamps; until, near the end, all shine alike.
      light += clear * cover * pane * mix(r2 > .78 ? 30. : 2.2, 3.3, uEven); }
    clear *= 1. - cover; rho *= 1.55; }
  // They come thickest from above and from the left.
  float where = .05 + 1.7 * pow(max(0., dot(d, normalize(vec3(-.62, .52, .5)))), 2.6) + .7 * pow(max(0., dot(d, normalize(vec3(.9, -.12, .3)))), 5.) + .16 * smoothstep(.6, .1, a);
  where = mix(where, .95, uEven);
  light *= where * smoothstep(2.5, 1.7, a) * uLight; c = vec4(light, 1.); }`;

// The sky it has just been: every colour, soft, and one bright place high on the left to see by.
const SKY = `${HEAD}${NOISE}${ROUND}
in vec2 vUv; uniform float uTime, uLight, uSlit; out vec4 c;
vec3 lin(int h) { vec3 v = vec3(float(h >> 16), float((h >> 8) & 255), float(h & 255)) / 255.; return pow(v, vec3(2.2)); }
vec3 wheel(float h) { vec3 w[7]; w[0] = lin(0xffb03a); w[1] = lin(0xff4a3a); w[2] = lin(0xe02aa0); w[3] = lin(0x6a3cff); w[4] = lin(0x1a7bff); w[5] = lin(0x12c8d8); w[6] = lin(0x3fd67a); h = fract(h) * 7.; int i = int(h); return mix(w[i % 7], w[(i + 1) % 7], smoothstep(0., 1., fract(h))); }
void main() { vec3 d = way(vUv); if (length(vUv * 2. - 1.) > 1.) { c = vec4(0); return; }
  vec2 q = d.xy * 1.6 + vec2(uTime * .05, 0.); vec2 w = vec2(many(q + 3.), many(q + 19.)) - .5; float veil = many(q * vec2(1.2, 2.6) + w * 2.6 + vec2(0., uTime * .08) + 40.);
  vec3 sky = wheel(.10 + d.x * .30 - d.y * .22 + w.x * .9 + .5 * veil) * (.04 + .9 * smoothstep(.42, .80, veil));
  // The bright place is the slit of light of a while ago, tall and narrow, far round to the left.
  float turn = atan(d.x, d.z), tall = asin(clamp(d.y, -1., 1.)); float key = smoothstep(.108, .062, abs(turn + 1.30)) * smoothstep(.60, .46, abs(tall + .22)), side = .14 * smoothstep(.86, 1., dot(d, normalize(vec3(.96, .16, -.06))));
  sky = sky * (.45 + .9 * smoothstep(-.6, .7, d.y)) + key * uSlit * vec3(1., .95, .88) * 130. + side * (.15 + .85 * uSlit) * vec3(.30, .70, 1.6) * 3.2;
  c = vec4(sky * uLight * smoothstep(2.55, 1.9, acos(clamp(d.z, -1., 1.))), 1.); }`;

export async function outlooks(gl: WebGL2RenderingContext): Promise<{ flood(t: number, o: { light: number; even: number }): void; sky(t: number, o: { light: number; slit: number }): void }> {
  const paint = (p: Program, set: () => void) => { gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); p.use(); set(); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const panes = (await windows(gl)).small;
  const flood = program(gl, WHOLE, FLOOD), sky = program(gl, WHOLE, SKY);
  // How far the flood has run: slowly at first, and faster and faster.
  const gone = (t: number) => { const s = Math.max(0, t - 178); return 0.10 * s + 0.0075 * s * s + 0.00026 * s * s * s; };
  return {
    flood: (t, { light, even }) => paint(flood, () => {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, panes); gl.uniform1i(flood.at("uPanes"), 0);
      gl.uniform1f(flood.at("uGone"), gone(t)); gl.uniform1f(flood.at("uStep"), gone(t + 0.5) - gone(t)); gl.uniform1f(flood.at("uLight"), light); gl.uniform1f(flood.at("uEven"), even);
    }),
    sky: (t, { light, slit }) => paint(sky, () => { gl.uniform1f(sky.at("uTime"), (t - 400) / 24); gl.uniform1f(sky.at("uLight"), light); gl.uniform1f(sky.at("uSlit"), slit); }),
  };
}
