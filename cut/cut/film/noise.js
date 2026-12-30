// Frames 210 to 299. Here is 210 to 219: the windows go on shrinking until they are nothing, and their colours cancel into
// grey. From 220 the word "noise" stands in it (noise-word.ts), and from 240 there are the six marks (noise-marks.ts).
//
// The grey is not a grey. It is the windows' own twelve colours, in shares that sum to none (`shares`). A grain that stands
// for n windows has their mean, and is off it by one window's own difference over the root of n: that is how chance adds up,
// and it is all that happens to the colours here.
import { smooth } from "./flood-space.js?316b76f7";
import marks from "./noise-marks.js?316b76f7";
import { six, stayed } from "./noise-six.js?316b76f7";
import noise from "./noise-word.js?316b76f7";
import { HEAD, program, WHOLE } from "./stage.js?316b76f7";
import { KEY, windows } from "./windows/windows.js?316b76f7";
import { type } from "./words.js?316b76f7";
/** How often each product must turn up for all of them together to be a true grey. */
function shares() {
    const s = KEY.map(() => 1 / KEY.length);
    for (let k = 0; k < 4000; k++) {
        const mean = [0, 1, 2].map((c) => s.reduce((sum, w, i) => sum + w * KEY[i][c], 0)), grey = (mean[0] + mean[1] + mean[2]) / 3;
        s.forEach((w, i) => (s[i] = w * Math.exp(-0.05 * KEY[i].reduce((sum, v, c) => sum + (v - grey) * (mean[c] - grey), 0))));
        const all = s.reduce((a, b) => a + b);
        s.forEach((w, i) => (s[i] = w / all));
    }
    return s;
}
// ---- 210 to 219: the field -------------------------------------------------------------------------------------------
// We are inside the pupil. The windows line it in rings, forty to a ring, and run away from us down to its far end. After
// the first of them come ever smaller ones, twice as many to a ring, and twice as many again, until none is anything: so
// the grey begins at the far end and comes up the walls.
const FIELD = `${HEAD}precision highp sampler2DArray;
in vec2 vUv; uniform vec2 uSize, uShift; uniform float uRun, uTurn, uLeast, uDark; uniform vec3 uKey[12], uMean; uniform float uUpTo[12]; uniform sampler2DArray uPanes; out vec4 c;
uvec3 pcg(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
int which(ivec2 cell, int level) { float r = float(pcg(uvec3(cell + 32768, level)).x) / 4294967296.; for (int k = 0; k < 11; k++) if (r < uUpTo[k]) return k; return 11; }
const float AROUND = 40., HIGH = 6.2831853 / AROUND * .5625, BAND = HIGH * 8.;
void main() {
  vec2 q = ((gl_FragCoord.xy + uShift) / uSize * 2. - 1.) * vec2(uSize.x / uSize.y, 1.); float r = length(q);
  // How far down the wall this is, in steps that are as long as the ring is wide; every eight rings there are twice as many.
  float s = log(max(r, 1e-4)) + uRun, band = max(floor(s / BAND), 0.), many = AROUND * exp2(band), wide = 3.14159265 * uSize.y * r / many;
  vec2 at = vec2((atan(q.y, q.x) / 6.2831853 + .5 + uTurn + .02 * log(max(r, 1e-4))) * many, (s - band * BAND) / HIGH * exp2(band)); at.x += .5 * mod(floor(at.y), 2.); at.x = mod(at.x, many);
  // One grain is never less than uLeast pixels. It then stands for 4, 16, 64 windows and more; between two of these it is
  // some of each.
  float deep = max(0., log2(uLeast / wide)); int low = int(floor(deep)), of = int(band) * 16; float part = smoothstep(0., 1., fract(deep)); vec3 off = vec3(0);
  for (int k = 0; k < 2; k++) {
    int level = low + k; float share = k == 0 ? 1. - part : part; if (share == 0.) continue;
    off += share * (uKey[which(ivec2(floor(at / exp2(float(level)))), of + level)] - uMean) / exp2(float(level));
  }
  vec3 grain = uMean + off;
  // While a window is still large enough it is its picture.
  float seen = smoothstep(8., 22., wide);
  if (seen > 0.) {
    ivec2 cell = ivec2(floor(at)); vec2 in_ = fract(at), e = abs(in_ - .5) - vec2(.482, .468);
    vec3 pane = textureLod(uPanes, vec3(clamp((in_ - .5) / vec2(.964, .936) + .5, 0., 1.), float(which(cell, of))), max(0., log2(640. / wide))).rgb;
    grain = mix(grain, max(e.x, e.y) > 0. ? vec3(.004) : pane * 1.4, seen);
  }
  c = vec4(grain * mix(1., smoothstep(.012, .34, r), uDark), 1.);
}`;
export default async function (gl) {
    const [panes] = await Promise.all([windows(gl), type()]);
    const field = program(gl, WHOLE, FIELD), stay = stayed(gl), dark = await marks(gl);
    const share = shares(), mean = [0, 1, 2].map((c) => share.reduce((s, w, i) => s + w * KEY[i][c], 0)), upTo = share.map((_, i) => share.slice(0, i + 1).reduce((a, b) => a + b));
    const stands = noise(gl, upTo, mean);
    return {
        moments: (frame) => (frame < 216 ? 20 : frame < 220 ? 8 : frame < 240 ? stands.moments(frame) : dark.moments(frame)),
        taken: (frame) => (frame < 240 ? { spill: frame < 220 ? 0.03 : 0.05 } : dark.taken(frame)),
        draw(ask) {
            if (ask.t >= 240)
                return dark.draw(ask);
            const { t, size, shift } = ask, [w, h] = size;
            if (t < 220) {
                field.use();
                gl.uniform3fv(field.at("uKey"), new Float32Array(KEY.flat()));
                gl.uniform3f(field.at("uMean"), mean[0], mean[1], mean[2]);
                gl.uniform1fv(field.at("uUpTo"), new Float32Array(upTo));
                gl.uniform2f(field.at("uSize"), w, h);
                gl.uniform2f(field.at("uShift"), ...shift);
                // They run faster and faster, and turn a little as they go, as water does.
                const s = t - 210;
                gl.uniform1f(field.at("uRun"), 0.24 * s + 0.034 * s ** 2);
                gl.uniform1f(field.at("uTurn"), 0.004 * s + 0.0009 * s ** 2);
                gl.uniform1f(field.at("uDark"), smooth(6.5, 1.5, s));
                gl.uniform1f(field.at("uLeast"), Math.max(1.6, (w / 2560) * 2.6));
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D_ARRAY, panes.small);
                gl.uniform1i(field.at("uPanes"), 0);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
                return;
            }
            stands.draw(ask);
            if (t > 230)
                six(gl, stay, size, shift, (k) => smooth(230 + k * 0.6, 236 + k * 0.6, t));
        },
    };
}
