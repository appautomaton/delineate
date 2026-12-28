// The light in an opening. It is a real area light, taken as many small ones: each has a depth map of its own, so a
// shadow is sharp where a thing touches and soft where it stands off, with no noise and nothing to filter. One set of
// lights is the sun (or, by night, the lamp); the other is the room outside, coming in through the opening from every
// side, which is what darkens the corners and the paper under a thing.
//
// A light is (sx, sy, k): the slope at which its rays leave the back wall, and 1 / its height above it, which is 0 for
// the sun. A point p is seen by it at (p.xy - p.z s) / (1 - p.z k) on the back wall, so every map looks at that wall.

export const KEYS = 16;
export const FLAMES = 8;
export const SKIES = 40;
export const LIGHTS = KEYS + FLAMES + SKIES;
export const SHARP = 640;
export const BROAD = 256;

export type Room = { w: number; h: number; d: number };
/** A lamp: where it hangs, and how strong it is beside the others. */
export type Lamp = [number, number, number, number];
export type Eye = { x: number; y: number; far: number };

/** Points spread evenly over a disc. */
const disc = (n: number): Array<[number, number]> =>
  Array.from({ length: n }, (_, k) => {
    const r = Math.sqrt((k + 0.5) / n), a = k * 2.399963;
    return [r * Math.cos(a), r * Math.sin(a)];
  });

const SUN = { slope: [-0.5, 0.56], wide: [0.085, 0.11] };
const LAMP = { wide: [0.26, 0.05] };

const keyDisc = disc(KEYS), flameDisc = disc(FLAMES), skyDisc = disc(SKIES);

/** How near a light a thing may stand and still be on its map. */
const reach = (room: Room, k: number) => Math.min(room.d * 1.12, k ? 0.9 / k : Infinity);

/** Every light of a room, by the sun or, where one hangs, by a lamp `at` a place; four numbers each: sx, sy, k and how near things may come; and four more for its map: the
    corner of the back wall's plane it starts at, and one over its size. */
export function lights(room: Room, at: Lamp | null, flame: [number, number, number] | null): { light: Float32Array; map: Float32Array } {
  const light = new Float32Array(LIGHTS * 4), map = new Float32Array(LIGHTS * 4);
  const put = (n: number, sx: number, sy: number, k: number) => {
    const near = reach(room, k);
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const x of [-room.w / 2, room.w / 2]) for (const y of [0, room.h]) for (const z of [0, Math.min(near, room.d)]) {
      const w = 1 - z * k, px = (x - z * sx) / w, py = (y - z * sy) / w;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    if (k) {
      // A light inside the room sees the near things very large; what falls off the paper altogether is no loss.
      x0 = Math.max(x0, -room.w * 1.1); x1 = Math.min(x1, room.w * 1.1); y0 = Math.max(y0, -room.h * 0.9); y1 = Math.min(y1, room.h * 1.9);
    }
    light.set([sx, sy, k, near], n * 4);
    map.set([x0, y0, 1 / (x1 - x0), 1 / (y1 - y0)], n * 4);
  };
  keyDisc.forEach(([a, b], n) => {
    if (!at) return put(n, SUN.slope[0] + a * SUN.wide[0], SUN.slope[1] + b * SUN.wide[1], 0);
    put(n, (at[0] + a * LAMP.wide[0] * room.w * 0.5) / at[2], (at[1] + b * LAMP.wide[1]) / at[2], 1 / at[2]);
  });
  flameDisc.forEach(([a, b], n) => {
    const [x, y, z] = flame ?? [0, room.h / 2, room.d * 0.8];
    put(KEYS + n, (x + a * 0.045) / z, (y + b * 0.12) / z, 1 / z);
  });
  skyDisc.forEach(([a, b], n) => {
    // Even over the disc is even over the sky as the back wall sees it, each by its slant.
    const r = Math.hypot(a, b) * 0.95, up = Math.sqrt(1 - r * r);
    put(KEYS + FLAMES + n, (a * 0.95) / up, (b * 0.95) / up, 0);
  });
  return { light, map };
}

/** Where the lamp hangs by night, unless a thing asks for it elsewhere: just inside the opening, under its top. */
export const lamp = (room: Room): Lamp => [-room.w * 0.08, room.h + 0.16, room.d * 1.06, 1];

/** Vertex shaders: `place` gives a point and its normal in the room, and this puts it before the reader or a light. */
export const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec3 aAt; layout(location=1) in vec3 aNormal; layout(location=2) in vec4 aSkin;
uniform vec4 uRoom, uEye, uFrom, uTo;
#ifdef SHADOW
#define give
#else
#define give out
#endif
vec4 fromLight(vec3 p) {
  float w = 1. - p.z * uFrom.z, c = 2. / uFrom.w - uFrom.z;
  vec2 at = (p.xy - p.z * uFrom.xy - uTo.xy * w) * uTo.zw;
  return vec4(at * 2. - w, 1. - c * p.z, w);
}
vec4 fromEye(vec3 p) {
  float w = (uEye.z + uRoom.z - p.z) / uEye.z, n = uRoom.z + 1.6, f = -.06;
  float wn = (uEye.z + uRoom.z - n) / uEye.z, wf = (uEye.z + uRoom.z - f) / uEye.z;
  float a = (wf + wn) / (f - n), b = -wn - a * n;
  vec2 q = p.xy - uEye.xy + (uEye.xy - vec2(0, uRoom.y * .5)) * w;
  return vec4(q / (uRoom.xy * .5), a * p.z + b, w);
}
mat3 about(vec3 k, float a) {
  float c = cos(a), s = sin(a), t = 1. - c;
  return mat3(t*k.x*k.x+c, t*k.x*k.y+s*k.z, t*k.x*k.z-s*k.y, t*k.x*k.y-s*k.z, t*k.y*k.y+c, t*k.y*k.z+s*k.x, t*k.x*k.z+s*k.y, t*k.y*k.z-s*k.x, t*k.z*k.z+c);
}
vec3 turned(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
#ifndef SHADOW
out vec3 vP, vN; out vec4 vSkin;
#endif
`;

export const VERTEX_MAIN = `
void main() {
  vec3 p, n; place(p, n);
#ifdef SHADOW
  gl_Position = fromLight(p);
#else
  vP = p; vN = n; vSkin = aSkin; gl_Position = fromEye(p);
#endif
}`;

export const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float hash3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return noise3(p) * .53 + noise3(p * 2.03 + 7.1) * .27 + noise3(p * 4.1 + 3.7) * .14 + noise3(p * 8.3 + 1.9) * .06; }`;

/** Fragment shaders: `skin` says what the thing is made of, and this lights it. */
export const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2DArrayShadow; precision highp sampler2DArray;
in vec3 vP, vN; in vec4 vSkin;
uniform vec4 uRoom, uEye, uLight[${LIGHTS}], uMap[${LIGHTS}];
uniform vec3 uLining, uSecond; uniform vec4 uFlame; uniform float uNight, uLamp;
uniform sampler2DArrayShadow uSharp, uBroad; uniform highp sampler2DArray uDepth;
out vec4 colour;
${NOISE}
struct Skin {
  vec3 body;    // its colour, linear
  vec3 n;       // which way it faces, after any bump
  float metal, rough;
  float coat;   // lacquer over it: how much the clear layer reflects
  float thin;   // how much light comes through from behind
  float sheen;  // the pale edge of cloth, paper and dust
  float deep;   // darkened by what the maps cannot see: a crease, a socket
  vec3 glow;    // light of its own
};
vec3 toReader() { return normalize(vec3(uEye.xy, uRoom.z + uEye.z) - vP); }
// The normal of the side the reader sees, whichever way round the sheet was laid.
vec3 face() {
  vec3 g = cross(dFdx(vP), dFdy(vP)); g *= sign(dot(g, toReader()));
  return normalize(dot(vN, g) < 0. ? -vN : vN);
}
Skin plain(vec3 body) { return Skin(body, face(), 0., .8, 0., 0., 0., 1., vec3(0)); }
// Tips n down the slope of a height that depends only on f, a smooth varying: finer than bump, which steps by pixels.
vec3 tipped(vec3 n, float f, float slope) {
  vec3 px = dFdx(vP), py = dFdy(vP), r1 = cross(py, n), r2 = cross(n, px); float d = dot(px, r1);
  return normalize(n - slope * (dFdx(f) * r1 + dFdy(f) * r2) / (abs(d) < 1e-9 ? 1e-9 : d));
}
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 hex(int c) { return lin(vec3((c >> 16) & 255, (c >> 8) & 255, c & 255) / 255.); }
vec3 bump(vec3 n, float height) {
  vec3 px = dFdx(vP), py = dFdy(vP), r1 = cross(py, n), r2 = cross(n, px); float d = dot(px, r1);
  return normalize(abs(d) * n - sign(d) * (dFdx(height) * r1 + dFdy(height) * r2) + 1e-9);
}
// How far a point on the opening's plane is inside it, eased over \`soft\`.
float inside(vec2 o, float soft) {
  vec2 e = vec2(uRoom.x * .5 - abs(o.x), uRoom.y * .5 - abs(o.y - uRoom.y * .5));
  vec2 s = smoothstep(-soft, soft, e); return s.x * s.y;
}
vec3 keyColour() { return mix(vec3(1.02, .93, .80), vec3(1.10, .74, .42), uNight); }
vec3 skyColour(vec2 slope) {
  // By day the sky is brighter toward the window; by night the room is dark and blue.
  float up = clamp(.5 + slope.y * .30 - slope.x * .16, 0., 1.4);
  return mix(mix(vec3(.38, .38, .39), vec3(.74, .79, .87), up), mix(vec3(.070, .086, .122), vec3(.140, .172, .232), up), uNight);
}
vec3 bounce(float z) {
  // Light that has met the lining once: it takes the paper's colour, and there is more of it near the opening.
  float grey = dot(uLining, vec3(.3, .59, .11)); vec3 paper = mix(vec3(grey), uLining, .72);
  float far = clamp(z / uRoom.z, 0., 1.);
  vec3 day = paper * mix(.52, .70, far), night = paper * mix(vec3(.18, .130, .088), vec3(.25, .185, .13), far);
  return mix(day, night, uNight) + uFlame.w * paper * vec3(.20, .10, .035);
}
// A direction for each pixel, unlike its neighbours': it turns the steps between one light and the next into grain.
vec2 shaken() {
  vec2 p = floor(gl_FragCoord.xy); float a = hash(p) * 6.2832, r = hash(p.yx + 71.7); return vec2(cos(a), sin(a)) * sqrt(r);
}
// Looking at the map a step aside, a leaning surface is met at another height: by how much.
float along(vec3 geo, vec2 step_, vec2 slope) { float c = dot(geo, vec3(slope, 1.)); return c > .12 ? clamp(-dot(geo.xy, step_) / c, -.09, .09) : 0.; }
// What of the sun or the lamp gets to q: past the edge of the opening, and past everything on the maps.
float keyed(vec3 q, vec3 geo) {
  float lit = 0., gap = 0.;
  // How far off is what shades q? The farther, the farther apart the lights' shadows fall, and the more they are shaken
  // to lie as one.
  for (int i = 1; i < ${KEYS}; i += 3) {
    vec4 L = uLight[i], M = uMap[i];
    float w = 1. - q.z * L.z; if (w <= .02) continue;
    float m = texture(uDepth, vec3(((q.xy - q.z * L.xy) / w - M.xy) * M.zw, i)).r * 2. - 1.;
    if (m < .999) gap = max(gap, (1. - m) / (2. / L.w - L.z - m * L.z) - q.z);
  }
  vec2 shake = shaken() * (.003 + mix(vec2(.030), vec2(.040, .030), uNight) * clamp(gap, 0., 2.));
  for (int i = 0; i < ${KEYS}; i++) {
    vec4 L = uLight[i], M = uMap[i];
    float w = 1. - q.z * L.z; if (w <= .02) { lit += 1.; continue; }
    vec2 at = (q.xy - q.z * L.xy) / w - M.xy;
    float open = uNight > .5 || q.z > uRoom.z ? 1. : inside(q.xy + (uRoom.z - q.z) * (L.xy - q.xy * L.z) / w, .03 + .035 * (uRoom.z - q.z));
    if (q.z > L.w) { lit += open; continue; }
    // Two looks for each light, a step to either side.
    float dz = along(geo, shake * w, (L.xy - q.xy * L.z) / w), c = 2. / L.w - L.z; vec2 z = q.z + vec2(dz, -dz), ref = ((1. - c * z) / (1. - z * L.z)) * .5 + .4984;
    lit += open * .5 * (texture(uSharp, vec4((at + shake) * M.zw, i, ref.x)) + texture(uSharp, vec4((at - shake) * M.zw, i, ref.y)));
  }
  return lit / ${KEYS}.;
}
float flamed(vec3 q) {
  float lit = 0.;
  for (int i = ${KEYS}; i < ${KEYS + FLAMES}; i++) {
    vec4 L = uLight[i], M = uMap[i];
    float w = 1. - q.z * L.z; if (w <= .04) { lit += 1.; continue; }
    vec2 at = ((q.xy - q.z * L.xy) / w - M.xy) * M.zw;
    float c = 2. / L.w - L.z, ref = ((1. - c * q.z) / w) * .5 + .5;
    lit += q.z > L.w ? 1. : texture(uSharp, vec4(at, i, ref - .003));
  }
  return lit / ${FLAMES}.;
}
// The room outside and the paper inside, gathered from every side: the light on q, and how open q is to it.
vec4 gathered(vec3 q, vec3 n, vec3 geo, vec3 body) {
  vec3 sum = vec3(0); float seen = 0., all = 1e-4;
  vec2 shake = shaken();
  for (int i = ${KEYS + FLAMES}; i < ${LIGHTS}; i++) {
    vec4 L = uLight[i], M = uMap[i];
    float c = dot(n, vec3(L.xy, 1.)); if (c <= 0.) continue;
    vec2 aside = shake * .05; float z = q.z + along(geo, aside, L.xy); vec2 at = q.xy - q.z * L.xy + aside;
    float s = texture(uBroad, vec4((at - M.xy) * M.zw, i - ${KEYS + FLAMES}, .5 + .5 * (1. - 2. / L.w * z) - .007));
    float leaves = q.z > uRoom.z ? 1. : inside(q.xy + (uRoom.z - q.z) * L.xy, .10 + .16 * (uRoom.z - q.z));
    vec3 from = mix(bounce(mix(q.z, uRoom.z, .5)), skyColour(L.xy), leaves);
    sum += from * c * mix(.16 * body + .015, vec3(1.), s); seen += c * s * (.35 + .65 * leaves); all += c;
  }
  return vec4(sum / ${SKIES}., seen / all);
}
// What a ray leaving p meets: the lining, or through the opening the window (by night the lamp) and the room.
vec3 mirrored(vec3 p, vec3 r, float rough) {
  vec3 wall = (vec3(sign(r.x) * uRoom.x * .5, r.y > 0. ? uRoom.y : 0., r.z > 0. ? uRoom.z : 0.) - p) / (r + sign(r) * 1e-5 + 1e-7);
  float t = min(wall.x, min(wall.y, wall.z)); vec3 h = p + r * t;
  float blur = .02 + rough * .9;
  vec2 slope = r.xy / max(r.z, .02);
  // The lining, brighter where the sun lies on it.
  float sun = uNight > .5 ? .55 * exp(-h.z * .4) : inside(h.xy + (uRoom.z - h.z) * uLight[0].xy, .2 + rough) * step(h.z, uRoom.z * .98);
  vec3 lining = bounce(h.z) * .85 + uLining * keyColour() * sun * .42;
  // Straight ahead is the reader, and the dim of the room behind them: what shines, shines at its sides.
  vec3 room = skyColour(slope) * mix(mix(.26, .75, uNight), .98, smoothstep(.05, 1.1 + rough, length(slope)));
  if (uNight < .5) {
    vec2 d = abs(slope - vec2(-.60, .80)) - vec2(.30, .42);
    float pane = smoothstep(blur, -blur, d.x) * smoothstep(blur, -blur, d.y);
    vec2 bar = abs(slope - vec2(-.60, .86)); float cross_ = smoothstep(.0, .012 + blur, bar.x - .022) * smoothstep(.0, .012 + blur, bar.y - .022);
    room += vec3(5.4, 5.6, 5.9) * pane * mix(1., cross_, .85 * smoothstep(.5, .1, rough)) / (1. + rough * 5.);
  }
  float leaves = r.z > 0. ? smoothstep(-blur * .5 - .01, blur * .5 + .01, min(wall.x, wall.y) - wall.z) : 0.;
  vec3 seen = mix(lining, room, leaves);
  // The lamp is a short bright tube; how near the ray passes it.
  vec3 bulb = vec3(uLight[0].xy / max(uLight[0].z, 1e-3), 1. / max(uLight[0].z, 1e-3));
  if (uNight > .5) {
    vec3 to = bulb - p; float s = max(dot(to, r), 0.); vec3 off = to - r * s; off.x *= .28;
    float size = .06 + rough * s * .8; seen += keyColour() * uLamp * 7. * exp(-dot(off, off) / (size * size)) * (.0036 / (size * size) * .8 + .2) / (1. + s * .3);
  }
  if (uFlame.w > 0.) {
    vec3 to = uFlame.xyz - p; float s = max(dot(to, r), 0.); vec3 off = to - r * s; off.y *= .45;
    float size = .07 + rough * s * .8; seen += vec3(16., 8.4, 2.9) * uFlame.w * exp(-dot(off, off) / (size * size)) * min(1., .012 / (size * size));
  }
  return seen;
}
// Colours keep their hue however bright they get, and only the brightest go to white.
vec3 shown(vec3 r) {
  float peak = max(r.x, max(r.y, r.z)), from = .70;
  if (peak > from) {
    float room = 1. - from, to = 1. - room * room / (peak + room - from);
    r = mix(vec3(to), r * to / peak, 1. / (.16 * (peak - to) + 1.));
  }
  return pow(clamp(r, 0., 1.), vec3(1. / 2.2));
}
// How far a point stands off its own surface when it looks for what shades it. Small round things need more.
float clear_ = .016;
vec3 lit(Skin s) {
  vec3 geo = face(), v = toReader(), n = s.n;
  float facing = max(dot(n, v), .02);
  vec3 q = vP + geo * clear_;
  vec4 L = uLight[0]; float w = max(1. - q.z * L.z, .05);
  vec3 l = normalize(vec3((L.xy - q.xy * L.z) / w, 1.));
  if (uNight > .5) { vec3 to = vec3(L.xy, 1.) / L.z - q; l = normalize(to); }
  float key = keyed(q, geo), nl = dot(n, l), fall = 1.;
  if (uNight > .5) { vec3 to = vec3(L.xy, 1.) / L.z - q; fall = uLamp * 1.75 / (.5 + dot(to, to) * 3.0 / (uRoom.y * uRoom.y)); }
  vec4 around = gathered(q, n, geo, s.body);
  float open = around.a * s.deep;
  vec3 back = bounce(0.) * (.5 - .5 * n.z) * mix(.35, 1., open);
  vec3 light = keyColour() * key * fall * max(nl, 0.) + around.rgb * s.deep + back;
  float through = max(-nl, 0.) * .8 + .2 * max(nl, 0.);
  vec3 from = keyColour() * mix(key, .35, .3) * fall * through * s.thin;
  if (uFlame.w > 0.) {
    vec3 to = uFlame.xyz - q; float d2 = dot(to, to); vec3 f = to / sqrt(d2);
    float fl = flamed(q), dim = uFlame.w / (.10 + d2 * .95);
    vec3 warm = vec3(3.6, 1.72, .56) * dim;
    light += warm * fl * max(dot(n, f), 0.); from += warm * s.thin * (.3 + .7 * max(-dot(n, f), 0.));
  }
  vec3 diffuse = s.body * (1. - s.metal) * light + s.body * sqrt(s.body) * from;
  vec3 r = reflect(-v, n); r.z = max(r.z, -.98);
  vec3 f0 = mix(vec3(.04), s.body, s.metal), f = f0 + (1. - f0) * pow(1. - facing, 5.) * (1. - .7 * s.metal);
  f *= mix(1., .38, s.rough * (1. - s.metal));
  float clear = smoothstep(0., .55, open + .12);
  vec3 seen = mirrored(vP, r, s.rough) * mix(.25, 1., clear);
  vec3 half_ = normalize(l + v); float a = max(s.rough * s.rough, .0025) + .006, nh = max(dot(n, half_), 0.);
  float k = nh * nh * (a * a - 1.) + 1., shine = min(a * a / (3.14159 * k * k), 40.) * .25 / mix(1., 4., a);
  vec3 out_ = diffuse + seen * f + keyColour() * key * fall * max(nl, 0.) * shine * f * smoothstep(.12, .4, s.rough);
  if (s.coat > 0.) {
    float fc = (.04 + .96 * pow(1. - max(dot(geo, v), .02), 5.)) * s.coat;
    vec3 rc = reflect(-v, normalize(mix(geo, n, .25)));
    out_ = out_ * (1. - fc) + mirrored(vP, rc, .02) * fc * mix(.25, 1., clear);
  }
  out_ += s.sheen * pow(1. - facing, 3.) * (around.rgb + keyColour() * key * .25);
  return out_ + s.glow;
}
`;

export const FRAGMENT_MAIN = `
void main() {
#ifdef RAW
  colour = raw();                                                 // not a surface at all: fire, smoke
#else
  Skin s = skin();
#ifdef GAUZE
  float a = gauze; colour = vec4(shown(lit(s)) * a, a);
#else
  colour = vec4(shown(lit(s)), 1.);
#endif
#endif
}`;
