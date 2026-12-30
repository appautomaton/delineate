// Frames 220 to 239: "noise". On the kick at 220 everything that is not the word drops away, and the word stands there in
// one low light: pressed sand, raked along its own outline as a gravel garden is, or as sound would leave it. On the kick
// at 230 it runs out from below.
//
// - Standing, the word is a solid: a ray finds its place on it exactly, so its edges are clean and it has no holes. The
//   sand is in the light: every grain has its own facet, and a few of them turn to us and show what the grey is made of,
//   the windows' own colours.
// - Falling, it is grains. `front` says when each place gives way; the solid ends where it has, and there the grains begin.
//   Both read the same function, so they always meet.
import { chance, clamp, smooth, view } from "./flood-space.js?316b76f7";
import { HEAD, program, WHOLE } from "./stage.js?316b76f7";
import { KEY } from "./windows/windows.js?316b76f7";
import { word } from "./words.js?316b76f7";
/** Half of the word's thickness, and the round of its edges. The word is 2.86 wide where the picture is 3.7. */
const DEEP = 0.15, SOFT = 0.012, WIDE = 2.86;
const COMMON = `
uniform float uT; uniform vec3 uKey[12], uMean, uEye;
vec3 rnd3(ivec3 p) { uvec3 v = uvec3(p + 65536) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return vec3(v) / 4294967296.; }
/** The frame at which the sand gives way here: from below, in runs. */
float front(vec3 p) {
  vec3 q = p + .05 * sin(p.yzx * 9. + 1.3) + .022 * sin(p.zxy * 23. + .7);
  return 229.9 + (p.y + .42) * 3.6 + .8 * sin(q.x * 13. + 1.) * sin(q.z * 8. + q.y * 3. + .5) + .42 * sin(q.x * 37. + q.z * 11.) * sin(q.y * 9. + 2.) + .16 * sin(q.x * 90. + q.y * 20.) * sin(q.z * 60. + q.y * 41.);
}
/** When the sheet lets go at this place across it. */
float letting(float x) { return 219.7 + .35 * (.5 + .5 * sin(x * 2.3 + 1.)) + .16 * sin(x * 11. + 2. * sin(x * 5.)) * sin(x * 7.3) + .1 * sin(x * 61.) * sin(x * 37. + 1.); }
float dropped(float x) { float s = max(uT - letting(x), 0.) / 24.; return 9. * s + 60. * s * s; }
const vec3 LAMP = vec3(-2.5, 2.15, 1.35), BACK = vec3(2.1, 1.9, -1.5);
`;
const SOLID = `${HEAD}${COMMON}
uniform vec2 uSize, uShift; uniform vec3 uX, uY, uZ; uniform float uLong, uDeep, uUnit, uGrain, uLamp, uUpTo[12]; uniform vec4 uPlace; uniform sampler2D uFar; uniform mat4 uView; out vec4 c;
float inside(vec2 p) { return texture(uFar, p * uPlace.zw + uPlace.xy).r * uUnit; }
vec2 inward(vec2 p) { vec2 e = vec2(1.6 / float(textureSize(uFar, 0).x) / uPlace.z, 0.); vec2 g = vec2(inside(p + e.xy) - inside(p - e.xy), inside(p + e.yx) - inside(p - e.yx)); return g / max(length(g), 1e-5); }
float body(vec3 p) { vec2 q = vec2(-inside(p.xy), abs(p.z) - uDeep) + SOFT; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - SOFT; }
float left(vec3 p) { return (uT - front(p)) * .06; }
vec3 own(float r) { for (int k = 0; k < 11; k++) if (r < uUpTo[k]) return uKey[k]; return uKey[11]; }
/** How much of a lamp reaches this place past the letters beside it. */
float clear(vec3 p, vec3 way) {
  float open = 1., t = .012;
  for (int k = 0; k < 12; k++) { vec3 q = p + way * t; if (abs(q.z) > uDeep + .01) break; float d = body(q); open = min(open, .5 + .5 * d / (.09 * t + .002)); if (open <= 0.) return 0.; t += clamp(d, .012, .09); }
  return smoothstep(0., 1., open);
}
vec3 sand(vec3 p, vec3 n, vec3 look, float hollow) {
  // A grain is never less than a pixel and a bit.
  float g = max(uGrain, 1.25 * dot(p - uEye, -uZ) * 2. / (uLong * uSize.y)); ivec3 cell = ivec3(floor(p / g)); vec3 a = rnd3(cell), b = rnd3(cell + 911);
  vec3 facet = normalize(n + (a - .5) * .8), glass = normalize(n + (b - .5) * 1.7), light = vec3(0);
  vec3 mine = own(fract(a.x * 7. + b.y)); mine /= max(dot(mine, vec3(.3, .5, .2)), .12);
  for (int k = 0; k < 2; k++) {
    vec3 to = (k == 0 ? LAMP : BACK) - p; float r2 = dot(to, to); to /= sqrt(r2);
    if (dot(n, to) <= -.25) continue;
    float open = clear(p + n * .004, to); if (open == 0.) continue;
    vec3 lamp = k == 0 ? vec3(1.03, 1., .955) * 58. : vec3(.88, .97, 1.1) * 34.;
    float round_ = max(dot(facet, to), 0.) * .82 + max(dot(n, to), 0.) * .18, glint = pow(max(dot(glass, normalize(to - look)), 0.), 900.);
    light += lamp / r2 * open * (round_ * .3 * mix(vec3(1), mine, .16) + glint * mix(vec3(1), mine, .85) * 5.);
  }
  // What little comes from everywhere, and less of it into the hollows.
  return (light * mix(1., .5, hollow) + (.006 + .01 * max(n.y, 0.)) * (1. - .7 * hollow)) * uLamp;
}
void main() {
  vec2 q = ((gl_FragCoord.xy - uShift) / uSize * 2. - 1.) * vec2(uSize.x / uSize.y, 1.) / uLong;
  vec3 way = normalize(uX * q.x + uY * q.y - uZ), at; bool hit = false, broken = uT > 229.; vec3 light = vec3(0); gl_FragDepth = 1.;
  float t = (uEye.z - uDeep) / -way.z, end = (uEye.z + uDeep) / -way.z, sheet = uEye.z / -way.z;
  vec2 lean = way.xy / -way.z * uDeep, mid = uEye.xy + way.xy * sheet;
  if (inside(mid) > -length(lean) - .02) {
    for (int k = 0; k < 40 && t < end + .001; k++) {
      at = uEye + way * t; float d = body(at); if (broken) d = max(d, left(at));
      if (d < .0006) { hit = true; break; }
      t += max(d * .9, .0008);
    }
  }
  if (hit) {
    float d = inside(at.xy), over = clamp((SOFT - d) / SOFT, 0., 1.), hollow = 0.; vec2 in_ = inward(at.xy); vec3 n;
    if (broken && left(at) > body(at)) {
      vec2 e = vec2(.004, 0.); n = -normalize(vec3(front(at + e.xyy) - front(at - e.xyy), front(at + e.yxy) - front(at - e.yxy), front(at + e.yyx) - front(at - e.yyx)));
    } else if (abs(at.z) < uDeep - SOFT) n = vec3(-in_, 0.);
    else {
      n = vec3(-in_ * over, sign(at.z) * sqrt(max(1. - over * over, 0.)));
      // The rake went round the letter: a round furrow between sharp crests, over and over, until it meets itself in the
      // middle. They still tremble when the word appears.
      float each = .0225, s = fract((d - SOFT) / each + .32 * exp(-(uT - 220.) * .55) * sin((uT - 220.) * 2.6)) * 2. - 1., deep = smoothstep(0., .008, d - SOFT);
      n = normalize(n + vec3(in_ * -s * .62 * deep, 0.)); hollow = (1. - s * s) * deep;
    }
    light = sand(at, n, way, hollow);
    vec4 clip = uView * vec4(at, 1.); gl_FragDepth = clip.z / clip.w * .5 + .5;
  } else if (uT < 224.) {
    // The rest of the field, a sheet of the same grains that is going down like a curtain.
    vec3 p = uEye + way * sheet; float down = dropped(p.x), y = p.y + down, s = max(uT - letting(p.x), 0.) / 24.;
    if (y < 1.12) {
      float g = max(uGrain, 1.25 * sheet * 2. / (uLong * uSize.y)), fast = 1. + (9. + 120. * s) / 24. * .06 / g * step(1e-5, s); vec3 a = rnd3(ivec3(floor(p.x / g), floor(y / (g * fast)), 5));
      float shade = 1. - .75 * smoothstep(-.09, .03, inside(p.xy + vec2(-.07, .075))) * smoothstep(0., .1, uDeep), out_ = exp(-(uT - 219.7) * 1.15);
      light = (uMean + (own(a.x) - uMean) * .5) * (.55 + .9 * a.y * a.y) * shade * out_ * .86;
      vec4 clip = uView * vec4(p, 1.); gl_FragDepth = clip.z / clip.w * .5 + .5;
    }
  }
  c = vec4(light, 1.);
}`;
const GRAIN = `${HEAD}${COMMON}
layout(location = 0) in vec3 aAt; layout(location = 1) in uvec4 aKind;
uniform mat4 uView, uNext; uniform float uTo, uScale, uGrain, uLamp; uniform vec2 uHalf;
flat out vec3 vLight; flat out vec2 vRun; flat out float vBox;
/** The sand comes down in folds, as a curtain has them: some faster, and those nearer to the light. */
float run(vec3 p) { return .5 + .5 * sin(p.x * 31. + 2. * sin(p.x * 13. + p.z * 6.) + 2.5 * p.z) * sin(p.x * 11. + p.y * 3. + p.z * 9.); }
/** Where this grain is at a moment. .w is how long it has been falling, in seconds. */
vec4 where_(float t, vec3 any, float from, bool thread) {
  float s = max(t - from, 0.) / 24.; vec3 at = aAt; if (s <= 0.) return vec4(at, 0.);
  // It goes with the handful it was in; the finest are held back by the air, and hang.
  bool sheet = aKind.y == 1u;
  float held = 1. / (1. + s * (.2 + 9. * pow(any.z, 5.)));
  at.y -= (sheet ? 7. * s + 20. * s * s : .5 * s + (8. + 16. * run(aAt) * run(aAt) + 5. * any.x) * s * s) * held;
  if (thread) return vec4(at, s);
  at += (any - .5) * vec3(.035, .2, .1) * s + .3 * s * s * sin(aAt.yzx * 7. + vec3(0., 2., 4.) + s * 5.) * vec3(1., .4, 1.4) + (any - .5).zxy * pow(any.z, 14.) * 1.1 * s;
  return vec4(at, s);
}
void main() {
  vec3 any = vec3(aKind.zwx) / vec3(255., 255., 1.); any.z = fract(any.x * 61.7 + any.y * 17.3 + aAt.x * 97.);
  float from = aKind.y == 1u ? letting(aAt.x) + any.x * any.x * 1.4 : front(aAt) + any.x * .45;
  // Thin threads of it run out of the letters before that.
  bool thread = aKind.y == 0u && any.y > .5 && rnd3(ivec3(floor(aAt.x * 260.), int(floor(aAt.z * 9.)), 1)).x > .985; if (thread) from = min(from, 221. + any.x * 9.5);
  vec4 at = where_(uT, any, from, thread);
  if (at.w <= 0. || at.y < -1.5) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; return; }
  vec4 to = where_(uTo, any, from, thread), next = uNext * vec4(to.xyz, 1.);
  gl_Position = uView * vec4(at.xyz, 1.);
  vRun = (next.xy / next.w - gl_Position.xy / gl_Position.w) * uHalf; vRun *= min(1., 60. / max(length(vRun), 1e-3));
  float size = uGrain * (.75 + .8 * any.z * any.z) * uScale / gl_Position.w; vBox = max(size, 1.15); float share = min(1., size * size / (vBox * vBox));
  gl_PointSize = vBox + max(abs(vRun.x), abs(vRun.y));
  vec3 facet = normalize(vec3(any.x, any.y, fract(any.z * 13.)) - .5), look = normalize(at.xyz - uEye), light = vec3(0), mine = uKey[aKind.x]; mine /= max(dot(mine, vec3(.3, .5, .2)), .12);
  for (int k = 0; k < 2; k++) {
    vec3 way = (k == 0 ? LAMP : BACK) - at.xyz; float r2 = dot(way, way); way /= sqrt(r2);
    // A grain between us and the lamp behind lights up all round.
    float through = k == 0 ? .1 : .2 + .8 * pow(max(dot(look, way), 0.), 3.);
    light += (k == 0 ? vec3(1.03, 1., .955) * 58. : vec3(.88, .97, 1.1) * 34.) / r2 * (.42 * max(dot(facet, way), 0.) + .24 * through + 2.4 * pow(max(dot(facet, normalize(way - look)), 0.), 160.) * mix(vec3(1), mine, .6));
  }
  // The folds, and how much sand is before it.
  float fold = aKind.y == 1u ? 1. : .05 + 2.1 * pow(run(aAt), 2.6) * smoothstep(-.2, .13, aAt.z);
  vLight = light * fold * mix(vec3(1), mine, .16) * share * uLamp * (aKind.y == 1u ? exp(-at.w * 16.) * .5 : exp(-at.w * 3.2));
}`;
const GRAINY = `${HEAD}flat in vec3 vLight; flat in vec2 vRun; flat in float vBox; out vec4 c;
void main() {
  float full = vBox + max(abs(vRun.x), abs(vRun.y)); vec2 q = (gl_PointCoord - .5) * vec2(1., -1.) * full;
  q -= vRun * clamp(dot(q, vRun) / max(dot(vRun, vRun), 1e-6), -.5, .5);
  if (dot(q, q) > vBox * vBox * .32) discard;
  // Drawn over all of its way, it is each place for only a part of the time.
  c = vec4(vLight * vBox / (vBox + length(vRun)), 1.);
}`;
/** `upTo`: the twelve colours' shares, each added to those before it. `mean`: the grey they make. */
export default function (gl, upTo, mean) {
    const solid = program(gl, WHOLE, SOLID.replaceAll("SOFT", String(SOFT))), grain = program(gl, GRAIN, GRAINY);
    const { far, place, unit, data, words, rest } = lay(gl, upTo);
    const none = gl.createVertexArray(), grains = gl.createVertexArray();
    gl.bindVertexArray(grains);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
    gl.vertexAttribIPointer(1, 4, gl.UNSIGNED_BYTE, 16, 12);
    gl.bindVertexArray(none);
    const moments = (frame) => (frame < 222 ? 10 : 8);
    // Falling grit is filmed with a shorter shutter, or each grain is a hair.
    const short = (t) => Math.floor(t) + (t - Math.floor(t)) * (t < 224 ? 0.6 : 0.9);
    const camera = (t) => {
        // It drifts round a little, and stands low, so that the letters have a side and a height.
        const round = -0.27 + 0.2 * smooth(217, 243, t), far = 4.86 - 0.2 * smooth(219, 234, t);
        return { eye: [Math.sin(round) * far, -0.62, Math.cos(round) * far], at: [0, 0.012, 0], lens: 24, near: 1, far: 12 };
    };
    return {
        moments,
        draw({ t: when, size, shift }) {
            const [w, h] = size, t = short(when), to = t + (0.5 * (when < 224 ? 0.6 : 0.9)) / moments(Math.floor(when)), v = view(camera(t), w / h, shift, size), s = Math.max(0, t - 219.7);
            const lamp = smooth(239.8, 235, t) * (1 + 0.35 * Math.exp(-s * 0.6));
            const set = (p) => {
                p.use();
                gl.uniform1f(p.at("uT"), t);
                gl.uniform3fv(p.at("uKey"), new Float32Array(KEY.flat()));
                gl.uniform3f(p.at("uMean"), mean[0], mean[1], mean[2]);
                gl.uniform3f(p.at("uEye"), ...v.eye);
                gl.uniformMatrix4fv(p.at("uView"), false, v.matrix);
                gl.uniform1f(p.at("uGrain"), 0.0021);
                gl.uniform1f(p.at("uLamp"), lamp);
            };
            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LEQUAL);
            set(solid);
            gl.uniform2f(solid.at("uSize"), w, h);
            gl.uniform2f(solid.at("uShift"), ...shift);
            gl.uniform3f(solid.at("uX"), ...v.x);
            gl.uniform3f(solid.at("uY"), ...v.y);
            gl.uniform3f(solid.at("uZ"), ...v.z);
            gl.uniform1f(solid.at("uLong"), v.long);
            gl.uniform1f(solid.at("uUnit"), unit);
            gl.uniform1f(solid.at("uDeep"), DEEP * clamp(1 - Math.exp(-s * 1.7) * Math.cos(s * 1.2), 0.02, 1.3));
            gl.uniform4f(solid.at("uPlace"), ...place);
            gl.uniform1fv(solid.at("uUpTo"), new Float32Array(upTo));
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, far);
            gl.uniform1i(solid.at("uFar"), 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            set(grain);
            gl.uniformMatrix4fv(grain.at("uNext"), false, view(camera(to), w / h, shift, size).matrix);
            gl.uniform1f(grain.at("uTo"), to);
            gl.uniform1f(grain.at("uScale"), v.long * h * 0.5);
            gl.uniform2f(grain.at("uHalf"), w / 2, h / 2);
            gl.bindVertexArray(grains);
            gl.drawArrays(gl.POINTS, 0, words);
            if (t < 227)
                gl.drawArrays(gl.POINTS, words, rest);
            gl.bindVertexArray(none);
            gl.disable(gl.DEPTH_TEST);
        },
    };
}
/** Sets the word, and lays grains all through it and over the sheet round it. */
function lay(gl, upTo) {
    const EM = 520, w = word(gl, "noise", { weight: 600, em: EM, room: 0.12, tracking: -0.012 }), high = Math.round(w.ems * EM), wide = Math.round(w.aspect * high);
    const to = gl.createFramebuffer(), was = gl.getParameter(gl.FRAMEBUFFER_BINDING), read = new Float32Array(wide * high * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, w.texture, 0);
    gl.readPixels(0, 0, wide, high, gl.RGBA, gl.FLOAT, read);
    gl.bindFramebuffer(gl.FRAMEBUFFER, was);
    gl.deleteFramebuffer(to);
    let [left, right, low, top] = [wide, 0, high, 0];
    for (let i = 0; i < wide * high; i++)
        if (read[i * 4] > 0) {
            const [x, y] = [i % wide, Math.floor(i / wide)];
            left = Math.min(left, x);
            right = Math.max(right, x);
            low = Math.min(low, y);
            top = Math.max(top, y);
        }
    const px = WIDE / (right - left), [midX, midY] = [(left + right) / 2, (low + top) / 2];
    const rnd = chance(5), words = 640_000, rest = 160_000, data = new ArrayBuffer((words + rest) * 16), f = new Float32Array(data), b = new Uint8Array(data);
    for (let n = 0; n < words + rest;) {
        const sheet = n >= words, x = sheet ? (rnd() - 0.5) * 4.4 : (rnd() - 0.5) * WIDE, y = sheet ? (rnd() - 0.5) * 2.5 : (rnd() - 0.5) * (top - low) * px;
        if (!sheet && read[(Math.round(y / px + midY) * wide + Math.round(x / px + midX)) * 4] <= 0)
            continue;
        f.set([x, y, sheet ? 0 : (rnd() * 2 - 1) * DEEP], n * 4);
        const r = rnd();
        b.set([Math.max(0, upTo.findIndex((u) => r < u)), sheet ? 1 : 0, Math.floor(rnd() * 256), Math.floor(rnd() * 256)], n * 16 + 12);
        n++;
    }
    const place = [(midX + 0.5) / wide, (midY + 0.5) / high, 1 / (px * wide), 1 / (px * high)];
    return { far: w.texture, place, unit: EM * px, data, words, rest };
}
