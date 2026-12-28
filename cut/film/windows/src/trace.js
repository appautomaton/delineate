// Lintel's house, and its picture made by following light: a sun with a breadth, a sky, and what the walls give each
// other. Metres; x runs right and down the page, z left and down, y up.

export const BOXES = [], BALLS = [];
const [PLASTER, WATER] = [0, 1];
const box = (x, y, z, w, h, d, tint, kind = PLASTER) => BOXES.push({ from: [x, y, z], to: [x + w, y + h, z + d], tint, kind });
const [CORAL, ROSE, SAND, CREAM, CLAY, INDIGO, OAK] = ["#f0623f", "#f58e78", "#f7c08d", "#fff2dc", "#c94a2b", "#1c3fd0", "#c98147"];
const T = 0.34, HIGH = 2.9;
/** A wall along x (or along z) with openings [from, to, sill, head], each closed above by its lintel. */
function wall(x, z, long, alongZ, tint, openings = [], high = HIGH, base = 0) {
  const put = (a, b, lo, hi) => b > a && hi > lo && (alongZ ? box(x, base + lo, z + a, T, hi - lo, b - a, tint) : box(x + a, base + lo, z, b - a, hi - lo, T, tint));
  let at = 0;
  for (const [a, b, sill, head] of openings) { put(at, a, 0, high); put(a, b, 0, sill); put(a, b, head, high); at = b; }
  put(at, long, 0, high);
}
// Floors, a hand above the ground.
box(-9, 0, -6.5, 18, 0.16, 5, SAND); box(-9, 0, -1.5, 5.5, 0.16, 8, CREAM); box(4, 0, -1.5, 5, 0.16, 8, ROSE); box(-3.5, 0, -1.5, 7.5, 0.1, 8, CREAM);
// The long room, at the back, and the studio beside it.
wall(-9, -6.5, 18, false, CORAL, [[1, 3.4, 0.9, 2.3], [5.2, 6, 0.9, 2.3], [12.5, 16.4, 0.4, 2.4]]);
wall(-9, -6.5, 13, true, CORAL, [[1.2, 3.6, 0.16, 2.35], [6.2, 7.1, 0.9, 2.3], [7.7, 8.6, 0.9, 2.3], [9.2, 10.1, 0.9, 2.3]]);
wall(-9, -1.5, 9.4, false, ROSE, [[1.2, 2.2, 0.16, 2.2], [5.9, 6.7, 0.16, 2.35], [7.1, 7.9, 0.16, 2.35], [8.3, 9.1, 0.16, 2.35]]);
wall(0.4, -6.5, 5.3, true, ROSE, [[1.2, 2.2, 0.16, 2.2]]);
wall(0.4, -1.5, 8.6, false, CORAL, [[0.7, 3, 0.16, 2.35], [5.2, 6.1, 0.16, 2.2]]);
// The kitchen, down the left side.
wall(-3.84, -1.5, 8, true, CORAL, [[1.2, 4.6, 0.16, 2.35], [5.8, 6.8, 0.9, 2.2]]);
wall(-9, 6.16, 5.5, false, CORAL, [[0.9, 2.1, 0.9, 2.3], [2.7, 4.6, 0.16, 2.35]]);
// The bedroom, down the right, and the front of the court with its three posts.
wall(4, -1.5, 8, true, CORAL, [[1, 1.9, 0.16, 2.2], [3.4, 6.6, 0.6, 2.3]]);
wall(4, 6.16, 5, false, CORAL, [[1, 3.9, 0.6, 2.3]]);
wall(8.66, -6.5, 13, true, CORAL, [[1.4, 3.8, 0.9, 2.3], [7.2, 8.2, 1.2, 2.2], [9, 10, 1.2, 2.2], [10.8, 11.8, 1.2, 2.2]]);
for (const x of [-1.9, 0.25, 2.4]) box(x, 0, 6.16, T, 2.5, T, CORAL);
box(-3.5, 2.5, 6.16, 7.5, 0.4, T, CORAL);
// Over the end of the studio, a roof to sit on, and the stair up from the court.
box(5.4, HIGH, -6.5, 3.6, 0.22, 5.34, CREAM); wall(5.4, -6.5, 3.6, false, CORAL, [], 0.9, HIGH + 0.22); wall(8.66, -6.5, 5.34, true, CORAL, [], 0.9, HIGH + 0.22);
for (let k = 0; k < 11; k++) box(4.06 - 0.3 * (11 - k), 0, -1.16, 0.3, 0.28 * (k + 1), 1.05, ROSE);
// The pool, let into the court; its edge; a bench.
box(-2.5, 0, 1.1, 5.2, 0.14, 3.5, CLAY); box(-2.32, 0, 1.28, 4.84, 0.155, 3.14, INDIGO, WATER);
box(-3.3, 0, 5.2, 0.6, 0.5, 0.8, CLAY);
// What they own: a table and its stools, a counter, two chairs that face each other, a bed, shelves.
box(-7.6, 0.8, 1.2, 1.1, 0.1, 2.8, OAK); for (const z of [1.3, 3.7]) box(-7.3, 0.16, z, 0.5, 0.66, 0.14, OAK);
for (const z of [1.5, 2.4, 3.3]) { box(-8.2, 0.16, z, 0.42, 0.45, 0.42, INDIGO); box(-6.2, 0.16, z, 0.42, 0.45, 0.42, INDIGO); }
box(-4.6, 0.16, 4.3, 0.72, 0.9, 1.5, CREAM); box(-8.6, 0.16, 5.3, 3, 0.9, 0.7, CREAM);
box(-7.6, 0.16, -5.6, 3.2, 0.42, 1.1, INDIGO); box(-7.6, 0.58, -5.75, 3.2, 0.4, 0.3, INDIGO); box(-6.9, 0.16, -3.7, 1.7, 0.3, 0.9, CREAM); box(-3.2, 0.16, -6.1, 2.6, 1.7, 0.4, OAK);
box(1.7, 0.16, -4.8, 0.55, 0.5, 0.55, CLAY); box(3.3, 0.16, -3.6, 0.55, 0.5, 0.55, CLAY); box(1.3, 0.16, -6.1, 3.2, 0.9, 0.5, CREAM);
box(5.3, 0.16, 0.6, 3.2, 0.45, 2.3, OAK); box(5.3, 0.6, 0.65, 3.0, 0.2, 2.2, CREAM); box(7.85, 0.78, 0.8, 0.5, 0.16, 0.8, INDIGO); box(7.85, 0.78, 1.95, 0.5, 0.16, 0.8, INDIGO);
// Trees: [x, y, z, radius, colour].
const LEAF = "#0f6b52", tree = (x, z, s, high) => { box(x - 0.07 * s, 0, z - 0.07 * s, 0.14 * s, high, 0.14 * s, OAK); for (const [a, b, c, r] of [[0, 0, 0, 1], [0.7, -0.25, 0.3, 0.72], [-0.6, -0.15, 0.45, 0.78], [0.1, 0.55, -0.35, 0.7], [-0.25, -0.2, -0.7, 0.66], [0.45, 0.35, 0.5, 0.55]]) BALLS.push([x + a * s, high + b * s, z + c * s, r * s, LEAF]); };
tree(2.9, 0.3, 0.72, 2.7); tree(-11.6, 3.2, 1.25, 3.1); tree(11.9, -1.8, 1.05, 2.7); tree(-11.2, -7.6, 0.8, 2);
for (const [x, z] of [[10.6, 1.6], [10.6, 3.3], [10.6, 5]]) { box(x, 0, z, 0.9, 0.55, 0.9, CLAY); BALLS.push([x + 0.45, 0.9, z + 0.45, 0.62, LEAF]); }
box(-3.5, 0, 6.5, 7.5, 0.07, 4.4, CREAM); for (let k = 0; k < 4; k++) box(-0.9, 0, 11.4 + k * 1.25, 1.9, 0.07, 0.9, CREAM);

// Where we look from, and where a place in the house falls on the page (1600 wide).
export const VIEW = { high: (50 * Math.PI) / 180, scale: 33.5, at: [968, 392] };
const [sh, ch] = [Math.sin(VIEW.high), Math.cos(VIEW.high)], R = Math.SQRT1_2;
export const project = ([x, y, z]) => [VIEW.at[0] + (x - z) * R * VIEW.scale, VIEW.at[1] + ((x + z) * R * sh - y * ch) * VIEW.scale];

/** The way to the sun at a day of the year and an hour, 38 degrees north; the page's right is north. */
export function sun(day, hour) {
  const lat = 0.663, dec = -0.4091 * Math.cos((2 * Math.PI * (day + 10)) / 365), h = ((hour - 12) * Math.PI) / 12;
  const up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h), east = -Math.cos(dec) * Math.sin(h), north = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(h), a = -0.62;
  return [east * Math.cos(a) - north * Math.sin(a), up, -(north * Math.cos(a) + east * Math.sin(a))];
}
/** Whether anything stands between a place and the sun. */
export function shaded(p, d) {
  return BOXES.some(({ from, to }) => { let a = 1e-3, b = 1e3; for (let c = 0; c < 3; c++) { const i = (from[c] - p[c]) / d[c], j = (to[c] - p[c]) / d[c]; a = Math.max(a, Math.min(i, j)); b = Math.min(b, Math.max(i, j)); } return a < b; })
    || BALLS.some(([x, y, z, r]) => { const o = [x - p[0], y - p[1], z - p[2]], t = o[0] * d[0] + o[1] * d[1] + o[2] * d[2]; return t > 0 && o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - t * t < r * r; });
}

const light = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
export async function trace(canvas, passes, to, ground = "#f6a166") {
  const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
  gl.getExtension("EXT_color_buffer_float"); gl.getExtension("EXT_float_blend");
  const make = (source) => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, "#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }"], [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n${source}`]]) {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return p;
  };
  const draw = make(`uniform vec4 from[${BOXES.length}], upto[${BOXES.length}], ball[${BALLS.length}]; uniform vec3 leaf, sunward, ground; uniform vec2 size; uniform uint pass_; out vec4 colour;
uint state; float rnd() { state = state * 747796405u + 2891336453u; uint w = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u; return float((w >> 22u) ^ w) / 4294967296.; }
vec3 tint(float v) { int c = int(v); return vec3(c >> 16 & 255, c >> 8 & 255, c & 255) / 255.; }
float hit(vec3 o, vec3 d, float far, out vec3 n, out vec3 albedo, out float kind) {
  float t = far; vec3 i = 1. / d; kind = 0.; n = vec3(0); albedo = vec3(0);
  if (d.y < 0.) { float g = -o.y * i.y; if (g > 1e-4 && g < t) { t = g; n = vec3(0, 1, 0); albedo = ground; } }
  for (int k = 0; k < ${BOXES.length}; k++) { vec3 a = (from[k].xyz - o) * i, b = (upto[k].xyz - o) * i, lo = min(a, b), hi = max(a, b); float s = max(max(lo.x, lo.y), lo.z), e = min(min(hi.x, hi.y), hi.z);
    if (s < e && s > 1e-4 && s < t) { t = s; n = -sign(d) * step(lo.yzx, lo) * step(lo.zxy, lo); albedo = tint(from[k].w); albedo *= albedo * (albedo * .305306011 + .682171111) + .012522878; kind = upto[k].w; } }
  for (int k = 0; k < ${BALLS.length}; k++) { vec3 c = o - ball[k].xyz; float b = dot(c, d), q = b * b - dot(c, c) + ball[k].w * ball[k].w; if (q > 0.) { float s = -b - sqrt(q); if (s > 1e-4 && s < t) { t = s; n = normalize(c + d * s); albedo = leaf; kind = 2.; } } }
  return t; }
bool dark(vec3 o, vec3 d) { vec3 i = 1. / d;
  for (int k = 0; k < ${BOXES.length}; k++) { vec3 a = (from[k].xyz - o) * i, b = (upto[k].xyz - o) * i, lo = min(a, b), hi = max(a, b); if (max(max(max(lo.x, lo.y), lo.z), 1e-4) < min(min(hi.x, hi.y), hi.z)) return true; }
  for (int k = 0; k < ${BALLS.length}; k++) { vec3 c = o - ball[k].xyz; float b = dot(c, d), q = b * b - dot(c, c) + ball[k].w * ball[k].w; if (q > 0. && -b > 0.) return true; }
  return false; }
vec3 sky(vec3 d) { return mix(vec3(.62, .55, .95), vec3(.2, .36, 1.), clamp(d.y, 0., 1.)) * .95; }
vec3 ball3() { float z = rnd() * 2. - 1., a = rnd() * 6.2831853; return vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z); }
void main() { state = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + pass_ * 26699u + 1u; rnd(); vec3 sum = vec3(0);
  vec3 fwd = -vec3(${R} * ${ch}, ${sh}, ${R} * ${ch}), right = vec3(${R}, 0, -${R}), up = cross(right, fwd);
  for (int s = 0; s < 4; s++) {
    vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) + vec2(rnd(), rnd()) - .5; p = (p * 1600. / size.x - vec2(${VIEW.at})) / ${VIEW.scale.toFixed(2)};
    vec3 o = right * p.x - up * p.y - fwd * 60., d = fwd, through = vec3(1), n, albedo; float kind;
    for (int bounce = 0; bounce < 4; bounce++) {
      float t = hit(o, d, 1e3, n, albedo, kind);
      if (t > 900.) { sum += through * sky(d); break; }
      o += d * t + n * 1e-3;
      if (kind > .5 && kind < 1.5 && bounce == 0) { float f = .04 + .5 * pow(1. - abs(dot(d, n)), 3.); vec2 w = o.xz * 2.6; vec3 m = normalize(n + .016 * vec3(sin(w.x * 2.1 + sin(w.y * 1.7)), 0., cos(w.y * 2.3 + sin(w.x * 1.3)))); if (rnd() < f + .1) { d = reflect(d, m); through *= 1.4; continue; } }
      if (kind < .5 && n.y > .5 && o.y > 2.8 && o.y < 4.2) albedo = mix(albedo, vec3(1., .88, .72), .85);
      if (kind > 1.5) n = normalize(n + ball3() * .55);
      through *= albedo;
      vec3 l = normalize(sunward + ball3() * .013); float c = dot(n, l);
      if (c > 0. && !dark(o, l)) sum += through * c * vec3(1.42, 1.06, .72) * 1.62;
      d = normalize(n + ball3() * .999);
    }
  }
  colour = vec4(sum / 4., 1.); }`.replaceAll("pass_", "turn"));
  const show = make(`uniform sampler2D from; uniform float share; out vec4 colour; void main() { vec3 c = texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb * share; c = 1. - exp(-c * 1.5); c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); colour = vec4(c, 1.); }`);
  const texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, canvas.width, canvas.height);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const sum = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sum); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(draw);
  const u = (p, name) => gl.getUniformLocation(p, name);
  gl.uniform4fv(u(draw, "from"), BOXES.flatMap((b) => [...b.from, parseInt(b.tint.slice(1), 16)])); gl.uniform4fv(u(draw, "upto"), BOXES.flatMap((b) => [...b.to, b.kind])); gl.uniform4fv(u(draw, "ball"), BALLS.flatMap((b) => b.slice(0, 4)));
  gl.uniform3fv(u(draw, "leaf"), light(BALLS[0][4])); gl.uniform3fv(u(draw, "sunward"), to); gl.uniform3fv(u(draw, "ground"), light(ground)); gl.uniform2f(u(draw, "size"), canvas.width, canvas.height);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.SCISSOR_TEST);
  // In tiles, so no one piece of work is long enough for the system to stop it.
  for (let k = 0; k < passes; k++) {
    gl.uniform1ui(u(draw, "turn"), k + 1);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { gl.scissor((x * canvas.width) / 4, (y * canvas.height) / 4, canvas.width / 4, canvas.height / 4); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.finish();
    await new Promise((done) => setTimeout(done));
  }
  gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(show); gl.uniform1f(u(show, "share"), 1 / passes); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
