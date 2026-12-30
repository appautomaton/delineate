// Borrowed Wind, a lending library: a length of printed silk that hangs quite still until someone takes the wind out.
// The hand is the wind. What it pushes runs through the silk as a wave, quick where the cloth hangs heavy at the top and
// slow at the hem, and dies away to the folds it hung in.
import { LIGHT, NOISE, PAGE_VERTEX, PLACE, bind, link, page, rgb, texture } from "../gl.js?316b76f7";
import { mask } from "../letters.js?316b76f7";
import { clamp } from "../work.js?316b76f7";
import { SILK } from "./wind.make.js?316b76f7";
const NX = 48, NY = 60; // the points the wave is worked out at
const LEFT = 84, WIDE = 632, TOP = -34, TALL = 834; // where the silk hangs, in units
const COLS = 150, ROWS = 190;
// The silk's surface: `deep` is how far it stands off the wall at (s, t).
const SURFACE = `
uniform sampler2D uHang, uBlow;
float blow(vec2 a) {                                   // smooth between the points it is worked out at, by a cubic spline
  vec2 size = vec2(${NX}., ${NY}.), g = a * (size - 1.), i = floor(g), f = g - i, f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., w2 = 1. - w0 - w1 - w3, l = w0 + w1, r = w2 + w3;
  vec2 c0 = (i - .5 + w1 / l) / size, c1 = (i + 1.5 + w3 / r) / size;
  return (textureLod(uBlow, vec2(c0.x, c0.y), 0.).r * l.x + textureLod(uBlow, vec2(c1.x, c0.y), 0.).r * r.x) * l.y + (textureLod(uBlow, vec2(c0.x, c1.y), 0.).r * l.x + textureLod(uBlow, vec2(c1.x, c1.y), 0.).r * r.x) * r.y;
}
float deep(vec2 a) { return textureLod(uHang, a, 0.).r + blow(clamp(a, 0., 1.)); }
vec2 lay(vec2 a, float z) {                            // seen from a little above, so a fold carries the stripes with it
  float e = .012, dx = (deep(a + vec2(e, 0.)) - deep(a - vec2(e, 0.)));
  return vec2(${LEFT}. + ${WIDE}. * a.x - dx * .55, ${TOP}. + ${TALL}. * a.y + z * .42);
}`;
const GROUND = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 p; out vec4 colour;
${SURFACE}${NOISE}${LIGHT}
void main() {
  vec3 c = ${rgb("#f3bf2c")} * (1. + .16 * (.5 - p.y / 1000.) + .025 * (fbm(p / 2.4) - .5));
  // The silk's shadow on the wall behind it: further off, and softer, where the silk stands further out.
  float shade = 0.;
  for (int k = 0; k < 5; k++) { float f = float(k) - 2.; vec2 q = p - vec2(34. + f * 7., 40. + f * 8.); float s = (q.x - ${LEFT}.) / ${WIDE}.; vec2 a = vec2(clamp(s, 0., 1.), 1.); float hem = ${TOP + TALL}. + deep(a) * .42;
    shade += smoothstep(9., -9., q.y - hem) * smoothstep(-.014, .014, s) * smoothstep(1.014, .986, s) * .2; }
  c *= mix(vec3(1.), vec3(.66, .47, .34), shade);
  colour = vec4(dither(gam(c), gl_FragCoord.xy), 1.);
}`;
const VERTEX = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec2 aAt; out vec2 vAt; out float vDeep;
${SURFACE}${PLACE}
void main() { vAt = aAt; vDeep = deep(aAt); gl_Position = place(lay(aAt, vDeep)); gl_Position.z = -vDeep / 200.; }`;
const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vAt; in float vDeep; out vec4 colour; uniform sampler2D uPrint; uniform float uUnit;
${SURFACE}${NOISE}${LIGHT}
void main() {
  vec2 e = vec2(1.6 / ${WIDE}., 1.6 / ${TALL}.) * 1.4;
  vec2 g = vec2(deep(vAt + vec2(e.x, 0.)) - deep(vAt - vec2(e.x, 0.)), deep(vAt + vec2(0., e.y)) - deep(vAt - vec2(0., e.y))) / (2. * e * vec2(${WIDE}., ${TALL}.));
  vec2 at = vAt * vec2(${WIDE}., ${TALL}.);
  // Printed: stripes that broaden toward the hem, and where the letters are, light for dark and dark for light.
  float print = texture(uPrint, vAt).r, letter = smoothstep(.5 - max(fwidth(print), .02), .5 + max(fwidth(print), .02), print);
  float y = vAt.y * (29. - 8.6 * vAt.y) + .15, fy = fwidth(y), band = abs(fract(y) - .5) - .25, stripe = clamp(.5 - band / max(fy, 1e-4), 0., 1.);
  vec3 wall = mix(${rgb("#f7ecd7")}, ${rgb("#1d3aa3")}, stripe), word = mix(${rgb("#dd2c1c")}, ${rgb("#ffa9a6")}, stripe);
  vec3 c = mix(wall, word, letter);
  float hem = min(min(at.x, ${WIDE}. - at.x), ${TALL}. - at.y);
  c = mix(c, ${rgb("#e2361f")}, smoothstep(7.4, 6.6, hem) * .98); c *= 1. - .25 * smoothstep(1.2, .2, abs(hem - 7.6));
  // Silk: light runs along its threads, so it shines in a line down each fold and not in a spot.
  vec3 n = normalize(vec3(-g, 1.)), L = normalize(vec3(-.62, -.42, .66)), V = normalize(vec3(0., .18, 1.)), H = normalize(L + V);
  float l = dot(n, L), dim = 0.;
  for (int k = 1; k <= 7; k++) { float f = float(k); vec2 to = vec2(-.62 / ${WIDE}., -.42 / ${TALL}.) * f * 9.; dim = max(dim, (deep(vAt + to) - vDeep - f * 9. * .60) / (f * 2.2 + 5.)); }
  float open = 1. - .72 * smoothstep(0., 1.6, dim);
  vec3 T = normalize(vec3(1., 0., g.x)), W = normalize(vec3(0., 1., g.y)); float th = dot(T, H), wh = dot(W, H);
  float shine = pow(max(0., 1. - th * th), 34.) * .55 + pow(max(0., 1. - wh * wh), 12.) * .16 * pow(max(dot(n, H), 0.), 3.);
  float weave = 1. + .035 * (sin(at.x * 3.1) * sin(at.y * 3.1)) * smoothstep(.9, 2., uUnit);
  float body = mix(.34, 1.04, pow(clamp(l * .5 + .5, 0., 1.), 1.7)) * mix(.55, 1., open);
  vec3 lit = c * body * weave * mix(vec3(.78, .74, 1.05), vec3(1.05, 1.02, .98), clamp(l * .7 + .5, 0., 1.));
  lit += c * c * .22 * pow(1. - n.z, 1.4);                                  // colour deepens where the silk turns away
  lit += shine * open * mix(vec3(1.), c, .62) * .40 * smoothstep(-.1, .5, l);
  lit *= mix(.74, 1., smoothstep(-30., 10., vDeep));
  colour = vec4(dither(gam(lit), gl_FragCoord.xy), 1.);
}`;
export const wind = async ({ gl, make }) => {
    const [{ out }, print] = await Promise.all([
        make("hang"),
        mask([
            { text: "Borrowed", font: '400 120px "Wind"', x: 74, y: 372, width: 652, stretch: 1.5 },
            { text: "Wind", font: '400 300px "Wind"', x: 74, y: 672, width: 652, stretch: 1.42 },
        ], 1.5),
    ]);
    const [ground, silk] = await Promise.all([link(gl, PAGE_VERTEX, GROUND), link(gl, VERTEX, FRAGMENT)]);
    const hung = texture(gl, "r16f", SILK.w, SILK.h, out), printed = texture(gl, "r8", print.w, print.h, print.cover, { mips: true });
    const u = new Float32Array(NX * NY), v = new Float32Array(NX * NY), pull = new Float32Array(NX * NY), blown = texture(gl, "r16f", NX, NY, u);
    const all = gl.createVertexArray(), at = new Float32Array((COLS + 1) * (ROWS + 1) * 2), order = new Uint32Array(COLS * ROWS * 6);
    for (let y = 0, i = 0; y <= ROWS; y++)
        for (let x = 0; x <= COLS; x++) {
            at[i++] = x / COLS;
            at[i++] = y / ROWS;
        }
    for (let y = 0, i = 0; y < ROWS; y++)
        for (let x = 0; x < COLS; x++) {
            const a = y * (COLS + 1) + x, b = a + COLS + 1;
            order.set([a, b, a + 1, a + 1, b, b + 1], i);
            i += 6;
        }
    gl.bindVertexArray(all);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, at, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const DX = WIDE / (NX - 1), DT = 1 / 240;
    let owed = 0, quiet = 1, from = null;
    // One small step of the wave over the whole cloth.
    function wave(calm) {
        let most = 0;
        for (let y = 1; y < NY; y++) {
            const t = y / (NY - 1), c2 = (300 + 560 * (1 - t)) ** 2 / (DX * DX);
            for (let x = 0; x < NX; x++) {
                const i = y * NX + x, l = x ? u[i - 1] : u[i + 1], r = x < NX - 1 ? u[i + 1] : u[i - 1], a = u[i - NX], b = y < NY - 1 ? u[i + NX] : u[i - NX];
                const bend = l + r + a + b - 4 * u[i];
                const vl = x ? v[i - 1] : v[i + 1], vr = x < NX - 1 ? v[i + 1] : v[i - 1], va = v[i - NX], vb = y < NY - 1 ? v[i + NX] : v[i - NX];
                pull[i] = c2 * bend * 0.5 - 16 * u[i] - calm * v[i] + 9 * (vl + vr + va + vb - 4 * v[i]);
            }
        }
        for (let i = NX; i < u.length; i++) {
            v[i] += pull[i] * DT;
            u[i] += v[i] * DT;
            most = Math.max(most, Math.abs(u[i]) + Math.abs(v[i]) * 0.05);
        }
        return most;
    }
    return {
        step(dt, hand) {
            let push = 0;
            if (hand.on && from && dt > 0) {
                const [vx, vy] = [(hand.x - from.x) / dt, (hand.y - from.y) / dt], speed = Math.hypot(vx, vy);
                push = Math.min(1, speed / 1600);
                if (push > 0.004) {
                    const hx = (hand.x - LEFT) / DX, hy = ((hand.y - TOP) / TALL) * (NY - 1), dy = TALL / (NY - 1), side = clamp(vx / 1600, -1, 1);
                    for (let y = 1; y < NY; y++)
                        for (let x = 0; x < NX; x++) {
                            const [px, py] = [(x - hx) * DX, (y - hy) * dy], near = Math.exp(-(px * px + py * py) / (105 * 105));
                            // The silk is driven back under the wind and stands up ahead of it.
                            if (near > 0.01)
                                v[y * NX + x] += near * (push * -6200 + side * px * 95) * dt * 1.5;
                        }
                }
            }
            from = hand.on ? { x: hand.x, y: hand.y } : null;
            quiet = push > 0.02 ? 0 : Math.min(1, quiet + dt * 0.8);
            let most = 0;
            for (owed = Math.min(owed + dt, 0.06); owed >= DT; owed -= DT)
                most = wave(1.7 + 2.6 * quiet);
            for (let i = 0; i < u.length; i++)
                if (Math.abs(u[i]) > 110) {
                    u[i] = Math.sign(u[i]) * 110;
                    v[i] *= 0.5;
                }
            if (most < 0.12 && push < 0.004 && dt > 0) {
                u.fill(0);
                v.fill(0);
                return false;
            }
            return dt > 0;
        },
        draw({ unit }) {
            gl.bindTexture(gl.TEXTURE_2D, blown);
            gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NX, NY, gl.RED, gl.FLOAT, u);
            gl.disable(gl.BLEND);
            ground.use();
            bind(gl, 0, hung, ground.at.uHang);
            bind(gl, 1, blown, ground.at.uBlow);
            page(gl);
            gl.enable(gl.DEPTH_TEST);
            gl.clear(gl.DEPTH_BUFFER_BIT);
            silk.use();
            bind(gl, 0, hung, silk.at.uHang);
            bind(gl, 1, blown, silk.at.uBlow);
            bind(gl, 2, printed, silk.at.uPrint);
            gl.uniform1f(silk.at.uUnit, unit);
            gl.bindVertexArray(all);
            gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_INT, 0);
            gl.bindVertexArray(null);
            gl.disable(gl.DEPTH_TEST);
        },
    };
};
export const windAct = { seconds: 1.3, hand: (t) => ({ x: 40 + 700 * t, y: 560 - 170 * Math.sin(t * 2.6) }) };
