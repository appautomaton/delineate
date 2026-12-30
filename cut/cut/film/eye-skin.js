// The skin round the eye, carved once when the film is loaded: a relief in millimetres, with the lid lying on the ball,
// the fold above it, the soft bag under it, and in all of that the fine creases and pores of skin. One lamp stands high
// on the left; what it lights is worked out here once, with the shadows the relief throws on itself, and kept as a picture.
import { HEAD, WHOLE, program, table } from "./stage.js?316b76f7";
import { NOISE as ROUND_NOISE, chance } from "./eye-iris.js?316b76f7";
/** The same noise, kept clear of places below nought, where it breaks. */
const NOISE = ROUND_NOISE.replace("noise(p, 1048576.)", "noise(p + 4096., 1048576.)").replace("many(p, 65536.)", "many(p + 4096., 65536.)");
/** What the picture covers, in millimetres from the middle of the pupil: left, bottom, width, height. */
export const FIELD = [-26, -17, 52, 34];
const [W, H] = [2496, 1632];
/** The lines of an eye, every three millimetres from -18 to 21: the edge of the upper lid, of the lower one, and the fold. */
export const LINES_OF = `
const float UPPER[14] = float[14](-3.7, -2.7, -1.45, 1.55, 2.95, 3.55, 3.65, 3.25, 2.15, .15, -2.45, -4.25, -5.0, -5.6);
const float LOWER[14] = float[14](-3.7, -2.7, -1.75, -4.1, -5.45, -6.1, -6.4, -6.3, -5.85, -5.3, -5.1, -4.85, -5.0, -5.6);
const float FOLD[14] = float[14](1.2, 3.9, 5.9, 7.3, 8.1, 8.55, 8.7, 8.5, 7.8, 6.4, 4.2, 1.2, -2.4, -6.2);
float line(float a[14], float x) { float s = clamp((x + 18.) / 3., 0., 12.999); int i = int(s); float f = s - float(i); float p = a[max(i - 1, 0)], q = a[i], r = a[i + 1], t = a[min(i + 2, 13)];
  return .5 * (2. * q + (r - p) * f + (2. * p - 5. * q + 4. * r - t) * f * f + (3. * q - p - 3. * r + t) * f * f * f); }
`;
const CARVE = `${HEAD}${NOISE}${LINES_OF}
in vec2 vUv; out vec4 c;
float ridge(vec2 p) { return 1. - abs(noise(p) * 2. - 1.); }
/** A net of furrows: how near a place is to the border between two cells. */
float net(vec2 p) { vec2 i = floor(p), f = p - i; float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); ivec2 w = ivec2(i + g) + 500; vec2 o = g + .1 + .8 * vec2(hash(w), hash(w + 57)) - f; float d = dot(o, o); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
void main() { vec2 p = vec2(${FIELD[0]}., ${FIELD[1]}.) + vUv * vec2(${FIELD[2]}., ${FIELD[3]}.);
  // Nothing in a face runs quite true.
  vec2 q = p + (vec2(many(p * .22 + 3.), many(p * .22 + 41.)) - .5) * .9;
  float up = line(UPPER, p.x), low = line(LOWER, p.x), fold = line(FOLD, q.x) + .25 * (noise(vec2(p.x * .7, 4.)) - .5), a = q.y - up, b = low - q.y; a = mix(p.y - up, a, smoothstep(0., 1.5, p.y - up)); b = mix(low - p.y, b, smoothstep(0., 1.5, low - p.y));
  float deep = 188. - p.x * p.x * .8 - p.y * p.y, ball = sqrt(.5 * (deep + sqrt(deep * deep + 2400.))), face = 10.6 - .012 * p.x * p.x - .010 * (p.y + 2.) * (p.y + 2.), z, fine = 0., damp = 0.;
  if (p.y > .5 * (up + low)) {
    float wide = max(fold - up, .8), t = a / wide;
    // The lid itself, drawn over the ball, thicker at its edge, sinking away under the fold.
    float lid = mix(ball + .55, face, smoothstep(9., 17., abs(p.x))) - .55 * exp(-max(a, 0.) / .22) + .22 * exp(-pow((a - .75) / .7, 2.)) - 1.35 * smoothstep(.40, 1.05, t);
    float s = q.y - fold, over = face + mix(.3, 1.2, smoothstep(-19., -5., p.x)) + .9 * exp(-pow((p.x + 5.) / 9., 2.)) - mix(1.0, 2.2, smoothstep(-19., -5., p.x)) * exp(-max(s, 0.) / 1.6) + .060 * s;
    float k = .55, h = clamp(.5 + .5 * (s) / k, 0., 1.); z = mix(lid, over, h * h * (3. - 2. * h));
    // On the lid the creases follow its edge, very fine and very many; above the fold the skin is a net.
    float along = p.x + .6 * many(p * .5), thin = ridge(vec2(along * .55, a * 3.1 + 2.2 * noise(vec2(along * .35, a * .6)))) * .6 + ridge(vec2(along * 1.3 + a * .8, a * 6.5 + 9.)) * .4;
    fine = mix(-.085 * pow(thin, 4.) * smoothstep(.1, 1.2, a), 0., h); fine -= .022 * (1. - smoothstep(.0, .34, net(vec2(p.x * 3.1 + p.y * 1.1, p.y * 4.6 - p.x * .8) + 1.4 * many(p * .9)))) * mix(.6, 1., h) * smoothstep(.2, 1.4, a); fine -= .020 * pow(ridge(vec2(p.x * .55 + p.y * .6, p.y * 2.1 - p.x * .35) + noise(p * 1.1) * .5), 9.) * h;
    damp = smoothstep(.5, .0, a);
  } else {
    float s = max(b, 0.);
    // The lower lid: a wet shelf a millimetre wide, a round edge, the bag, and the furrow where the cheek begins.
    float shelf = smoothstep(.20 + .12 * noise(vec2(p.x * 1.3, 2.)), .62 + .22 * noise(vec2(p.x * .9, 7.)), s); z = mix(ball + .10 + .42 * s, mix(ball + .75, face, smoothstep(7., 16., abs(p.x)) * .8 + .2 * smoothstep(2., 7., s)), shelf) + .10 * exp(-pow((s - .95) / .55, 2.)) + .05 * (noise(vec2(p.x * 2.4, s * 1.6)) - .5) * smoothstep(.1, .5, s) + .55 * exp(-pow((s - 4.0) / 2.0, 2.)) - .55 * exp(-pow((s - 7.4 - .03 * p.x) / 1.3, 2.)) - .05 * max(s - 6., 0.);
    // Its wrinkles come down from the edge, slanting outward.
    float fan = q.x + s * .55 * sign(-p.x + 2.) * smoothstep(0., 8., abs(p.x - 2.)); fine = -.055 * pow(ridge(vec2(fan * 2.6 + 1.3 * noise(q * .7), s * .30 + 7.)), 6.) * smoothstep(1., 2., s) * smoothstep(8., 3., s) - .035 * pow(ridge(vec2(q.x * .5, s * 2.3 + 1.2 * noise(q * vec2(.5, .9)))), 7.) * smoothstep(1.6, 3., s);
    fine -= .016 * (1. - smoothstep(.0, .34, net(vec2(p.x * 3.6 - p.y * .9, p.y * 4.0 + p.x * 1.0) + 1.4 * many(p * .9)))) * smoothstep(1., 2.4, s); damp = smoothstep(.62, .22, s) * .8;
  }
  { float d = p.y - .5 * (up + low), past = smoothstep(-9.6, -13.5, p.x) * exp(-d * d / 14.), tail = smoothstep(-19., -12., p.x); z = mix(z, face + .55 - (.34 * exp(-d * d / .07) + .30 * exp(-d * d / 1.2)) * tail, past); damp *= smoothstep(-13., -10.8, p.x); }
  // Smaller still, and here and there a pore.
  fine -= (.008 * (1. - smoothstep(.0, .3, net(p * 8.3))) + .012 * many(p * 7.)) * (1. - damp); vec2 g = p * .95; vec2 gi = floor(g); vec2 o = gi + .2 + .6 * vec2(hash(ivec2(gi) + 900), hash(ivec2(gi) + 977)); fine -= .030 * smoothstep(.11, .02, length(g - o)) * step(.45, hash(ivec2(gi) + 1200)) * (1. - damp);
  z += .16 * (many(p * .45 + 20.) - .5) * (1. - damp);
  float open = min(-a, -b); c = vec4(z, fine, open, damp); }`;
/** One lamp, high on the left and near: large, so its shadows are soft, and aimed so that it dies across the face. */
const LIT = `${HEAD}${NOISE}
in vec2 vUv; out vec4 c; uniform sampler2D uRelief; const ivec2 SIZE = ivec2(${W}, ${H}); const float MM = ${(FIELD[2] / W).toFixed(6)};
vec4 at(ivec2 p) { return texelFetch(uRelief, clamp(p, ivec2(0), SIZE - 1), 0); }
float high(ivec2 p) { vec4 r = at(p); return r.x + r.y; }
vec3 facing(ivec2 p, int e, float much) { vec4 l = at(p - ivec2(e, 0)), r = at(p + ivec2(e, 0)), d = at(p - ivec2(0, e)), u = at(p + ivec2(0, e)); return normalize(vec3(-(vec2(r.x - l.x, u.x - d.x) + much * vec2(r.y - l.y, u.y - d.y)) / (2. * float(e) * MM), 1.)); }
void main() { ivec2 i = ivec2(gl_FragCoord.xy); vec4 r = at(i); vec2 p = vec2(${FIELD[0]}., ${FIELD[1]}.) + vUv * vec2(${FIELD[2]}., ${FIELD[3]}.);
  vec3 lamp = vec3(-23., 19., 27.), to = lamp - vec3(p, r.x); float far = length(to); to /= far; float falls = pow(33. / far, 2.) * mix(.05, 1., smoothstep(.86, .995, dot(normalize(vec3(-6., 3.6, 11.) - lamp), -to)));
  vec3 n = facing(i, 1, 1.), wide = facing(i, 9, .5);
  // The shadow: along the way to the lamp, how deep it passes under what stands there, against how wide the lamp is.
  float free = 1.; float jit = hash(i) * .6; for (int k = 0; k < 56; k++) { float t = .10 + pow((float(k) + jit) / 56., 1.8) * 11.; vec2 s = p + to.xy * t; ivec2 w = ivec2((s - vec2(${FIELD[0]}., ${FIELD[1]}.)) / MM); float over = r.x + to.z * t + .02 - at(w).x; free = min(free, .5 + .5 * over / (.32 * t + .22)); } free = smoothstep(0., 1., clamp(free, 0., 1.)); free = mix(free, 1., .75 * smoothstep(-8., -17., p.x) * smoothstep(-1., 2., p.y));
  // How much of the room a place sees.
  float shut = 0.; for (int k = 0; k < 40; k++) { float a = float(k) * 2.39996 + jit * 6., d = .15 + 3.6 * pow((float(k) + .5) / 40., 1.3); float over = high(i + ivec2(vec2(cos(a), sin(a)) * d / MM)) - r.x - r.y; shut += max(0., over / sqrt(over * over + d * d)); } float open = pow(clamp(1. - shut / 40. * 1.5, 0., 1.), 1.4);
  // Skin takes light in and gives it back a little farther on, so what turns away is not at once dark: red goes farthest.
  float nl = dot(n, to), wl = dot(wide, to); vec3 soft = vec3(max(0., mix(nl, wl, .55) * .84 + .16), max(0., mix(nl, wl, .32) * .92 + .08), max(0., mix(nl, wl, .22) * .95 + .05));
  vec3 v = vec3(0, 0, 1), h = normalize(to + v); float nh = max(dot(n, h), 0.), f = .028 + .97 * pow(1. - max(dot(h, v), 0.), 5.), oil = mix(.55, 1.4, many(p * .6 + 60.));
  float gloss = (pow(nh, 16.) * 1.1 * oil + pow(nh, 70.) * 3.4 * oil * oil) * f * 9. * mix(1., 1.5 * smoothstep(.52, .80, noise(p * vec2(1.7, 4.) + 9.)) + .05, r.w) * max(nl, 0.);
  float tone = many(p * .8 + 9.), blood = smoothstep(.35, .8, many(p * vec2(1.1, 1.6) + 30.)); vec3 skin = mix(vec3(.50, .325, .245), vec3(.43, .255, .20), tone) * mix(vec3(1), vec3(.98, .80, .76), blood * .7) * mix(1., .72, clamp(-r.y * 7., 0., 1.)); skin = mix(skin, vec3(.34, .16, .14), r.w * .8);
  vec3 light = skin * (soft * free * falls * vec3(1.05, 1., .93) * 1.25 + open * vec3(.010, .011, .014)) + gloss * free * falls * vec3(1., .98, .95) * mix(.35, 1., open);
  // The edge of the lower lid is wet in places, not all along: a light that ran the whole of it would be a rim of wire.
  light *= mix(1., .30 + .95 * smoothstep(.05, .95, .5 + .30 * sin(p.x * .83 + 1.1) + .16 * sin(p.x * 1.9 + .4) + .07 * sin(p.x * 4.3)), smoothstep(1.7, .5, -r.z) * smoothstep(0., -3., p.y));
  c = vec4(light * mix(open, 1., .45), smoothstep(MM * .9, -MM * .9, r.z)); }`;
/** The lit skin, and in alpha where there is skin and not the eye. */
function carved(gl) {
    const relief = gl.createTexture(), lit = gl.createTexture(), to = gl.createFramebuffer();
    for (const [t, format, levels] of [[relief, gl.RGBA32F, 1], [lit, gl.RGBA16F, 9]]) {
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texStorage2D(gl.TEXTURE_2D, levels, format, W, H);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, levels > 1 ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST]])
            gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.viewport(0, 0, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to);
    for (const [frag, t] of [[CARVE, relief], [LIT, lit]]) {
        const p = program(gl, WHOLE, frag);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        p.use();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, relief);
        if (t === relief)
            gl.bindTexture(gl.TEXTURE_2D, null);
        gl.uniform1i(p.at("uRelief"), 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindTexture(gl.TEXTURE_2D, lit);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.deleteFramebuffer(to);
    gl.deleteTexture(relief);
    return lit;
}
/** Laid over the eye. The lids go with the eye: between its edge and the fold, and between its edge and the cheek, the skin
    is drawn out or gathered. */
const LAY = `${HEAD}${LINES_OF}
in vec2 vUv; out vec4 c; uniform sampler2D uSkin; uniform vec3 uCam; uniform vec2 uLens, uShift, uLid; uniform float uLit, uThere, uColor;
void main() { vec2 p = (vUv * 2. - 1. - uShift) * (uCam.z - 11.5) / uLens + uCam.xy; float up = line(UPPER, p.x), low = line(LOWER, p.x), fold = line(FOLD, p.x), wide = max(1. - max(abs(p.x - 1.) - 7., 0.) / 8., 0.), u = up + uLid.x * wide, l = low + uLid.y * wide, y = p.y;
  if (y > .5 * (u + l)) y = y < fold ? mix(up, fold, max((y - u) / max(fold - u, .2), -.06)) : y; else y = y > low - 7. ? mix(low, low - 7., max((l - y) / (l - low + 7.), -.06)) : y;
  // How sharp it is seen is asked of the place before it is drawn out, for between the lids that jumps.
  const vec2 ALL = vec2(${FIELD[2]}., ${FIELD[3]}.); vec4 s = textureGrad(uSkin, (vec2(p.x, y) - vec2(${FIELD[0]}., ${FIELD[1]}.)) / ALL, dFdx(p) / ALL, dFdy(p) / ALL); s.rgb = s.rgb * s.rgb / (s.rgb + .10) * 1.5; float grey = dot(s.rgb, vec3(.35, .5, .15)); vec3 k = mix(grey * mix(vec3(.93, .98, 1.08), vec3(1.05, 1., .92), smoothstep(0., .3, grey)), s.rgb, uColor);
  // A flag stands before the lamp, so that the corner where the page has its name is dark.
  k *= mix(.16, 1., smoothstep(.10, .52, length((vUv - vec2(0., 1.)) * vec2(1.25, 1.)))); c = vec4(k * uLit * s.a, s.a) * uThere; }`;
/** The lashes, each a hair bent in the plane of the picture: out of the lid's edge toward us, and up. */
const HAIR = `${HEAD}${LINES_OF}
uniform sampler2D uHairs; uniform vec3 uCam; uniform vec2 uLens, uShift, uLid; uniform float uPoint; out float vX; flat out float vThin; out float vS; out float vAt;
vec2 along(vec2 a, vec2 b, vec2 d, float s) { return a + b * s + d * s * s; }
void main() { vec4 a = texelFetch(uHairs, ivec2(gl_InstanceID, 0), 0), b = texelFetch(uHairs, ivec2(gl_InstanceID, 1), 0); bool top = a.w > 0.; float s = float(gl_VertexID / 2) / 15., e = float(gl_VertexID & 1) * 2. - 1., wide = max(1. - max(abs(a.x - 1.) - 7., 0.) / 8., 0.);
  vec2 root = vec2(a.x, (top ? line(UPPER, a.x) + uLid.x * wide : line(LOWER, a.x) + uLid.y * wide) + a.y), p = along(root, b.xy, b.zw, s), q = along(root, b.xy, b.zw, s + .02), way = normalize(q - p); float r = abs(a.w) * pow(1. - s, .65) * mix(.75, 1., smoothstep(0., .15, s)) + .003, w = r + uPoint;
  p += vec2(-way.y, way.x) * e * w; float z = uCam.z - 12.; gl_Position = vec4((p - uCam.xy) * uLens / z + uShift, 0., 1.); vX = e * w / r; vThin = min(1., r / w * 1.5) * a.z; vS = s; vAt = p.x; }`;
const DARK = `${HEAD}in float vX; flat in float vThin; in float vS; in float vAt; uniform float uLit, uThere; out vec4 c; void main() { float k = smoothstep(1.6, .3, abs(vX)) * vThin * smoothstep(1., .75, vS) * uThere, shine = smoothstep(.9, .0, abs(vX + .35)) * smoothstep(.15, .5, vS) * smoothstep(.95, .5, vS) * smoothstep(6., -10., vAt); c = vec4(vec3(.004) * k + vec3(.050, .048, .044) * shine * uLit * k, k); }`;
function hairs() {
    const roll = chance(11), out = [[], []], between = (a, b) => a + (b - a) * roll();
    for (const [top, count, from, to] of [[1, 150, -11.2, 13], [-1, 84, -10, 12]]) {
        let x = from, lean = 0, reach = 1, left = 0;
        for (let k = 0; k < count; k++) {
            if (left-- <= 0) {
                left = Math.floor(between(1, 5));
                lean = between(-0.5, 0.5);
                reach = between(0.7, 1.1);
                x += ((to - from) / count) * between(0.4, 1.8);
            }
            x += ((to - from) / count) * between(0.3, 0.9);
            if (x > to)
                break;
            // They fan out from the middle, longest toward the outer corner.
            const side = (x - 2) / 12, long = (top > 0 ? 5.6 - 3.0 * Math.max(0, side + 0.2) : 1.9) * reach * between(0.75, 1.1), go = side * (top > 0 ? 0.95 : 0.8) + lean * 0.28;
            out[0].push(x, top > 0 ? between(-0.05, 0.2) : between(-0.75, -0.55), top > 0 ? between(0.75, 1) : between(0.35, 0.7), top * (top > 0 ? between(0.028, 0.046) : between(0.014, 0.022)));
            if (top > 0)
                out[1].push(go * long * 0.75, -long * between(0.12, 0.26), go * long * 0.45, long * between(0.62, 0.95));
            else
                out[1].push(go * long * 0.7, -long * between(0.5, 0.7), go * long * 0.5, -long * between(0.05, 0.4));
        }
    }
    return out;
}
export function skin(gl) {
    const picture = carved(gl), lay = program(gl, WHOLE, LAY), hair = program(gl, HAIR, DARK), rows = hairs(), all = table(gl, rows);
    return {
        draw(set, { lit, there, color, point }) {
            lay.use();
            set(lay);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, picture);
            gl.uniform1i(lay.at("uSkin"), 0);
            gl.uniform1f(lay.at("uLit"), lit);
            gl.uniform1f(lay.at("uThere"), there);
            gl.uniform1f(lay.at("uColor"), color);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            hair.use();
            set(hair);
            gl.bindTexture(gl.TEXTURE_2D, all);
            gl.uniform1i(hair.at("uHairs"), 0);
            gl.uniform1f(hair.at("uPoint"), point);
            gl.uniform1f(hair.at("uLit"), lit);
            gl.uniform1f(hair.at("uThere"), there);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 32, rows[0].length / 4);
        },
    };
}
