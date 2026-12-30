// Frames 40 to 99: "Everyone can build a SaaS". One prompt box stands in the same pixels while the sentence is typed. On
// every kick all the rest is another product's own place, and each is made in its own way. Of the box only its light
// changes: every world works out what falls on it, and the box is glass, so it shows what is behind it and beside it.
//
//   40 Fairweather  washing in the wind: cloth, lit through             70 Selvage    the shed of a loom: spun yarn
//   50 Lintel       a court of walls and water: light laid on boxes     80 Perennial  a border from inside: petals
//   60 Petri        a cell divides: light, added up                     90 Side B     a record as a country: grooves
//
// BOX is where it stands, for the scenes on either side.
import { HEAD, WHOLE, plate, program } from "./stage.js?316b76f7";
import { type, word } from "./words.js?316b76f7";
/** The box in a picture 1920 wide and 1080 high, from its middle: half its width and height, its corners, its glass rim;
    the key's place and radius; where the type begins and how big it is. */
export const BOX = { half: [556, 88], corner: 66, rim: 15, key: [468, 0], radius: 63, type: -496, em: 72 };
export const SENTENCE = "Everyone can build a SaaS";
const FIRST = 40, BEAT = 10;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a, b, t) => a + (b - a) * t;
const light = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
/** The operator's hand: every world is met already moving, on the kick, and the camera comes to rest without quite stopping. */
const settle = (u) => 0.8 * (1 - (1 - u) ** 2.2) + 0.2 * u;
/** How far the looks round a place are turned: other for each moment of one picture, and the same whenever it is drawn again. */
const turned = (time) => ((time * 24) % 1) * 61;
// What every world's shaders share: the camera, and the box as a thing in the world that throws a shadow. It is glass with
// a milky heart, so its shade is not black, and its clear rim gathers a bright line round it.
const SEE = `${HEAD}uniform vec3 uEye, uSun, uShine; uniform mat3 uAim; uniform vec2 uLens, uHalf; uniform float uFar, uTime, uU; uniform vec2 uShift;
float sheet(vec2 p) { vec2 q = abs(p) - uHalf + uHalf.y * .75; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - uHalf.y * .75; }
float slab(vec3 p, vec3 l, float soft) { vec3 q = (p - uEye) * uAim, m = l * uAim; float t = (-uFar - q.z) / m.z; if (t < 0.) return 1.; float d = sheet(q.xy + m.xy * t), w = t * soft + .004;
  float line = (d + w * .5 + uHalf.y * .09) / (w * .6 + uHalf.y * .05); return mix(.34, 1., smoothstep(-w, w, d)) + .5 * exp(-line * line); }
vec3 face(vec2 uv) { return uEye + uAim * vec3((uv * 2. - 1.) * uHalf, -uFar); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
`;
/** For things made of triangles: where a place in the world falls in the picture. */
const SEEN = `vec4 seen(vec3 p) { vec3 q = (p - uEye) * uAim; return vec4(q.xy / uLens + 2. * uShift * q.z, -q.z - .1, -q.z); }\n`;
const RAY = `vec3 ray(vec2 uv) { return normalize(uAim * vec3((uv * 2. - 1.) * uLens, -1.)); }\n`;
const ROPES = [0, -1.75, -3.9], [SHEET, TEE, DRESS, TOWEL, SOCK] = [0, 1, 2, 3, 4], CLOTHS = [];
{
    const hang = (line, all) => all.forEach(([x, wide, long, kind, tint, under = tint]) => CLOTHS.push({ x, line, wide, long, kind, tint: light(tint), under: light(under) }));
    hang(0, [[-3.02, 1.86, 1.78, SHEET, "#fffaf0"], [-0.93, 0.94, 1.16, DRESS, "#ff2a1f", "#fff4e6"], [0.2, 0.98, 0.76, TEE, "#1f3fe0", "#fff8ec"], [1.32, 0.17, 0.42, SOCK, "#ffc400", "#ff3d6e"], [1.53, 0.17, 0.42, SOCK, "#ffc400", "#ff3d6e"], [1.86, 1.9, 1.7, SHEET, "#ff8fbe"]]);
    hang(1, [[-3.3, 0.98, 0.76, TEE, "#12a86e", "#f6ffe9"], [-2.2, 0.8, 1.25, TOWEL, "#1340e0", "#7fc0ff"], [-1.2, 1.9, 1.75, SHEET, "#ffffff"], [0.9, 0.8, 1.25, TOWEL, "#ff5a10", "#ffe2a8"], [1.95, 0.94, 1.16, DRESS, "#ffc21a", "#ffffff"], [3.05, 1.7, 1.6, SHEET, "#ffffff"]]);
    hang(2, [[-5.4, 1.9, 1.7, SHEET, "#ffcf2e"], [-3.4, 1.7, 1.6, SHEET, "#ff6fa8"], [-1.6, 0.94, 1.16, DRESS, "#ff3a22", "#ffd9c8"], [-0.5, 1.7, 1.6, SHEET, "#48b8ff"], [1.4, 1.9, 1.7, SHEET, "#ffffff"], [3.5, 1.9, 1.7, SHEET, "#ff4a2c"]]);
}
const M = CLOTHS.length, GRID = [36, 30], ON = ROPES.map((_, l) => [CLOTHS.findIndex((c) => c.line === l), CLOTHS.filter((c) => c.line === l).length]);
const v3 = (v) => `vec3(${v.map((n) => n.toFixed(4))})`, v3s = (all) => `vec3[](${all.map(v3)})`;
const FAIR = `${SEE}${SEEN}uniform float uCast; const vec4 HANG[${M}] = vec4[](${CLOTHS.map((c) => `vec4(${[c.x, ROPES[c.line], c.wide, c.long].map((n) => n.toFixed(3))})`)}); const vec3 DYE[${M}] = ${v3s(CLOTHS.map((c) => c.tint))}, DYE2[${M}] = ${v3s(CLOTHS.map((c) => c.under))}; const int CUT[${M}] = int[](${CLOTHS.map((c) => c.kind)}), LINE[${M}] = int[](${CLOTHS.map((c) => c.line)});
const vec3 AIR = vec3(.26, .52, 1.06), MID = vec3(0., 1.6, -1.2);
float rope(float x, float z) { return 2.56 + .014 * x * x - .05 * z - .012 * cos(x * 5.2 + z * 3.); }
float gust(float x, float z) { float front = x - z * .5 + 4.6 - 10.5 * uU; return .34 + .14 * sin(x * 1.3 + z - uTime * 3.) + .62 * exp(-front * front * (front > 0. ? .42 : .1)); }
// Where a place of a cloth is, u across and v down. It hangs from two pegs, swings with the wind and lets the wave of it run
// to its hem; between the pegs it sags, and from each peg folds go down.
vec3 cloth(int k, vec2 q) { vec4 h = HANG[k]; float v = max(q.y, 0.), id = float(k) * 1.7, x = h.x + q.x * h.z, wind = gust(x, h.y), a = uTime * 7.5; bool big = CUT[k] == ${SHEET}; float swing = (big ? .52 : .5) * wind, wave = (big ? .13 + .2 * wind : .1 + .13 * wind) * v;
  float lean = swing * (.3 + .55 * v) + wave * sin(v * 5.4 - a + id + q.x * h.z * 1.3) + .4 * wave * sin(v * 9. - a * 1.5 + id * 2. - q.x * h.z * 2.4); float sag = .035 * h.z * sin(q.x * 3.14159) * (1. - .6 * v), n = big ? 3.4 * h.z : 7.;
  float fold = (.012 + .05 * v) * h.z * .55 * (sin(q.x * n * 1.9 + id) + .55 * sin(q.x * n * 3.7 + id * 2.3 - v * 1.6)) * smoothstep(0., .16, v) + .02 * exp(-v * 7.) * cos(q.x * 6.28318 * 2.); return vec3(x + .02 * sin(v * 6. - a) * wind * v, rope(x, h.y) - .012 - sag - h.w * v * cos(lean), h.y + h.w * v * sin(lean) + fold); }
vec3 fromSun(vec3 p) { vec3 x = normalize(cross(vec3(0, 1, 0), uSun)), y = cross(uSun, x), q = p - MID; return vec3(dot(q, x) / 5.6, dot(q, y) / 3.6, dot(q, uSun)); }
vec4 put(vec3 p) { return uCast < .5 ? seen(p) : vec4(fromSun(p).xy, 0., 1.); }
// The sun that is left in front of a line: the product of all that hangs behind it, soft by how far behind that is.
uniform highp sampler2DArray uShade; uniform float uTurn;
vec3 sunny(vec3 p, int line) { vec2 q = fromSun(p).xy * .5 + .5; vec3 s = vec3(0); for (int k = 0; k < 9; k++) { float a = (float(k) + uTurn) * 2.39996, r = sqrt((float(k) + .5) / 9.) * .0034; s += texture(uShade, vec3(q + vec2(cos(a), sin(a) * 1.55) * r, line)).rgb; } return s / 9.; }
`;
const CUTS = `// The cut of each piece in metres from the middle of its top: whether there is cloth, how many times, and its colour.
float edge(float d) { return clamp(.5 - d / max(fwidth(d), 1e-5), 0., 1.); } float band(float d, float w) { return edge(abs(d) - w); }
float oval(vec2 p, vec2 r) { return (length(p / r) - 1.) * min(r.x, r.y); } float block(vec2 p, vec2 b) { vec2 q = abs(p) - b; return max(q.x, q.y); }
float limb(vec2 p, vec2 a, vec2 b, float w0, float w1) { vec2 v = p - a, l = b - a; float t = clamp(dot(v, l) / dot(l, l), 0., 1.); return max(length(v - l * t) - mix(w0, w1, t), dot(v - l, l) / length(l)); }
float cut(int k, vec2 q, out float times, out vec3 dye, out float crease) { vec4 h = HANG[k]; int kind = CUT[k]; vec2 m = vec2((q.x - .5) * h.z, q.y * h.w); float d; times = 1.; crease = 0.; dye = DYE[k]; vec2 a = vec2(abs(m.x), m.y);
  if (kind == ${SHEET}) { d = block(m - vec2(0, h.w * .5), vec2(h.z * .5 - .004, h.w * .5 - .004)); times += band(m.y - .03, .03) + band(m.y - h.w + .022, .022) + band(a.x - h.z * .5 + .011, .011); crease = exp(-abs(m.x) * 260.) + exp(-abs(m.y - h.w * .34) * 260.) + exp(-abs(m.y - h.w * .67) * 260.); }
  else if (kind == ${TOWEL}) { d = block(m - vec2(0, h.w * .5), vec2(h.z * .5 - .004, h.w * .5 - .004)); times = 1.5 + band(a.x - h.z * .5 + .014, .014); float s = fract(m.y / .19); dye = mix(DYE2[k], DYE[k], edge(abs(s - .5) * .19 - .06)); dye = mix(dye, DYE2[k], edge(abs(m.y - h.w + .09) - .016)); }
  else if (kind == ${TEE}) { float body = max(block(a - vec2(0., .4), vec2(.268, .36)), .036 - .15 * a.x - m.y), arm = limb(a, vec2(.225, .1), vec2(.395, .32), .094, .08), neck = oval(m - vec2(0., .03), vec2(.098, .09)), nape = oval(m - vec2(0., .03), vec2(.1, .034)); d = max(min(body, arm), .036 - .15 * a.x - m.y); d = max(d, -nape); times = 2. - edge(neck); times += band(neck - .009, .009) + band(nape - .008, .008) * edge(neck) + band(m.y - .748, .011) + band(dot(a - vec2(.395, .32), normalize(vec2(.17, .22))) + .012, .01) * step(.27, a.x) + band(a.x - .262 + .03 * smoothstep(.3, .08, m.y), .004) * step(m.y, .26) + band(m.y - .046 + .15 * a.x, .005); float s = fract(m.y / .056); dye = mix(DYE2[k], DYE[k], edge(abs(s - .5) * .056 - .0135)); if (edge(neck - .018) > .5) dye = DYE[k]; }
  else if (kind == ${DRESS}) { float w = m.y < .4 ? mix(.178, .134, smoothstep(.13, .4, m.y)) : .134 + .3 * pow((m.y - .4) / .74, .86); d = max(a.x - w, max(.125 + .05 * cos(a.x * 17.) - m.y, m.y - 1.135)); d = min(d, max(abs(a.x - .118) - .017, max(-m.y, m.y - .16))); times = 2. + band(m.y - .4, .012) + band(m.y - 1.115, .02) + band(m.y - .137 - .05 * cos(a.x * 17.), .01) + band(a.x - .07 - .02 * m.y, .003) * step(m.y, .4); if (m.y < .16 && a.x > .1) times = 2.; vec2 c = m / .062; c.x += .5 * mod(floor(c.y), 2.); dye = mix(DYE[k], DYE2[k], edge((length(fract(c) - .5) - .27) * .062)); }
  else { float leg = block(m - vec2(-.012, .14), vec2(.046, .145)), foot = limb(m, vec2(-.006, .285), vec2(.05, .375), .052, .042), toe = length(m - vec2(.05, .37)) - .043; d = min(min(leg, foot), toe); times = 2. + band(m.y - .022, .022); dye = mix(DYE[k], DYE2[k], max(edge(m.y - .045), max(edge(toe + .012 * 0. + .0), band(fract(m.y / .05) - .5, .16) * step(m.y, .25)))); }
  return d; }
`;
const FAIR_CLOTH = `${FAIR}uniform int uFrom; out vec3 p, n, t; out vec2 q; flat out int k; void main() { k = gl_InstanceID + uFrom; int c = gl_VertexID / 6, v = gl_VertexID % 6; vec2 g = vec2(c % ${GRID[0]}, c / ${GRID[0]}) + vec2(v == 1 || v == 2 || v == 4, v == 2 || v == 4 || v == 5); q = g / vec2(${GRID}); p = cloth(k, q); vec2 e = vec2(.012, 0); vec3 du = cloth(k, q + e) - cloth(k, q - e), dv = cloth(k, q + e.yx) - cloth(k, q - e.yx); n = normalize(cross(du, dv)); t = normalize(du); gl_Position = put(p); }`;
const FAIR_LIT = `${FAIR}${CUTS}in vec3 p, n, t; in vec2 q; flat in int k; out vec4 c;
void main() { float times, crease; vec3 dye; float d = cut(k, q, times, dye, crease); if (d > 0.) discard; vec3 pass = pow(mix(dye, vec3(1), .02), vec3(.72 * times)) * pow(.93, times); if (uCast > .5) { c = vec4(pow(pass, vec3(.8)) * .82, 1.); return; }
  vec2 w = q * HANG[k].zw; vec3 m = normalize(n), eye = normalize(uEye - p); float r1 = noise(w * vec2(16., 5.) + float(k) * 9.), r2 = noise(w * vec2(7., 19.) + float(k) * 5.); float r3 = noise(w * vec2(3.1, 2.3) + float(k) * 3.); m = normalize(m + t * ((r1 - .5) * .2 + (r3 - .5) * .34 + crease * .22) + vec3(0, 1, 0) * ((r2 - .5) * .13 + (r3 - .5) * .22 + crease * .14)); if (dot(m, eye) < 0.) m = -m;
  float l = dot(m, uSun), through = max(-l, 0.), look = .4 * pow(max(dot(-eye, uSun), 0.), 8.) + 1.1 * pow(max(dot(-eye, uSun), 0.), 160.); vec3 sun = uShine * (LINE[k] < 2 ? sunny(p, LINE[k] + 1) : vec3(1)); vec3 back = mix(dye, dye * dye, .3) * .8; float thread = .965 + .07 * noise(w * vec2(900., 260.)) * noise(w * vec2(230., 1000.));
  vec3 col = pass * sun * (.1 + .74 * through * through * (3. - 2. * through)) * (.6 + .7 * look) + back * sun * max(l, 0.) * .6;
  // The shade is lit by the sky before us and what little the meadow gives.
  col += (back * mix(vec3(.2, .3, .22), AIR, clamp(.7 + m.y * .5, 0., 1.)) * .62 + pass * AIR * .2); c = vec4(col * thread, 1.); }`;
const COPY = `${HEAD}in vec2 vUv; uniform sampler2D uFrom; out vec4 c; void main() { c = texture(uFrom, vUv); }`;
const PLAIN = `${HEAD}in vec3 col; out vec4 c; void main() { c = vec4(col, 1.); }`;
// The ropes, laid of three strands; the pegs, each two staves of beech and a spring.
const FAIR_ROPE = `${FAIR}uniform int uFrom; out vec3 p; out vec2 q; flat out int line; void main() { line = gl_InstanceID + uFrom; float z = float[](${ROPES.map((z) => z.toFixed(2))})[line], x = float(gl_VertexID >> 1) / 119. * 15. - 7.5; p = vec3(x, rope(x, z), z); vec3 way = normalize(vec3(1., rope(x + .01, z) - rope(x - .01, z), 0.) * vec3(.02, 1., 1.)), side = normalize(cross(way, uCast > .5 ? uSun : uEye - p)); q = vec2(x, float(gl_VertexID & 1) * 2. - 1.); p += side * q.y * .0062; gl_Position = put(p); }`;
const FAIR_LAID = `${FAIR}in vec3 p; in vec2 q; flat in int line; out vec4 c; void main() { if (uCast > .5) { c = vec4(vec3(.25), 1.); return; } float s = sin(q.x * 210. + q.y * 2.2), up = q.y * .8; vec3 sun = uShine * (line < 2 ? sunny(p, line + 1) : vec3(1)); c = vec4(vec3(.78, .7, .56) * (sun * (.1 + .3 * smoothstep(.2, 1., q.y)) + AIR * (.3 + .1 * s)) * (.8 + .2 * s), 1.); }`;
const FAIR_PEG = `${FAIR}uniform int uFrom; out vec3 col; out vec3 p; void main() { int i = gl_InstanceID, k = i / 6 + uFrom, a = (i / 3) % 2, part = i % 3, f = gl_VertexID / 6, v = gl_VertexID % 6; vec4 h = HANG[k]; int kind = CUT[k]; float inset = kind == ${TEE} ? .27 : kind == ${DRESS} ? .37 : kind == ${SOCK} ? .3 : .02, u = a == 0 ? inset : 1. - inset, x = h.x + u * h.z; vec3 at = cloth(k, vec2(u, .012)); if (kind == ${TEE}) at.y -= .008;
  vec2 g = vec2(v == 1 || v == 2 || v == 4, v == 2 || v == 4 || v == 5) * 2. - 1.; float s = float(f & 1) * 2. - 1.; vec3 q = f < 2 ? vec3(s, g) : f < 4 ? vec3(g.x, s, g.y) : vec3(g, s), n = f < 2 ? vec3(s, 0, 0) : f < 4 ? vec3(0, s, 0) : vec3(0, 0, s); float z = part == 0 ? 1. : -1.; float tilt = .12 * sin(x * 7.); vec3 o;
  if (part < 2) { o = q * vec3(.0068, .042, .0038); o.z += z * (.0065 + .1 * max(o.y - .004, 0.)); } else { o = q * vec3(.0085, .0045, .0098); o.y += .006; } o.xy = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * o.xy; p = at + vec3(0, .012, 0) + o; gl_Position = put(p); if (uCast > .5) { col = vec3(.2); return; } vec3 beech = part < 2 ? vec3(.86, .56, .26) : vec3(.5, .52, .56); vec3 sun = uShine * (LINE[k] < 2 ? sunny(p, LINE[k] + 1) : vec3(1)); col = beech * (sun * max(dot(n, uSun), 0.) * .8 + mix(vec3(.25, .3, .16), AIR, n.y * .4 + .55) * .55 + sun * .05); }`;
// The sky is made once, wide enough for the camera's whole way: air, and cloud with the sun behind it.
const FAIR_AIR = `${FAIR}in vec2 vUv; out vec4 c; float cloud(vec2 p) { float s = 0., a = .5; for (int k = 0; k < 7; k++) { s += a * noise(p); p = mat2(1.6, -1.2, 1.2, 1.6) * p + 3.7; a *= .52; } return s; }
void main() { vec2 a = (vUv - vec2(.5, .08)) * vec2(3.6, 1.8); vec3 d = normalize(vec3(a.x, a.y, -1.)); float up = max(d.y, 0.), sun = max(dot(d, uSun), 0.); vec3 col = mix(vec3(.34, .7, 1.05), vec3(.008, .17, .66), min(1., pow(up, .75) * 1.5)); col += vec3(1., .93, .74) * (6. * pow(sun, 900.) + .7 * pow(sun, 70.) + .16 * pow(sun, 9.));
  vec2 p = d.xz / (d.y + .16) * 1.05; float m = cloud(p * 1.15 + vec2(3.1, 7.4)) - .6, thick = smoothstep(0., .13, m), edge = cloud(p * 1.15 + vec2(3.1, 7.4) + uSun.xz * .09) - .6; vec3 lit = mix(vec3(.5, .72, .98), vec3(1.3, 1.28, 1.22), clamp((m - edge) * 3.4 + .5, 0., 1.)) + vec3(1.1, 1., .75) * pow(sun, 8.) * (1. - thick); col = mix(col, lit, thick * .93 * smoothstep(.04, .2, d.y)); c = vec4(col, 1.); }`;
const FAIR_BACK = `${FAIR}${RAY}in vec2 vUv; uniform sampler2D uAir; out vec4 c; void main() { gl_FragDepth = 1.; vec3 d = ray(vUv + uShift); c = texture(uAir, d.xy / -d.z / vec2(3.6, 1.8) + vec2(.5, .08)); }`;
const FAIR_FALL = `${FAIR}in vec2 vUv; out vec4 c; void main() { vec3 s = sunny(face(vUv), 0); c = vec4(AIR * .42 + vec3(.06, .1, .03) + uShine * s * abs(dot(uAim[2], uSun)) * .5, dot(s, vec3(.33))); }`;
function fairweather(gl) {
    const [cloth, line, peg, back, air, fall] = [program(gl, FAIR_CLOTH, FAIR_LIT), program(gl, FAIR_ROPE, FAIR_LAID), program(gl, FAIR_PEG, PLAIN), program(gl, WHOLE, FAIR_BACK), program(gl, WHOLE, FAIR_AIR), program(gl, WHOLE, FAIR_FALL)];
    const sun = unit([-0.5, 0.46, -0.88]), shine = [1.86, 1.72, 1.42], sky = plate(gl, [2048, 1024]), SUNNY = [1280, 832];
    gl.bindFramebuffer(gl.FRAMEBUFFER, sky.to);
    gl.viewport(0, 0, 2048, 1024);
    gl.disable(gl.DEPTH_TEST);
    air.use();
    gl.uniform3fv(air.at("uSun"), sun);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // One sheet of sunlight in front of each line, and what each is drawn on.
    const shade = gl.createTexture(), onto = ROPES.map(() => gl.createFramebuffer());
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, shade);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, ...SUNNY, ROPES.length);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    onto.forEach((to, k) => (gl.bindFramebuffer(gl.FRAMEBUFFER, to), gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, shade, 0, k)));
    let turn = 0;
    const pass = (p, see, casting) => { p.use(); see(p); gl.uniform1f(p.at("uCast"), casting); gl.uniform1f(p.at("uTurn"), turn); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, casting ? null : shade); gl.uniform1i(p.at("uShade"), 0); };
    const wash = (see, l, casting) => {
        const [first, count] = ON[l];
        pass(cloth, see, casting);
        gl.uniform1i(cloth.at("uFrom"), first);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, GRID[0] * GRID[1] * 6, count);
        pass(line, see, casting);
        gl.uniform1i(line.at("uFrom"), l);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 240, 1);
        pass(peg, see, casting);
        gl.uniform1i(peg.at("uFrom"), first);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count * 6);
    };
    return {
        view: (u) => { const s = settle(u); return { eye: [mix(-0.95, 0.1, s), mix(0.34, 0.5, s), mix(3.1, 2.58, s)], to: [mix(-0.25, 0.04, s), mix(2.04, 1.94, s), 0], tall: 0.47, far: 1.75, sun, shine }; },
        draw(_u, time, see, size) {
            const to = gl.getParameter(gl.FRAMEBUFFER_BINDING);
            turn = turned(time);
            // Each cloth is laid over the light of every line before it, and the lights multiply.
            gl.disable(gl.DEPTH_TEST);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.DST_COLOR, gl.ZERO);
            gl.clearColor(1, 1, 1, 1);
            onto.forEach((sheet, k) => { gl.bindFramebuffer(gl.FRAMEBUFFER, sheet); gl.viewport(0, 0, ...SUNNY); gl.clear(gl.COLOR_BUFFER_BIT); for (let l = k; l < ROPES.length; l++)
                wash(see, l, 1); });
            gl.disable(gl.BLEND);
            gl.bindFramebuffer(gl.FRAMEBUFFER, to);
            gl.viewport(0, 0, ...size);
            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LEQUAL);
            for (let l = 0; l < ROPES.length; l++)
                wash(see, l, 0);
            back.use();
            see(back);
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, sky.texture);
            gl.uniform1i(back.at("uAir"), 1);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        fall: (_u, _t, see) => { pass(fall, see, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    };
}
// ---------------------------------------------------------------------------------------------------------------- Lintel
// A court of plaster walls and still water in the afternoon. Boxes and nothing else, so every ray is exact; the sun's
// shadows widen with distance; and what the walls give each other is followed once, before the film, and laid on them.
const CORAL = "#ef6a34", ROSE = "#f2788c", SAND = "#f2b483", OCHRE = "#f7a13a", BLUE = "#1238c4", PLUM = "#c8385a";
const COURT = [];
{
    const box = (x0, x1, y0, y1, z0, z1, tint) => COURT.push({ from: [x0, y0, z0], to: [x1, y1, z1], tint: light(tint) });
    // The floor, round the pool; the pool's own floor.
    box(-14, -3.4, -1, 0, -16, 9, SAND);
    box(4.2, 14, -1, 0, -16, 9, SAND);
    box(-3.4, 4.2, -1, 0, -16, -4.4, SAND);
    box(-3.4, 4.2, -1.2, -0.62, -4.4, 9, BLUE);
    // The long wall on the left, with its four doors and what lies over them.
    for (const [a, b] of [[-9, -7.9], [-6.3, -5.2], [-3.6, -2.5], [-0.9, 0.2], [1.8, 9]])
        box(-6.4, -5.8, 0, 3.3, a, b, CORAL);
    box(-6.4, -5.8, 3.3, 5.6, -9, 9, CORAL);
    // The high wall at the back, with a square hole in it, and the yard behind.
    box(-6.4, 1.5, 0, 6.6, -9.7, -9, ROSE);
    box(5.3, 14, 0, 6.6, -9.7, -9, ROSE);
    box(1.5, 5.3, 4.3, 6.6, -9.7, -9, ROSE);
    box(1.5, 5.3, 0, 0.5, -9.7, -9, ROSE);
    box(-2, 12, 0, 5, -16, -15.5, OCHRE);
    // A tower to break the sky; the stair up to it all on the right.
    box(-4.9, -3.3, 0, 10.5, -9, -7.5, OCHRE);
    for (let k = 0; k < 8; k++)
        box(6.1 + k * 0.62, 14, k * 0.36, (k + 1) * 0.36, -9, -6.4, k % 2 ? CORAL : CORAL);
    box(8.4, 9, 0, 4.6, -6.4, 9, PLUM);
    // Beams across; and, behind us, a higher wall whose slanting shade falls on the box.
    for (let k = 0; k < 5; k++)
        box(-5.8, 8.4, 5.05, 5.4, -7.2 + k * 2.2, -6.9 + k * 2.2, CORAL);
    box(-7.6, -6.9, 0, 8.4, 9.2, 17, CORAL);
}
const SUN = unit([-0.62, 0.56, 0.5]), SHINE = [2.6, 1.9, 1.2], WATER = -0.14;
/** Which boxes can stand between the sun and each box, and last between the sun and the water: a few of all there are. */
const BEFORE = (() => {
    const all = [...COURT.map((b, k) => ({ ...b, k })), { from: [-3.4, WATER, -4.4], to: [4.2, WATER, 9], k: -1 }];
    return all.map(({ from, to, k }) => {
        const found = new Set();
        for (const [axis, at] of [[0, SUN[0] > 0 ? to : from], [1, to], [2, SUN[2] > 0 ? to : from]])
            for (let i = 0; i <= 40; i++)
                for (let j = 0; j <= 40; j++) {
                    const [a, b] = [(axis + 1) % 3, (axis + 2) % 3], p = [0, 0, 0];
                    p[axis] = at[axis];
                    p[a] = mix(from[a], to[a], i / 40);
                    p[b] = mix(from[b], to[b], j / 40);
                    COURT.forEach((o, n) => {
                        if (n === k || found.has(n))
                            return;
                        let near = 0, far = 1e9;
                        for (let c = 0; c < 3; c++) {
                            const [u, v] = [(o.from[c] - 0.2 - p[c]) / SUN[c], (o.to[c] + 0.2 - p[c]) / SUN[c]];
                            near = Math.max(near, Math.min(u, v));
                            far = Math.min(far, Math.max(u, v));
                        }
                        if (near < far && far > 0.5)
                            found.add(n);
                    });
                }
        return [...found];
    });
})();
const STARTS = BEFORE.reduce((out, l) => [...out, out.at(-1) + l.length], [0]);
const N = COURT.length, CELL = 34, ACROSS = 14, ATLAS = [ACROSS * CELL, Math.ceil((N * 6) / ACROSS) * CELL];
const WALLS = `${SEE}uniform sampler2D uGlow;
const vec3 FROM[${N}] = vec3[](${COURT.map((b) => `vec3(${b.from.map((v) => v.toFixed(3))})`)}), UPTO[${N}] = vec3[](${COURT.map((b) => `vec3(${b.to.map((v) => v.toFixed(3))})`)}), TINT[${N}] = vec3[](${COURT.map((b) => `vec3(${b.tint.map((v) => v.toFixed(4))})`)});
const int LIST[${BEFORE.flat().length}] = int[](${BEFORE.flat()}), START[${N + 2}] = int[](${STARTS});
struct Hit { float t; int k; vec3 n; };
Hit meet(vec3 o, vec3 d) { Hit h = Hit(1e4, -1, vec3(0)); vec3 i = 1. / d; vec3 near = vec3(0);
  for (int k = 0; k < ${N}; k++) { vec3 a = (FROM[k] - o) * i, b = (UPTO[k] - o) * i, lo = min(a, b), hi = max(a, b); float s = max(max(lo.x, lo.y), lo.z), e = min(min(hi.x, hi.y), hi.z); if (s < e && s > 1e-3 && s < h.t) { h.t = s; h.k = k; near = lo; } }
  h.n = -sign(d) * step(near.yzx, near) * step(near.zxy, near); return h; }
// How much of the sun is seen: past every box, by how nearly the ray misses it, over how broad the sun is from there.
float past(int k, vec3 o, vec3 i) { vec3 a = (FROM[k] - o) * i, b = (UPTO[k] - o) * i, lo = min(a, b), hi = max(a, b); float e = min(min(hi.x, hi.y), hi.z), n = max(max(lo.x, lo.y), lo.z); if (e <= 0.) return 1.; float w = .012 * max(n, 0.) + .004; return 1. - smoothstep(-w, w, (e - max(n, 0.)) - w); }
float sunlit(vec3 o, vec3 l) { float s = 1.; vec3 i = 1. / l; for (int k = 0; k < ${N}; k++) s = min(s, past(k, o, i)); return s; }
float sunlit(int on, vec3 o) { float s = 1.; vec3 i = 1. / uSun; for (int k = START[on]; k < START[on + 1]; k++) s = min(s, past(LIST[k], o, i)); return s; }
vec3 skyward(vec3 d) { float up = clamp(d.y, 0., 1.); return mix(vec3(.42, .64, 1.08), vec3(.012, .1, .62), pow(up, .5)) * 1.1; }
vec2 place(int k, vec3 n, vec3 p) { vec3 q = clamp((p - FROM[k]) / (UPTO[k] - FROM[k]), 0., 1.); int f = abs(n.x) > .5 ? (n.x > 0. ? 0 : 1) : abs(n.y) > .5 ? (n.y > 0. ? 2 : 3) : (n.z > 0. ? 4 : 5); vec2 uv = f < 2 ? q.zy : f < 4 ? q.xz : q.xy; int c = k * 6 + f; return (vec2(c % ${ACROSS}, c / ${ACROSS}) * ${CELL}. + 1.5 + uv * ${CELL - 3}.) / vec2(${ATLAS}); }
`;
// Every small patch of every wall looks round itself; twice over, so light that has turned two corners is in it.
const BAKE = `${WALLS}uniform sampler2D uBefore; uniform float uTurn; out vec4 c;
uint state; float rnd() { state = state * 747796405u + 2891336453u; uint w = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u; return float((w >> 22u) ^ w) / 4294967296.; }
void main() { ivec2 at = ivec2(gl_FragCoord.xy), cell = at / ${CELL}; int id = cell.y * ${ACROSS} + cell.x, k = id / 6, f = id % 6; if (k >= ${N}) discard; vec2 uv = clamp((vec2(at - cell * ${CELL}) - 1.) / ${CELL - 3}., .012, .988);
  vec3 n = f == 0 ? vec3(1, 0, 0) : f == 1 ? vec3(-1, 0, 0) : f == 2 ? vec3(0, 1, 0) : f == 3 ? vec3(0, -1, 0) : f == 4 ? vec3(0, 0, 1) : vec3(0, 0, -1);
  vec3 q = f < 2 ? vec3(n.x * .5 + .5, uv.y, uv.x) : f < 4 ? vec3(uv.x, n.y * .5 + .5, uv.y) : vec3(uv, n.z * .5 + .5); vec3 p = mix(FROM[k], UPTO[k], q) + n * .004, sum = vec3(0); state = uint(at.x) * 1973u + uint(at.y) * 9277u + uint(uTurn) * 26699u; rnd();
  for (int s = 0; s < 40; s++) { float z = rnd() * 2. - 1., a = rnd() * 6.2831853; vec3 d = normalize(n + vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z) * .999); Hit h = meet(p, d);
    if (h.k < 0) sum += skyward(d); else { vec3 at2 = p + d * h.t + h.n * .004; sum += TINT[h.k] * (uShine * max(dot(h.n, uSun), 0.) * sunlit(at2, uSun) + texture(uBefore, place(h.k, h.n, at2)).rgb); } }
  c = vec4(sum / 40., 1.); }`;
const LINTEL_BOX = `${WALLS}${SEEN}invariant gl_Position; uniform float uMirror; flat out int k; flat out vec3 n; out vec3 p;
void main() { k = gl_InstanceID; int f = gl_VertexID / 6, v = gl_VertexID % 6; vec2 q = vec2(v == 1 || v == 2 || v == 4, v == 2 || v == 4 || v == 5); float s = float(f & 1); n = f < 2 ? vec3(1. - 2. * s, 0, 0) : f < 4 ? vec3(0, 1. - 2. * s, 0) : vec3(0, 0, 1. - 2. * s);
  p = mix(FROM[k], UPTO[k], f < 2 ? vec3(1. - s, q) : f < 4 ? vec3(q.x, 1. - s, q.y) : vec3(q, 1. - s)); gl_Position = seen(uMirror > .5 ? vec3(p.x, ${2 * WATER} - p.y, p.z) : p); }`;
const LINTEL_WALL = `${WALLS}uniform float uMirror; flat in int k; flat in vec3 n; in vec3 p; out vec4 c;
void main() { if (uMirror > .5 && p.y < ${WATER}) discard; float grain = noise(vec2(dot(p, vec3(1.7, .3, 1.1)), dot(p, vec3(.2, 2.3, .6)))) * .6 + noise(vec2(dot(p, vec3(7., 1., 5.)), dot(p, vec3(1., 11., 2.)))) * .4;
  float sun = max(dot(n, uSun), 0.); if (sun > 0.) sun *= sunlit(k, p + n * .004) * slab(p, uSun, .012); c = vec4(TINT[k] * (.93 + .14 * grain) * (texture(uGlow, place(k, n, p)).rgb + uShine * sun), 1.); }`;
const LINTEL_BARE = `${HEAD}uniform float uMirror; in vec3 p; void main() { if (uMirror > .5 && p.y < ${WATER}) discard; }`;
const LINTEL_SKY = `${WALLS}${RAY}in vec2 vUv; uniform float uMirror; out vec4 c; void main() { gl_FragDepth = 1.; vec3 d = ray(vUv + uShift); if (uMirror > .5) d.y = -d.y; c = vec4(skyward(d), 1.); }`;
const LINTEL_POOL = `${SEE}${SEEN}out vec3 p; void main() { p = vec3(mix(-3.4, 4.2, float(gl_VertexID & 1)), ${WATER}, mix(-4.4, 9., float(gl_VertexID >> 1))); gl_Position = seen(p); }`;
const LINTEL_WATER = `${WALLS}in vec3 p; uniform sampler2D uTwin; uniform vec2 uSize; out vec4 c;
float swell(vec2 p) { return sin(p.x * 3.1 + p.y * 1.3 + uTime * 2.1) + .7 * sin(p.x * -2.2 + p.y * 4.7 + uTime * 2.9) + .4 * sin(p.x * 7.3 + p.y * 6.1 - uTime * 3.7) + .3 * sin(p.x * 11. - p.y * 9. + uTime * 4.3); }
// What it mirrors, more of it the flatter we look; and the blue floor under it, with the sun drawn there in lines.
void main() { vec3 d = normalize(p - uEye); vec2 at = p.xz, e = vec2(.02, 0.); float w = length(p - uEye), calm = .011 / (1. + w * .05); vec3 n = normalize(vec3(swell(at - e) - swell(at + e), 1. / calm, swell(at - e.yx) - swell(at + e.yx))); float f = .02 + .98 * pow(1. - max(dot(-d, n), 0.), 5.);
  vec3 under = refract(d, n, .752), q = p + under * (-.48 / under.y); vec2 s = q.xz * 2.4, v = s + .5 * vec2(sin(s.y * 1.7 + uTime * 1.6), sin(s.x * 1.9 - uTime * 1.3)); float net = pow(1. - abs(sin(v.x * 1.6 + .8 * sin(v.y * 1.3 + uTime)) * sin(v.y * 1.8 + .7 * sin(v.x * 1.1 - uTime * 1.2))), 5.);
  float sun = sunlit(${N}, p) * slab(p, uSun, .012); vec3 deep = ${`vec3(${light(BLUE).map((v) => v.toFixed(4))})`} * (vec3(.5, .56, .66) + uShine * uSun.y * sun * (.42 + 1.9 * net)) * vec3(.55, .95, 1.);
  vec3 mirror = texture(uTwin, gl_FragCoord.xy / uSize + vec2(n.x, n.z * 1.6) * .9).rgb; c = vec4(mix(deep, mirror, f) + uShine * sun * pow(max(dot(reflect(d, n), uSun), 0.), 2200.) * 60., 1.); }`;
const LINTEL_FALL = `${WALLS}in vec2 vUv; out vec4 c;
void main() { vec3 p = face(vUv), n = uAim[2], sum = vec3(0); for (int k = 0; k < 24; k++) { float a = float(k) * 2.39996, z = (float(k) + .5) / 24.; vec3 d = normalize(uAim * vec3(sqrt(z) * vec2(cos(a), sin(a)), sqrt(1. - z))); Hit h = meet(p, d); if (h.k < 0) sum += skyward(d); else { vec3 q = p + d * h.t + h.n * .004; sum += TINT[h.k] * texture(uGlow, place(h.k, h.n, q)).rgb + TINT[h.k] * uShine * max(dot(h.n, uSun), 0.) * sunlit(q, uSun); } }
  float s = sunlit(p, uSun); c = vec4(sum / 24. + uShine * s * max(dot(n, uSun), 0.), s); }`;
function lintel(gl) {
    const [walls, bare, sky, water, fall, bake] = [program(gl, LINTEL_BOX, LINTEL_WALL), program(gl, LINTEL_BOX, LINTEL_BARE), program(gl, WHOLE, LINTEL_SKY), program(gl, LINTEL_POOL, LINTEL_WATER), program(gl, WHOLE, LINTEL_FALL), program(gl, WHOLE, BAKE)];
    const sun = SUN, shine = SHINE;
    let [now, next] = [plate(gl, ATLAS), plate(gl, ATLAS)];
    bake.use();
    gl.uniform3fv(bake.at("uSun"), sun);
    gl.uniform3fv(bake.at("uShine"), shine);
    gl.uniform1i(bake.at("uBefore"), 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.viewport(0, 0, ...ATLAS);
    gl.disable(gl.DEPTH_TEST);
    // Three turns of the light, and then the last is taken again and again and the takings averaged.
    for (let k = 0; k < 9; k++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, next.to);
        if (k < 3)
            (gl.clearColor(0, 0, 0, 0), gl.clear(gl.COLOR_BUFFER_BIT));
        if (k >= 3)
            (gl.enable(gl.BLEND), gl.blendColor(0, 0, 0, 1 / (k - 1)), gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA));
        gl.bindTexture(gl.TEXTURE_2D, now.texture);
        gl.uniform1f(bake.at("uTurn"), k);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.BLEND);
        if (k < 2)
            [now, next] = [next, now];
    }
    const glow = next;
    const lit = (p, see) => { p.use(); see(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glow.texture); gl.uniform1i(p.at("uGlow"), 0); };
    let twin = plate(gl, [16, 9], gl.RGBA16F, true);
    const court = (see, mirror) => {
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        // How far first, so that only the wall in front is worked out.
        for (const p of [bare, walls]) {
            gl.colorMask(p === walls, p === walls, p === walls, p === walls);
            lit(p, see);
            gl.uniform1f(p.at("uMirror"), mirror);
            gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N);
        }
        lit(sky, see);
        gl.uniform1f(sky.at("uMirror"), mirror);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    return {
        view: (u) => { const s = settle(u); return { eye: [mix(-1.9, 0.5, s), mix(1.5, 1.72, s), mix(9.6, 7.9, s)], to: [mix(0.5, 0.75, s), mix(1.95, 1.9, s), -9], tall: 0.46, far: 3.1, sun, shine }; },
        draw(_u, _t, see, size) {
            // First all of it upside down, as the water has it, at half the size; then as it is.
            const to = gl.getParameter(gl.FRAMEBUFFER_BINDING), less = [size[0] >> 1, size[1] >> 1];
            if (twin.size[0] !== less[0]) {
                gl.deleteTexture(twin.texture);
                gl.deleteFramebuffer(twin.to);
                twin = plate(gl, less, gl.RGBA16F, true);
            }
            gl.bindFramebuffer(gl.FRAMEBUFFER, twin.to);
            gl.viewport(0, 0, ...less);
            gl.clear(gl.DEPTH_BUFFER_BIT);
            court(see, 1);
            gl.bindFramebuffer(gl.FRAMEBUFFER, to);
            gl.viewport(0, 0, ...size);
            court(see, 0);
            lit(water, see);
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, twin.texture);
            gl.uniform1i(water.at("uTwin"), 1);
            gl.uniform2f(water.at("uSize"), ...size);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        },
        fall: (_u, _t, see) => { lit(fall, see); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    };
}
// ----------------------------------------------------------------------------------------------------------------- Petri
// A cell the size of a house divides behind the box, on the kick. In this light things do not cover each other, they only
// shine, so all of it is added up: the skin where we look along it, the fibres as curves in space, and the other cells and
// the dust as far out of focus as they are far away. Only the chromosomes are bodies: sisters side by side in one plate,
// each taken by the fibre at its waist and drawn off to its pole, with its arms bending after it.
const FIBRES = 120, STARS = 300, RODS = 48, BITS = 420, STEPS = 26, ROD = [46, 12];
const CELL_OF = `${SEE}${SEEN}const float WIDE = 2.7;
float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float part() { return mix(1.02, 2.42, 1. - pow(1. - uU, 2.4)); }
const mat3 LIE = mat3(.955, .275, -.11, -.27, .961, .06, .122, -.028, .992);
// How far one chromosome is on its way, and where its waist is: in the plate, then all as far from their pole as each other.
float gone(float k) { float late = .09 * h1(floor(k * .5) + 3.7); return 1. - pow(1. - clamp((uU - late) / (1. - late), 0., 1.), 2.2); }
vec3 waist(float k) { float pair = floor(k * .5), side = mod(k, 2.) * 2. - 1., g = gone(k), a = pair * 2.39996 + .5, ring = 1.46 * sqrt((pair + .7) / ${(RODS / 2).toFixed(1)}) * mix(1., .8, g), pole = part() + .5; return vec3(side * mix(.095, pole - sqrt(max(2.1 - ring * ring, .05)), g), vec2(cos(a), sin(a)) * ring); }
`;
const PETRI_SKIN = `${CELL_OF}${RAY}in vec2 vUv; out vec4 c;
float body(vec3 p, float s) { float a = length(p - vec3(s, 0, 0)) - WIDE, b = length(p + vec3(s, 0, 0)) - WIDE, k = 1.1, h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float n3(vec3 p) { return mix(noise(p.xy + floor(p.z) * 17.3), noise(p.xy + floor(p.z) * 17.3 + 17.3), smoothstep(0., 1., fract(p.z))); }
vec3 skin(vec3 p, vec3 d, float s) { vec2 e = vec2(.01, 0); vec3 n = normalize(vec3(body(p + e.xyy, s) - body(p - e.xyy, s), body(p + e.yxy, s) - body(p - e.yxy, s), body(p + e.yyx, s) - body(p - e.yyx, s))); float along = pow(1. / (abs(dot(n, d)) + .05), 1.45);
  float lace = n3(p * 2.6 + 3.) * .55 + n3(p * 7.) * .45; lace = smoothstep(.25, .8, lace); float ring = exp(-p.x * p.x * 22.) * smoothstep(1.2, 2.2, s); return vec3(1., .022, .34) * along * (.0125 + .027 * lace) + vec3(1., .3, .06) * ring * along * .15; }
void main() { vec3 d = ray(vUv + uShift); vec3 col = mix(vec3(.0016, .0022, .012), vec3(.001, .011, .024), vUv.y) + vec3(.012, .001, .016) * exp(-dot(d.xy, d.xy) * 7.); vec3 o = uEye * LIE, r = d * LIE; float s = part(), t = 0., far = length(o) + 7., m = 0.;
  float b = dot(o, r), near2 = dot(o, o) - b * b; if (near2 < 28.) { t = max(0., -b - 5.6); float e = 0.; bool inside = false; for (int k = 0; k < 20; k++) { m = body(o + r * t, s); if (m < .004) { inside = true; break; } t += m; if (t > far) break; }
    if (inside) { e = -b + 5.6; for (int k = 0; k < 20; k++) { m = body(o + r * e, s); if (m < .004) break; e -= m; } vec3 p = o + r * t, q = o + r * e; col += skin(p, r, s) + skin(q, r, s) * .55; col += vec3(.0012, .0016, .0075) * (e - t); vec3 mid = o + r * (t + e) * .5; col += vec3(.0, .022, .016) * exp(-pow(length(mid.yz) / 1.1, 2.)) * smoothstep(s + 1.4, s - .4, abs(mid.x)); } }
  c = vec4(col, 1.); }`;
// Every curve is one ribbon turned to face us, never thinner than the picture can show: then it is dimmer instead.
const PETRI_LINE = `${CELL_OF}uniform vec2 uSize; out vec2 q; flat out vec3 tint; flat out float end;
vec3 at(float i, float t) { float s = part(), pole = s + .5, k = i; vec3 r = vec3(h1(k), h1(k + 31.7), h1(k + 77.1)); float side = r.z > .5 ? 1. : -1., a = r.x * 6.2831853;
  if (k < ${RODS}.) { vec3 to = waist(k), from = vec3(sign(to.x) * pole, 0, 0); float d = length(to.yz); return mix(from, to, t) + vec3(0, to.yz / max(d, .01)) * d * .5 * t * (1. - t); }
  if (k < ${FIBRES}.) { float w = t * 2. - 1., wide = (1.5 - .22 * s) * sqrt(r.y); return vec3(w * pole, vec2(cos(a), sin(a)) * wide * pow(max(1. - w * w, 0.), .62)); }
  if (k < ${FIBRES + STARS}.) { float z = r.y * 2. - 1.; vec3 d = vec3(z, sqrt(1. - z * z) * vec2(cos(a), sin(a))); d.x *= side; vec3 o = vec3(side * .5, 0, 0); float b = dot(o, d), whole = -b + sqrt(max(b * b - dot(o, o) + WIDE * WIDE, 0.)); vec3 bend = cross(d, vec3(r.z - .5, r.x - .5, r.y - .5)) * 1.3; float reach = whole * (.5 + .47 * h1(k + 5.)); vec3 p = o + d * reach * t + bend * t * t * .8 + .05 * sin(vec3(t * 9. + k, t * 8. + k * 2., t * 7.) + uTime * 5.) * t; p *= min(1., WIDE * .97 / max(length(p), .01)); return vec3(side * s, 0, 0) + p; }
  return vec3(0); }
void main() { float i = float(gl_InstanceID), t = float(gl_VertexID >> 1) / ${STEPS - 1}., e = float(gl_VertexID & 1) * 2. - 1.; vec3 p = LIE * at(i, t), p2 = LIE * at(i, t + .01); vec4 a = seen(p), b = seen(p2); vec2 v = (b.xy / b.w - a.xy / a.w) * vec2(16. / 9., 1.); v = normalize(v + 1e-6);
  float px = (i < ${RODS}. ? .021 : .015) / a.w / uLens.y * uSize.y * .5, shown = max(px, 1.1); a.xy += vec2(-v.y, v.x) / vec2(16. / 9., 1.) * e * shown / uSize.y * 2. * a.w * 1.6; gl_Position = a; q = vec2(e * 1.6, t);
  float fade = px / shown, r = h1(i + 3.); tint = vec3(.012, .95, .42) * (i < ${RODS}. ? .8 : i < ${FIBRES}. ? .24 : .5) * (.25 + r) * fade; end = i < ${RODS}. ? 1. : 0.; }`;
const PETRI_LINED = `${HEAD}in vec2 q; flat in vec3 tint; flat in float end; out vec4 c; void main() { c = vec4(tint * exp(-q.x * q.x * 1.9) * (end > .5 ? 1. : mix(1., .14, smoothstep(0., 1., q.y)) * smoothstep(1., .9, q.y)), 0.); }`;
// A chromosome: a rod with round ends and a waist, its two arms arcs of circles that close as it is drawn along.
const PETRI_ROD = `${CELL_OF}out vec3 p, n; out vec2 q; flat out float id;
vec3 rod(float k, vec2 g) { float pair = floor(k * .5), side = mod(k, 2.) * 2. - 1., pull = gone(k), w = sin((g.x - .5) * 3.14159), e = w < 0. ? -1. : 1., a = pair * 2.39996 + .5 + (h1(pair + 5.3) - .5) * 1.5, span = e > 0. ? .52 + .3 * h1(pair + 11.) : .36 + .26 * h1(pair + 17.), l = abs(w) * span, rest = .18 * (h1(pair * 2. + e + 23.) - .5);
  float hang = pull * (2.3 - .6 * uU) * (.8 + .4 * h1(k * 2. + e + 29.)), first = hang * .28, curve = (hang - first) / span + .001; vec3 d = vec3(0, cos(a + rest), sin(a + rest)) * e, off = vec3(0, -sin(a), cos(a)), back = vec3(-side, 0, 0);
  float turn = first + curve * l; vec3 o = d * (sin(turn) - sin(first)) / curve + back * (cos(first) - cos(turn)) / curve, t = d * cos(turn) + back * sin(turn); o += off * (.09 * (h1(k + e + 37.) - .5) * l / span + .022 * sin(l * 9. + k + uTime * 9.) * l / span); o.x += side * .07 * (1. - pull) * smoothstep(0., .3, l);
  float r = .1, left = span - l, fat = r * sqrt(max(1. - pow(max(1. - left / r, 0.), 2.), 0.)) * (1. - .36 * exp(-l * l / .0035)) * (1. + .13 * (noise(vec2(l * 17. * e + 40., k)) - .5)); vec3 u = off, v = cross(t * e, u); float b = g.y * 6.2831853; return waist(k) + o + (u * cos(b) + v * sin(b)) * fat; }
void main() { int c = gl_VertexID / 6, v = gl_VertexID % 6; vec2 g = (vec2(c % ${ROD[0]}, c / ${ROD[0]}) + vec2(v == 1 || v == 2 || v == 4, v == 2 || v == 4 || v == 5)) / vec2(${ROD}); id = float(gl_InstanceID); vec2 e = vec2(.004, .01), m = vec2(clamp(g.x, .012, .988), g.y); vec3 du = rod(id, m + vec2(e.x, 0)) - rod(id, m - vec2(e.x, 0)), dv = rod(id, m + vec2(0, e.y)) - rod(id, m - vec2(0, e.y)); p = LIE * rod(id, g); n = LIE * cross(du, dv); q = g; gl_Position = seen(p); }`;
const PETRI_ROD_LIT = `${CELL_OF}in vec3 p, n; in vec2 q; flat in float id; out vec4 c; void main() { vec3 eye = normalize(uEye - p), m = normalize(n); m *= sign(dot(m, eye)); float w = sin((q.x - .5) * 3.14159), thick = dot(m, eye), band = noise(vec2(w * 15., id * 3.1)) * .6 + noise(vec2(w * 38., id * 7.7)) * .4; vec3 o = p * LIE; vec3 pole = LIE * vec3(sign(o.x) * (part() + .5), 0, 0) - p; float near = max(dot(m, normalize(pole)), 0.) / (.5 + dot(pole, pole));
  // It shines from within, so it is brightest where there is most of it to look through; the rest is what its neighbours give.
  vec3 col = mix(vec3(.004, .014, .17), vec3(.014, .27, 1.7), thick * thick * thick) * mix(.55, 1.2, smoothstep(.25, .75, band)) * (.55 + .45 * m.y); col += vec3(.16, .4, .62) * pow(max(dot(m, normalize(vec3(-.35, .75, .55))), 0.), 14.) * .7; col += vec3(.01, .95, .4) * near * .9 + vec3(1., .03, .38) * pow(1. - thick, 3.) * .3; col += vec3(1., .16, .42) * exp(-w * w * 190.) * thick * .9; c = vec4(col, 1.); }`;
const PETRI_BIT = `${CELL_OF}out vec2 q; flat out vec4 how; flat out vec3 id;
void main() { float i = float(gl_InstanceID); bool cell = i < 74.; vec3 r = vec3(h1(i + .3), h1(i + 41.), h1(i + 97.)), w = vec3(h1(i + 7.7), h1(i + 13.1), h1(i + 19.9)); float size = cell ? .75 + 1.05 * r.x : .012 + .05 * r.x * r.x;
  vec3 p = cell ? (i < 6. ? vec3((w.x < .5 ? -1. : 1.) * (4.6 + 1.6 * w.y), (w.z - .5) * 7., 1.4 + 1.8 * r.z) : vec3((w.x - .5) * 44., (w.y - .5) * 25., -4. - 26. * w.z)) : vec3((w.x - .5) * 22., (w.y - .5) * 12., 3.6 - 20. * w.z); p += .16 * sin(uTime * vec3(.9, 1.1, .7) + i * vec3(1.7, 2.3, 3.1)); 
  vec4 a = seen(p); vec2 mid = a.xy; float blur = abs(1. / a.w - 1. / 9.) * 9. * (a.w < 9. ? .3 : .16) * a.w / 9.; vec2 e = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float over = size + blur * 1.3; q = e * over / size; a.xy += e * over / uLens; gl_Position = a; vec2 s2 = mid / a.w * uLens * 9.; s2 = vec2(dot(s2, vec2(.961, -.27)), dot(s2, vec2(.27, .961))); float behind = cell && a.w > 10. ? smoothstep(-.1, .5, length(vec2(max(abs(s2.x) - part() * .9, 0.), s2.y)) - 2.75) : 1.; how = vec4(blur / size, cell ? 1. : 0., exp(-.04 * max(a.w - 9., 0.)) * mix(.05, 1., behind) * (i < 6. ? .34 : 1.), size); id = r + i; }`;
const PETRI_BIT_LIT = `${CELL_OF}in vec2 q; flat in vec4 how; flat in vec3 id; out vec4 c;
float ball(vec2 p, float r, float b) { float x = r * r - dot(p, p); return sqrt(max(.5 * (x + sqrt(x * x + b * b)), 0.) ) * smoothstep((r + b * 1.4) * (r + b * 1.4), r * r * .8, dot(p, p)); }
void main() { float b = how.x; vec3 col; if (how.y < .5) { float r = length(q), w = 1. + b * 1.3; float disc = smoothstep(w, w * .78, r) / (w * w); col = mix(vec3(.05, .9, .55), vec3(1., .12, .45), step(.55, fract(id.x * 7.))) * disc * 1.9; }
  else { float a = id.y * 6.28, s = b * .7 + .02; vec2 e = q - .16 * vec2(cos(a), sin(a)); float shell = max(ball(q, 1., s) - ball(q, .94, s), 0.) * 2.4; float ang = atan(e.y, e.x), far = length(e); float hair = pow(1. - abs(noise(vec2(ang * 7., far * 1.6 + id.x)) * 2. - 1.), 6.) * exp(-far * 2.4) * smoothstep(1., .7, length(q)) / (1. + 9. * b);
    float nuc = ball(e * vec2(1., 1.22), .36, s * .5) * (.55 + .9 * mix(noise(e * 13. + id.xy), .5, min(1., b * 5.))); vec3 rim = id.z - floor(id.z) > .3 ? vec3(1., .035, .4) : vec3(.95, .16, .06); col = rim * shell * .95 + vec3(.012, .8, .42) * (hair * .7 + .05 * ball(q, 1., s)) + vec3(.015, .32, 1.35) * nuc * 1.9; }
  c = vec4(col * how.z, 0.); }`;
// It is lit from behind, through the milk of the glass: by the two bright knots, the two stars and the ring between them.
const PETRI_FALL = `${CELL_OF}in vec2 vUv; out vec4 c; vec3 from(vec3 p, vec3 at, vec3 tint, float r) { vec3 v = LIE * at - p; float d2 = dot(v, v) + r; return tint * max(-dot(v, uAim[2]), 0.) / (d2 * sqrt(d2)); }
void main() { vec3 p = face(vUv), sum = vec3(.02, .026, .05); float s = part(); for (int k = -1; k <= 1; k += 2) { float x = float(k); sum += from(p, vec3(x * (s - .3), 0, 0), vec3(.35, 2.3, 7.), .5) + from(p, vec3(x * (s + .5), 0, 0), vec3(.1, 3.4, 1.6), .3); } sum += from(p, vec3(0, 0, 1.4), vec3(3.4, .5, .9) * smoothstep(1.2, 2.2, s), .25) + vec3(.1, .012, .05); c = vec4(sum, 0.); }`;
function petri(gl) {
    const [skin, line, rod, bit, fall] = [program(gl, WHOLE, PETRI_SKIN), program(gl, PETRI_LINE, PETRI_LINED), program(gl, PETRI_ROD, PETRI_ROD_LIT), program(gl, PETRI_BIT, PETRI_BIT_LIT), program(gl, WHOLE, PETRI_FALL)], add = program(gl, WHOLE, COPY);
    let glow = plate(gl, [16, 9]);
    return {
        view: (u) => { const s = settle(u); return { eye: [mix(1.6, -0.9, s), mix(-0.7, 0.35, s), mix(9.6, 8.5, s)], to: [0, 0, 0], tall: 0.42, far: 3.9, sun: unit([-0.3, 0.7, 0.4]), shine: [0, 0, 0] }; },
        draw(_u, _t, see, size) {
            // The skin is all glow and costs most, so it is worked out half as fine, before the rest.
            const to = gl.getParameter(gl.FRAMEBUFFER_BINDING), less = [Math.ceil(size[0] / 2), Math.ceil(size[1] / 2)];
            if (glow.size[0] !== less[0] || glow.size[1] !== less[1]) {
                gl.deleteTexture(glow.texture);
                gl.deleteFramebuffer(glow.to);
                glow = plate(gl, less);
            }
            gl.disable(gl.DEPTH_TEST);
            gl.bindFramebuffer(gl.FRAMEBUFFER, glow.to);
            gl.viewport(0, 0, ...less);
            skin.use();
            see(skin);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.bindFramebuffer(gl.FRAMEBUFFER, to);
            gl.viewport(0, 0, ...size);
            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LEQUAL);
            rod.use();
            see(rod);
            gl.drawArraysInstanced(gl.TRIANGLES, 0, ROD[0] * ROD[1] * 6, RODS);
            gl.depthMask(false);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE);
            bit.use();
            see(bit);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, BITS);
            line.use();
            see(line);
            gl.uniform2f(line.at("uSize"), ...size);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, STEPS * 2, FIBRES + STARS);
            gl.disable(gl.DEPTH_TEST);
            add.use();
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, glow.texture);
            gl.uniform1i(add.at("uFrom"), 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.depthMask(true);
            gl.disable(gl.BLEND);
        },
        fall: (_u, _t, see) => { fall.use(); see(fall); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    };
}
// --------------------------------------------------------------------------------------------------------------- Selvage
// We stand on the cloth and look into the shed: the warp parts in two, every thread by the draft, and on the kick the
// halves change places and the shuttle goes through. Threads are yarn: two plies laid round each other, each a bundle of
// fibres, with the loose ends of them standing off in the light, which comes low from the left.
const WARP = 170, WEFT = 37, SIDES = 7, [LONG, BROAD] = [210, 560], HAIRS = 9000;
const LOOM = `${SEE}const float GAP = .062, FELL = -.35;
const vec3 YARN[5] = vec3[](${["#1231c9", "#ec1730", "#ffeedb", "#ffb000", "#ff74ad"].map((c) => v3(light(c)))});
int warpYarn(int i) { int m = ((i % 38) + 38) % 38; return m < 11 ? 0 : m < 14 ? 2 : m < 16 ? 0 : m < 19 ? 2 : m < 30 ? 4 : m < 32 ? 3 : 1; } int weftYarn(int j) { int m = ((j % 30) + 30) % 30; return m < 9 ? 4 : m < 11 ? 2 : m < 19 ? 1 : m < 21 ? 3 : 0; }
float over(int i, int j) { int d = ((i / 9) & 1) == 0 ? i + j : 90 - i + j; return ((d % 4) + 4) % 4 < 2 ? 1. : -1.; }
float shed() { return mix(-1., 1., smoothstep(0., .42, uU)); }
// From one crossing to the next: down through the cloth, or on over it in a low arch.
float cross2(float a, float b, float f) { return mix(a, b, .5 - .5 * cos(f * 3.14159)) * .019 + (a == b ? a * .007 * sin(f * 3.14159) : 0.); }
vec3 warp(int i, float a) { float z = a < .72 ? 1.9 - 2.25 * a / .72 : FELL - 30. * pow((a - .72) / .28, 2.), x = (float(i) - ${WARP / 2}.) * GAP, y; if (z > FELL) { float c = (FELL - z) / GAP; int j = int(floor(c)); y = cross2(over(i, j), over(i, j + 1), c - floor(c)); } else { float up = over(i, 0) * shed(), d = FELL - z; y = up * (.019 + d * .27 * (1. - exp(-d * 1.4))) + .006 * sin(z * 5. + float(i) + uTime * 60.) * exp(-uU * 5.) * min(d, 1.); } return vec3(x, y, z); }
vec3 weft(int j, float a) { float x = mix(-4.6, 4.2, a), c = x / GAP + ${WARP / 2}.; int i = int(floor(c)); return vec3(x, -cross2(over(i, j), over(i + 1, j), c - floor(c)), FELL - float(j) * GAP); }
vec3 boat() { return vec3(mix(-4.4, 3.5, smoothstep(.05, 1., uU)), .03, FELL - 1.15); }
// The weft the shuttle has just laid: from the edge of the cloth to its eye, slack, waiting for the beat.
vec3 laid(float a) { vec3 from = vec3(-4.6, .02, FELL - .05), to = boat() + vec3(-.6, .06, .1); return mix(from, to, a) + vec3(0, .03, .5) * sin(a * 3.14159) * (a - .2); }
// Yarn is never quite even.
float slub(float x, float i) { return GAP * .5 * (.9 + .2 * noise(vec2(x * 4., i * 7.3)) + .1 * noise(vec2(x * 17., i * 3.1))); }
vec3 air(vec3 d) { return mix(vec3(1., .3, .46), vec3(1., .5, .52), smoothstep(-.1, .5, d.y)) + vec3(.5, .34, .2) * pow(max(dot(d, normalize(vec3(-.5, .35, -1.))), 0.), 6.); }
`;
const LOOM_THREAD = `${LOOM}${SEEN}uniform float uWeft; out vec3 p, n, t; out vec2 q; flat out vec3 dyed; flat out float id; void main() { int i = gl_InstanceID; bool w = uWeft > .5, last = uWeft > 1.5; float a = float(gl_VertexID / ${SIDES + 1}) / (w && !last ? ${BROAD}. : ${LONG}.), b = float(gl_VertexID % ${SIDES + 1}) / ${SIDES}. * 4.2 - .53; if (w) i = -i; id = float(i) + (w ? 500. : 0.);
  vec3 o = last ? laid(a) : w ? weft(i, a) : warp(i, a); t = normalize(last ? laid(a + .001) - laid(a - .001) : w ? weft(i, a + .0006) - weft(i, a - .0006) : warp(i, a + .0012) - warp(i, a - .0012)); vec3 side = normalize(cross(t, vec3(0, 1, 0))), up = cross(side, t); n = side * cos(b) + up * sin(b); q = vec2(w ? o.x : -o.z, b); p = o + n * slub(q.x, id); dyed = YARN[last ? 3 : w ? weftYarn(i) : warpYarn(i)]; gl_Position = seen(p); }`;
const LOOM_LIT = `${LOOM}in vec3 p, n, t; in vec2 q; flat in vec3 dyed; flat in float id; out vec4 c;
void main() { vec3 eye = normalize(uEye - p), m0 = normalize(n), way = normalize(t); float far = length(p - uEye), turn = q.x * 40. + q.y * 2. + id * 1.7, near = smoothstep(2.6, .7, fwidth(q.x * 40.)), cell = turn / 6.2831853, ply = fract(cell) * 2. - 1., which = floor(cell);
  vec3 across = normalize(way * 40. + cross(m0, way) * 64.); vec3 m = m0 * cos(ply * 1.05 * near) + across * sin(ply * 1.05 * near); 
  // The fibres run along their ply, a little askew: long streaks, and finer ones in them.
  float lie = ply * 5. + which * 13. + q.x * 9., f1 = noise(vec2(lie, q.x * 34. + id)), f2 = noise(vec2(lie * 3.7, q.x * 85. + id * 3.)), fine = smoothstep(3., .8, fwidth(lie * 3.7)); m = normalize(m + across * ((f1 - .5) * .7 + (f2 - .5) * .9 * fine) * near);
  float l = max(dot(m, uSun) * .86 + .14, 0.), open = p.z > FELL ? smoothstep(-.03, .034, p.y) : 1., deep = 1. - .62 * near * pow(abs(ply), 5.);
  float s = slab(p, uSun, .02) * mix(.35, 1., open) * mix(deep, 1., .4); vec3 sky = mix(vec3(.5, .1, .18), vec3(1., .66, .74), m.y * .5 + .5) * .52, dye = dyed * (.8 + .34 * mix(.5, f1 * .5 + f2 * .5, near));
  vec3 col = dye * (sky * mix(.42, 1., open) * deep + uShine * l * s); float rim = pow(1. - max(dot(m0, eye), 0.), 2.5); col += (dyed * .7 + .1) * uShine * s * rim * .3 * (.5 + f2); col += uShine * s * smoothstep(.72, 1., f2) * fine * near * pow(max(dot(m, normalize(uSun + eye)), 0.), 6.) * .16;
  col = mix(col, air(-eye), 1. - exp(-max(far - 3.2, 0.) * .13)); c = vec4(col, 1.); }`;
// The loose ends of the fibres: each leaves its yarn, turns over and lies back, thinner than the picture can show.
const LOOM_HAIR = `${LOOM}${SEEN}uniform vec2 uSize; out vec4 tint; float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() { float k = float(gl_InstanceID), s = float(gl_VertexID >> 1) / 7., e = float(gl_VertexID & 1) * 2. - 1.; vec4 r = vec4(h1(k + .1), h1(k + .37), h1(k + .53), h1(k + .71)), r2 = vec4(h1(k + .13), h1(k + .29), h1(k + .61), h1(k + .87)); bool w = r.x < .22; int i = w ? -int(r2.x * ${WEFT}.) : int(r2.x * ${WARP}.); float a = w ? r.y : mix(.1, .87, r.y);
  vec3 o = w ? weft(i, a) : warp(i, a), t = normalize((w ? weft(i, a + .0008) : warp(i, a + .0015)) - o), side = normalize(cross(t, vec3(0, 1, 0))), up = cross(side, t); float b = r.z * 3.9 - .38, size = .022 + .05 * r.w * r.w; vec3 n = side * cos(b) + up * sin(b), over2 = cross(n, t);
  float along = (r2.y - .5) * 2.6, round2 = (r2.z - .5) * 2.2; vec3 p = o + n * GAP * .47 + size * (n * (1.25 * s - .95 * s * s) + t * (along * s) + over2 * round2 * s * s), d = size * (n * (1.25 - 1.9 * s) + t * along + over2 * round2 * 2. * s); vec3 eye = uEye - p; float far = length(eye), px = far * uLens.y * 2. / uSize.y, wide = .0009 * (1. - .6 * s), shown = max(wide, px * .55); p += normalize(cross(d, eye)) * e * shown; gl_Position = seen(p);
  vec3 dyed = YARN[w ? weftYarn(i) : warpYarn(i)]; float open = o.z > FELL ? smoothstep(-.012, .016, o.y) : 1.; tint = vec4((dyed * .8 + .12) * (uShine * (.35 + .45 * r2.w) + .4), open * min(1., wide / shown * 1.5) * exp(-max(far - 2.6, 0.) * .5)); }`;
const LOOM_HAIRY = `${HEAD}in vec4 tint; out vec4 c; void main() { c = tint; }`;
const LOOM_BACK = `${LOOM}${RAY}in vec2 vUv; out vec4 c; void main() { gl_FragDepth = 1.; c = vec4(air(ray(vUv + uShift)), 1.); }`;
// The shuttle: a boat of pear wood with steel noses, and in its well the pirn, wound with the yarn it lays.
const LOOM_BOAT = `${LOOM}${SEEN}out vec3 p, n, o; void main() { int c = gl_VertexID / 6, v = gl_VertexID % 6; vec2 g = (vec2(c % 48, c / 48) + vec2(v == 1 || v == 2 || v == 4, v == 2 || v == 4 || v == 5)) / vec2(48., 20.); float a = sin((g.x - .5) * 3.14159), b = g.y * 6.2831853, r = .25 * pow(max(1. - a * a, 0.), .62), high = sin(b); vec2 round2 = sign(vec2(cos(b), high)) * pow(abs(vec2(cos(b), high)), vec2(.75)); o = vec3(a * 1.5, round2.y * r * .62, round2.x * r); n = normalize(vec3(a * .3, sin(b), cos(b) * .62)); p = o + boat(); gl_Position = seen(p); }`;
const LOOM_WOOD = `${LOOM}in vec3 p, n, o; out vec4 c; void main() { vec3 m = normalize(n), eye = normalize(uEye - p); vec3 a = mix(vec3(.72, .3, .1), vec3(.42, .13, .035), noise(vec2(o.x * 2.2, o.y * 46. + o.z * 30. + 3. * noise(o.xz * 4.)))); float shine = 60.; if (abs(o.x) > 1.24) { a = vec3(.62, .6, .66); shine = 24.; }
  float well = max(abs(o.x) - .82, (abs(o.z) - .13) * 1.) ; if (o.y > 0. && well < 0.) { float z = o.z / .12, x = o.x * 90. + z * 2.; a = YARN[3] * (.75 + .25 * sin(x)); m = normalize(vec3(.3 * cos(x), sqrt(max(1. - z * z, .05)), z)); shine = 0.; a *= smoothstep(0., -.03, well) * .8 + .2; }
  vec3 col = a * (vec3(.75, .42, .46) * (.45 + .3 * m.y) + uShine * max(dot(m, uSun), 0.) * .9); if (shine > 0.) col += uShine * pow(max(dot(reflect(-eye, m), uSun), 0.), shine) * .5 + air(reflect(-eye, m)) * (.04 + .5 * pow(1. - max(dot(m, eye), 0.), 5.)); c = vec4(col, 1.); }`;
const LOOM_FALL = `${LOOM}in vec2 vUv; out vec4 c; void main() { vec3 p = face(vUv); c = vec4(vec3(1., .6, .66) * .55 + uShine * max(dot(uAim[2], uSun), 0.) * .8, 1.); }`;
function selvage(gl) {
    const [thread, hair, back, boat, fall] = [program(gl, LOOM_THREAD, LOOM_LIT), program(gl, LOOM_HAIR, LOOM_HAIRY), program(gl, WHOLE, LOOM_BACK), program(gl, LOOM_BOAT, LOOM_WOOD), program(gl, WHOLE, LOOM_FALL)];
    const sun = unit([-0.72, 0.52, 0.42]), shine = [2.1, 1.6, 1.22];
    // A tube is a net of corners, and the triangles between them share these: how long, then how far round.
    const [warp, weft] = [LONG, BROAD].map((steps) => {
        const net = gl.createBuffer(), at = [];
        for (let k = 0; k < steps; k++)
            for (let b = 0; b < SIDES; b++) {
                const o = k * (SIDES + 1) + b, up = o + SIDES + 1;
                at.push(o, o + 1, up, up, o + 1, up + 1);
            }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, net);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(at), gl.STATIC_DRAW);
        return () => (gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, net), at.length);
    });
    return {
        view: (u) => { const s = settle(u); return { eye: [mix(1.05, -0.12, s), mix(0.78, 1.02, s), mix(2.75, 2.35, s)], to: [mix(-0.25, 0.04, s), mix(0.34, 0.38, s), -3], tall: 0.44, far: 1.7, sun, shine }; },
        draw(_u, _t, see, size) {
            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LEQUAL);
            thread.use();
            see(thread);
            gl.uniform1f(thread.at("uWeft"), 0);
            gl.drawElementsInstanced(gl.TRIANGLES, warp(), gl.UNSIGNED_SHORT, 0, WARP);
            gl.uniform1f(thread.at("uWeft"), 1);
            gl.drawElementsInstanced(gl.TRIANGLES, weft(), gl.UNSIGNED_SHORT, 0, WEFT);
            gl.uniform1f(thread.at("uWeft"), 2);
            gl.drawElements(gl.TRIANGLES, warp(), gl.UNSIGNED_SHORT, 0);
            boat.use();
            see(boat);
            gl.drawArrays(gl.TRIANGLES, 0, 48 * 20 * 6);
            back.use();
            see(back);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            gl.depthMask(false);
            hair.use();
            see(hair);
            gl.uniform2f(hair.at("uSize"), ...size);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 16, HAIRS);
            gl.depthMask(true);
            gl.disable(gl.BLEND);
        },
        fall: (_u, _t, see) => { fall.use(); see(fall); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    };
}
// ------------------------------------------------------------------------------------------------------------- Perennial
// Inside the border, at the height of a bee. A few flowers stand in focus, and each is made as it grows: petals with their
// own curl, veins and thickness, that colour the light on its way through; stamens, seed heads, hairs on the stalks. What
// shades what is asked of the sun: the bed is first seen from there, and every petal leaves its colour in the light behind
// it. All the rest is nearer or farther than the lens is set for: two more plantings drawn small and spread over the disc
// of the lens, and behind them the drifts, each one colour.
const POPPY = 0, CONE = 1, CRANE = 2, COSMOS = 3, LEAF = 4;
const BEDDING = [
    // In focus.
    { at: [-2.55, -0.62, -5], up: unit([0.42, 0.72, 0.62]), big: 1.32, kind: POPPY, petals: 5, turn: 0.4, layer: 0, foot: [-2.35, -4.6, -5.5] },
    { at: [2.5, 0.72, -5.15], up: unit([-0.26, 0.9, 0.36]), big: 1.14, kind: CONE, petals: 15, turn: 0.1, layer: 0, foot: [2.1, -4.6, -5.4] },
    { at: [0.95, -1.42, -4.7], up: unit([-0.1, 0.5, 0.86]), big: 0.86, kind: CRANE, petals: 5, turn: 0.75, layer: 0, foot: [1.1, -4.6, -5] },
    { at: [-0.75, 1.3, -5.3], up: unit([0.3, 0.42, 0.85]), big: 0.92, kind: COSMOS, petals: 8, turn: 0.2, layer: 0, foot: [-0.5, -4.6, -5.6] },
    { at: [3.15, -1.9, -4.9], up: unit([-0.3, 0.55, 0.78]), big: 0.74, kind: CRANE, petals: 5, turn: 0.1, layer: 0, foot: [3.1, -4.6, -5.1] },
    ...[[-4.3, -3.5, -5.6, 0.62, 1, 0.1, 2.7], [-0.9, -3.4, -5.6, 0.12, 1, 0.1, 2.5], [0.1, -3.3, -5.5, 0.28, 1, 0.1, 3], [2.0, -3.2, -5.2, 0.5, 1, 0.3, 2.7], [3.9, -2.8, -5.4, -0.45, 1, 0.2, 3.6]].map(([x, y, z, a, b, c, big], k) => ({ at: [x, y, z], up: unit([a, b, c]), big, kind: LEAF, petals: 1, turn: k * 1.9 + 0.4, layer: 0 })),
    // Past the focus.
    { at: [-5.1, 1.75, -9.5], up: unit([0.4, 0.5, 0.7]), big: 1.7, kind: CRANE, petals: 5, turn: 1.4, layer: 1, foot: [-5, -5, -10] },
    { at: [0.9, 2.35, -10.5], up: unit([0.2, 0.8, 0.5]), big: 1.5, kind: POPPY, petals: 5, turn: 2.2, layer: 1, foot: [1, -5, -11] },
    { at: [5.8, -0.9, -9], up: unit([-0.3, 0.8, 0.4]), big: 1.3, kind: CONE, petals: 15, turn: 0.7, layer: 1, foot: [5.6, -5, -9.4] },
    { at: [-1.6, -1.7, -8.6], up: unit([0.1, 0.6, 0.7]), big: 1.2, kind: CRANE, petals: 5, turn: 1.1, layer: 1, foot: [-1.5, -5, -9] },
    { at: [6.6, 2.6, -11], up: unit([-0.4, 0.6, 0.6]), big: 1.4, kind: COSMOS, petals: 8, turn: 0.5, layer: 1, foot: [6.5, -5, -11.4] },
    { at: [-6.6, -1.9, -9.2], up: unit([0.3, 0.7, 0.5]), big: 1.3, kind: COSMOS, petals: 8, turn: 0.9, layer: 1, foot: [-6.6, -5, -9.6] },
    // Before it, at the corners, where they cover nothing.
    { at: [2.3, -1.42, -2.3], up: unit([-0.5, 0.6, 0.5]), big: 0.74, kind: POPPY, petals: 5, turn: 2.9, layer: 2, foot: [2.3, -3, -2.3] },
    { at: [-2.2, -1.75, -2.2], up: unit([0.12, 1, 0]), big: 1.5, kind: LEAF, petals: 1, turn: 0.8, layer: 2 },
];
const LEAFLETS = BEDDING.flatMap((f, k) => Array.from({ length: f.petals }, (_, j) => [k, j])), LAYER = [0, 1, 2].map((l) => [LEAFLETS.findIndex(([k]) => BEDDING[k].layer === l), LEAFLETS.filter(([k]) => BEDDING[k].layer === l).length]);
/** Every thin thing: three points it bends through, how thick at each end, its colours, and the flower it moves with. */
const STRANDS = [];
const HAIRY = [0, 0, 0];
for (const layer of [0, 1, 2]) {
    BEDDING.forEach((f, k) => {
        if (f.layer !== layer || f.kind === LEAF)
            return;
        const x = unit(cross(f.up, [0.13, 0.21, 1])), z = cross(x, f.up), rnd = (n) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
        const put = (a, h, r) => [0, 1, 2].map((c) => f.at[c] + f.big * (x[c] * Math.cos(a) * r + z[c] * Math.sin(a) * r + f.up[c] * h));
        const strand = (p, q, s, r0, r1, c0, c1, form = 0) => STRANDS.push([...p, r0, ...q, r1, ...s, k, ...c0, form, ...c1, 0]);
        const green = [0.09, 0.24, 0.03], foot = f.foot;
        const root = put(0, f.kind === CONE ? -0.02 : 0.02, 0), way = [0, 1, 2].map((c) => root[c] - f.up[c] * 1.5);
        strand(root, way, foot, 0.036 * f.big ** 0.5, 0.05 * f.big ** 0.5, green, green, 2);
        if (layer !== 1 && f.kind === POPPY)
            for (let n = 0; n < 150; n++) {
                const t = 0.02 + 0.8 * rnd(n) ** 1.4, a = rnd(n + 0.3) * 6.283, p = [0, 1, 2].map((c) => (1 - t) ** 2 * root[c] + 2 * t * (1 - t) * way[c] + t * t * foot[c]), o = [Math.cos(a), 0.25 - 0.5 * rnd(n + 0.6), Math.sin(a)], l = 0.09 + 0.09 * rnd(n + 0.8);
                strand(p, [p[0] + o[0] * l * 0.6, p[1] + o[1] * l * 0.6 + 0.01, p[2] + o[2] * l * 0.6], [p[0] + o[0] * l, p[1] + o[1] * l - 0.02, p[2] + o[2] * l], 0.0055, 0.002, [0.36, 0.42, 0.12], [0.5, 0.5, 0.22], 3);
            }
        if (f.kind === POPPY) {
            strand(put(0, 0.03, 0), put(0, 0.2, 0), put(0, 0.36, 0), 0.115 * f.big, 0.13 * f.big, [0.2, 0.34, 0.05], [0.36, 0.5, 0.1], 1);
            for (let n = 0; n < 9; n++) {
                const a = (n / 9) * 6.283;
                strand(put(a, 0.35, 0.01), put(a, 0.385, 0.07), put(a, 0.35, 0.125), 0.012 * f.big, 0.012 * f.big, [0.85, 0.6, 0.12], [0.7, 0.45, 0.06]);
            }
            for (let n = 0; n < (layer === 1 ? 40 : 96); n++) {
                const a = n * 2.39996, r = 0.2 + 0.3 * rnd(n + 0.1), h = 0.3 + 0.22 * rnd(n + 0.2) - r * 0.2, tip = put(a + 0.2 * rnd(n), h, r), on = put(a + 0.2 * rnd(n) + 0.12, h + 0.035, r + 0.055);
                strand(put(a, 0.03, 0.07), put(a, h * 0.75, r * 0.55), tip, 0.006 * f.big, 0.005 * f.big, [0.75, 0.62, 0.12], [0.95, 0.72, 0.08], 3);
                strand(tip, on, on, 0.021 * f.big, 0.021 * f.big, [1, 0.6, 0.02], [1, 0.72, 0.06], 1);
            }
        }
        if (f.kind === CONE) {
            strand(put(0, -0.12, 0), put(0, 0.12, 0), put(0, 0.44, 0), 0.34 * f.big, 0.34 * f.big, [0.12, 0.018, 0.006], [0.22, 0.04, 0.008], 1);
            for (let n = 0; n < (layer === 1 ? 90 : 330); n++) {
                const e = Math.sqrt((n + 0.5) / (layer === 1 ? 90 : 330)), a = n * 2.39996, r = 0.34 * Math.sin(e * 1.62), h = 0.16 + 0.27 * Math.cos(e * 1.62), out = 0.1 + 0.05 * e, lift = 0.09 * (1 - e * 0.55);
                strand(put(a, h - 0.02, r), put(a, h + lift * 0.5, r + out * 0.55 * e), put(a, h + lift, r + out * (0.35 + 0.65 * e)), 0.021 * f.big, 0.003 * f.big, [0.2, 0.03, 0.01], n % 7 ? [1, 0.3, 0.02] : [1, 0.55, 0.05]);
            }
        }
        if (f.kind === CRANE)
            for (let n = 0; n < 10; n++) {
                const a = (n / 10) * 6.283, r = n % 2 ? 0.14 : 0.2, tip = put(a, 0.3 + 0.06 * rnd(n), r), on = put(a + 0.7, 0.335, r + 0.03);
                strand(put(a, 0.04, 0.03), put(a, 0.2, 0.06), tip, 0.009, 0.007, [0.8, 0.6, 0.85], [0.5, 0.15, 0.6], 3);
                strand(tip, on, on, 0.026, 0.026, [0.1, 0.06, 0.28], [0.18, 0.1, 0.5], 1);
            }
        if (f.kind === CRANE)
            for (let n = 0; n < 5; n++) {
                const a = (n / 5) * 6.283 + 0.3;
                strand(put(0, 0.05, 0), put(a, 0.36, 0.01), put(a, 0.42, 0.07), 0.013, 0.006, [0.75, 0.12, 0.4], [0.9, 0.2, 0.5]);
            }
        if (f.kind === COSMOS)
            for (let n = 0; n < (layer === 1 ? 40 : 150); n++) {
                const e = Math.sqrt((n + 0.5) / (layer === 1 ? 40 : 150)), a = n * 2.39996, r = 0.24 * e, h = 0.1 + 0.05 * (1 - e * e), tall = 0.05 + 0.07 * e * (0.6 + 0.4 * rnd(n));
                const top = put(a, h + tall, r * 1.1), bud = put(a, h + tall * 1.35, r * 1.15), ripe = rnd(n + 0.5) > 0.24;
                strand(put(a, h, r * 0.9), put(a, h + tall * 0.6, r), top, 0.014, 0.012, [0.62, 0.22, 0.01], [0.9, 0.45, 0.02]);
                strand(top, bud, bud, ripe ? 0.021 : 0.015, ripe ? 0.021 : 0.015, [0.95, 0.42, 0.01], ripe ? [1, 0.7, 0.05] : [0.3, 0.08, 0.02], 1);
            }
    });
    HAIRY[layer] = STRANDS.length;
}
{
    // A bud on its bent neck, all hairs, above the poppy it will follow.
    const c = [-1.72, 0.98, -4.85], down = unit([0.42, -0.86, 0.2]), side = unit(cross(down, [0, 0, 1])), third = cross(down, side), mine = [];
    const at = (a, h, r) => [0, 1, 2].map((i) => c[i] + down[i] * h + side[i] * Math.cos(a) * r + third[i] * Math.sin(a) * r);
    const strand = (p, q, s, r0, r1, c0, c1, form) => mine.push([...p, r0, ...q, r1, ...s, 0, ...c0, form, ...c1, 0]);
    strand(at(0, -0.02, 0), at(0, 0.3, 0), at(0, 0.62, 0), 0.19, 0.19, [0.13, 0.22, 0.04], [0.2, 0.3, 0.05], 1);
    strand(at(0.4, 0.05, 0.17), at(0.4, 0.33, 0.215), at(0.4, 0.58, 0.09), 0.028, 0.028, [0.95, 0.14, 0.02], [1, 0.2, 0.02], 0);
    strand(at(0, 0, 0), [c[0] - 0.42, c[1] + 0.72, c[2] - 0.2], [-2.02, -0.1, -6.2], 0.034, 0.036, [0.1, 0.25, 0.03], [0.1, 0.25, 0.03], 2);
    strand([-2.02, -0.1, -6.2], [-2.0, -2.2, -6.6], [-1.9, -4.6, -6.7], 0.036, 0.045, [0.1, 0.25, 0.03], [0.08, 0.2, 0.03], 2);
    for (let n = 0; n < 420; n++) {
        const t = (n * 0.618034) % 1, a = n * 2.39996 + Math.sin(n * 7.3), r = 0.19 * (1 - (2 * t - 1) ** 2) ** 0.42, h = 0.6 * t, l = 0.05 + 0.13 * ((n * 0.3719) % 1), bend = 0.5 * Math.sin(n * 3.1);
        strand(at(a, h, r * 0.9), at(a + bend * 0.2, h + l * 0.2 * bend, r + l * 0.6), at(a + bend * 0.5, h + l * 0.6 * bend, r + l), 0.0042, 0.0012, [0.4, 0.42, 0.14], [0.6, 0.56, 0.26], 3);
    }
    STRANDS.splice(HAIRY[0], 0, ...mine);
    for (const k of [0, 1, 2])
        HAIRY[k] += mine.length;
}
const CAST = 1024, DISCS = 340;
const BED = `${SEE}${SEEN}uniform float uCast; const int KIND[${BEDDING.length}] = int[](${BEDDING.map((f) => f.kind)}), OF[${LEAFLETS.length}] = int[](${LEAFLETS.map((l) => l[0])}), NTH[${LEAFLETS.length}] = int[](${LEAFLETS.map((l) => l[1])});
const vec3 AT[${BEDDING.length}] = ${v3s(BEDDING.map((f) => f.at))}, UP[${BEDDING.length}] = ${v3s(BEDDING.map((f) => f.up))}; const vec3 HOW[${BEDDING.length}] = ${v3s(BEDDING.map((f) => [f.big, f.petals, f.turn]))};
const vec3 AIR = vec3(.5, .72, .95), GRASS = vec3(.16, .34, .05), MID = vec3(0., -.3, -4.6);
float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
vec3 breeze(int f, float w) { float k = float(f) * 2.3, a = .055 * (1. + 2.2 * exp(-uU * 3.6)); return w * a * vec3(sin(uTime * 5.1 + k) + .4 * sin(uTime * 9.3 + k * 2.), .3 * sin(uTime * 6.7 + k), .5 * sin(uTime * 4.3 + k * 3.)); }
// Where a place falls in the sun's own picture of the bed, and how near the sun it is.
vec3 fromSun(vec3 p) { vec3 x = normalize(cross(vec3(0, 1, 0), uSun)), y = cross(uSun, x), q = p - MID; return vec3(dot(q, x) / 5.4, dot(q, y) / 3.9, dot(q, uSun)); }
vec4 put(vec3 p) { if (uCast < .5) return seen(p); vec3 q = fromSun(p); return vec4(q.xy, -q.z / 9., 1.); }
`;
// The light that is left at a place: the colour of what stands before it in the sun, by nine looks round, turned a little
// from one moment of the picture to the next.
const DAPPLE = `uniform sampler2D uShade; uniform float uTurn;
vec3 dapple(vec3 p, float bias) { vec3 q = fromSun(p), s = vec3(0); for (int k = 0; k < 9; k++) { float a = (float(k) + uTurn) * 2.39996, r = sqrt((float(k) + .5) / 9.) * .0052; vec4 m = texture(uShade, q.xy * .5 + .5 + vec2(cos(a), sin(a) * 1.35) * r); s += m.a > q.z + bias ? m.rgb : vec3(1); } return s / 9.; }
`;
const BED_PETAL = `${BED}uniform int uFrom; out vec3 p, n; out vec2 q; flat out int kind; flat out float id;
vec3 petal(int f, int j, vec2 g) { vec3 A = UP[f], X = normalize(cross(A, vec3(.13, .21, 1.))), Z = cross(X, A), how = HOW[f]; float u = g.x, v0 = clamp(g.y, 0., 1.), w = float(j), s = w * 1.7 + how.z * 5., N = how.y, ph = (w + .16 * (h1(s) - .5)) / N * 6.2831853 + how.z; int k = KIND[f]; vec3 o;
  if (k == ${POPPY}) { float top = 1. - .13 * u * u * u * u + .03 * sin(u * 6. + s) + .017 * sin(u * 15. + s * 3.) + .008 * sin(u * 37. + s), v = v0 * top, a = ph + u * mix(.72, .84, smoothstep(0., .5, v)), th = v * 1.3, B = .98 * (1. - .08 * float(j & 1)); float d = v * v * (.05 * sin(u * 6.5 + s * 2. + v * 3.) + .03 * sin(u * 14. + s * 5. - v * 6.)) + v * (.011 * sin(u * 34. + 3. * sin(v * 7. + s)) + .006 * sin(u * 71. + s)); d += .035 * v * v * sin(uTime * 13. + s * 2. + u * 3.) * (.3 + exp(-uU * 4.)); float r = B * sin(th) + .26 * v * v * v + d * sin(th), h = B * (1. - cos(th)) * .98 - .1 * v * v * v - d * cos(th); o = (X * cos(a) + Z * sin(a)) * r + A * h; }
  else if (k == ${CONE}) { float top = 1. - .07 * u * u - .035 * (1. - abs(sin(u * 3.6))), v = v0 * top, L = 1.12 + .16 * h1(s + 2.), b0 = .06 + .22 * h1(s + 3.), b1 = .95 + .45 * h1(s + 4.), m = b0 + .5 * b1 * v, r = .3 + L * v * cos(m), h = .06 - L * v * sin(m), wide = .185 * pow(sin(3.14159 * clamp(.1 + .82 * v, 0., 1.)), .5), tw = .35 * (h1(s + 7.) - .5) * v; vec3 R = X * cos(ph) + Z * sin(ph), T = Z * cos(ph) - X * sin(ph); float c = b0 + b1 * v; vec3 F = R * sin(c) + A * cos(c); o = R * r + A * h + (T * cos(tw) + F * sin(tw)) * u * wide + F * (.022 * cos(u * 7.) - .045 * u * u); }
  else if (k == ${CRANE}) { float top = 1. - .1 * u * u * u * u - .07 * exp(-u * u * 16.), v = v0 * top, wide = .06 + .5 * pow(v, .66) * (1. - .16 * pow(v, 5.)), r = 1.02 * v, h = .05 + .1 * v + .2 * v * v - .16 * u * u * v + .016 * sin(u * 9. + s) * v + .02 * sin(v * 9. + s); vec3 R = X * cos(ph) + Z * sin(ph), T = Z * cos(ph) - X * sin(ph); o = R * r + T * u * wide + A * (h + .03 * float(j & 1)); }
  else if (k == ${COSMOS}) { float top = 1. - .1 * u * u - .06 * (1. - abs(cos(u * 4.7))), v = v0 * top, wide = .43 * pow(sin(3.14159 * clamp(.05 + .68 * v, 0., 1.)), .8), dr = .2 * (h1(s) - .3), r = .16 + 1.02 * v, h = .08 + .16 * v - (.1 + dr) * v * v + v * .02 * cos(u * 11.) - .05 * u * u * v; vec3 R = X * cos(ph) + Z * sin(ph), T = Z * cos(ph) - X * sin(ph); o = R * r + T * u * wide + A * (h + .025 * float(j & 1)); }
  else { float v = v0, wide = .125 * pow(sin(3.14159 * clamp(.04 + .955 * v, 0., 1.)), .75), a = how.z; vec3 R = vec3(cos(a), 0, sin(a)), T = normalize(cross(R, A)); o = A * (v - .24 * v * v) + R * (.42 * v * v) + T * u * wide - normalize(cross(T, A + R * .8 * v)) * (.05 * u * u - .012 * cos(u * 3.)) + T * .05 * sin(v * 5. + a); return AT[f] + o * how.x + breeze(f, 2. * v * v); }
  return AT[f] + o * how.x + breeze(f, 1.); }
void main() { int i = gl_InstanceID + uFrom, f = OF[i], j = NTH[i], c = gl_VertexID / 6, v = gl_VertexID % 6; vec2 g = vec2(c % 22, c / 22) + vec2(v == 1 || v == 2 || v == 4, v == 2 || v == 4 || v == 5); q = vec2(g.x / 11. - 1., g.y / 18.); p = petal(f, j, q); vec2 e = vec2(.02, 0.); n = normalize(cross(petal(f, j, q + e) - petal(f, j, q - e), petal(f, j, q + e.yx) - petal(f, j, q - e.yx))); kind = KIND[f]; id = float(j) * 3.7 + float(f); gl_Position = put(p); }`;
const TINTS = `// What a petal lets through (once), what it gives back, and how thick it is there: base and veins are thicker.
float line(float x, float w) { float f = abs(fract(x) - .5), a = fwidth(x); return smoothstep(w + a, max(w - a, 0.), .5 - f) * clamp(.35 / max(a, 1e-4) * w * 3., 0., 1.); }
void stuff(int kind, vec2 q, float id, out vec3 pass, out vec3 back, out float thick) { float u = q.x, v = q.y, wave = .05 * noise(vec2(v * 6. + id, u * 3.)); float a = line(u * (kind == ${CONE} ? 5. : 9.) * (1. - .2 * v) + wave * 4. + .5, .06), b = line(u * (kind == ${CONE} ? 15. : 25.) + wave * 9., .1) * smoothstep(.15, .5, v), fine = noise(vec2(u * 90., v * 14. + id)); thick = .62 + .75 * a + .32 * b + .24 * (fine - .5) + 1.3 * pow(1. - v, 5.);
  if (kind == ${POPPY}) { pass = mix(vec3(1., .19, .012), vec3(1., .3, .02), smoothstep(.55, 1., v)); pass = mix(vec3(.95, .72, .06), pass, smoothstep(.05, .3, v)); back = pass * vec3(.86, .7, .7); }
  else if (kind == ${CONE}) { pass = mix(vec3(.86, .035, .3), vec3(1., .17, .46), smoothstep(.1, .95, v)); back = pass * .8; thick += .25; }
  else if (kind == ${CRANE}) { pass = mix(vec3(.93, .9, 1.), vec3(.17, .15, 1.), smoothstep(.1, .42, v)); pass = mix(pass, vec3(.24, .03, .62), .75 * a * smoothstep(.95, .4, v)); back = pass * .75; }
  else if (kind == ${COSMOS}) { pass = mix(vec3(.96, .78, .86), vec3(.97, .955, .91), smoothstep(.05, .4, v)); back = vec3(.86, .86, .88); }
  else { pass = vec3(.38, .72, .05); back = vec3(.055, .2, .025); float mid = exp(-abs(u) * 26.); thick = .9 + 1.6 * mid + .7 * line(abs(u) * 3. - v * 12., .08) + .25 * fine; back = mix(back, vec3(.25, .42, .12), mid); } }
`;
const BED_LIT = `${BED}${DAPPLE}${TINTS}in vec3 p, n; in vec2 q; flat in int kind; flat in float id; out vec4 c;
void main() { vec3 pass, back; float thick; stuff(kind, q, id, pass, back, thick); vec3 T = pow(pass, vec3(thick * 1.25)); if (uCast > .5) { c = vec4(pow(pass, vec3(.8)) * (kind == ${LEAF} ? .42 : .74), fromSun(p).z); return; }
  vec3 m = normalize(n), eye = normalize(uEye - p); if (dot(m, eye) < 0.) m = -m; float l = dot(m, uSun), look = pow(max(dot(-eye, uSun), 0.), 5.); vec3 sun = uShine * dapple(p + m * .01, kind == ${POPPY} ? .17 : .07);
  float through = max(-l, 0.); vec3 col = back * sun * max(l, 0.) * .62 + T * sun * (.26 + .74 * through * through * (3. - 2. * through)) * (.62 + 1.1 * look); vec3 round = mix(GRASS, AIR, m.y * .5 + .5), over = mix(GRASS, AIR, .5 - m.y * .5); col += back * round * .42 + T * over * .3;
  // Inside a flower the light goes from petal to petal and is the deeper for it.
  if (kind != ${LEAF}) col += pass * pass * (kind == ${POPPY} ? .32 : .14) * smoothstep(.9, .1, q.y);
  // The edge is where a petal is seen to have a body: a fine lip that takes the light.
  float brim = min(1. - q.y, kind == ${LEAF} ? 1. - abs(q.x) : (1. - abs(q.x)) * 1.2), w = fwidth(brim); col = mix(col, (back + .1) * uShine * .42, .55 * smoothstep(w * 2.4, w * .6, brim));
  vec3 h = normalize(uSun + eye); col += uShine * pow(max(dot(m, h), 0.), 40.) * (kind == ${LEAF} ? .1 : .03) * step(0., l); c = vec4(col, 1.); }`;
const BED_STRAND = `${BED}uniform sampler2D uStrands; uniform vec2 uSize; uniform int uFrom; out vec3 p, s, w; out vec3 tint; out float e; flat out float form;
void main() { int i = gl_InstanceID + uFrom; ivec2 o = ivec2((i % 64) * 5, i / 64); vec4 a = texelFetch(uStrands, o, 0), b = texelFetch(uStrands, o + ivec2(1, 0), 0), d = texelFetch(uStrands, o + ivec2(2, 0), 0), c0 = texelFetch(uStrands, o + ivec2(3, 0), 0), c1 = texelFetch(uStrands, o + ivec2(4, 0), 0); form = c0.w; int f = int(d.w); float t = float(gl_VertexID >> 1) / 19., x = float(gl_VertexID & 1) * 2. - 1.;
  if (form > .5 && form < 1.5) b.xyz = (a.xyz + d.xyz) * .5; vec3 q = mix(mix(a.xyz, b.xyz, t), mix(b.xyz, d.xyz, t), t), way = mix(b.xyz - a.xyz, d.xyz - b.xyz, t); float sway = form > 1.5 && form < 2.5 ? 1. - t : 1.; q += breeze(f, sway); float r = mix(a.w, b.w, t); if (form > .5 && form < 1.5) { float z = t * 2. - 1.; r *= pow(max(1. - z * z, 0.), .42); }
  vec3 look = uCast > .5 ? uSun : normalize(uEye - q); w = look; s = normalize(cross(way, look) + 1e-6); if (uCast < .5) r = max(r, dot(uEye - q, uAim[2]) * uLens.y / uSize.y * (form > 2.5 ? 1.1 : .8)); p = q + s * x * r; e = x; tint = mix(c0.rgb, c1.rgb, form > 1.5 && form < 2.5 ? 0. : t); gl_Position = put(p + look * r * .5); }`;
const BED_STEM = `${BED}${DAPPLE}in vec3 p, s, w, tint; in float e; flat in float form; out vec4 c; void main() { if (uCast > .5) { c = vec4(mix(tint, vec3(.5, .55, .3), .5) * .6, fromSun(p).z); return; } vec3 m = normalize(s * e + w * sqrt(max(1. - e * e, 0.))); float l = dot(m, uSun); vec3 sun = uShine * dapple(p + w * .02, .06); float look = pow(max(dot(-w, uSun), 0.), 4.);
  vec3 col = tint * (sun * (max(l, 0.) * .95 + (form > 2.5 ? .8 + 1.6 * look : .16 + .55 * look * (1. - e * e * .5) + .5 * pow(abs(e), 3.) * step(-.3, l))) + mix(GRASS, AIR, m.y * .5 + .5) * .5); c = vec4(col, 1.); }`;
// The drifts, a colour each, and the green between them; then every flower head in them as the lens has it: a disc.
const BED_FAR = `${BED}${RAY}in vec2 vUv; out vec4 c; float soft(vec2 a, vec2 m, vec2 s, float k) { vec2 d = (a - m) / s; return smoothstep(1.35, .35, length(d) + .55 * (noise(a * 3.1 + k) - .5)); }
void main() { gl_FragDepth = 1.; vec3 d = ray(vUv + uShift); vec2 a = d.xy / -d.z + uEye.xy * .03; float n = noise(a * 2.3 + 3.), up = smoothstep(-.5, .5, a.y + .16 * (n - .5)); float lamp = smoothstep(1.25, .1, length(a - vec2(.42, .62)) + .3 * (n - .5)); vec3 col = mix(vec3(.004, .035, .012), vec3(.03, .17, .02), smoothstep(0., .5, up)); col = mix(col, vec3(.06, .3, .05), smoothstep(.45, 1., up)); col = mix(col, vec3(.62, .95, .12), lamp * lamp * .92);
  col = mix(col, vec3(.1, .06, .74), .95 * soft(a, vec2(-.3, -.08), vec2(.55, .15), 1.)); col = mix(col, vec3(1.02, .6, .01), .96 * soft(a, vec2(.6, -.14), vec2(.38, .13), 5.)); col = mix(col, vec3(1., .1, .36), .92 * soft(a, vec2(.2, .13), vec2(.42, .085), 9.)); col += uShine * .05 * pow(max(dot(d, uSun), 0.), 5.); c = vec4(col, 1.); }`;
const BED_DISC = `${BED}out vec2 q; flat out vec4 tint; flat out float big; void main() { float i = float(gl_InstanceID); vec4 r = vec4(h1(i), h1(i + 71.3), h1(i + 143.9), h1(i + 211.1)); int k = int(r.w * 3.999); vec2 m = k == 0 ? vec2(-.3, -.07) : k == 1 ? vec2(.6, -.13) : k == 2 ? vec2(.2, .14) : vec2(.1, .16), s = k == 0 ? vec2(.6, .24) : k == 1 ? vec2(.5, .2) : k == 2 ? vec2(.38, .13) : vec2(1.1, .5); float far = 15. + 20. * r.z; vec2 g = (vec2(r.x + h1(i + 9.) - 1., r.y + h1(i + 17.) - 1.)) * s + m; vec3 o = vec3(g * far, -far); vec4 a = seen(o); big = (.0145 + .022 * r.y) * (k == 3 ? .8 : 1.); q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; a.xy += q * big * vec2(9. / 16., 1.) * 2. * a.w; gl_Position = a;
  vec3 hue = k == 0 ? mix(vec3(.2, .13, 1.1), vec3(.5, .3, 1.25), r.z) : k == 1 ? mix(vec3(1.15, .72, .02), vec3(1.3, 1., .2), r.z) : k == 2 ? mix(vec3(1.15, .16, .46), vec3(1.3, .5, .7), r.z) : mix(vec3(.4, .8, .12), vec3(1.2, 1.35, .6), r.z); tint = vec4(hue, .16 + .3 * r.x); }`;
const BED_ROUND = `${HEAD}in vec2 q; flat in vec4 tint; flat in float big; out vec4 c; void main() { float r = length(q); float a = smoothstep(1., .955, r) * tint.a * (.82 + .3 * smoothstep(.6, .95, r)); c = vec4(tint.rgb, 1.) * a; }`;
// Out of focus is a lens's disc: what is drawn small is spread evenly over it, colour and cover alike.
const BED_LENS = `${HEAD}in vec2 vUv; uniform sampler2D uFrom; uniform vec2 uWide; uniform float uTurn; out vec4 c; void main() { vec4 s = vec4(0); for (int k = 0; k < 44; k++) { float a = float(k) * 2.39996 + uTurn, r = sqrt((float(k) + .5) / 44.); vec4 v = texture(uFrom, vUv + vec2(cos(a), sin(a)) * r * uWide); s += vec4(min(v.rgb, 6.), v.a); } c = s / 44.; }`;
const BED_FALL = `${BED}${DAPPLE}in vec2 vUv; out vec4 c; void main() { vec3 p = face(vUv), s = vec3(0); for (int k = 0; k < 5; k++) s += dapple(p + uAim[0] * (float(k) - 2.) * .05, .05); s /= 5.; c = vec4(AIR * .34 + GRASS * .5 + uShine * s * abs(dot(uAim[2], uSun)) * .42, dot(s, vec3(.33))); }`;
function perennial(gl) {
    const [petal, strand, far, disc, round, copy, fall] = [program(gl, BED_PETAL, BED_LIT), program(gl, BED_STRAND, BED_STEM), program(gl, WHOLE, BED_FAR), program(gl, BED_DISC, BED_ROUND), program(gl, WHOLE, BED_LENS), program(gl, WHOLE, COPY), program(gl, WHOLE, BED_FALL)];
    const sun = unit([0.3, 0.62, -0.72]), shine = [3.3, 2.95, 2.2];
    const cast = plate(gl, [CAST, CAST], gl.RGBA16F, true), small = [640, 360], sharp = plate(gl, small, gl.RGBA16F, true), spread = [plate(gl, small), plate(gl, small)];
    gl.bindTexture(gl.TEXTURE_2D, cast.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const rows = Math.ceil(STRANDS.length / 64), data = new Float32Array(rows * 64 * 20), strands = gl.createTexture();
    STRANDS.forEach((s, k) => data.set(s, k * 20));
    gl.bindTexture(gl.TEXTURE_2D, strands);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 320, rows, 0, gl.RGBA, gl.FLOAT, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const tie = (p, unit, texture, name) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform1i(p.at(name), unit); };
    let turn = 0;
    /** One of the three plantings, as it is or as the sun sees it. */
    const plant = (layer, see, size, casting = false) => {
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        for (const p of [petal, strand]) {
            p.use();
            see(p);
            gl.uniform1f(p.at("uCast"), casting ? 1 : 0);
            gl.uniform1f(p.at("uTurn"), turn);
            gl.uniform2f(p.at("uSize"), ...size);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, casting ? null : cast.texture);
            gl.uniform1i(p.at("uShade"), 0);
            if (p === strand)
                tie(p, 1, strands, "uStrands");
            const [first, count] = p === petal ? LAYER[layer] : [layer ? HAIRY[layer - 1] : 0, HAIRY[layer] - (layer ? HAIRY[layer - 1] : 0)];
            gl.uniform1i(p.at("uFrom"), first);
            if (p === petal)
                gl.drawArraysInstanced(gl.TRIANGLES, 0, 22 * 18 * 6, count);
            else
                gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 40, count);
        }
        gl.disable(gl.DEPTH_TEST);
    };
    return {
        view: (u) => { const s = settle(u); return { eye: [mix(-0.75, 0.12, s), mix(-0.55, -0.12, s), mix(0.5, 0, s)], to: [mix(-0.2, 0.05, s), mix(0.05, 0, s), -5], tall: 0.42, far: 3.3, sun, shine }; },
        draw(_u, time, see, size) {
            const to = gl.getParameter(gl.FRAMEBUFFER_BINDING);
            turn = turned(time);
            const onto = (p, empty = true) => { gl.bindFramebuffer(gl.FRAMEBUFFER, p.to); gl.viewport(0, 0, ...p.size); if (empty)
                (gl.clearColor(0, 0, 0, 0), gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)); };
            onto(cast);
            gl.clearColor(1, 1, 1, -99);
            gl.clear(gl.COLOR_BUFFER_BIT);
            plant(0, see, cast.size, true);
            [1, 2].forEach((layer, k) => {
                onto(sharp);
                plant(layer, see, small);
                onto(spread[k]);
                round.use();
                tie(round, 0, sharp.texture, "uFrom");
                const wide = layer === 1 ? 0.0165 : 0.036;
                gl.uniform2f(round.at("uWide"), (wide * 9) / 16, wide);
                gl.uniform1f(round.at("uTurn"), turn);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
            });
            onto({ to, size }, false);
            far.use();
            see(far);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            disc.use();
            see(disc);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, DISCS);
            copy.use();
            tie(copy, 0, spread[0].texture, "uFrom");
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.disable(gl.BLEND);
            plant(0, see, size);
            gl.enable(gl.BLEND);
            copy.use();
            tie(copy, 0, spread[1].texture, "uFrom");
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.disable(gl.BLEND);
        },
        fall: (_u, _t, see) => { fall.use(); see(fall); tie(fall, 0, cast.texture, "uShade"); gl.uniform1f(fall.at("uCast"), 1); gl.uniform1f(fall.at("uTurn"), turn); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    };
}
// ---------------------------------------------------------------------------------------------------------------- Side B
// The record as a country, flat to the horizon and turning. A groove shines only where it lies across the light, so each
// lamp draws a fan on it, and the pitch of the grooves splits the light as a grating does.
const ROOM = `const float EDGE = 6.; const vec3 LILAC = ${v3(light("#c09bf7"))}, ACID = ${v3(light("#d9ff3a"))}, EMBER = ${v3(light("#ff5a36"))}; const vec3 LAMP[2] = vec3[](vec3(-.446, .341, -.811), vec3(.557, .371, -.743)), HUE[2] = vec3[](vec3(1., .74, .56) * 2.4, vec3(.74, .54, 1.) * 2.2);
vec3 wall(vec3 d) { vec3 s = mix(LILAC * 1.12, LILAC * vec3(.42, .3, .78), smoothstep(-.02, .55, d.y)); vec2 a = d.xy / max(-d.z, .01); return mix(s, EMBER * vec3(1.25, 1.5, 1.2), smoothstep(.302, .298, length(a - vec2(-.36, .2)))); }
float glance(vec3 d, float lo) { return lo + (1. - lo) * pow(1. - clamp(abs(d.y), 0., 1.), 5.); }
// The arm's end: the joint, which way the head looks, and where the needle stands.
const vec3 JOINT = vec3(3.72, .54, .1), POST = vec3(9.6, .98, -3.3), HEAD_WAY = vec3(-.6, 0., .8), NEEDLE = JOINT + HEAD_WAY * 1.03;
`;
const DISC = `${SEE}${RAY}${ROOM}in vec2 vUv; uniform sampler2D uLabel; out vec4 c;
vec3 rainbow(float w) { vec3 x = (vec3(w) - vec3(.62, .54, .45)) / vec3(.075, .06, .05); return exp(-x * x) * step(.36, w) * step(w, .74); }
void main() { vec3 o = uEye, d = ray(vUv + uShift); float t = -o.y / d.y; vec3 p = o + d * t; float r = length(p.xz); vec3 col = wall(d); gl_FragDepth = 1.; float a = atan(p.z, p.x), turned = a + uTime * 3.49; vec2 at = r / 1.9 * vec2(cos(turned), sin(turned)); vec3 label = texture(uLabel, vec2(dot(at, vec2(.451, .892)), dot(at, vec2(-.892, .451))) * .5 + .5).rgb;
  if (d.y < 0. && r < EDGE) { vec2 across = p.xz / r; float px = max(length(vec2(dFdx(r), dFdy(r))), 1e-5), pitch = .0135, fine = clamp(1.4 - px / pitch * 1.6, 0., 1.); vec3 back = wall(normalize(reflect(d, vec3(0, 1, 0)) + vec3(0, .01, 0)));
    // What stands over a place keeps the light from it: the head, and a little the arm.
    vec2 v = p.xz - NEEDLE.xz, l = JOINT.xz - NEEDLE.xz; float under = length(v - l * clamp(dot(v, l) / dot(l, l), 0., 1.2)), dim = 1. - .8 * exp(-under * under / .03) - .1 * exp(-under * under / .3);
    if (r < 1.9) col = label * (.8 + .2 * slab(p, uSun, .02)) * mix(1., .55, smoothstep(.02, 0., abs(r - 1.89))) + back * glance(d, .03) * .4;
    else { float q = (EDGE - r) / (EDGE - 1.9), band = fract(q * 5. + .3), gap = min(1., smoothstep(.985, .995, band) + smoothstep(.012, .0, band) + step(r, 2.12) + step(EDGE - .16, r)), g = r / pitch - turned / 6.2831853, ring = noise(vec2(floor(g) * .37, floor(q * 5. + .3))) * .6 + noise(vec2(r * 60., 1.)) * .4, loud = (.35 + .65 * noise(vec2(r * 5., 3.))) * (.6 + .4 * noise(vec2(r * 21., 7.))), wob = (noise(vec2(floor(g) * 1.7, turned * 46.)) - .5) * loud * fine;
      col = vec3(.0055, .004, .009); vec3 view = -d, tang = vec3(-across.y, 0, across.x);
      // Light from a lamp comes back wherever some side of the groove can mirror it: near the line where both lie across it.
      for (int k = 0; k < 2; k++) { float off = dot(normalize(LAMP[k] + view), tang), sheen = exp(-off * off * mix(900., 130., loud)); col += HUE[k] * sheen * (.22 + .75 * ring * ring + .3 * wob + .22 * fine * sin(g * 6.2831853)) * (1. - gap * .8) * .62; float path = abs(dot(view.xz + LAMP[k].xz, across)) * 1.75; for (int m = 1; m < 3; m++) col += rainbow(path / float(m)) * exp(-off * off * 60.) * HUE[k] * .15 * (.4 + .6 * ring) * (1. - gap); }
      col += back * glance(d, .035) * mix(.32, 1., gap) * .95; col += LILAC * .5 * smoothstep(px * 2.5, 0., abs(r - EDGE + .05)); }
    col *= dim; }
  c = vec4(col, 1.); }`;
// The arm and the head it carries, each part a body with rounded edges: along, up and across are measured from the joint.
const PARTS = 8, ROUND = [44, 28], DISC_ARM = `${SEE}${SEEN}${ROOM}uniform float uUnder; out vec3 p, n; flat out int part;
const vec3 AT[${PARTS}] = vec3[](vec3(0), vec3(.0, 0, 0), vec3(.45, .012, 0), vec3(.47, -.15, 0), vec3(.6, -.315, 0), vec3(.76, -.375, 0), vec3(.62, .05, .3), vec3(0, .1, 0)), BIG[${PARTS}] = vec3[](vec3(3.3, .058, .058), vec3(.12, .092, .092), vec3(.37, .024, .19), vec3(.26, .125, .15), vec3(.17, .04, .1), vec3(.085, .011, .011), vec3(.17, .012, .012), vec3(.13, .05, .05));
void main() { part = gl_InstanceID; int k = gl_VertexID / 6, v = gl_VertexID % 6; vec2 g = (vec2(k % ${ROUND[0]}, k / ${ROUND[0]}) + vec2(v == 1 || v == 2 || v == 4, v == 2 || v == 4 || v == 5)) / vec2(${ROUND}); float a = g.x * 6.2831853, b = (g.y - .5) * 3.14159; bool tube = part < 2 || part > 4;
  vec3 s = vec3(sin(b), cos(b) * cos(a), cos(b) * sin(a)), q; if (tube) { float e = length(s.yz), f = pow(pow(abs(s.x), 12.) + pow(e, 12.), -1. / 12.); q = s * f; n = vec3(sign(q.x) * pow(abs(q.x), 11.), q.yz * pow(length(q.yz), 10.)); } else { float f = pow(dot(pow(abs(s), vec3(9)), vec3(1)), -1. / 9.); q = s * f; n = sign(q) * pow(abs(q), vec3(8)); }
  n /= BIG[part]; vec3 o = q * BIG[part]; if (part == 2) o.z *= 1. - .28 * smoothstep(-.2, .37, o.x); if (part == 3) { o.x += (o.y > 0. ? 0. : -.05) * step(0., o.x); } vec3 X = HEAD_WAY, Y = vec3(0, 1, 0);
  if (part == 5) { float c = cos(-.62), z = sin(-.62); o.xy = mat2(c, z, -z, c) * o.xy; n.xy = mat2(c, z, -z, c) * n.xy; } if (part == 6) { float c = cos(1.25), z = sin(1.25); o.xz = mat2(c, z, -z, c) * o.xz; n.xz = mat2(c, z, -z, c) * n.xz; o.y += .9 * max(o.z, 0.) * max(o.z, 0.) * 6.; }
  if (part == 0) { X = normalize(JOINT - POST); Y = normalize(cross(cross(X, Y), X)); o.x -= 3.3; } vec3 Z = cross(X, Y); o += AT[part]; if (part > 0) o *= 1.25; if (part == 7) { o = q.yxz * vec3(.05, .13, .05) + Y * .1; n = (q.yxz * vec3(1, .2, 1)); p = o; } else { p = JOINT + X * o.x + Y * o.y + Z * o.z; n = X * n.x + Y * n.y + Z * n.z; }
  n = normalize(n); if (uUnder > .5) { p.y = -p.y; n.y = -n.y; } gl_Position = seen(p); }`;
const DISC_STEEL = `${SEE}${ROOM}in vec3 p, n; flat in int part; uniform float uUnder; out vec4 c;
void main() { vec3 m = normalize(n), v = normalize(p - uEye); float give = 1.; vec3 q = p; if (uUnder > .5) { float t = uEye.y / (uEye.y - p.y); vec3 h = uEye + (p - uEye) * t; float r = length(h.xz); if (r > EDGE) discard; give = r < 1.9 ? 0. : glance(v, .05) * .8; q.y = -q.y; m.y = -m.y; v.y = -v.y; }
  vec3 r = reflect(v, m); float face = max(-dot(v, m), 0.); vec3 env = r.y > 0. ? wall(vec3(r.xy, -abs(r.z))) * .8 : mix(vec3(.02, .014, .035), LILAC * .4, smoothstep(-.12, 0., r.y)); for (int k = 0; k < 2; k++) env += HUE[k] * 2.2 * smoothstep(.93, .975, dot(r, LAMP[k])); env += vec3(4., 3.7, 3.6) * smoothstep(.955, .975, dot(r, normalize(vec3(-.35, .72, .6))));
  vec3 up = mix(vec3(.05, .035, .08), LILAC * 1.1, m.y * .5 + .5), key = vec3(1.5, 1.35, 1.35) * max(dot(m, normalize(vec3(-.45, .7, .55))), 0.); bool steel = part < 2 || part > 4; vec3 paint = part == 3 ? ACID : part == 2 ? vec3(.022, .014, .036) : EMBER; if (part == 1) env *= .55 + .45 * smoothstep(-.2, .2, sin(atan(m.y, dot(m, vec3(.8, 0, .6))) * 40.));
  vec3 col = steel ? env * vec3(.82, .8, .86) * (.6 + .4 * face) : paint * (up * .5 + key * .62) + env * (.035 + .5 * pow(1. - face, 5.)); 
  if (part == 3) { vec3 o = q - JOINT; float x = dot(o, HEAD_WAY), y = o.y; col = mix(col, vec3(.02, .01, .03), step(abs(y + .2), .006) * .8); } c = vec4(col, give); }`;
const DISC_FALL = `${SEE}in vec2 vUv; out vec4 c; void main() { c = vec4(${v3(light("#c09bf7"))} * .75 + vec3(.6, .3, .2) * (1. - vUv.x) * .4, .8); }`;
/** The record's label, printed in two inks: the same record as in the window. */
function labelled(gl) {
    const R = 768, pen = document.createElement("canvas").getContext("2d"), ink = "#150a26";
    Object.assign(pen.canvas, { width: 2 * R, height: 2 * R });
    const set = (text, x, y, em, weight = 600) => { pen.font = `${weight} ${em * R}px "General Sans"`; pen.letterSpacing = `${(em > 0.15 ? -0.045 : -0.01) * em * R}px`; pen.textAlign = "center"; pen.fillStyle = ink; pen.fillText(text, (1 + x) * R, (1 + y) * R); };
    const round = (text, r, from, em) => { pen.font = `600 ${em * R}px "General Sans"`; pen.letterSpacing = "0px"; pen.textAlign = "center"; pen.fillStyle = ink; let a = from; for (const letter of text) {
        const w = pen.measureText(letter).width / R / r + 0.012;
        a += w / 2;
        pen.save();
        pen.translate(R + Math.cos(a) * r * R, R + Math.sin(a) * r * R);
        pen.rotate(a + Math.PI / 2);
        pen.fillText(letter, 0, 0);
        pen.restore();
        a += w / 2;
    } };
    pen.fillStyle = "#d9ff3a";
    pen.fillRect(0, 0, 2 * R, 2 * R);
    pen.fillStyle = "#ff5a36";
    pen.fillRect(0, 0, 2 * R, 0.94 * R);
    pen.strokeStyle = ink;
    pen.lineWidth = 0.007 * R;
    pen.beginPath();
    pen.arc(R, R, 0.945 * R, 0, 7);
    pen.stroke();
    set("B", -0.36, -0.2, 0.72);
    set("33⅓", 0.42, -0.3, 0.3);
    set("stereo", 0.42, -0.17, 0.085);
    set("Low Season", 0, 0.4, 0.31);
    set("Marrow & the Hours", 0, 0.57, 0.12);
    set("The Long Way to Yours  6:12", 0, 0.73, 0.085);
    round("Pressed again from the first tape, 1979", 0.83, Math.PI * 1.17, 0.055);
    pen.beginPath();
    pen.fillStyle = "#0b0713";
    pen.arc(R, R, 0.036 * R, 0, 7);
    pen.fill();
    const label = gl.createTexture(), more = gl.getExtension("EXT_texture_filter_anisotropic");
    gl.bindTexture(gl.TEXTURE_2D, label);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, pen.canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (more)
        gl.texParameterf(gl.TEXTURE_2D, more.TEXTURE_MAX_ANISOTROPY_EXT, 12);
    return label;
}
function sideb(gl) {
    const [disc, arm, fall] = [program(gl, WHOLE, DISC), program(gl, DISC_ARM, DISC_STEEL), program(gl, WHOLE, DISC_FALL)], label = labelled(gl);
    const sun = unit([-0.55, 0.6, 0.3]), shine = [1.5, 1.3, 1.5];
    return {
        view: (u) => { const s = settle(u); return { eye: [mix(-1.5, 0.62, s), mix(0.72, 1.32, s), mix(5.5, 4.9, s)], to: [mix(0.6, 0.4, s), mix(0.44, 0.36, s), 0], tall: 0.46, far: 1.9, sun, shine }; },
        draw(_u, _t, see) {
            const parts = (under) => { arm.use(); see(arm); gl.uniform1f(arm.at("uUnder"), under); gl.drawArraysInstanced(gl.TRIANGLES, 0, ROUND[0] * ROUND[1] * 6, PARTS); };
            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LEQUAL);
            parts(0);
            disc.use();
            see(disc);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, label);
            gl.uniform1i(disc.at("uLabel"), 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            // The same once more, head down: what the record mirrors of it.
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            gl.colorMask(false, false, false, false);
            parts(1);
            gl.colorMask(true, true, true, true);
            parts(1);
            gl.disable(gl.BLEND);
        },
        fall: (_u, _t, see) => { fall.use(); see(fall); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    };
}
// ------------------------------------------------------------------------------------------------------------- the box
const SOFTEN = `${HEAD}in vec2 vUv; uniform sampler2D uFrom; uniform vec2 uStep; uniform float uFirst; out vec4 c;
void main() { vec3 s = vec3(0); if (uFirst > .5) { for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) s += min(texture(uFrom, vUv + (vec2(x, y) - 1.5) * uStep).rgb, 6.); c = vec4(s / 16., 1.); return; }
  float all = 0.; for (int k = -8; k <= 8; k++) { float w = exp(-float(k * k) / 26.); s += texture(uFrom, vUv + float(k) * uStep).rgb * w; all += w; } c = vec4(s / all, 1.); }`;
const f1 = (v) => v.toFixed(2);
const GLASS = `${HEAD}in vec2 vUv; uniform sampler2D uWorld, uSoft, uFall, uWord; uniform vec3 uSun, uShine; uniform vec2 uWide; uniform float uPx, uTyped, uCaret; out vec4 c;
const vec2 HALF = vec2(${BOX.half.map(f1)}), KEY = vec2(${BOX.key.map(f1)}); const float R = ${f1(BOX.corner)}, RIM = ${f1(BOX.rim)}, EM = ${f1(BOX.em)}, LEFT = ${f1(BOX.type)};
float form(vec2 p, out vec2 g) { vec2 s = sign(p), q = abs(p) - HALF + R, m = max(q, 0.); if (m.x + m.y <= 0.) { g = q.x > q.y ? vec2(s.x, 0.) : vec2(0., s.y); return max(q.x, q.y) - R; } vec2 k = pow(m, vec2(1.6)); float l = pow(k.x * m.x + k.y * m.y, 1. / 2.6); g = normalize(k * s); return l - R; }
float bar(vec2 p, vec2 a, vec2 b) { vec2 v = p - a, l = b - a; return length(v - l * clamp(dot(v, l) / dot(l, l), 0., 1.)); }
vec3 beside(vec2 uv) { return min(texture(uSoft, clamp(uv, .01, .99)).rgb, 3.); }
float letters(vec2 p) { vec2 q = vec2((p.x - LEFT) / EM + .25, (p.y + .335 * EM) / EM + .5); float d = texture(uWord, q / uWide).r * EM; return p.x < LEFT + uTyped * EM ? d : -20.; }
void main() { vec2 p = (vUv - .5) * vec2(1920., 1080.), g; float d = form(p, g), aa = uPx; vec3 world = texture(uWorld, vUv).rgb; if (d > aa) { c = vec4(world, 1.); return; }
  vec2 px1 = 1. / vec2(1920., 1080.); vec3 L = uSun, eye = vec3(0, 0, 1); float back = step(L.z, 0.); L.z = abs(L.z);
  // The glass: a slab with a round edge. Through the edge the world is bent, each colour by its own measure.
  float t = clamp(-d / RIM, 0., 1.), o = 1. - t; vec3 n = normalize(vec3(g * o / sqrt(max(1. - o * o, 1e-3)), 1.)); vec3 through; vec2 at = clamp(p / HALF, -1., 1.) * .5 + .5; vec4 fall = texture(uFall, at);
  for (int k = 0; k < 3; k++) { vec3 r = refract(-eye, n, 1. / (1.47 + float(k) * .035)); through[k] = texture(uWorld, vUv + r.xy / -r.z * 118. * px1)[k]; }
  float f = .04 + .96 * pow(1. - n.z, 5.); vec3 r = reflect(-eye, n), rim = through * mix(vec3(.86, .93, .92), vec3(.5, .6, .6), smoothstep(.3, 1., o) * .75) * (1. - f) + beside(vUv + r.xy * vec2(.2, .34)) * f * 1.15 + beside(vUv + g * .06) * .07;
  rim += beside(vUv + vec2(0., .16)) * smoothstep(.45, .95, g.y * o) * .3;
  vec3 h = normalize(L + eye); float hot = pow(max(dot(n, h), 0.), 260.); rim += uShine * fall.a * hot * 5.5;
  // Its heart, milky: it gives a light of its own, takes the light that falls on it, and lets a little through from behind.
  vec2 g2; float inner = form(p * (HALF / (HALF - RIM + 3.)), g2) * (1. - RIM / HALF.y) ; vec3 white = vec3(.965, .968, .972); vec3 behind = beside(vUv), side = beside(vUv + g * vec2(.045, .07));
  float edge = exp(inner / 17.); vec3 core = white * (.5 + fall.rgb * .36) + behind * .13 + side * edge * .24; core *= 1. - .05 * exp(inner / 5.); core += .12 * core * dot(g, normalize(L.xy + 1e-3)) * exp(inner / 2.2);
  // The type lies on the glass, and its shade a little below it, away from the light.
  float w = letters(p), shade = smoothstep(-5., 5., letters(p + L.xy / max(L.z, .35) * 5.5)); core -= white * .4 * uShine * fall.a * max(L.z, 0.) * (1. - back) * shade * .34;
  float ink = clamp(w / aa + .5, 0., 1.); float x = LEFT + uTyped * EM + 9.; ink = max(ink, uCaret * clamp((3. - bar(p, vec2(x, -30.), vec2(x, 30.))) / aa + .5, 0., 1.));
  core = mix(core, vec3(.011, .011, .014) + behind * .004, ink);
  // The key: black glass, domed, set in a groove, so it holds the whole world small.
  vec2 k = p - KEY; float s = length(k), rad = ${f1(BOX.radius)}; vec2 kn = k / max(s, 1e-3); core *= 1. - .5 * smoothstep(7., 0., s - rad) * (.62 - .38 * dot(kn, normalize(L.xy + 1e-3)));
  if (s < rad + aa) { float q = s / rad; vec3 m = normalize(vec3(kn * (q * .42 + .55 * smoothstep(.86, 1., q)), 1.)); vec3 v = reflect(-eye, m); float fr = .045 + .955 * pow(1. - m.z, 5.); vec3 dome = vec3(.006, .006, .008) + beside(vUv + vec2(v.x * .5, v.y * .62)) * (fr * 1.1 + .035); dome += uShine * fall.a * pow(max(dot(m, h), 0.), 900.) * 7.;
    float arrow = min(bar(k, vec2(0., -21.), vec2(0., 20.)), min(bar(k, vec2(0., 21.), vec2(-18., 3.)), bar(k, vec2(0., 21.), vec2(18., 3.)))) - 3.4; dome = mix(dome, vec3(.93), clamp(.5 - arrow / aa, 0., 1.)); core = mix(core, dome, clamp((rad - s) / aa + .5, 0., 1.)); }
  vec3 col = mix(rim, core, clamp(.5 - inner / aa, 0., 1.)); c = vec4(mix(world, col, clamp(.5 - d / aa, 0., 1.)), 1.); }`;
/** When each letter comes, in frames: words in runs, a breath before each, and the last one a little longer in coming. */
const KEYS = (() => {
    const out = [];
    let at = 41;
    [...SENTENCE].forEach((letter, k) => {
        out.push(at);
        at += letter === " " ? (SENTENCE.slice(k + 1) === "SaaS" ? 5 : 3.1) : 1.3 + 0.45 * Math.abs(Math.sin(k * 2.4 + 1));
    });
    const long = out.at(-1) - 41;
    return out.map((v) => 41 + ((v - 41) / long) * 45.5);
})();
const kept = new WeakMap();
/** Made once for a gl: the year before it looks through its 0 at the first frame of this. */
export default function everyone(gl) {
    if (!kept.has(gl))
        kept.set(gl, make(gl));
    return kept.get(gl);
}
async function make(gl) {
    await type();
    const said = word(gl, SENTENCE, { weight: 500, em: 220 });
    const pen = document.createElement("canvas").getContext("2d");
    pen.font = `500 220px "General Sans"`;
    pen.letterSpacing = `${-0.03 * 220}px`;
    const ends = Array.from({ length: SENTENCE.length + 1 }, (_, k) => pen.measureText(SENTENCE.slice(0, k)).width / 220);
    const worlds = [fairweather, lintel, petri, selvage, perennial, sideb].map((make) => make(gl));
    const [glass, soften] = [program(gl, WHOLE, GLASS), program(gl, WHOLE, SOFTEN)];
    const SOFT = [320, 180], [soft, half, fall] = [plate(gl, SOFT), plate(gl, SOFT), plate(gl, [128, 24])];
    let own = plate(gl, [16, 9], gl.RGBA16F, true);
    const bind = (unit, texture, p, name) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform1i(p.at(name), unit); };
    function draw({ t, size, shift }) {
        const to = gl.getParameter(gl.FRAMEBUFFER_BINDING);
        if (own.size[0] !== size[0] || own.size[1] !== size[1]) {
            gl.deleteTexture(own.texture);
            gl.deleteFramebuffer(own.to);
            own = plate(gl, [...size], gl.RGBA16F, true);
        }
        const k = Math.min(5, Math.max(0, Math.floor((t - FIRST) / BEAT))), u = (t - FIRST) / BEAT - k, time = t / 24, world = worlds[k];
        const v = world.view(u, time), back = unit(sub(v.eye, v.to)), right = unit(cross([0, 1, 0], back)), up = cross(back, right), aim = [...right, ...up, ...back], lens = [(v.tall * 16) / 9, v.tall];
        const see = (p) => {
            gl.uniform3fv(p.at("uEye"), v.eye);
            gl.uniform3fv(p.at("uSun"), v.sun);
            gl.uniform3fv(p.at("uShine"), v.shine);
            gl.uniformMatrix3fv(p.at("uAim"), false, aim);
            gl.uniform2fv(p.at("uLens"), lens);
            gl.uniform2f(p.at("uHalf"), (BOX.half[0] / 960) * lens[0] * v.far, (BOX.half[1] / 540) * lens[1] * v.far);
            gl.uniform1f(p.at("uFar"), v.far);
            gl.uniform1f(p.at("uTime"), time);
            gl.uniform1f(p.at("uU"), u);
            gl.uniform2f(p.at("uShift"), shift[0] / size[0], shift[1] / size[1]);
        };
        gl.bindFramebuffer(gl.FRAMEBUFFER, own.to);
        gl.viewport(0, 0, ...size);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        world.draw(u, time, see, size);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.disable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fall.to);
        gl.viewport(0, 0, ...fall.size);
        world.fall(u, time, see);
        // The world out of focus, for the glass.
        soften.use();
        const steps = [[own.texture, soft, [2 / 1280, 2 / 720], 1], [soft.texture, half, [1.25 / 320, 0], 0], [half.texture, soft, [0, 1.25 / 180], 0]];
        for (const [from, into, step, first] of steps) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, into.to);
            gl.viewport(0, 0, ...into.size);
            bind(0, from, soften, "uFrom");
            gl.uniform2fv(soften.at("uStep"), step);
            gl.uniform1f(soften.at("uFirst"), first);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, to);
        gl.viewport(0, 0, ...size);
        glass.use();
        bind(0, own.texture, glass, "uWorld");
        bind(1, soft.texture, glass, "uSoft");
        bind(2, fall.texture, glass, "uFall");
        bind(3, said.texture, glass, "uWord");
        const frame = Math.floor(t + 1e-4), typed = KEYS.filter((at) => at <= frame).length, dot = (a) => a[0] * v.sun[0] + a[1] * v.sun[1] + a[2] * v.sun[2];
        gl.uniform3f(glass.at("uSun"), dot(right), dot(up), dot(back));
        gl.uniform3fv(glass.at("uShine"), v.shine);
        gl.uniform2f(glass.at("uWide"), said.aspect * said.ems, said.ems);
        gl.uniform1f(glass.at("uPx"), 1920 / size[0]);
        gl.uniform1f(glass.at("uTyped"), ends[typed]);
        gl.uniform1f(glass.at("uCaret"), frame >= 93 && frame < 97 ? 0 : 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { draw, moments: (frame) => [[12, 12, 12, 12], [8, 8, 7, 6], [12, 12, 12, 12], [11, 11, 11, 9], [8, 8, 7, 6], [12, 12, 12, 12]][Math.min(5, Math.max(0, Math.floor((frame - FIRST) / BEAT)))][Math.min(3, (((frame - FIRST) % BEAT) + BEAT) % BEAT)], taken: () => ({ exposure: 1, spill: 0.05 }) };
}
