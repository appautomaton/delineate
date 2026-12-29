// The iris, grown once when the film is loaded. It is not noise: it is some five thousand fibres in four layers, each a
// round strand with its own path, thickness and colour. Where there is a crypt they part around it, as they do in an
// eye, and the deeper layers show at its bottom. What comes out is unrolled: across is the way round, up is from the
// pupil's edge (0) to the root (1), so that the pupil can open and the fibres shorten.

import { HEAD, WHOLE, program, type Program } from "./stage.ts";

export type Iris = { /** Slope round, slope outward, height, openness to the light. */ relief: WebGLTexture; /** Its own colours. */ own: WebGLTexture; /** Every colour. */ all: WebGLTexture };
const [ROUND, OUT] = [4096, 1024];

/** Numbers that look like chance and are the same every time. */
export function chance(seed: number): () => number {
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const NOISE = `
float hash(ivec2 p) { uint n = uint(p.x) * 1597334677u ^ uint(p.y) * 3812015801u; n = (n ^ (n >> 15)) * 2246822519u; n ^= n >> 13; n *= 3266489917u; return float(n ^ (n >> 16)) / 4294967295.; }
/** Smooth noise, 0 to 1, that comes round again after \`turn\` steps in x. */
float noise(vec2 p, float turn) { ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f * f * (3. - 2. * f); int w = int(turn);
  int a = ((i.x % w) + w) % w, b = (a + 1) % w;
  return mix(mix(hash(ivec2(a, i.y)), hash(ivec2(b, i.y)), f.x), mix(hash(ivec2(a, i.y + 1)), hash(ivec2(b, i.y + 1)), f.x), f.y); }
float noise(vec2 p) { return noise(p, 1048576.); }
float many(vec2 p, float turn) { return noise(p, turn) * .5333 + noise(p * 2. + 17., turn * 2.) * .2667 + noise(p * 4. + 31., turn * 4.) * .1333 + noise(p * 8. + 47., turn * 8.) * .0667; }
float many(vec2 p) { return many(p, 65536.); }
`;

// Where the thick outer fibres end: a ring a third of the way out that runs in and out like a coast.
const COAST = `float coast(float th) { return .285 + .075 * (noise(vec2(th * 9., 3.), 9.) - .5) + .07 * (noise(vec2(th * 31., 8.), 31.) - .5) + .035 * (noise(vec2(th * 83., 5.), 83.) - .5); }`;

const STRAND = `${HEAD}${NOISE}${COAST}
uniform vec4 uCrypts[96]; uniform int uMany, uLayer, uSteps; uniform float uCount, uShift, uPart;
out float vX; out float vV; flat out vec4 vOne; out float vEnd;
float part(float th, float v) {
  for (int i = 0; i < uMany; i++) { vec4 c = uCrypts[i]; float t = (v - c.y) / c.w; if (abs(t) >= 1.) continue;
    float a = c.z * (1. - t * t) * uPart, d = fract(th - c.x + .5) - .5, w = c.z * 3.6; if (abs(d) < w) th += d / sqrt(d * d + c.z * c.z * .012) * a * (1. - abs(d) / w); }
  return th; }
void main() {
  int id = gl_InstanceID; float side = float(gl_VertexID & 1) * 2. - 1., s = float(gl_VertexID / 2) / float(uSteps);
  float r0 = hash(ivec2(id, uLayer * 7 + 1)), r1 = hash(ivec2(id, uLayer * 7 + 2)), r2 = hash(ivec2(id, uLayer * 7 + 3)), r3 = hash(ivec2(id, uLayer * 7 + 4)), r4 = hash(ivec2(id, uLayer * 7 + 5));
  float from, to, wide, th;
  if (uLayer == 2) {
    // The strong outer fibres go in pairs, and each pair closes in an arch at the coast.
    int pair = id / 2; float p0 = hash(ivec2(pair, 91)), p1 = hash(ivec2(pair, 92)), gap = (.35 + p1 * .5) / uCount * 2.; th = (float(pair) + .5 + (p0 - .5) * .9) / uCount * 2.;
    from = coast(th) + .012 * p1; to = 1.02; float v = mix(from, to, s), open = 1. - pow(1. - clamp((v - from) / (.09 + .12 * p1), 0., 1.), 2.4);
    th += (float(id & 1) - .5) * gap * (open + (v - from) * (r1 - .3) * 1.3); wide = mix(.0004, .0014, r2 * r2 * r2) * mix(1.3, .75, smoothstep(from, .9, v));
  } else if (uLayer == 3) {
    // Inside the coast: fine, straight, close together, down to the pupil.
    th = (float(id) + r0) / uCount; from = -.01; to = coast(th) + .03 + .05 * r1; wide = mix(.0007, .0015, r2);
  } else { th = (float(id) + r0 * 1.4) / uCount; from = uLayer == 0 ? .05 : coast(th) - .06 * r1; to = uLayer == 0 ? 1.02 : mix(.62, 1.05, sqrt(r3)); wide = uLayer == 0 ? mix(.0005, .0011, r2) : mix(.0003, .0010, r2 * r2); }
  float v = mix(from, to, s), lean = uLayer == 3 ? .25 : 1.;
  // What is near bends alike; and each has a little will of its own.
  th += lean * ((noise(vec2(th * 14., v * 2.2 + 5.), 14.) - .5) * .018 + (noise(vec2(th * 60., v * 3.0 + 9.), 60.) - .5) * .0040) * smoothstep(0., .5, v)
    + lean * (noise(vec2(float(id) * 7.31, v * mix(2.5, 7., r1)), 65536.) - .5) * (uLayer == 0 ? .012 : uLayer == 1 ? .0060 : .0036) * smoothstep(from, from + .2, v);
  // The outer iris is laid in folds where it bunches up each time the pupil opens, and the fibres run in little waves there.
  th += lean * sin(v * 52. + r4 * 2.6 + noise(vec2(th * 24., 2.), 24.) * 12.) * .00022 * smoothstep(.4, .75, v) * noise(vec2(th * 9., v * 3.), 9.) * 1.6;
  th = part(th, v);
  float tip = smoothstep(to, to - .16, v) * (uLayer == 2 ? 1. : smoothstep(from, from + .05, v)); if (uLayer != 1) tip = max(tip, .75);
  vX = side; vV = v; vOne = vec4(r1, r2, r3, float(uLayer)); vEnd = (v - from) / (to - from);
  gl_Position = vec4((th + uShift + side * wide * tip) * 2. - 1., v * 2. - 1., 0., 1.); }`;

const LAID = `${HEAD}${NOISE}${COAST}
in float vX; in float vV; flat in vec4 vOne; in float vEnd; layout(location = 0) out vec4 c;
void main() { float round_ = sqrt(max(0., 1. - vX * vX)); int layer = int(vOne.w + .5);
  // A strand is itself a bundle of threads.
  float threads = noise(vec2(vX * 2.6 + vOne.x * 90., vV * 22. + vOne.y * 40.)) - .5;
  float h = layer == 0 ? .06 + .13 * round_ + .07 * vOne.y : layer == 1 ? .32 + .14 * round_ + .16 * vOne.y : layer == 2 ? .44 + .20 * round_ + .13 * vOne.y + .10 * exp(-vEnd * 7.) : .26 + .10 * round_ + .12 * vOne.y + .22 * smoothstep(.0, .3, vV);
  h += threads * .05 * round_ - (layer == 2 ? .22 : .1) * smoothstep(.55, 1., vV);
  c = vec4(h, fract(vOne.x * 7.7 + vOne.y * 3.1), .5 + .5 * threads + .3 * round_, float(layer) / 3.); gl_FragDepth = 1. - clamp(h, 0., 1.); }`;

// Light it cannot have by itself: how open each place is, seen from forty-eight points round it; then its colours.
const GROWN = `${HEAD}${NOISE}${COAST}
in vec2 vUv; uniform sampler2D uLaid; layout(location = 0) out vec4 relief; layout(location = 1) out vec4 own; layout(location = 2) out vec4 all;
const vec2 MM = vec2(25., 3.9);
float furrow(vec2 q) { float d = 0.; for (int k = 0; k < 5; k++) { float at = .50 + .105 * float(k) + .035 * (noise(vec2(q.x * 7., float(k) * 9.), 7.) - .5) + .012 * (noise(vec2(q.x * 40., float(k) * 5.), 40.) - .5);
  float there = smoothstep(.34, .62, noise(vec2(q.x * 5. + float(k), float(k) * 3. + 40.), 5.)), w = .013 + .005 * float(k); d += there * exp(-pow((q.y - at) / w, 2.)) * .10; } return d; }
float hemmed(vec2 q) { return .030 + .016 * noise(vec2(q.x * 130., 1.), 130.) + .016 * noise(vec2(q.x * 41., 2.), 41.); }
// Round the pupil the lining is turned out, a soft uneven lip.
float high(vec2 q) { float lip = hemmed(q), t = clamp(q.y / lip, 0., 1.); float land = (many(vec2(q.x * 26., q.y * 4.5 + 70.), 26.) - .5) * .42 + (noise(vec2(q.x * 9., q.y * 2.5 + 11.), 9.) - .5) * .25; return max(texture(uLaid, q).r - furrow(q) + land * smoothstep(.0, .2, q.y), (.40 + .10 * noise(vec2(q.x * 130., 1.), 130.)) * sqrt(1. - t * t)); }
vec3 lin(int h) { vec3 c = vec3(float(h >> 16), float((h >> 8) & 255), float(h & 255)) / 255.; return pow(c, vec3(2.2)); }
vec3 wheel(float h) { vec3 w[9]; w[0] = lin(0xf7a81f); w[1] = lin(0xf0591a); w[2] = lin(0xc21f3a); w[3] = lin(0x86206f); w[4] = lin(0x40309c); w[5] = lin(0x1650c0); w[6] = lin(0x0890b8); w[7] = lin(0x0aa578); w[8] = lin(0xb4b02c);
  h = fract(h) * 9.; int i = int(h); float f = fract(h); return mix(w[i % 9], w[(i + 1) % 9], f * f * (3. - 2. * f)); }
void main() { vec2 q = vUv, px = 1. / vec2(textureSize(uLaid, 0)); vec4 s = texture(uLaid, q); float h = high(q);
  // The threads catch a little of the light; the land they lie on, most of it.
  vec2 slope = vec2(0); for (int k = 0; k < 3; k++) { vec2 e = vec2(.006, .006) * (k == 0 ? 1. : k == 1 ? 5. : 16.) / MM; slope += (k == 0 ? .30 : k == 1 ? .55 : 1.2) * vec2(high(q + vec2(e.x, 0)) - high(q - vec2(e.x, 0)), high(q + vec2(0, e.y)) - high(q - vec2(0, e.y))) / (2. * e * MM); }
  float shut = 0.; for (int k = 0; k < 48; k++) { float a = float(k) * 2.39996, r = .012 + .34 * pow((float(k) + .5) / 48., 1.4); vec2 o = vec2(cos(a), sin(a)) * r; float up = (high(q + o / MM) - h) * .42; shut += max(0., up / sqrt(up * up + r * r) - .06); }
  float open = pow(clamp(1. - shut / 48. * 2.7, 0., 1.), 1.3); int layer = int(s.a * 3. + .5); float v = q.y, one = s.g;
  relief = vec4(slope * .42, h, open);

  float zone = coast(q.x), slow = noise(vec2(q.x * 3., 1.), 3.), patchy = many(vec2(q.x * 12., v * 2.5), 12.), fine = many(vec2(q.x * 90., v * 9. + 7.), 90.);
  // Its own colours: rust and gold from the pupil to past the coast, then moss, sea green, and a slate blue to the root.
  float at = v + (patchy - .5) * .34 + (slow - .5) * .20;
  vec3 c = mix(lin(0x6a2606), lin(0xb35c10), smoothstep(.02, .16, v)); c = mix(c, lin(0xd99224), smoothstep(.10, .30, at)); c = mix(c, lin(0x8f8a2c), smoothstep(.27, .40, at)); c = mix(c, lin(0x3f8a62), smoothstep(.36, .54, at)); c = mix(c, lin(0x2b8a94), smoothstep(.50, .70, at)); c = mix(c, lin(0x2f6796), smoothstep(.68, .92, at));
  c *= layer == 3 ? mix(.35, 1.25, one) * mix(.40, 1.25, smoothstep(.25, .75, noise(vec2(q.x * 210., v * 3.), 210.) * .6 + noise(vec2(q.x * 47., v * 2. + 8.), 47.) * .4)) : mix(.62, 1.22, one); c = mix(vec3(dot(c, vec3(.3, .6, .1))), c, .88); c *= mix(.45, 1.2, smoothstep(.3, .72, many(vec2(q.x * 38., v * 2.2 + 50.), 38.))); c = mix(c, c.grb * .5 + c * .6, (fract(one * 5.3) - .5) * .35);
  // The strongest strands are pale: they are bare, with no pigment on them.
  float bare = (layer == 2 ? 1. : .25) * smoothstep(.45, .95, one) * smoothstep(zone, zone + .12, v); c = mix(c, lin(0xc4d8c4) * mix(vec3(1), c / max(c.r, max(c.g, c.b)), .45), bare * .34);
  vec3 deep = mix(lin(0x3a1804), lin(0x0b2230), smoothstep(.2, .5, at)); c = mix(deep, c, layer == 0 ? .40 : layer == 1 ? .80 : 1.);
  // Rust that has settled here and there on top of everything.
  vec2 w = vec2(many(vec2(q.x * 30., v * 5. + 60.), 30.), many(vec2(q.x * 30., v * 5. + 90.), 30.)) - .5; float freckle = smoothstep(.63, .80, many(vec2(q.x * 20. + w.x * 2.4, v * 3.4 + 20. + w.y * 2.4), 20.) + .16 * (fine - .5) + .10 * (h - .5)) * smoothstep(.22, .4, v); c = mix(c, c * lin(0xe08a3c) * 1.1 + lin(0x5c2406) * .55, freckle * .85);
  float rim = smoothstep(.74 - .12 * (patchy - .5), .97, v); vec3 ring = mix(vec3(1), vec3(.050, .085, .14), rim);
  // The dark lining of the iris comes round the pupil's edge as a beaded hem.
  float hem = hemmed(q), lined = 1. - smoothstep(hem * .7, hem * 1.3, v);
  own = vec4(mix(c * ring, lin(0x1c0a03), lined * .93), 1.);

  // Every colour: the wheel goes round once from the pupil outward, and drifts as it goes about, so no ring is one colour.
  // Like an opal, strands that lie side by side have caught different parts of it.
  float bundle = noise(vec2(q.x * 58., v * 1.7 + 3.), 58.), turn = -.03 + pow(v, .72) * .92 + (slow - .5) * .20 + (patchy - .5) * .30 + (bundle - .5) * .34 + (one - .5) * .14;
  vec3 a = wheel(turn); a *= mix(.45, 1.35, fract(one * 3.7)) * mix(.42, 1.2, smoothstep(.3, .7, many(vec2(q.x * 34., v * 2. + 30.), 34.))); a = mix(a, mix(vec3(1), a / max(a.r, max(a.g, a.b)), .45), bare * .18);
  a = mix(wheel(turn + .14) * .06, a, layer == 0 ? .36 : layer == 1 ? .80 : 1.);
  all = vec4(mix(a * mix(vec3(1), vec3(.05, .05, .12), rim * .92), vec3(.012, .004, .01), lined * .93), 1.); }`;

/** Where the fibres part: many just outside the coast, fewer and longer toward the root. */
function crypts(): Float32Array {
  const roll = chance(27), out: number[][] = [];
  const near = ([a, b, c, d]: number[]) => out.some(([x, y, w, h]) => Math.abs(((a - x + 1.5) % 1) - 0.5) < (c + w) * 1.05 && Math.abs(b - y) < (d + h) * 0.8);
  for (const [n, low, high, wide, tall] of [[30, 0.36, 0.5, 0.0095, 0.105], [26, 0.48, 0.74, 0.0065, 0.1], [30, 0.72, 0.93, 0.0042, 0.05]])
    for (let k = 0, tries = 0; k < n && tries < 900; tries++) {
      const one = [roll(), low + (high - low) * roll(), wide * (0.35 + 0.9 * roll() ** 1.5), tall * (0.5 + 0.8 * roll())];
      if (!near(one)) (out.push(one), k++);
    }
  return new Float32Array(out.flat());
}

const grownOnce = new WeakMap<WebGL2RenderingContext, Iris>();
/** The eye has it, and so has the mark; it is grown once. */
export const iris = (gl: WebGL2RenderingContext): Iris => grownOnce.get(gl) ?? (grownOnce.set(gl, grow(gl)), grownOnce.get(gl)!);

function grow(gl: WebGL2RenderingContext): Iris {
  const make = (format: number, levels: number) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, levels, format, ROUND, OUT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    return t;
  };
  const to = gl.createFramebuffer()!, depth = gl.createRenderbuffer()!, laid = make(gl.RGBA16F, 1), places = crypts();
  gl.bindFramebuffer(gl.FRAMEBUFFER, to);
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, ROUND, OUT);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, laid, 0);
  gl.viewport(0, 0, ROUND, OUT);
  gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
  gl.clearColor(0.02, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const strand: Program = program(gl, STRAND, LAID);
  strand.use();
  gl.uniform4fv(strand.at("uCrypts"), places);
  gl.uniform1i(strand.at("uMany"), places.length / 4);
  for (const [layer, count, steps, part] of [[0, 2600, 60, 0.3], [1, 4600, 60, 0.62], [3, 1700, 24, 0.4], [2, 760, 110, 0.70]]) {
    gl.uniform1i(strand.at("uLayer"), layer); gl.uniform1f(strand.at("uCount"), count); gl.uniform1i(strand.at("uSteps"), steps); gl.uniform1f(strand.at("uPart"), part);
    for (const shift of [-1, 0, 1]) (gl.uniform1f(strand.at("uShift"), shift), gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, steps * 2 + 2, count));
  }
  gl.disable(gl.DEPTH_TEST);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null);
  gl.deleteRenderbuffer(depth);
  const levels = 9, [relief, own, all] = [make(gl.RGBA16F, levels), make(gl.SRGB8_ALPHA8, levels), make(gl.RGBA16F, levels)];
  [relief, own, all].forEach((t, k) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, t, 0));
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
  const grown = program(gl, WHOLE, GROWN);
  grown.use();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, laid);
  gl.uniform1i(grown.at("uLaid"), 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  for (const t of [relief, own, all]) {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  gl.deleteFramebuffer(to); gl.deleteTexture(laid);
  return { relief, own, all };
}
